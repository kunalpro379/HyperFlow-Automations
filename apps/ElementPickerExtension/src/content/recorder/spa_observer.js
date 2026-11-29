// src/content/recorder/spa_observer.js — Tracks SPA route transitions and page observation state

(function (HF) {
  if (HF.SPAObserver) return;

  class SPAObserver {
    constructor(onNavigate) {
      this.onNavigate = onNavigate;
      this.lastUrl = window.location.href;
      this._timer = null;
      this._onPopOrHash = () => this._checkUrlChange('history_event');
    }

    start() {
      this.lastUrl = window.location.href;
      window.addEventListener('popstate', this._onPopOrHash, true);
      window.addEventListener('hashchange', this._onPopOrHash, true);
      if (!this._timer) {
        this._timer = setInterval(() => this._checkUrlChange('spa_transition'), 450);
      }
    }

    stop() {
      window.removeEventListener('popstate', this._onPopOrHash, true);
      window.removeEventListener('hashchange', this._onPopOrHash, true);
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
    }

    _checkUrlChange(source) {
      const current = window.location.href;
      if (current !== this.lastUrl) {
        const fromUrl = this.lastUrl;
        this.lastUrl = current;
        if (typeof this.onNavigate === 'function') {
          this.onNavigate({
            fromUrl,
            url: current,
            title: document.title,
            source
          });
        }
      }
    }

    static captureObservation() {
      const modal = document.querySelector('[role="dialog"], dialog[open], .modal.show, [aria-modal="true"]');
      return {
        url: window.location.href,
        title: document.title,
        modalOpen: Boolean(modal && HF.DOMUtils.isVisible(modal)),
        timestamp: new Date().toISOString()
      };
    }
  }

  HF.SPAObserver = SPAObserver;
})(globalThis.__HF);
