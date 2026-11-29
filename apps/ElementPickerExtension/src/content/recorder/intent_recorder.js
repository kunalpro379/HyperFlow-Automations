// src/content/recorder/intent_recorder.js — Intent-level user action recorder with coalescing & privacy masking

(function (HF) {
  if (HF.IntentRecorder) return;

  const SENSITIVE_PATTERN = /(password|passwd|pwd|secret|token|otp|cvv|cvc|ssn|pin)/i;

  class IntentRecorder {
    constructor(overlayUI, onEmitStep) {
      this.overlay = overlayUI;
      this.onEmitStep = onEmitStep;
      this.active = false;
      this._pendingFills = new Map(); // Element -> { timer, beforeObs, initialValue }
      this._spaObserver = new HF.SPAObserver((nav) => {
        this._flushAllPending();
        this.onEmitStep({
          type: 'LIVE_RECORD_NODE',
          nodeType: 'browser_navigate',
          url: nav.url,
          fromUrl: nav.fromUrl,
          label: `Navigate to ${nav.url}`,
          source: nav.source,
          observation: HF.SPAObserver.captureObservation()
        });
      });

      this._onInput = this._handleInput.bind(this);
      this._onChange = this._handleChange.bind(this);
      this._onClick = this._handleClick.bind(this);
      this._onSubmit = this._handleSubmit.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onPaste = this._handlePaste.bind(this);
      this._onBlur = this._handleBlur.bind(this);
    }

    start() {
      if (this.active) return;
      this.active = true;
      document.addEventListener('input', this._onInput, true);
      document.addEventListener('change', this._onChange, true);
      document.addEventListener('click', this._onClick, true);
      document.addEventListener('submit', this._onSubmit, true);
      document.addEventListener('keydown', this._onKeyDown, true);
      document.addEventListener('paste', this._onPaste, true);
      document.addEventListener('blur', this._onBlur, true);
      this._spaObserver.start();
    }

    stop() {
      if (!this.active) return;
      this._flushAllPending();
      this.active = false;
      document.removeEventListener('input', this._onInput, true);
      document.removeEventListener('change', this._onChange, true);
      document.removeEventListener('click', this._onClick, true);
      document.removeEventListener('submit', this._onSubmit, true);
      document.removeEventListener('keydown', this._onKeyDown, true);
      document.removeEventListener('paste', this._onPaste, true);
      document.removeEventListener('blur', this._onBlur, true);
      this._spaObserver.stop();
    }

    _isSensitive(el, meta) {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'password') return true;
      const auto = (el.getAttribute('autocomplete') || '').toLowerCase();
      if (auto.includes('password') || auto.includes('cc-') || auto.includes('one-time-code')) return true;
      const hint = `${el.name || ''} ${el.id || ''} ${meta?.label || ''} ${meta?.placeholder || ''}`;
      return SENSITIVE_PATTERN.test(hint);
    }

    _safeValue(el, rawValue, meta) {
      if (this._isSensitive(el, meta)) {
        const key = (el.name || meta?.label || 'secret').toLowerCase().replace(/[^a-z0-9]+/g, '_');
        return { value: `{{secret:${key}}}`, isSensitive: true };
      }
      return { value: rawValue, isSensitive: false };
    }

    _handleInput(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;
      const tag = el.tagName.toLowerCase();
      if (!['input', 'textarea'].includes(tag) && !el.isContentEditable) return;
      if (['checkbox', 'radio', 'file', 'submit', 'button'].includes(el.type)) return;

      let entry = this._pendingFills.get(el);
      if (!entry) {
        entry = {
          beforeObs: HF.SPAObserver.captureObservation(),
          timer: null
        };
        this._pendingFills.set(el, entry);
      }
      clearTimeout(entry.timer);
      entry.timer = setTimeout(() => this._flushFill(el), 650);
    }

    _handleBlur(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (el && this._pendingFills.has(el)) {
        this._flushFill(el);
      }
    }

    _flushFill(el) {
      const entry = this._pendingFills.get(el);
      if (!entry) return;
      clearTimeout(entry.timer);
      this._pendingFills.delete(el);

      if (!el.isConnected) return;
      const meta = HF.FingerprintExtractor.extract(el);
      const rawVal = el.isContentEditable ? (el.innerText || '') : (el.value || '');
      const { value, isSensitive } = this._safeValue(el, rawVal, meta);

      this.overlay.showToast(`Recorded: Fill ${meta.label}`);
      this.onEmitStep({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_fill',
        selector: meta.selector,
        label: meta.label,
        value,
        isSensitive,
        candidates: meta.candidates,
        fingerprint: meta,
        before: entry.beforeObs,
        after: HF.SPAObserver.captureObservation(),
        isTrusted: true
      });
    }

    _flushAllPending() {
      for (const el of Array.from(this._pendingFills.keys())) {
        this._flushFill(el);
      }
    }

    _handleChange(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;
      const tag = el.tagName.toLowerCase();

      if (el.type === 'checkbox' || el.type === 'radio') {
        this._flushAllPending();
        const meta = HF.FingerprintExtractor.extract(el);
        const action = el.checked ? 'check' : 'uncheck';
        this.overlay.showToast(`Recorded: ${action} ${meta.label}`);
        this.onEmitStep({
          type: 'LIVE_RECORD_NODE',
          nodeType: 'browser_check',
          selector: meta.selector,
          label: meta.label,
          action,
          checked: Boolean(el.checked),
          candidates: meta.candidates,
          fingerprint: meta,
          observation: HF.SPAObserver.captureObservation(),
          isTrusted: Boolean(e.isTrusted)
        });
      } else if (tag === 'select') {
        this._flushAllPending();
        const meta = HF.FingerprintExtractor.extract(el);
        const selectedText = el.options?.[el.selectedIndex]?.text || el.value;
        this.overlay.showToast(`Recorded: Select "${selectedText}"`);
        this.onEmitStep({
          type: 'LIVE_RECORD_NODE',
          nodeType: 'browser_dropdown',
          selector: meta.selector,
          label: meta.label,
          value: el.value,
          optionText: selectedText,
          candidates: meta.candidates,
          fingerprint: meta,
          observation: HF.SPAObserver.captureObservation(),
          isTrusted: Boolean(e.isTrusted)
        });
      }
    }

    _handleClick(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;

      // Avoid duplicate click noise on text inputs before typing
      const tag = el.tagName.toLowerCase();
      if (['input', 'textarea'].includes(tag) && !['submit', 'button', 'checkbox', 'radio', 'reset'].includes(el.type)) {
        return;
      }
      if (tag === 'select' || el.type === 'checkbox' || el.type === 'radio') return;

      this._flushAllPending();
      const beforeObs = HF.SPAObserver.captureObservation();
      const meta = HF.FingerprintExtractor.extract(el);

      this.overlay.showToast(`Recorded: Click ${meta.label}`);
      this.onEmitStep({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_click',
        selector: meta.selector,
        label: meta.label,
        tagName: meta.tagName,
        candidates: meta.candidates,
        fingerprint: meta,
        before: beforeObs,
        isTrusted: Boolean(e.isTrusted)
      });
    }

    _handleSubmit(e) {
      const form = HF.DOMUtils.getDeepTarget(e);
      if (!form || HF.DOMUtils.isInternalOverlay(form)) return;
      this._flushAllPending();
      const meta = HF.FingerprintExtractor.extract(form);
      this.overlay.showToast('Recorded: Form Submit');
      this.onEmitStep({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'form_submit',
        selector: meta.selector,
        label: `Submit form ${meta.id ? '#' + meta.id : ''}`.trim(),
        fingerprint: meta,
        observation: HF.SPAObserver.captureObservation()
      });
    }

    _handleKeyDown(e) {
      if (e.key === 'Enter' || e.key === 'Tab') {
        const el = HF.DOMUtils.getDeepTarget(e);
        if (el && this._pendingFills.has(el)) this._flushFill(el);
        if (e.key === 'Enter' && el) {
          const meta = HF.FingerprintExtractor.extract(el);
          this.overlay.showToast('Recorded: Press Enter');
          this.onEmitStep({
            type: 'LIVE_RECORD_NODE',
            nodeType: 'browser_press',
            selector: meta.selector,
            label: `Press Enter on ${meta.label}`,
            key: 'Enter',
            fingerprint: meta,
            observation: HF.SPAObserver.captureObservation()
          });
        }
      } else if ((e.ctrlKey || e.altKey || e.metaKey) && !['Control', 'Alt', 'Meta', 'Shift'].includes(e.key)) {
        const combo = [
          e.ctrlKey ? 'Control' : '',
          e.altKey ? 'Alt' : '',
          e.metaKey ? 'Meta' : '',
          e.key
        ].filter(Boolean).join('+');
        this.overlay.showToast(`Recorded: ${combo}`);
        this.onEmitStep({
          type: 'LIVE_RECORD_NODE',
          nodeType: 'browser_key_combination',
          key: combo,
          label: `Shortcut ${combo}`,
          observation: HF.SPAObserver.captureObservation()
        });
      }
    }

    _handlePaste(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;
      const meta = HF.FingerprintExtractor.extract(el);
      if (this._isSensitive(el, meta)) return;
      const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
      if (!text) return;
      this.onEmitStep({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_paste',
        selector: meta.selector,
        label: meta.label,
        pastedText: text.slice(0, 200),
        fingerprint: meta
      });
    }
  }

  HF.IntentRecorder = IntentRecorder;
})(globalThis.__HF);
