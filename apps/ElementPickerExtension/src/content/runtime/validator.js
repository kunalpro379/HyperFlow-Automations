// src/content/runtime/validator.js — Deterministic candidate validator & similarity-based self-healer

(function (HF) {
  if (HF.ActionValidator) return;

  class ActionValidator {
    static testSelector(selector, overlayUI = null) {
      if (!selector) return { success: false, count: 0, error: 'Empty selector' };
      try {
        const matches = HF.SelectorGenerator.queryBySelector(selector);
        if (overlayUI) overlayUI.highlightMatches(matches, `${matches.length} match${matches.length === 1 ? '' : 'es'}: ${selector.slice(0, 48)}`);
        const first = matches[0];
        return {
          success: true,
          selector,
          count: matches.length,
          isUnique: matches.length === 1,
          visible: first ? HF.DOMUtils.isVisible(first) : false,
          enabled: first ? !first.disabled : false,
          inViewport: first ? HF.DOMUtils.isInViewport(first) : false
        };
      } catch (err) {
        return { success: false, count: 0, error: err?.message || 'Invalid selector' };
      }
    }

    static validateCandidates(candidates = []) {
      const results = [];
      for (const cand of candidates) {
        const selector = typeof cand === 'string' ? cand : cand.selector;
        const strategy = typeof cand === 'string' ? 'custom' : (cand.strategy || 'custom');
        const res = this.testSelector(selector, null);
        results.push({
          strategy,
          selector,
          ...res,
          approved: Boolean(res.success && res.isUnique && res.visible && res.enabled)
        });
      }
      const winner = results.find((r) => r.approved) || results.find((r) => r.count === 1 && r.visible) || null;
      return {
        success: Boolean(winner),
        winner,
        results
      };
    }

    /**
     * Deterministic self-healing without LLM: scores visible interactive elements
     * against a previously saved semantic fingerprint.
     */
    static resolveBySimilarity(savedFingerprint, { minScore = 80 } = {}) {
      if (!savedFingerprint) return { success: false, error: 'savedFingerprint is required' };
      const DOMUtils = HF.DOMUtils;
      const FingerprintExtractor = HF.FingerprintExtractor;

      const all = DOMUtils.queryAllDeep(
        'button, a, input, select, textarea, [role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="checkbox"], [role="radio"], [role="tab"], [data-testid]'
      );

      const scored = [];
      for (const el of new Set(all)) {
        if (DOMUtils.isInternalOverlay(el) || !DOMUtils.isVisible(el)) continue;
        const fp = FingerprintExtractor.extract(el, { skipCandidates: true });
        const similarity = FingerprintExtractor.computeSimilarity(savedFingerprint, fp);
        if (similarity >= 50) {
          const candidates = HF.SelectorGenerator.generateCandidates(el);
          scored.push({
            similarity,
            selector: candidates[0]?.selector || fp.selector,
            strategy: candidates[0]?.strategy || 'fallback',
            candidates,
            fingerprint: fp
          });
        }
      }

      scored.sort((a, b) => b.similarity - a.similarity);
      const best = scored[0] || null;

      return {
        success: Boolean(best && best.similarity >= minScore),
        needsLlmRepair: !best || best.similarity < minScore,
        confidence: best ? best.similarity / 100 : 0,
        best,
        topCandidates: scored.slice(0, 5)
      };
    }
  }

  HF.ActionValidator = ActionValidator;
})(globalThis.__HF);
