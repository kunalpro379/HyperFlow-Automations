// src/content/ui/overlay_ui.js — Crisp Black & White Studio Inspector Overlay

(function (HF) {
  if (HF.OverlayUI) return;

  const STYLE_ID = '__hf-ep-style';

  class OverlayUI {
    constructor() {
      this.overlay = null;
      this.badge = null;
      this.banner = null;
      this._ensureStyles();
    }

    _ensureStyles() {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        #__hf-ep-overlay {
          position: fixed !important; pointer-events: none !important; z-index: 2147483647 !important;
          border: 2px solid #09090b !important; background: rgba(9, 9, 11, 0.08) !important;
          border-radius: 0px !important; box-sizing: border-box !important;
          box-shadow: 0 0 0 1px #ffffff !important;
          transition: top 0.04s, left 0.04s, width 0.04s, height 0.04s !important;
        }
        #__hf-ep-badge {
          position: absolute !important; top: -24px !important; left: -2px !important;
          background: #09090b !important; color: #ffffff !important;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
          font-size: 10.5px !important; font-weight: 600 !important; padding: 3px 8px !important;
          border-radius: 0px !important; border: 1px solid #ffffff !important;
          white-space: nowrap !important; box-shadow: 0 2px 8px rgba(0,0,0,0.22) !important;
        }
        #__hf-ep-banner {
          position: fixed !important; top: 14px !important; left: 50% !important;
          transform: translateX(-50%) !important; z-index: 2147483647 !important;
          background: #ffffff !important; color: #09090b !important;
          padding: 9px 18px !important; border-radius: 0px !important;
          border: 1px solid #09090b !important;
          font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
          font-size: 12px !important; font-weight: 600 !important;
          box-shadow: 0 6px 24px rgba(0,0,0,0.14) !important;
          display: flex !important; align-items: center !important; gap: 10px !important;
          pointer-events: none !important;
        }
        .hf-dot {
          width: 7px; height: 7px; background: #09090b; border-radius: 0px;
          animation: hf-pulse 0.9s infinite alternate;
        }
        .hf-dot.live { background: #09090b; outline: 2px solid #09090b; outline-offset: 2px; }
        @keyframes hf-pulse { from { opacity: 0.35; } to { opacity: 1; } }
        #__hf-ep-toast {
          position: fixed !important; bottom: 24px !important; right: 24px !important;
          z-index: 2147483647 !important; background: #ffffff !important; color: #09090b !important;
          padding: 10px 16px !important; border-radius: 0px !important;
          border: 1px solid #09090b !important;
          font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
          font-size: 12px !important; font-weight: 600 !important;
          box-shadow: 0 8px 24px rgba(0,0,0,0.14) !important;
          display: flex !important; align-items: center !important; gap: 8px !important;
          pointer-events: none !important;
        }
        .hf-highlight-tester {
          outline: 3px solid #10b981 !important;
          outline-offset: 2px !important;
          background: rgba(16, 185, 129, 0.14) !important;
          box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.25) !important;
        }
        #__hf-ep-fab {
          position: fixed !important; bottom: 18px !important; right: 18px !important;
          z-index: 2147483646 !important; pointer-events: auto !important;
          background: #09090b !important; color: #ffffff !important;
          border: 1px solid #ffffff !important; border-radius: 0px !important;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
          font-size: 11px !important; font-weight: 700 !important;
          letter-spacing: 0.08em !important; padding: 8px 14px !important;
          cursor: pointer !important; box-shadow: 0 4px 14px rgba(0,0,0,0.28) !important;
        }
        #__hf-ep-fab:hover { background: #27272a !important; }
        #__hf-ep-fab.active { background: #ffffff !important; color: #09090b !important; }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    mount(isLive = false) {
      this._ensureStyles();
      if (!this.overlay) {
        this.overlay = document.createElement('div');
        this.overlay.id = '__hf-ep-overlay';
        this.badge = document.createElement('div');
        this.badge.id = '__hf-ep-badge';
        this.overlay.appendChild(this.badge);
        document.body.appendChild(this.overlay);
      }

      if (HF.isTopFrame && !this.banner) {
        this.banner = document.createElement('div');
        this.banner.id = '__hf-ep-banner';
        this.banner.innerHTML = isLive
          ? '<span class="hf-dot live"></span><span>LIVE INTENT RECORDING</span><span style="color:#71717a;font-size:11px;font-weight:500;">ESC to finish</span>'
          : '<span class="hf-dot"></span><span>HYPERFLOW ELEMENT INSPECTOR</span><span style="color:#71717a;font-size:11px;font-weight:500;">ESC to cancel</span>';
        document.body.appendChild(this.banner);
      }
    }

    mountFab(onToggle) {
      if (!HF.isTopFrame || document.getElementById('__hf-ep-fab')) return;
      const fab = document.createElement('button');
      fab.id = '__hf-ep-fab';
      fab.type = 'button';
      fab.textContent = 'HF PICK';
      fab.title = 'Hyperflow element picker — click to toggle';
      fab.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle?.();
      });
      document.body.appendChild(fab);
    }

    setFabActive(active) {
      document.getElementById('__hf-ep-fab')?.classList.toggle('active', Boolean(active));
    }

    unmount() {
      this.overlay?.remove();
      this.overlay = null;
      this.badge = null;
      this.banner?.remove();
      this.banner = null;
      this.clearTesterHighlights();
    }

    highlightHover(el, summaryText) {
      if (!this.overlay || !el) return;
      const r = el.getBoundingClientRect();
      this.overlay.style.top = `${r.top}px`;
      this.overlay.style.left = `${r.left}px`;
      this.overlay.style.width = `${r.width}px`;
      this.overlay.style.height = `${r.height}px`;
      this.overlay.style.display = 'block';
      if (this.badge) {
        this.badge.textContent = summaryText || `<${el.tagName.toLowerCase()}> (${Math.round(r.width)}x${Math.round(r.height)})`;
      }
    }

    showToast(msg) {
      if (!HF.isTopFrame) return;
      document.getElementById('__hf-ep-toast')?.remove();
      const t = document.createElement('div');
      t.id = '__hf-ep-toast';
      t.innerHTML = `<span style="display:inline-block;width:6px;height:6px;background:#09090b;"></span><span></span>`;
      t.querySelector('span:last-child').textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 2600);
    }

    clearTesterHighlights() {
      document.querySelectorAll('.hf-highlight-tester').forEach((n) => n.classList.remove('hf-highlight-tester'));
    }

    highlightMatches(elements, label = '') {
      this._ensureStyles();
      this.clearTesterHighlights();
      elements.forEach((el) => el.classList.add('hf-highlight-tester'));
      if (elements[0]) {
        elements[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        this.showToast(label || `Highlighted ${elements.length} match${elements.length === 1 ? '' : 'es'}`);
      } else {
        this.showToast('No matching element visible on page');
      }
      setTimeout(() => this.clearTesterHighlights(), 4500);
    }
  }

  HF.OverlayUI = OverlayUI;
})(globalThis.__HF);
