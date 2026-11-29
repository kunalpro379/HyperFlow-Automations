// src/background/cdp_manager.js — Chrome DevTools Protocol (CDP) Manager via chrome.debugger

import { BrowserEnv } from '../shared/browser_env.js';

const CDP_VERSION = '1.3';

export class CDPManager {
  constructor() {
    this._attachedTabs = new Set();
    this._networkState = new Map(); // tabId -> { inflight: Set, lastActivity: number, failures: [] }
    this._consoleErrors = new Map(); // tabId -> []
    this._bindDebuggerEvents();
  }

  get isSupported() {
    return BrowserEnv.supportsDebugger;
  }

  _bindDebuggerEvents() {
    if (!this.isSupported) return;
    const dbg = BrowserEnv.api.debugger;

    dbg.onDetach.addListener((source) => {
      if (source?.tabId != null) {
        this._attachedTabs.delete(source.tabId);
        this._networkState.delete(source.tabId);
      }
    });

    dbg.onEvent.addListener((source, method, params) => {
      const tabId = source?.tabId;
      if (tabId == null) return;
      this._handleCdpEvent(tabId, method, params || {});
    });
  }

  _ensureTabState(tabId) {
    if (!this._networkState.has(tabId)) {
      this._networkState.set(tabId, {
        inflight: new Set(),
        lastActivity: Date.now(),
        failures: []
      });
    }
    if (!this._consoleErrors.has(tabId)) {
      this._consoleErrors.set(tabId, []);
    }
  }

  _handleCdpEvent(tabId, method, params) {
    this._ensureTabState(tabId);
    const net = this._networkState.get(tabId);

    if (method === 'Network.requestWillBeSent') {
      net.inflight.add(params.requestId);
      net.lastActivity = Date.now();
    } else if (method === 'Network.loadingFinished') {
      net.inflight.delete(params.requestId);
      net.lastActivity = Date.now();
    } else if (method === 'Network.loadingFailed') {
      net.inflight.delete(params.requestId);
      net.lastActivity = Date.now();
      net.failures.unshift({
        requestId: params.requestId,
        errorText: params.errorText || 'Failed',
        timestamp: new Date().toISOString()
      });
      net.failures = net.failures.slice(0, 20);
    } else if (method === 'Network.responseReceived' && params.response?.status >= 400) {
      net.failures.unshift({
        url: params.response.url,
        status: params.response.status,
        statusText: params.response.statusText,
        timestamp: new Date().toISOString()
      });
      net.failures = net.failures.slice(0, 20);
    } else if (method === 'Runtime.exceptionThrown') {
      const list = this._consoleErrors.get(tabId);
      const desc = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'JS Exception';
      list.unshift({ type: 'exception', message: String(desc).slice(0, 300), timestamp: new Date().toISOString() });
      this._consoleErrors.set(tabId, list.slice(0, 30));
    } else if (method === 'Log.entryAdded' && params.entry?.level === 'error') {
      const list = this._consoleErrors.get(tabId);
      list.unshift({ type: 'log', message: String(params.entry.text || '').slice(0, 300), timestamp: new Date().toISOString() });
      this._consoleErrors.set(tabId, list.slice(0, 30));
    }
  }

  async attach(tabId) {
    if (!this.isSupported) return { success: false, supported: false, error: 'chrome.debugger unavailable' };
    if (this._attachedTabs.has(tabId)) return { success: true, alreadyAttached: true };

    return new Promise((resolve) => {
      BrowserEnv.api.debugger.attach({ tabId }, CDP_VERSION, async () => {
        const err = BrowserEnv.api.runtime.lastError;
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        this._attachedTabs.add(tabId);
        this._ensureTabState(tabId);
        await this.sendCommand(tabId, 'Network.enable').catch(() => {});
        await this.sendCommand(tabId, 'Runtime.enable').catch(() => {});
        await this.sendCommand(tabId, 'Log.enable').catch(() => {});
        resolve({ success: true, attached: true });
      });
    });
  }

  async detach(tabId) {
    if (!this.isSupported || !this._attachedTabs.has(tabId)) return { success: true };
    return new Promise((resolve) => {
      BrowserEnv.api.debugger.detach({ tabId }, () => {
        this._attachedTabs.delete(tabId);
        resolve({ success: true });
      });
    });
  }

  async sendCommand(tabId, method, params = {}) {
    if (!this.isSupported) return { success: false, supported: false, error: 'CDP unsupported' };
    if (!this._attachedTabs.has(tabId)) {
      const res = await this.attach(tabId);
      if (!res.success) return res;
    }
    return new Promise((resolve) => {
      BrowserEnv.api.debugger.sendCommand({ tabId }, method, params, (result) => {
        const err = BrowserEnv.api.runtime.lastError;
        if (err) {
          resolve({ success: false, error: err.message });
          return;
        }
        resolve({ success: true, result: result || {} });
      });
    });
  }

  async getFilteredAXTree(tabId, maxNodes = 60) {
    await this.sendCommand(tabId, 'Accessibility.enable');
    const res = await this.sendCommand(tabId, 'Accessibility.getFullAXTree');
    if (!res.success) return res;

    const interactiveRoles = new Set([
      'button', 'link', 'textbox', 'searchbox', 'combobox', 'listbox',
      'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'row', 'heading', 'dialog'
    ]);

    const nodes = (res.result?.nodes || [])
      .filter((n) => !n.ignored && interactiveRoles.has((n.role?.value || '').toLowerCase()))
      .slice(0, maxNodes)
      .map((n) => ({
        nodeId: n.nodeId,
        backendDOMNodeId: n.backendDOMNodeId,
        role: n.role?.value || '',
        name: n.name?.value || '',
        value: n.value?.value || ''
      }));

    return { success: true, totalAXNodes: res.result?.nodes?.length || 0, nodes };
  }

  async getDOMSnapshot(tabId) {
    await this.sendCommand(tabId, 'DOM.enable');
    await this.sendCommand(tabId, 'DOMSnapshot.enable');
    const snap = await this.sendCommand(tabId, 'DOMSnapshot.captureSnapshot', {
      computedStyles: ['display', 'visibility', 'opacity', 'cursor', 'pointer-events'],
      includeDOMRects: true
    });
    return snap;
  }

  async captureScreenshot(tabId, { clip = null, format = 'png', fromSurface = true } = {}) {
    if (this.isSupported) {
      const params = { format, fromSurface };
      if (clip) params.clip = { ...clip, scale: clip.scale || 1 };
      const res = await this.sendCommand(tabId, 'Page.captureScreenshot', params);
      if (res.success && res.result?.data) {
        return { success: true, format, base64: res.result.data, via: 'cdp' };
      }
    }
    // Cross-browser fallback via tabs.captureVisibleTab
    return new Promise((resolve) => {
      BrowserEnv.api.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
        const err = BrowserEnv.api.runtime.lastError;
        if (err || !dataUrl) {
          resolve({ success: false, error: err?.message || 'Screenshot capture failed' });
          return;
        }
        resolve({ success: true, format: 'png', base64: dataUrl.split(',')[1] || '', dataUrl, via: 'tabs' });
      });
    });
  }

  async dispatchTrustedClick(tabId, x, y, button = 'left') {
    const base = { x: Number(x), y: Number(y), button, clickCount: 1 };
    await this.sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mouseMoved', x: base.x, y: base.y });
    await this.sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
    return this.sendCommand(tabId, 'Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
  }

  async dispatchTrustedType(tabId, text) {
    return this.sendCommand(tabId, 'Input.insertText', { text: String(text ?? '') });
  }

  getNetworkStatus(tabId, quietMs = 500) {
    const net = this._networkState.get(tabId);
    if (!net) return { attached: this._attachedTabs.has(tabId), inflightCount: 0, isIdle: true, failures: [] };
    const idleFor = Date.now() - net.lastActivity;
    return {
      attached: this._attachedTabs.has(tabId),
      inflightCount: net.inflight.size,
      idleForMs: idleFor,
      isIdle: net.inflight.size === 0 && idleFor >= quietMs,
      failures: net.failures.slice(0, 10)
    };
  }

  getConsoleErrors(tabId) {
    return {
      attached: this._attachedTabs.has(tabId),
      errors: this._consoleErrors.get(tabId) || []
    };
  }
}
