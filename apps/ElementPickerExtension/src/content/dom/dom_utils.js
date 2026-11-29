// src/content/dom/dom_utils.js — Shadow DOM piercing, iframe paths, visibility & stability heuristics

(function (HF) {
  if (HF.DOMUtils) return;

  const DYNAMIC_ID_PATTERNS = [
    /-\d+$/, /_\d+$/, /^\d+/, /\d{4,}/,
    /^_r_[0-9a-zA-Z_-]*_?$/i, /^«r[0-9a-z]+»$/i,
    /^id[-_]?\d+/i, /^ember\d+/i, /^input[-_]?\d+/i, /^btn[-_]?\d+/i,
    /^component[-_]?/i, /^guid[-_]?/i, /^chakra[-_]?/i, /^headlessui[-_]?/i,
    /^radix[-_]?/i, /^reach[-_]?/i, /^react-aria[-_]?/i, /^floating[-_]?/i,
    /^rc[-_]?[a-z0-9]*\d/i, /^mui[-_]?/i, /^css[-_]?/i, /^jsx[-_]?/i, /^ng[-_]?/i, /^v[-_]?\d+/i
  ];

  const UTILITY_CLASS_PATTERNS = [
    /^(flex|inline-flex|grid|inline-grid|block|inline-block|inline|hidden|contents|table)$/,
    /^(relative|absolute|fixed|sticky|static)$/,
    /^(items|justify|content|self|place)-(start|end|center|between|around|evenly|stretch|baseline)$/,
    /^(flex)-(row|col|wrap|nowrap|1|auto|initial|none|grow|shrink)/,
    /^(w|h|min-w|min-h|max-w|max-h|size)-/,
    /^(p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|space-[xy])-/,
    /^(bg|text|font|leading|tracking|border|rounded|shadow|opacity|z|overflow|cursor|select|pointer-events|transition|duration|ease|animate|top|right|bottom|left|inset)-/,
    /^(rounded|border|shadow|truncate|underline|uppercase|lowercase|capitalize|antialiased)$/,
    /^(d-flex|d-block|d-none|d-grid|col-|row-|container(-fluid)?|sr-only)$/
  ];

  class DOMUtils {
    static isInternalOverlay(el) {
      return Boolean(el && (el.id?.startsWith('__hf-ep') || el.closest?.('#__hf-ep-banner, #__hf-ep-toast')));
    }

    static isStableId(id) {
      if (!id || typeof id !== 'string') return false;
      const trimmed = id.trim();
      if (trimmed.length < 2 || trimmed.length > 60) return false;
      if (/:r[0-9a-z]+:/i.test(trimmed)) return false;
      if (/^_r_[0-9a-zA-Z_-]{1,12}_?$/i.test(trimmed)) return false;
      if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(trimmed)) return false;
      for (const pat of DYNAMIC_ID_PATTERNS) {
        if (pat.test(trimmed)) return false;
      }
      if (/^[a-f0-9]{8,}$/i.test(trimmed)) return false;
      // Short cryptic tokens starting with _ (e.g. _a1b2c_)
      if (/^_[a-z0-9]{1,8}_?$/i.test(trimmed)) return false;
      return true;
    }

    static isStableClass(cls) {
      if (!cls || typeof cls !== 'string') return false;
      const trimmed = cls.trim();
      if (trimmed.length < 2 || trimmed.length > 45) return false;
      if (/[\[\]\/\:\%!]/.test(trimmed)) return false;
      if (/^(css|sc|emotion|styled)-[a-z0-9]+/i.test(trimmed)) return false;
      if (/__[a-z0-9]{5,}/i.test(trimmed)) return false;
      if (/^[a-z0-9]{6,12}$/i.test(trimmed) && !/[-_]/.test(trimmed) && /\d/.test(trimmed)) return false;
      for (const pat of UTILITY_CLASS_PATTERNS) {
        if (pat.test(trimmed)) return false;
      }
      return true;
    }

    static getDeepTarget(event) {
      if (typeof event.composedPath === 'function') {
        const path = event.composedPath();
        for (const node of path) {
          if (node instanceof Element && !this.isInternalOverlay(node)) return node;
        }
      }
      return event.target instanceof Element ? event.target : null;
    }

    static queryAllDeep(selector, root = document) {
      const results = [];
      const visit = (node) => {
        try {
          if (node.querySelectorAll) {
            results.push(...node.querySelectorAll(selector));
          }
        } catch (_) {}
        const all = node.querySelectorAll ? node.querySelectorAll('*') : [];
        for (const el of all) {
          if (el.shadowRoot) visit(el.shadowRoot);
        }
      };
      visit(root);
      return results;
    }

    static isVisible(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest?.('[aria-hidden="true"]')) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') === 0) {
        return false;
      }
      return true;
    }

    static isInViewport(el) {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const vw = window.innerWidth || document.documentElement.clientWidth;
      return r.bottom >= 0 && r.right >= 0 && r.top <= vh && r.left <= vw;
    }

    static isInteractive(el) {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName.toLowerCase();
      const role = (el.getAttribute('role') || '').toLowerCase();
      if (['button', 'a', 'input', 'select', 'textarea', 'summary', 'option'].includes(tag)) {
        return tag !== 'input' || el.type !== 'hidden';
      }
      if (['button', 'link', 'textbox', 'combobox', 'listbox', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'row'].includes(role)) {
        return true;
      }
      if (el.isContentEditable || el.hasAttribute('onclick')) return true;
      const tabIdx = el.getAttribute('tabindex');
      return tabIdx !== null && parseInt(tabIdx, 10) >= 0;
    }

    static getLabelForInput(el) {
      const tag = el.tagName.toLowerCase();
      if (!['input', 'select', 'textarea'].includes(tag)) return null;
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl?.innerText?.trim()) return lbl.innerText.trim();
      }
      const parentLabel = el.closest('label');
      if (parentLabel) {
        const clone = parentLabel.cloneNode(true);
        clone.querySelectorAll('input, select, textarea').forEach((n) => n.remove());
        const txt = clone.innerText?.trim();
        if (txt) return txt;
      }
      const ariaBy = el.getAttribute('aria-labelledby');
      if (ariaBy) {
        const ref = document.getElementById(ariaBy);
        if (ref?.innerText?.trim()) return ref.innerText.trim();
      }
      const container = el.closest('.form-group, .form-field, .field, .input-group, tr, td, div, section');
      if (container) {
        const lbl = container.querySelector('label, .label, th, [class*="label"]');
        if (lbl && lbl !== el && lbl.innerText?.trim() && lbl.innerText.trim().length < 60) {
          return lbl.innerText.trim();
        }
      }
      return null;
    }

    static getShadowInfo(el) {
      const chain = [];
      let cur = el;
      while (cur) {
        const root = cur.getRootNode?.();
        if (root instanceof ShadowRoot && root.host) {
          const host = root.host;
          const hostSel = host.id && this.isStableId(host.id)
            ? `#${CSS.escape(host.id)}`
            : host.tagName.toLowerCase();
          chain.unshift(hostSel);
          cur = host;
          continue;
        }
        cur = cur.parentElement;
      }
      return { isInShadowDOM: chain.length > 0, shadowHosts: chain };
    }

    static getFrameInfo() {
      const isInFrame = !HF.isTopFrame;
      let frameId = '';
      let frameName = '';
      let frameSrc = isInFrame ? window.location.href : '';
      if (isInFrame) {
        try {
          const frames = window.parent.document.querySelectorAll('iframe, frame');
          for (const f of frames) {
            if (f.contentWindow === window) {
              frameId = f.id || '';
              frameName = f.getAttribute('name') || '';
              frameSrc = f.src || frameSrc;
              break;
            }
          }
        } catch (_) {}
      }
      return { isInFrame, frameId, frameName, frameSrc };
    }
  }

  HF.DOMUtils = DOMUtils;
})(globalThis.__HF);
