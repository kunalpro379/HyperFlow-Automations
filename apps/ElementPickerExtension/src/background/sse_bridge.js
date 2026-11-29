// src/background/sse_bridge.js — Persistent SSE stream & HTTP bridge to Node (:3000) & Python (:8000)

import { ENDPOINTS, createEnvelope, MSG } from '../shared/protocol.js';

export class ServerBridge {
  constructor() {
    this.sseConnected = false;
    this._connecting = false;
    this._onEvent = null;
    this._onStatus = null;
    this._retryCount = 0;
  }

  onServerEvent(handler) {
    this._onEvent = handler;
  }

  onConnectionStatus(handler) {
    this._onStatus = handler;
  }

  _setConnected(value) {
    if (this.sseConnected === value) return;
    this.sseConnected = value;
    if (value) this._retryCount = 0;
    try { this._onStatus?.(value); } catch (_) {}
  }

  _scheduleReconnect() {
    this._retryCount = Math.min(this._retryCount + 1, 6);
    const delay = Math.min(2000 * Math.pow(2, this._retryCount - 1), 30000);
    setTimeout(() => this.connectSSE(), delay);
  }

  connectSSE() {
    if (this.sseConnected || this._connecting) return;
    this._connecting = true;
    let buffer = '';

    fetch(`${ENDPOINTS.NODE_BRIDGE}/api/stream`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        this._setConnected(true);
        this._connecting = false;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        const read = () => {
          reader.read().then(({ done, value }) => {
            if (done) {
              this._setConnected(false);
              this._scheduleReconnect();
              return;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';

            let eventType = '';
            let eventData = '';
            for (const rawLine of lines) {
              const line = rawLine.replace(/\r$/, '');
              if (line.startsWith('event:')) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                eventData += (eventData ? '\n' : '') + line.slice(5).trim();
              } else if (line === '' && (eventType || eventData)) {
                this._dispatchEvent(eventType || 'message', eventData);
                eventType = '';
                eventData = '';
              }
            }
            read();
          }).catch(() => {
            this._setConnected(false);
            this._scheduleReconnect();
          });
        };
        read();
      })
      .catch(() => {
        this._setConnected(false);
        this._connecting = false;
        this._scheduleReconnect();
      });
  }

  _dispatchEvent(type, rawData) {
    let data = {};
    try {
      data = rawData ? JSON.parse(rawData) : {};
    } catch (_) {}
    if (typeof this._onEvent === 'function') {
      this._onEvent(type, data);
    }
  }

  async postJson(path, body, baseUrl = ENDPOINTS.NODE_BRIDGE) {
    try {
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) return { success: false, status: res.status };
      return await res.json().catch(() => ({ success: true }));
    } catch (err) {
      return { success: false, error: err?.message || 'Fetch failed' };
    }
  }

  async postPickerStatus(statusPayload) {
    return this.postJson('/api/picker-status', statusPayload);
  }

  async optimizeWithPython(elementMeta) {
    const res = await this.postJson('/browser/selector/optimize', elementMeta, ENDPOINTS.PYTHON_ENGINE);
    return res?.success ? res : null;
  }

  async postCommandResult(requestId, result) {
    return this.postJson('/api/browser/command-result', createEnvelope(MSG.BROWSER_COMMAND_RESULT, result, { requestId }));
  }
}
