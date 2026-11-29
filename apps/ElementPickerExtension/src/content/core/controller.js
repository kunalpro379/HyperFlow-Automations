// src/content/core/controller.js — Main content-script orchestrator across Inspect, Record, Observe & Execute modes

(function (HF) {
  if (HF.__initialized) return;
  HF.__initialized = true;

  class ContentController {
    constructor() {
      this.mode = 'idle'; // idle | inspect | record
      this.nodeId = null;
      this.lastPicked = null;

      this.overlay = new HF.OverlayUI();
      this.snapshotBuilder = new HF.SnapshotBuilder();
      this.executor = new HF.DOMExecutor(this.snapshotBuilder);
      this.recorder = new HF.IntentRecorder(this.overlay, (step) => HF.sendToBackground(step));

      this._onMouseMove = this._handleMouseMove.bind(this);
      this._onClick = this._handleClick.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);

      this.overlay.mountFab(() => this.toggleInspect());
      this._bindMessages();
      HF.sendToBackground({ type: 'CONTENT_READY', url: window.location.href });
    }

    toggleInspect() {
      HF.sendToBackground({ type: 'HF_TOGGLE_PICKER' });
    }

    activateInspect(nodeId = null) {
      this.deactivate();
      this.mode = 'inspect';
      this.nodeId = nodeId;
      this.overlay.mount(false);
      this.overlay.setFabActive(true);
      document.body.style.cursor = 'crosshair';
      document.addEventListener('mousemove', this._onMouseMove, true);
      document.addEventListener('click', this._onClick, true);
      document.addEventListener('keydown', this._onKeyDown, true);
    }

    activateRecord() {
      this.deactivate();
      this.mode = 'record';
      this.overlay.mount(true);
      document.addEventListener('mousemove', this._onMouseMove, true);
      document.addEventListener('keydown', this._onKeyDown, true);
      this.recorder.start();
    }

    deactivate() {
      this.overlay.setFabActive(false);
      if (this.mode === 'idle') return;
      this.mode = 'idle';
      this.nodeId = null;
      this.recorder.stop();
      this.overlay.unmount();
      document.removeEventListener('mousemove', this._onMouseMove, true);
      document.removeEventListener('click', this._onClick, true);
      document.removeEventListener('keydown', this._onKeyDown, true);
      document.body.style.cursor = '';
    }

    _handleMouseMove(e) {
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;
      const tag = el.tagName.toLowerCase();
      const idPart = el.id && HF.DOMUtils.isStableId(el.id) ? `#${el.id}` : '';
      const tid = el.getAttribute('data-testid') ? ` [data-testid="${el.getAttribute('data-testid')}"]` : '';
      const r = el.getBoundingClientRect();
      this.overlay.highlightHover(el, `<${tag}>${idPart}${tid} (${Math.round(r.width)}x${Math.round(r.height)})`);
    }

    _handleClick(e) {
      if (this.mode !== 'inspect') return;
      const el = HF.DOMUtils.getDeepTarget(e);
      if (!el || HF.DOMUtils.isInternalOverlay(el)) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      const meta = HF.FingerprintExtractor.extract(el);
      this.lastPicked = meta;
      const capturedNodeId = this.nodeId;
      this.deactivate();
      this.overlay.showToast(`Captured: ${meta.selector} (Score: ${meta.optimized.score})`);

      HF.sendToBackground({
        type: 'ELEMENT_PICKED',
        selector: meta.selector,
        label: meta.label,
        tagName: meta.tagName,
        nodeId: capturedNodeId,
        candidates: meta.candidates,
        optimized: meta.optimized,
        metadata: meta,
        fingerprint: meta,
        playwrightCode: meta.playwrightCode
      });
    }

    _handleKeyDown(e) {
      if (e.key === 'Escape' && this.mode !== 'idle') {
        const wasRecord = this.mode === 'record';
        this.deactivate();
        this.overlay.showToast(wasRecord ? 'Live Recording Stopped' : 'Inspector Cancelled');
        HF.sendToBackground({ type: 'PICKER_CANCELLED' });
      }
    }

    _bindMessages() {
      chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        switch (msg.type) {
          case 'ACTIVATE_PICKER':
            this.activateInspect(msg.nodeId || null);
            sendResponse({ success: true, mode: 'inspect' });
            return true;

          case 'ACTIVATE_LIVE_RECORD':
            this.activateRecord();
            sendResponse({ success: true, mode: 'record' });
            return true;

          case 'CANCEL_PICKER':
            this.deactivate();
            sendResponse({ success: true, mode: 'idle' });
            return true;

          case 'TEST_SELECTOR':
            sendResponse(HF.ActionValidator.testSelector(msg.selector, this.overlay));
            return true;

          case 'INSPECT_SELECTOR_TREE': {
            const sel = (msg.selector || '').trim();
            let el = sel ? (HF.SelectorGenerator.queryBySelector(sel)[0] || null) : null;
            if (!el && msg.eid) {
              el = this.snapshotBuilder.getElement(msg.eid);
            }
            if (!el) {
              sendResponse({ success: false, error: 'Element not found on active page for tree inspection.' });
              return true;
            }
            const meta = HF.FingerprintExtractor.extract(el);
            this.overlay.highlightMatches([el]);
            sendResponse({
              success: true,
              selector: meta.selector,
              optimized: meta.optimized,
              candidates: meta.candidates,
              hierarchy: meta.domContext?.structuralHierarchy || [],
              fingerprint: meta,
              matchCount: HF.SelectorGenerator.queryBySelector(sel || meta.selector).length
            });
            return true;
          }

          case 'VALIDATE_CANDIDATES':
            sendResponse(HF.ActionValidator.validateCandidates(msg.candidates || []));
            return true;

          case 'RESOLVE_SIMILARITY':
            sendResponse(HF.ActionValidator.resolveBySimilarity(msg.fingerprint, msg.options));
            return true;

          case 'GET_FILTERED_SNAPSHOT':
            sendResponse({
              success: true,
              snapshot: this.snapshotBuilder.buildSnapshot(msg.options || {})
            });
            return true;

          case 'EXPAND_CONTEXT':
            sendResponse({
              success: true,
              ...this.snapshotBuilder.expandContext(msg.eids || [], msg.include)
            });
            return true;

          case 'GET_FULL_PAGE_ANALYSIS':
            sendResponse({
              success: true,
              analysis: this.snapshotBuilder.getFullPageAnalysis()
            });
            return true;

          case 'GET_PAGE_METRICS':
            sendResponse({
              url: window.location.href,
              title: document.title,
              elementCount: document.querySelectorAll('*').length,
              mode: this.mode
            });
            return true;

          case 'GET_AI_CONTEXT':
            if (this.lastPicked) {
              sendResponse({ success: true, context: HF.FingerprintExtractor.formatAIContext(this.lastPicked) });
              return true;
            }
            chrome.storage.local.get(['last_picked_element'], (res) => {
              const meta = res?.last_picked_element?.metadata || res?.last_picked_element;
              if (meta) {
                sendResponse({ success: true, context: HF.FingerprintExtractor.formatAIContext(meta) });
              } else {
                sendResponse({ success: false, error: 'No element picked yet' });
              }
            });
            return true;

          case 'EXECUTE_ACTION':
            this.executor.execute(msg.command || {}).then(sendResponse);
            return true;

          default:
            return false;
        }
      });
    }
  }

  HF.controller = new ContentController();
})(globalThis.__HF);
