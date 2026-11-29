// src/background/service_worker.js — MV3 Service Worker entry point

import { BrowserEnv } from '../shared/browser_env.js';
import { ServerBridge } from './sse_bridge.js';
import { CDPManager } from './cdp_manager.js';
import { SessionStore } from './session_store.js';
import { TabManager } from './tab_manager.js';
import { CommandRouter } from './command_router.js';

const bridge = new ServerBridge();
const sessionStore = new SessionStore();
const cdpManager = new CDPManager();
const tabManager = new TabManager(bridge, sessionStore);
const router = new CommandRouter({ bridge, tabManager, cdpManager, sessionStore });

// Context menu shortcut to inspect any element or open side panel
BrowserEnv.api.runtime.onInstalled?.addListener(() => {
  try {
    BrowserEnv.api.contextMenus?.create({
      id: 'hf-inspect-element',
      title: 'Hyperflow: Inspect & Pick Element',
      contexts: ['all']
    });
  } catch (_) {}
});

BrowserEnv.api.contextMenus?.onClicked?.addListener((info, tab) => {
  if (info.menuItemId === 'hf-inspect-element' && tab?.id != null) {
    tabManager.pickerActive = true;
    tabManager.isLiveMode = false;
    tabManager.enableOnTab(tab.id, null, false);
  }
});

// Connection status -> toolbar badge + persisted state (always-connected indicator)
bridge.onConnectionStatus((connected) => {
  try {
    BrowserEnv.api.action.setBadgeText({ text: connected ? 'ON' : 'OFF' });
    BrowserEnv.api.action.setBadgeBackgroundColor({ color: connected ? '#16a34a' : '#dc2626' });
  } catch (_) {}
  BrowserEnv.storageSet({ hf_sse_connected: connected }).catch(() => {});
});

// Keep service worker SSE connection alive
BrowserEnv.api.alarms.create('keepAlive', { periodInMinutes: 0.5 });
BrowserEnv.api.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'keepAlive') {
    if (!bridge.sseConnected) bridge.connectSSE();
    try {
      BrowserEnv.api.action.setBadgeText({ text: bridge.sseConnected ? 'ON' : 'OFF' });
      BrowserEnv.api.action.setBadgeBackgroundColor({ color: bridge.sseConnected ? '#16a34a' : '#dc2626' });
    } catch (_) {}
  }
});

BrowserEnv.api.runtime.onStartup?.addListener(() => bridge.connectSSE());
BrowserEnv.api.runtime.onInstalled?.addListener(() => bridge.connectSSE());

bridge.connectSSE();
globalThis.__HF_BG = { bridge, sessionStore, cdpManager, tabManager, router };
console.log('[Hyperflow BG v6.0] Service worker initialized (CDP + Multi-Tab Observer + SSE Bridge).');
