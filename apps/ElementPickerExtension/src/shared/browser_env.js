// src/shared/browser_env.js — Cross-browser WebExtension MV3 capability & API adapter

export class BrowserEnv {
  static get api() {
    return globalThis.browser ?? globalThis.chrome;
  }

  static get supportsDebugger() {
    return Boolean(this.api?.debugger && typeof this.api.debugger.attach === 'function');
  }

  static get supportsSidePanel() {
    return Boolean(this.api?.sidePanel && typeof this.api.sidePanel.open === 'function');
  }

  static isRestrictedUrl(url) {
    if (!url || typeof url !== 'string') return true;
    return (
      url.includes('localhost:3000') ||
      url.includes('127.0.0.1:3000') ||
      url.startsWith('chrome://') ||
      url.startsWith('chrome-extension://') ||
      url.startsWith('moz-extension://') ||
      url.startsWith('edge://') ||
      url.startsWith('about:') ||
      url.startsWith('devtools://')
    );
  }

  static async sendTabMessage(tabId, payload, frameId = null) {
    try {
      const options = frameId != null ? { frameId } : undefined;
      return await this.api.tabs.sendMessage(tabId, payload, options);
    } catch (err) {
      return { success: false, error: err?.message || 'Tab unreachable' };
    }
  }

  // Run `func` inside every frame of the tab; returns [{frameId, result}].
  static async execInAllFrames(tabId, func, args = []) {
    try {
      const results = await this.api.scripting.executeScript({
        target: { tabId, allFrames: true },
        func,
        args
      });
      return (results || []).map((r) => ({ frameId: r.frameId, result: r.result }));
    } catch (err) {
      return [{ frameId: 0, result: { success: false, error: err?.message || 'Frame exec failed' } }];
    }
  }

  static async getActiveTab() {
    const tabs = await this.api.tabs.query({ active: true, currentWindow: true });
    return tabs?.[0] || null;
  }

  static async storageGet(keys) {
    return new Promise((resolve) => {
      this.api.storage.local.get(keys, (res) => resolve(res || {}));
    });
  }

  static async storageSet(items) {
    return new Promise((resolve) => {
      this.api.storage.local.set(items, () => resolve(true));
    });
  }

  static async storageRemove(keys) {
    return new Promise((resolve) => {
      this.api.storage.local.remove(keys, () => resolve(true));
    });
  }
}
