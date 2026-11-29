// src/content/dom/snapshot_builder.js — Budgeted Element Registry (E1..En) & Progressive Context Expansion

(function (HF) {
  if (HF.SnapshotBuilder) return;

  class SnapshotBuilder {
    constructor() {
      this._registry = new Map(); // eid -> Element
      this._counter = 0;
    }

    getElement(eid) {
      const el = this._registry.get(eid);
      if (el && el.isConnected) return el;
      return null;
    }

    _scoreRelevance(el, meta, queryTokens, actionFilter) {
      let score = meta.position.inViewport ? 10 : 0;
      if (!meta.isDisabled) score += 5;

      if (actionFilter === 'fill' && ['input', 'textarea', 'select'].includes(meta.tag)) score += 20;
      if (actionFilter === 'click' && (['button', 'a'].includes(meta.tag) || ['button', 'link', 'tab'].includes(meta.role))) score += 20;

      if (queryTokens.length > 0) {
        const hay = [
          meta.accessibleName,
          meta.label,
          meta.placeholder,
          meta.text,
          meta.name,
          meta.id,
          meta.testId,
          meta.domContext?.nearbyHeading,
          meta.domContext?.table?.columnHeader
        ].join(' ').toLowerCase();

        for (const tok of queryTokens) {
          if (hay.includes(tok)) score += 25;
        }
      }
      return score;
    }

    buildSnapshot({ query = '', actionFilter = '', maxElements = 25, viewportOnly = false } = {}) {
      const DOMUtils = HF.DOMUtils;
      const FingerprintExtractor = HF.FingerprintExtractor;

      this._registry.clear();
      this._counter = 0;

      const queryTokens = (query || '')
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 1);

      const rawAll = DOMUtils.queryAllDeep(
        'button, a, input, select, textarea, [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="checkbox"], [role="radio"], [role="tab"], [role="menuitem"], [role="row"], [data-testid], [contenteditable="true"]'
      );

      const dedup = Array.from(new Set(rawAll));
      const scored = [];

      for (const el of dedup) {
        if (DOMUtils.isInternalOverlay(el)) continue;
        if (!DOMUtils.isVisible(el)) continue;
        if (viewportOnly && !DOMUtils.isInViewport(el)) continue;
        if (!DOMUtils.isInteractive(el)) continue;

        const fp = FingerprintExtractor.extract(el, { skipCandidates: true, skipHierarchy: true });
        const relevance = this._scoreRelevance(el, fp, queryTokens, actionFilter);
        scored.push({ el, fp, relevance });
      }

      scored.sort((a, b) => b.relevance - a.relevance);
      const top = scored.slice(0, Math.max(1, Math.min(maxElements, 60)));

      const elements = top.map(({ el, fp, relevance }) => {
        this._counter += 1;
        const eid = `E${this._counter}`;
        this._registry.set(eid, el);
        const candidates = HF.SelectorGenerator.generateCandidates(el);
        const hierarchy = FingerprintExtractor.getStructuralHierarchy(el, 8);
        const best = candidates[0] || { strategy: 'css_path', selector: fp.selector, score: 30, isUnique: false };

        return {
          eid,
          tag: fp.tag,
          id: DOMUtils.isStableId(fp.id) ? fp.id : '',
          classes: (fp.classes || []).filter((c) => DOMUtils.isStableClass(c)).slice(0, 4),
          role: fp.role,
          type: fp.type || '',
          name: fp.accessibleName || fp.label || '',
          nameAttr: fp.name || '',
          ariaLabel: fp.ariaLabel || '',
          placeholder: fp.placeholder || '',
          testId: fp.testId || '',
          text: fp.text.slice(0, 60),
          attributes: fp.allAttributes || {},
          visible: fp.isVisible,
          enabled: !fp.isDisabled,
          inViewport: fp.position.inViewport,
          nearby: fp.domContext.nearbyHeading || fp.domContext.table?.columnHeader || '',
          bestSelector: best.selector,
          strategy: best.strategy,
          score: best.score,
          isUnique: best.isUnique,
          candidates: candidates.slice(0, 10),
          structuralHierarchy: hierarchy,
          relevance
        };
      });

      return {
        url: window.location.href,
        title: document.title,
        frame: DOMUtils.getFrameInfo(),
        totalInteractive: scored.length,
        returnedCount: elements.length,
        elements,
        timestamp: new Date().toISOString()
      };
    }

    expandContext(eids = [], include = ['parent', 'siblings', 'table', 'candidates']) {
      const expanded = [];
      for (const eid of eids) {
        const el = this.getElement(eid);
        if (!el) {
          expanded.push({ eid, error: 'Element no longer attached to DOM' });
          continue;
        }
        const fp = HF.FingerprintExtractor.extract(el);
        const item = { eid, tag: fp.tag, selector: fp.selector };
        if (include.includes('parent')) item.parent = fp.domContext.ancestors;
        if (include.includes('siblings')) item.siblings = fp.domContext.siblings;
        if (include.includes('table')) item.table = fp.domContext.table;
        if (include.includes('candidates')) item.candidates = fp.candidates;
        if (include.includes('outerHTML')) item.outerHTML = (el.outerHTML || '').slice(0, 500);
        if (include.includes('fingerprint')) item.fingerprint = fp;
        expanded.push(item);
      }
      return { url: window.location.href, expanded };
    }

    getFullPageAnalysis() {
      const DOMUtils = HF.DOMUtils;
      const forms = Array.from(document.querySelectorAll('form')).slice(0, 20).map((f) => ({
        id: f.id || '',
        name: f.getAttribute('name') || '',
        action: f.getAttribute('action') || '',
        method: (f.getAttribute('method') || 'get').toUpperCase(),
        fieldCount: f.querySelectorAll('input,select,textarea').length
      }));
      const buttons = DOMUtils.queryAllDeep('button, [role="button"], input[type="submit"]')
        .filter((b) => DOMUtils.isVisible(b))
        .slice(0, 40)
        .map((b) => ({ text: (b.innerText || b.value || b.getAttribute('aria-label') || '').trim().slice(0, 50), id: b.id || '' }));
      const inputs = DOMUtils.queryAllDeep('input, select, textarea')
        .filter((i) => DOMUtils.isVisible(i))
        .slice(0, 40)
        .map((i) => ({
          tag: i.tagName.toLowerCase(),
          type: i.type || '',
          name: i.name || '',
          label: DOMUtils.getLabelForInput(i) || '',
          placeholder: i.getAttribute('placeholder') || ''
        }));

      return {
        url: window.location.href,
        title: document.title,
        totalElements: document.querySelectorAll('*').length,
        forms,
        buttons,
        inputs,
        iframes: document.querySelectorAll('iframe').length,
        headings: Array.from(document.querySelectorAll('h1,h2,h3')).slice(0, 20).map((h) => ({
          level: h.tagName.toLowerCase(),
          text: (h.innerText || '').trim().slice(0, 80)
        }))
      };
    }
  }

  HF.SnapshotBuilder = SnapshotBuilder;
})(globalThis.__HF);
