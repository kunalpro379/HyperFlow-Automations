// src/content/runtime/dom_executor.js — Deterministic in-page action executor (DOM fallback & E_id execution)

(function (HF) {
  if (HF.DOMExecutor) return;

  class DOMExecutor {
    constructor(snapshotBuilder) {
      this.snapshotBuilder = snapshotBuilder;
    }

    _resolveTarget({ eid, selector, candidates }) {
      if (eid) {
        const byEid = this.snapshotBuilder.getElement(eid);
        if (byEid) return { element: byEid, usedSelector: `eid:${eid}` };
      }

      const tryList = [];
      if (selector) tryList.push(selector);
      if (Array.isArray(candidates)) {
        for (const c of candidates) {
          const s = typeof c === 'string' ? c : c?.selector;
          if (s && !tryList.includes(s)) tryList.push(s);
        }
      }

      for (const sel of tryList) {
        const matches = HF.SelectorGenerator.queryBySelector(sel);
        const visible = matches.filter((m) => HF.DOMUtils.isVisible(m));
        if (visible.length === 1) return { element: visible[0], usedSelector: sel };
        if (matches.length === 1) return { element: matches[0], usedSelector: sel };
      }
      return { element: null, usedSelector: null };
    }

    async execute(command = {}) {
      const { action, value, eid, selector, candidates, timeout = 5000 } = command;
      const before = HF.SPAObserver.captureObservation();

      if (action === 'navigate' && value) {
        let navUrl = String(value).trim();
        if (navUrl && !/^https?:\/\//i.test(navUrl) && !navUrl.startsWith('about:') && !navUrl.startsWith('chrome:')) {
          navUrl = `https://${navUrl}`;
        }
        window.location.href = navUrl;
        return { success: true, action, value: navUrl };
      }

      if (action === 'scroll') {
        window.scrollBy({ top: Number(command.y ?? 400), left: Number(command.x ?? 0), behavior: 'smooth' });
        return { success: true, action };
      }

      const { element, usedSelector } = this._resolveTarget({ eid, selector, candidates });
      if (!element) {
        return { success: false, error: 'Target element not found or ambiguous', selector, eid };
      }

      element.scrollIntoView({ behavior: 'instant', block: 'center' });
      const rect = element.getBoundingClientRect();

      switch (action) {
        case 'click': {
          element.focus?.();
          element.click();
          break;
        }
        case 'fill':
        case 'clear_fill': {
          element.focus?.();
          const proto = element.tagName === 'TEXTAREA'
            ? HTMLTextAreaElement.prototype
            : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
          if (setter) setter.call(element, String(value ?? ''));
          else element.value = String(value ?? '');
          element.dispatchEvent(new Event('input', { bubbles: true }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
          if (command.pressKey) {
            const k = String(command.pressKey);
            element.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true }));
            element.dispatchEvent(new KeyboardEvent('keypress', { key: k, code: k, bubbles: true }));
            element.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: k, bubbles: true }));
            if (k === 'Enter' && element.form) {
              element.form.requestSubmit ? element.form.requestSubmit() : element.form.submit();
            }
          }
          break;
        }
        case 'select': {
          element.focus?.();
          element.value = String(value ?? '');
          element.dispatchEvent(new Event('change', { bubbles: true }));
          break;
        }
        case 'check':
        case 'uncheck': {
          const desired = action === 'check';
          if (Boolean(element.checked) !== desired) element.click();
          break;
        }
        case 'hover': {
          element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
          element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
          break;
        }
        case 'extract_text': {
          return {
            success: true,
            action,
            usedSelector,
            text: (element.innerText || element.textContent || '').trim()
          };
        }
        case 'wait_visible': {
          const deadline = Date.now() + timeout;
          while (Date.now() < deadline) {
            if (HF.DOMUtils.isVisible(element)) {
              return { success: true, action, usedSelector };
            }
            await new Promise((r) => setTimeout(r, 150));
          }
          return { success: false, error: 'Timeout waiting for element visible', usedSelector };
        }
        default:
          return { success: false, error: `Unsupported DOM action: ${action}` };
      }

      return {
        success: true,
        action,
        usedSelector,
        rect: {
          x: Math.round(rect.left + rect.width / 2),
          y: Math.round(rect.top + rect.height / 2),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        },
        before,
        after: HF.SPAObserver.captureObservation()
      };
    }
  }

  HF.DOMExecutor = DOMExecutor;
})(globalThis.__HF);
