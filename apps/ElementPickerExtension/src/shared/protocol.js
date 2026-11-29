// src/shared/protocol.js — Canonical message types, endpoints, and envelopes

export const ENDPOINTS = {
  NODE_BRIDGE: 'http://localhost:3000',
  PYTHON_ENGINE: 'http://localhost:8000',
  HARNESS_AGENT: 'http://localhost:5050'
};

export const EXTENSION_MODES = {
  IDLE: 'idle',
  INSPECT: 'inspect',
  RECORD: 'record',
  OBSERVE: 'observe',
  REPLAY: 'replay'
};

export const MSG = {
  // Lifecycle & bridge
  PING: 'PING',
  CONTENT_READY: 'CONTENT_READY',
  GET_STATUS: 'GET_STATUS',

  // Picker & Inspector
  ACTIVATE_PICKER: 'ACTIVATE_PICKER',
  ACTIVATE_LIVE_RECORD: 'ACTIVATE_LIVE_RECORD',
  CANCEL_PICKER: 'CANCEL_PICKER',
  ELEMENT_PICKED: 'ELEMENT_PICKED',
  PICKER_CANCELLED: 'PICKER_CANCELLED',

  // Smart Intent Recording
  LIVE_RECORD_NODE: 'LIVE_RECORD_NODE',
  GET_RECORDED_SESSION: 'GET_RECORDED_SESSION',
  CLEAR_RECORDED_SESSION: 'CLEAR_RECORDED_SESSION',

  // Context-Reduced Observation (E1..En Registry)
  GET_FILTERED_SNAPSHOT: 'GET_FILTERED_SNAPSHOT',
  EXPAND_CONTEXT: 'EXPAND_CONTEXT',
  GET_FULL_PAGE_ANALYSIS: 'GET_FULL_PAGE_ANALYSIS',
  GET_AI_CONTEXT: 'GET_AI_CONTEXT',
  GET_PAGE_METRICS: 'GET_PAGE_METRICS',

  // Validation & Execution
  TEST_SELECTOR: 'TEST_SELECTOR',
  INSPECT_SELECTOR_TREE: 'INSPECT_SELECTOR_TREE',
  VALIDATE_CANDIDATES: 'VALIDATE_CANDIDATES',
  EXECUTE_ACTION: 'EXECUTE_ACTION',
  RESOLVE_SIMILARITY: 'RESOLVE_SIMILARITY',

  // CDP / DevTools Commands
  CDP_ATTACH: 'CDP_ATTACH',
  CDP_DETACH: 'CDP_DETACH',
  CDP_COMMAND: 'CDP_COMMAND',
  CDP_AX_TREE: 'CDP_AX_TREE',
  CDP_DOM_SNAPSHOT: 'CDP_DOM_SNAPSHOT',
  CDP_SCREENSHOT: 'CDP_SCREENSHOT',
  CDP_TRUSTED_CLICK: 'CDP_TRUSTED_CLICK',
  CDP_TRUSTED_TYPE: 'CDP_TRUSTED_TYPE',
  CDP_NETWORK_STATUS: 'CDP_NETWORK_STATUS',
  CDP_CONSOLE_ERRORS: 'CDP_CONSOLE_ERRORS',

  // Server Command Relay
  BROWSER_COMMAND: 'browser_command',
  BROWSER_COMMAND_RESULT: 'browser_command_result'
};

export function createEnvelope(type, payload = {}, meta = {}) {
  return {
    message_id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    request_id: meta.requestId || null,
    session_id: meta.sessionId || 'default',
    tab_id: meta.tabId ?? null,
    type,
    timestamp: new Date().toISOString(),
    payload
  };
}
