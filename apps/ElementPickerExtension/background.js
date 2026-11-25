// background.js — Service Worker v3 (Multi-tab all-site picker)
const SERVER = 'http://localhost:3000';
let pickerActive = false;
let activeNodeId = null;
let sseConnected = false;

const isLocalOrChrome = (url) =>
  !url ||
  url.includes('localhost:3000') ||
  url.includes('127.0.0.1:3000') ||
  url.startsWith('chrome://') ||
  url.startsWith('chrome-extension://') ||
  url.startsWith('about:');

// ── Connect to server SSE stream ──────────────────────────────────────────────
function connectSSE() {
  if (sseConnected) return;
  let buffer = '';

  fetch(`${SERVER}/api/stream`)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      sseConnected = true;
      console.log('[Picker BG] Connected to server SSE stream.');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      function read() {
        reader.read().then(({ done, value }) => {
          if (done) {
            console.log('[Picker BG] SSE stream closed. Reconnecting in 2s...');
            sseConnected = false;
            setTimeout(connectSSE, 2000);
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop();

          let eventType = '';
          let eventData = '';

          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              eventData = line.slice(5).trim();
            } else if (line === '' && eventType) {
              handleServerEvent(eventType, eventData);
              eventType = '';
              eventData = '';
            }
          }

          read();
        }).catch(err => {
          console.warn('[Picker BG] SSE read error:', err);
          sseConnected = false;
          setTimeout(connectSSE, 2000);
        });
      }

      read();
    })
    .catch(err => {
      sseConnected = false;
      console.warn('[Picker BG] SSE connect failed:', err.message, '— retrying in 3s');
      setTimeout(connectSSE, 3000);
    });
}

// ── Handle events from server ─────────────────────────────────────────────────
function handleServerEvent(type, rawData) {
  if (type === 'activate_picker') {
    let data = {};
    try { data = JSON.parse(rawData); } catch (_) {}
    activatePicker(data.nodeId || null, false);
  }

  if (type === 'activate_live_record') {
    activatePicker(null, true);
  }

  if (type === 'deactivate_picker') {
    deactivatePicker();
  }
}

let isLiveMode = false;

// ── Activate picker on ALL site tabs ──────────────────────────────────────────
async function activatePicker(nodeId, isLive = false) {
  pickerActive = true;
  isLiveMode = !!isLive;
  activeNodeId = nodeId || null;

  console.log('[Picker BG] Activating picker on all website tabs... (Live:', isLive, ')');

  const allTabs = await chrome.tabs.query({});
  let injectedCount = 0;

  for (const tab of allTabs) {
    if (!isLocalOrChrome(tab.url)) {
      await enablePickerOnTab(tab.id, activeNodeId, isLiveMode);
      injectedCount++;
    }
  }

  if (injectedCount === 0) {
    console.warn('[Picker BG] No active website tabs open yet.');
    await fetch(`${SERVER}/api/picker-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'error',
        message: 'No web page open. Open any website in Chrome and click element!'
      })
    }).catch(() => {});
    return;
  }

  // Notify server that picker is active on all tabs
  await fetch(`${SERVER}/api/picker-status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: isLive ? 'live' : 'active', tabUrl: 'All website tabs' })
  }).catch(() => {});
}

async function enablePickerOnTab(tabId, nodeId, isLive = false) {
  try {
    // Inject content.js if not already present
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    }).catch(() => {});

    // Activate picker mode in content script
    await chrome.tabs.sendMessage(tabId, {
      type: isLive ? 'ACTIVATE_LIVE_RECORD' : 'ACTIVATE_PICKER',
      nodeId: nodeId || null
    }).catch(() => {});
  } catch (e) {
    console.warn(`[Picker BG] Failed to enable picker on tab ${tabId}:`, e);
  }
}

// ── Deactivate picker on ALL site tabs ────────────────────────────────────────
async function deactivatePicker() {
  pickerActive = false;
  isLiveMode = false;
  activeNodeId = null;

  console.log('[Picker BG] Deactivating picker on all tabs.');

  const allTabs = await chrome.tabs.query({});
  for (const tab of allTabs) {
    if (!isLocalOrChrome(tab.url)) {
      chrome.tabs.sendMessage(tab.id, { type: 'CANCEL_PICKER' }).catch(() => {});
    }
  }

  await fetch(`${SERVER}/api/picker-status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'idle' })
  }).catch(() => {});
}

// ── Auto-enable picker when user switches tabs or navigates while active ─────
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  if (!pickerActive) return;
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && !isLocalOrChrome(tab.url)) {
      await enablePickerOnTab(tab.id, activeNodeId, isLiveMode);
      if (isLiveMode && tab.url) {
        fetch(`${SERVER}/api/live-record`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nodeType: 'browser_navigate',
            url: tab.url,
            label: `Go to ${tab.url}`,
            desc: `Navigate to ${tab.url}`
          })
        }).catch(() => {});
      }
    }
  } catch (_) {}
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!pickerActive) return;
  if (changeInfo.status === 'complete' && tab && !isLocalOrChrome(tab.url)) {
    await enablePickerOnTab(tabId, activeNodeId, isLiveMode);
    if (isLiveMode && changeInfo.url) {
      fetch(`${SERVER}/api/live-record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeType: 'browser_navigate',
          url: changeInfo.url,
          label: `Go to ${changeInfo.url}`,
          desc: `Navigate to ${changeInfo.url}`
        })
      }).catch(() => {});
    }
  }
});

// ── Messages from content.js or Dashboard ────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CONTENT_READY') {
    if (pickerActive && sender.tab?.id) {
      enablePickerOnTab(sender.tab.id, activeNodeId, false);
    }
    return true;
  }

  if (message.type === 'LIVE_RECORD_NODE') {
    console.log('[Picker BG] Live record node on tab:', message);
    fetch(`${SERVER}/api/live-record`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message)
    }).catch(err => console.error('[Picker BG] Send failed:', err));
    return true;
  }

  if (message.type === 'ELEMENT_PICKED') {
    const { selector, label, tagName, nodeId, candidates, optimized, metadata, playwrightCode } = message;
    console.log('[Picker BG] Element picked on tab:', selector);

    // Save locally in extension storage for popup inspection
    chrome.storage.local.set({ last_picked_element: message });

    // Deactivate on all tabs after pick
    deactivatePicker();

    fetch(`${SERVER}/api/element-picker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selector,
        label,
        tagName,
        nodeId: nodeId || activeNodeId,
        candidates: candidates || [],
        optimized: optimized || null,
        metadata: metadata || null,
        playwrightCode: playwrightCode || null
      })
    })
      .then(() => console.log('[Picker BG] Enriched element data sent to server:', selector))
      .catch(err => console.error('[Picker BG] Send failed:', err));

    return true;
  }

  if (message.type === 'PICKER_CANCELLED') {
    deactivatePicker();
    return true;
  }
});

// ── Support direct messages from Dashboard web page ─────────────────────────
chrome.runtime.onMessageExternal?.addListener((request, sender, sendResponse) => {
  if (request.type === 'PING') {
    sendResponse({ status: 'connected', sseConnected, pickerActive });
    return true;
  }
  if (request.type === 'ACTIVATE_PICKER') {
    activatePicker(request.nodeId || null);
    sendResponse({ success: true });
    return true;
  }
  if (request.type === 'CANCEL_PICKER') {
    deactivatePicker();
    sendResponse({ success: true });
    return true;
  }
});

// ── Alarms to keep service worker active & SSE connection alive ────────────
chrome.alarms.create('keepAlive', { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'keepAlive' && !sseConnected) {
    console.log('[Picker BG] Re-establishing SSE stream connection...');
    connectSSE();
  }
});

// ── Start SSE connection on service worker boot ───────────────────────────────
connectSSE();
console.log('[Picker BG] Service worker started. Multi-tab element picker active.');

