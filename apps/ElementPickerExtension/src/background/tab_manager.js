// src/background/tab_manager.js — Multi-tab injection, mode persistence (Inspect/Record) & navigation tracking

import { BrowserEnv } from '../shared/browser_env.js';

export const CONTENT_SCRIPT_FILES = [
  'src/content/core/namespace.js',
  'src/content/ui/overlay_ui.js',
  'src/content/dom/dom_utils.js',
  'src/content/dom/selector_engine.js',
  'src/content/dom/fingerprint.js',
  'src/content/dom/snapshot_builder.js',
  'src/content/recorder/spa_observer.js',
  'src/content/recorder/intent_recorder.js',
  'src/content/runtime/validator.js',
  'src/content/runtime/dom_executor.js',
  'src/content/core/controller.js'
];

export class TabManager {
  constructor(bridge, sessionStore) {
    this.bridge = bridge;
    this.sessionStore = sessionStore;
    this.pickerActive = false;
    this.isLiveMode = false;
    this.activeNodeId = null;
    this._bindTabListeners();
  }

  _bindTabListeners() {
    const tabs = BrowserEnv.api.tabs;

    tabs.onActivated.addListener(async ({ tabId }) => {
      if (!this.pickerActive) return;
      try {
        const tab = await tabs.get(tabId);
        if (!tab || BrowserEnv.isRestrictedUrl(tab.url)) return;
        await this.enableOnTab(tabId, this.activeNodeId, this.isLiveMode);
        if (this.isLiveMode && tab.url) {
          this.emitNavigation(tab.url, 'tab_switch');
        }
      } catch (_) {}
    });

    tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
      if (!this.pickerActive) return;
      if (changeInfo.status === 'complete' && tab && !BrowserEnv.isRestrictedUrl(tab.url)) {
        await this.enableOnTab(tabId, this.activeNodeId, this.isLiveMode);
        if (this.isLiveMode && changeInfo.url) {
          this.emitNavigation(changeInfo.url, 'page_load');
        }
      }
    });
  }

  emitNavigation(url, source = 'navigation') {
    const step = {
      nodeType: 'browser_navigate',
      url,
      label: `Go to ${url}`,
      desc: `Navigate to ${url}`,
      source,
      timestamp: new Date().toISOString()
    };
    this.sessionStore.addRecordedStep(step);
    this.bridge.postJson('/api/live-record', step);
  }

  async ensureInjected(tabId) {
    try {
      await BrowserEnv.api.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: CONTENT_SCRIPT_FILES
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  async enableOnTab(tabId, nodeId = null, isLive = false) {
    await this.ensureInjected(tabId);
    return BrowserEnv.sendTabMessage(tabId, {
      type: isLive ? 'ACTIVATE_LIVE_RECORD' : 'ACTIVATE_PICKER',
      nodeId: nodeId || null
    });
  }

  async activateAll(nodeId = null, isLive = false) {
    this.pickerActive = true;
    this.isLiveMode = Boolean(isLive);
    this.activeNodeId = nodeId || null;

    const allTabs = await BrowserEnv.api.tabs.query({});
    let count = 0;
    for (const tab of allTabs) {
      if (!BrowserEnv.isRestrictedUrl(tab.url)) {
        await this.enableOnTab(tab.id, this.activeNodeId, this.isLiveMode);
        count++;
      }
    }

    if (count === 0) {
      await this.bridge.postPickerStatus({
        status: 'error',
        message: 'No web page open. Open any website in Chrome and try again.'
      });
      return { success: false, injectedCount: 0 };
    }

    await this.bridge.postPickerStatus({
      status: this.isLiveMode ? 'live' : 'active',
      tabUrl: 'All website tabs'
    });
    return { success: true, injectedCount: count };
  }

  async deactivateAll() {
    this.pickerActive = false;
    this.isLiveMode = false;
    this.activeNodeId = null;

    const allTabs = await BrowserEnv.api.tabs.query({});
    for (const tab of allTabs) {
      if (!BrowserEnv.isRestrictedUrl(tab.url)) {
        BrowserEnv.sendTabMessage(tab.id, { type: 'CANCEL_PICKER' }).catch(() => {});
      }
    }

    await this.bridge.postPickerStatus({ status: 'idle' });
    return { success: true };
  }

  async resolveTargetTabId(requestedTabId) {
    if (requestedTabId != null) return requestedTabId;
    const active = await BrowserEnv.getActiveTab();
    if (active && !BrowserEnv.isRestrictedUrl(active.url)) return active.id;
    const all = await BrowserEnv.api.tabs.query({});
    const candidate = all.find((t) => !BrowserEnv.isRestrictedUrl(t.url));
    return candidate?.id ?? null;
  }
}
