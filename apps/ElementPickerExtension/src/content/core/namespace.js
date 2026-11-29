// src/content/core/namespace.js — Shared content-script namespace & lightweight EventBus

(function () {
  if (globalThis.__HF && globalThis.__HF.__initialized) return;

  class EventBus {
    constructor() {
      this._listeners = new Map();
    }

    on(event, handler) {
      if (!this._listeners.has(event)) this._listeners.set(event, new Set());
      this._listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    off(event, handler) {
      this._listeners.get(event)?.delete(handler);
    }

    emit(event, detail) {
      const set = this._listeners.get(event);
      if (!set) return;
      for (const fn of set) {
        try {
          fn(detail);
        } catch (err) {
          console.warn('[HF EventBus]', event, err);
        }
      }
    }
  }

  globalThis.__HF = {
    __initialized: false,
    version: '6.0.0',
    bus: new EventBus(),
    isTopFrame: (() => {
      try {
        return window.self === window.top;
      } catch (_) {
        return false;
      }
    })(),
    sendToBackground(message) {
      return new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage(message, (res) => {
            if (chrome.runtime.lastError) {
              resolve({ success: false, error: chrome.runtime.lastError.message });
              return;
            }
            resolve(res ?? { success: true });
          });
        } catch (err) {
          resolve({ success: false, error: err?.message || 'sendMessage failed' });
        }
      });
    }
  };
})();
