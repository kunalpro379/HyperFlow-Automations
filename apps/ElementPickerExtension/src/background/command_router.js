// src/background/command_router.js — Central router for SSE server events, content messages & external dashboard APIs

import { BrowserEnv } from '../shared/browser_env.js';
import { MSG } from '../shared/protocol.js';

export class CommandRouter {
  constructor({ bridge, tabManager, cdpManager, sessionStore }) {
    this.bridge = bridge;
    this.tabManager = tabManager;
    this.cdpManager = cdpManager;
    this.sessionStore = sessionStore;
    this._snapshots = {}; // tabId -> { mergedEid: { frameId, localEid } }
    this._bindAll();
  }

  _lookupSnapshotEntry(tabId, eid) {
    return this._snapshots?.[tabId]?.[eid] || null;
  }

  async _snapshotAllFrames(tabId, options = {}) {
    const frames = await BrowserEnv.execInAllFrames(tabId, (opts) => {
      const c = globalThis.__HF?.controller;
      if (!c || !c.snapshotBuilder) return { success: false, error: 'content controller unavailable' };
      try {
        return { success: true, snapshot: c.snapshotBuilder.buildSnapshot(opts || {}) };
      } catch (e) {
        return { success: false, error: String((e && e.message) || e) };
      }
    }, [options]);

    const sorted = [...frames].sort((a, b) =>
      a.frameId === 0 ? -1 : b.frameId === 0 ? 1 : a.frameId - b.frameId
    );

    const merged = [];
    const map = {};
    const frameSummaries = [];
    let totalInteractive = 0;
    let counter = 0;
    let topSnap = null;

    for (const { frameId, result } of sorted) {
      const snap = result?.snapshot;
      if (!result?.success || !snap) continue;
      if (frameId === 0 || !topSnap) topSnap = snap;
      const elements = snap.elements || [];
      totalInteractive += snap.totalInteractive || elements.length;
      frameSummaries.push({
        frameId,
        url: snap.url || '',
        title: snap.title || '',
        frame: snap.frame || null,
        count: elements.length
      });
      for (const el of elements) {
        counter += 1;
        const mergedEid = `E${counter}`;
        map[mergedEid] = { frameId, localEid: el.eid || null };
        merged.push({
          ...el,
          eid: mergedEid,
          localEid: el.eid || null,
          frameId,
          frameUrl: snap.url || ''
        });
      }
    }

    this._snapshots[tabId] = map;

    merged.sort((a, b) => (b.relevance || 0) - (a.relevance || 0));
    const cap = Math.max(1, Math.min(options.maxElements || 25, 60));
    const elements = merged.slice(0, cap);

    return {
      success: true,
      snapshot: {
        url: topSnap?.url || '',
        title: topSnap?.title || '',
        frame: topSnap?.frame || null,
        totalInteractive,
        returnedCount: elements.length,
        elements,
        frames: frameSummaries,
        timestamp: new Date().toISOString()
      }
    };
  }

  _bindAll() {
    this.bridge.onServerEvent((type, data) => this._handleServerEvent(type, data));

    BrowserEnv.api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      this._handleInternalMessage(msg, sender).then(sendResponse);
      return true;
    });

    BrowserEnv.api.runtime.onMessageExternal?.addListener((req, sender, sendResponse) => {
      this._handleExternalMessage(req, sender).then(sendResponse);
      return true;
    });
  }

  async _handleServerEvent(type, data) {
    if (type === 'activate_picker') {
      await this.tabManager.activateAll(data.nodeId || null, false);
    } else if (type === 'activate_live_record') {
      await this.tabManager.activateAll(null, true);
    } else if (type === 'deactivate_picker') {
      await this.tabManager.deactivateAll();
    } else if (type === MSG.BROWSER_COMMAND && data?.command) {
      const result = await this.executeCommand(data.command, data.params || {}, data.tabId);
      if (data.requestId) {
        await this.bridge.postCommandResult(data.requestId, result);
      }
    }
  }

  async _handleInternalMessage(msg, sender) {
    const type = msg?.type;

    if (type === MSG.CONTENT_READY) {
      if (this.tabManager.pickerActive && sender.tab?.id != null) {
        // Preserves isLiveMode across page reloads and multi-page navigations
        await this.tabManager.enableOnTab(sender.tab.id, this.tabManager.activeNodeId, this.tabManager.isLiveMode);
      }
      return { success: true };
    }

    if (type === MSG.LIVE_RECORD_NODE) {
      await this.sessionStore.addRecordedStep(msg);
      return this.bridge.postJson('/api/live-record', msg);
    }

    if (type === MSG.ELEMENT_PICKED) {
      await this.tabManager.deactivateAll();
      // Optionally enrich with Python SelectorEngine if :8000 is running
      const pyOpt = msg.metadata ? await this.bridge.optimizeWithPython(msg.metadata) : null;
      const enriched = {
        selector: pyOpt?.optimized?.selector || msg.selector,
        label: msg.label,
        tagName: msg.tagName,
        nodeId: msg.nodeId || this.tabManager.activeNodeId,
        candidates: pyOpt?.candidates?.length ? pyOpt.candidates : (msg.candidates || []),
        optimized: pyOpt?.optimized || msg.optimized || null,
        metadata: msg.metadata || null,
        fingerprint: msg.fingerprint || msg.metadata || null,
        playwrightCode: msg.playwrightCode || null
      };
      await this.sessionStore.saveLastPicked(enriched);
      return this.bridge.postJson('/api/element-picker', enriched);
    }

    if (type === 'HF_TOGGLE_PICKER') {
      if (this.tabManager.pickerActive) {
        return this.tabManager.deactivateAll();
      }
      const tab = await BrowserEnv.getActiveTab();
      if (!tab || BrowserEnv.isRestrictedUrl(tab.url)) {
        return { success: false, error: 'No web page open. Open any website tab first.' };
      }
      this.tabManager.pickerActive = true;
      this.tabManager.isLiveMode = false;
      this.tabManager.activeNodeId = null;
      await this.tabManager.ensureInjected(tab.id);
      await BrowserEnv.sendTabMessage(tab.id, { type: MSG.ACTIVATE_PICKER, nodeId: null });
      await this.bridge.postPickerStatus({ status: 'active', tabUrl: tab.url });
      return { success: true };
    }

    if (type === MSG.PICKER_CANCELLED) {
      return this.tabManager.deactivateAll();
    }

    // Commands initiated from Popup / SidePanel
    if (msg?.target === 'background' || type?.startsWith('CDP_') || type === MSG.GET_STATUS || type === MSG.GET_RECORDED_SESSION || type === MSG.CLEAR_RECORDED_SESSION) {
      return this.executeCommand(type, msg.params || msg, msg.tabId);
    }

    return { success: false, error: `Unhandled internal message: ${type}` };
  }

  async _handleExternalMessage(req) {
    const type = req?.type;
    if (type === MSG.PING) {
      return {
        status: 'connected',
        version: '6.0.0',
        sseConnected: this.bridge.sseConnected,
        pickerActive: this.tabManager.pickerActive,
        isLiveMode: this.tabManager.isLiveMode,
        cdpSupported: this.cdpManager.isSupported
      };
    }
    return this.executeCommand(type, req.params || req, req.tabId);
  }

  async executeCommand(command, params = {}, requestedTabId = null) {
    if (command === MSG.GET_STATUS) {
      return {
        success: true,
        sseConnected: this.bridge.sseConnected,
        pickerActive: this.tabManager.pickerActive,
        isLiveMode: this.tabManager.isLiveMode,
        cdpSupported: this.cdpManager.isSupported
      };
    }
    if (command === MSG.ACTIVATE_PICKER) return this.tabManager.activateAll(params.nodeId || null, false);
    if (command === MSG.ACTIVATE_LIVE_RECORD) return this.tabManager.activateAll(null, true);
    if (command === MSG.CANCEL_PICKER) return this.tabManager.deactivateAll();
    if (command === MSG.GET_RECORDED_SESSION) return { success: true, steps: await this.sessionStore.getRecordedSteps() };
    if (command === MSG.CLEAR_RECORDED_SESSION) {
      await this.sessionStore.clearRecordedSteps();
      return { success: true };
    }

    const tabId = await this.tabManager.resolveTargetTabId(requestedTabId);
    if (tabId == null) return { success: false, error: 'No active website tab available' };

    // CDP commands
    switch (command) {
      case MSG.CDP_ATTACH: return this.cdpManager.attach(tabId);
      case MSG.CDP_DETACH: return this.cdpManager.detach(tabId);
      case MSG.CDP_COMMAND: return this.cdpManager.sendCommand(tabId, params.method, params.cdpParams || {});
      case MSG.CDP_AX_TREE: return this.cdpManager.getFilteredAXTree(tabId, params.maxNodes || 60);
      case MSG.CDP_DOM_SNAPSHOT: return this.cdpManager.getDOMSnapshot(tabId);
      case MSG.CDP_SCREENSHOT: return this.cdpManager.captureScreenshot(tabId, params);
      case MSG.CDP_TRUSTED_CLICK: return this.cdpManager.dispatchTrustedClick(tabId, params.x, params.y, params.button);
      case MSG.CDP_TRUSTED_TYPE: return this.cdpManager.dispatchTrustedType(tabId, params.text);
      case MSG.CDP_NETWORK_STATUS: return { success: true, ...this.cdpManager.getNetworkStatus(tabId, params.quietMs || 500) };
      case MSG.CDP_CONSOLE_ERRORS: return { success: true, ...this.cdpManager.getConsoleErrors(tabId) };
      default: break;
    }

    // Content-script commands (ensure injected first)
    const injected = await this.tabManager.ensureInjected(tabId);
    if (!injected) {
      return { success: false, error: `Content script injection failed on tab ${tabId} (${command})` };
    }

    if (command === MSG.GET_FILTERED_SNAPSHOT) {
      return this._snapshotAllFrames(tabId, params.options || {});
    }

    if (command === MSG.EXPAND_CONTEXT && Array.isArray(params.eids)) {
      const map = this._snapshots?.[tabId] || {};
      const byFrame = {};
      for (const eid of params.eids) {
        const m = map[eid];
        const fid = m?.frameId ?? params.frameId ?? null;
        const local = m?.localEid || eid;
        const key = fid == null ? 'null' : String(fid);
        (byFrame[key] = byFrame[key] || { frameId: fid, eids: [] }).eids.push(local);
      }
      const expandedAll = [];
      for (const { frameId, eids } of Object.values(byFrame)) {
        const res = await BrowserEnv.sendTabMessage(
          tabId,
          { type: MSG.EXPAND_CONTEXT, eids, include: params.include || [] },
          frameId
        );
        for (const item of res?.expanded || []) {
          expandedAll.push({ ...item, frameId: frameId ?? item.frameId });
        }
      }
      return { success: true, expanded: expandedAll };
    }

    const frameId = params?.frameId ?? null;

    if (command === MSG.EXECUTE_ACTION) {
      const inner = { ...(params.command || {}) };
      let targetFrame = inner.frameId ?? frameId;
      const mapped = inner.eid != null ? this._lookupSnapshotEntry(tabId, inner.eid) : null;
      if (mapped) {
        targetFrame = mapped.frameId;
        inner.eid = mapped.localEid || inner.eid;
      }
      if (inner.localEid != null) inner.eid = inner.localEid;
      delete inner.frameId;
      delete inner.localEid;

      if (params?.useTrustedCdp && inner.action === 'click' && this.cdpManager.isSupported) {
        const res = await BrowserEnv.sendTabMessage(
          tabId, { type: MSG.EXECUTE_ACTION, command: inner }, targetFrame
        );
        if (res?.success && res.rect) {
          await this.cdpManager.dispatchTrustedClick(tabId, res.rect.x, res.rect.y);
        }
        return res;
      }
      return BrowserEnv.sendTabMessage(
        tabId, { type: MSG.EXECUTE_ACTION, command: inner }, targetFrame
      );
    }

    return BrowserEnv.sendTabMessage(tabId, { type: command, ...params }, frameId);
  }
}
