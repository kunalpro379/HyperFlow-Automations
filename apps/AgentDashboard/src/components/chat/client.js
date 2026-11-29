// ── Hyperflow chat kit: shared API client for Harness (:5050), Node bridge (:3000) and Core (:8000) ──

export const HARNESS_BASE = 'http://localhost:5050';
export const API_BASE = 'http://localhost:3000';

const jpost = (url, body, timeoutMs = 45000) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(body || {}),
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });

export const getJSON = (url) => fetch(url).then(r => r.json());

// ── Harness chat (SSE capable) ────────────────────────────────────────────────
export const CHAT_URL = `${HARNESS_BASE}/harness/chat`;
export const CHAT_FALLBACK = `${HARNESS_BASE}/api/harness/chat`;
export const STREAM_URL = `${HARNESS_BASE}/harness/stream`;
export const APPROVAL_URL = `${HARNESS_BASE}/harness/approval`;
export const STATUS_URL = `${HARNESS_BASE}/harness/status`;

export async function postHarnessChat(payload) {
  // /harness/chat returns SSE only when Accept includes text/event-stream —
  // that is what surfaces thinking blocks, actions and HITL events live.
  const doFetch = (url) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream, application/json' },
    body: JSON.stringify(payload || {}),
  });
  try {
    return await doFetch(CHAT_URL);
  } catch {
    try {
      return await doFetch(CHAT_FALLBACK);
    } catch {
      // Last resort: plain JSON via the Node bridge proxy
      const r = await jpost(`${API_BASE}/api/harness/chat`, payload, 0);
      return r;
    }
  }
}

/** Parse an SSE Response body and invoke onEvent(parsedJson) per `data:` frame. */
export async function readSSEStream(res, onEvent) {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const js = t.slice(5).trim();
      if (!js || js === '[DONE]') continue;
      try { onEvent(JSON.parse(js)); } catch { /* ignore malformed frame */ }
    }
  }
}

export async function submitHitlDecision({ actionId, decision, alwaysAllow = false, answer }) {
  try {
    await jpost(APPROVAL_URL, {
      actionId: actionId || 'action_1',
      decision: Boolean(decision),
      alwaysAllow: Boolean(alwaysAllow),
      answer: answer || '',
    }, 10000);
    return true;
  } catch {
    return false;
  }
}

export async function harnessStatus() {
  try {
    const r = await fetch(STATUS_URL, { method: 'GET' });
    return r.ok;
  } catch {
    return false;
  }
}

// ── Harness browser toolkit (:5050) ──────────────────────────────────────────
export const browserResolveSelector = (payload) =>
  jpost(`${HARNESS_BASE}/harness/browser/resolve-selector`, payload, 60000);
export const browserHealStep = (payload) =>
  jpost(`${HARNESS_BASE}/harness/browser/heal`, payload, 60000);
export const browserExploreStep = (payload) =>
  jpost(`${HARNESS_BASE}/harness/browser/explore-step`, payload, 60000);

// ── Core engine browser APIs via Node bridge (:3000) ─────────────────────────
export const browserSnapshot = (payload = {}) =>
  jpost(`${API_BASE}/api/browser/snapshot`, { maxElements: 25, ...payload }, 20000);
export const browserAgentRun = (payload) =>
  jpost(`${API_BASE}/api/browser/agent-run`, payload, 300000);
export const queryToSelector = (payload) =>
  jpost(`${API_BASE}/api/browser/query-to-selector`, payload, 60000);
export const selectorOptimize = (payload) =>
  jpost(`${API_BASE}/api/browser/selector/optimize`, payload, 15000);
export const selectorInspect = (payload) =>
  jpost(`${API_BASE}/api/browser/selector/inspect`, payload, 20000);
export const trialOptimize = (payload) =>
  jpost(`${API_BASE}/api/browser/automation/trial-optimize`, payload, 40000);
export const automationOptimize = (payload) =>
  jpost(`${API_BASE}/api/browser/automation/optimize`, payload, 20000);
export const automationStatus = (jobId) =>
  getJSON(`${API_BASE}/api/browser/automation/status/${encodeURIComponent(jobId)}`);
export const browserCompile = (payload) =>
  jpost(`${API_BASE}/api/browser/compile`, payload, 20000);
export const browserCodegen = (payload) =>
  jpost(`${API_BASE}/api/browser/codegen`, payload, 20000);
export const sessionScript = (sessionId) =>
  getJSON(`${API_BASE}/api/browser/session/${encodeURIComponent(sessionId)}/script`);

// ── Element picker (:3000) ────────────────────────────────────────────────────
export const activatePicker = (nodeId) =>
  jpost(`${API_BASE}/api/activate-picker`, { nodeId }, 10000);
export const deactivatePicker = () =>
  jpost(`${API_BASE}/api/deactivate-picker`, {}, 10000);
export const activateDesktopPicker = (nodeId) =>
  jpost(`${API_BASE}/api/activate-desktop-picker`, { nodeId }, 10000);
export const activateLiveRecord = () =>
  jpost(`${API_BASE}/api/activate-live-record`, {}, 10000);
