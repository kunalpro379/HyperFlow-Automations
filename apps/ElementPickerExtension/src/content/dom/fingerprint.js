// src/content/dom/fingerprint.js — Semantic Element Fingerprint, Context Extractor & Similarity Scorer

(function (HF) {
  if (HF.FingerprintExtractor) return;

  class FingerprintExtractor {
    static _nearbyHeading(el) {
      const section = el.closest('section, article, form, dialog, [role="dialog"], fieldset, main');
      if (section) {
        const h = section.querySelector('h1, h2, h3, h4, legend, [class*="title"], [class*="header"]');
        if (h?.innerText?.trim()) return h.innerText.trim().slice(0, 80);
      }
      let cur = el.previousElementSibling;
      let hops = 0;
      while (cur && hops < 4) {
        if (/^H[1-6]$/.test(cur.tagName) && cur.innerText?.trim()) {
          return cur.innerText.trim().slice(0, 80);
        }
        cur = cur.previousElementSibling;
        hops++;
      }
      return '';
    }

    static _tableContext(el) {
      const cell = el.closest('td, th');
      const row = el.closest('tr');
      if (!row) return null;
      const table = row.closest('table');
      let columnHeader = '';
      if (cell && table) {
        const colIdx = Array.from(row.children).indexOf(cell);
        const headerRow = table.querySelector('thead tr, tr');
        const th = headerRow?.children?.[colIdx];
        if (th?.innerText?.trim()) columnHeader = th.innerText.trim().slice(0, 60);
      }
      const rowText = (row.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 120);
      return { columnHeader, rowText };
    }

    static _siblingTexts(el) {
      const parent = el.parentElement;
      if (!parent) return [];
      return Array.from(parent.children)
        .filter((c) => c !== el)
        .slice(0, 6)
        .map((c) => (c.innerText || c.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40))
        .filter(Boolean);
    }

    static getStructuralHierarchy(el, maxLevels = 8) {
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1 && cur !== document.documentElement && chain.length < maxLevels) {
        const tag = cur.tagName.toLowerCase();
        const rawId = cur.id || '';
        const idStable = Boolean(rawId && HF.DOMUtils.isStableId(rawId));
        const stableClasses = typeof cur.className === 'string'
          ? cur.className.trim().split(/\s+/).filter((c) => HF.DOMUtils.isStableClass(c)).slice(0, 4)
          : [];
        const parent = cur.parentElement;
        const sibs = parent ? Array.from(parent.children).filter((c) => c.tagName === cur.tagName) : [];
        const nthOfType = sibs.length > 0 ? sibs.indexOf(cur) + 1 : 1;

        const dataAttrs = {};
        for (const attr of Array.from(cur.attributes || [])) {
          if (attr.name.startsWith('data-') && attr.value && attr.value.length <= 60 && !/\d{5,}/.test(attr.value)) {
            dataAttrs[attr.name] = attr.value;
          }
        }

        const isSelf = cur === el;
        const rawText = (cur.innerText || cur.textContent || '').trim().replace(/\s+/g, ' ');
        chain.unshift({
          isTarget: isSelf,
          tag,
          id: rawId,
          idStable,
          testId: cur.getAttribute('data-testid') || cur.getAttribute('data-test-id') || cur.getAttribute('data-cy') || '',
          role: cur.getAttribute('role') || (isSelf ? HF.SelectorGenerator._implicitRole(cur) : ''),
          ariaLabel: cur.getAttribute('aria-label') || '',
          placeholder: cur.getAttribute('placeholder') || '',
          name: cur.getAttribute('name') || '',
          type: cur.getAttribute('type') || '',
          title: cur.getAttribute('title') || '',
          href: tag === 'a' ? (cur.getAttribute('href') || '').slice(0, 120) : '',
          text: isSelf ? rawText.slice(0, 60) : (rawText.length <= 36 ? rawText : ''),
          classes: stableClasses,
          dataAttrs,
          nthOfType,
          siblingCount: sibs.length
        });

        // Stop climbing once we reach body or an unmistakable global stable landmark after at least 3 levels
        if (tag === 'body' || (!isSelf && idStable && chain.length >= 3)) break;
        cur = parent;
      }
      return chain.map((node, i) => ({ ...node, level: i }));
    }

    static _ancestors(el, levels = 5) {
      const out = [];
      let cur = el.parentElement;
      let depth = 0;
      while (cur && cur !== document.documentElement && depth < levels) {
        const stableClasses = typeof cur.className === 'string'
          ? cur.className.trim().split(/\s+/).filter((c) => HF.DOMUtils.isStableClass(c)).slice(0, 2)
          : [];
        out.push({
          tag: cur.tagName.toLowerCase(),
          id: cur.id && HF.DOMUtils.isStableId(cur.id) ? cur.id : '',
          class: stableClasses.join(' '),
          role: cur.getAttribute('role') || ''
        });
        cur = cur.parentElement;
        depth++;
      }
      return out;
    }

    static extract(el, options = {}) {
      const DOMUtils = HF.DOMUtils;
      const SelectorGenerator = HF.SelectorGenerator;
      const rect = el.getBoundingClientRect();
      const comp = window.getComputedStyle(el);
      const tag = el.tagName.toLowerCase();

      const allAttributes = {};
      const dataAttributes = {};
      for (const a of Array.from(el.attributes)) {
        allAttributes[a.name] = a.value;
        if (a.name.startsWith('data-')) dataAttributes[a.name] = a.value;
      }

      const candidates = options.skipCandidates ? [] : SelectorGenerator.generateCandidates(el);
      const optimized = candidates[0] || {
        strategy: 'fallback',
        selector: SelectorGenerator.getStructuralCssPath(el) || tag,
        score: 30,
        isUnique: false,
        matchCount: 1,
        explanation: 'Fallback'
      };

      const role = el.getAttribute('role') || SelectorGenerator._implicitRole(el);
      const ariaLabel = el.getAttribute('aria-label') || '';
      const formLabel = DOMUtils.getLabelForInput(el) || '';
      const placeholder = el.getAttribute('placeholder') || '';
      const text = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100);
      const accessibleName = ariaLabel || formLabel || placeholder || text || el.getAttribute('title') || '';

      const label = (
        formLabel ||
        placeholder ||
        ariaLabel ||
        el.getAttribute('title') ||
        el.getAttribute('alt') ||
        text.slice(0, 50) ||
        tag
      );

      const frameInfo = DOMUtils.getFrameInfo();
      const shadowInfo = DOMUtils.getShadowInfo(el);
      const tableCtx = this._tableContext(el);

      return {
        tag,
        tagName: tag,
        id: el.id || '',
        classes: Array.from(el.classList),
        name: el.getAttribute('name') || '',
        type: el.getAttribute('type') || '',
        role,
        accessibleName: accessibleName.slice(0, 80),
        ariaLabel,
        placeholder,
        text,
        label,
        testId: el.getAttribute('data-testid') || el.getAttribute('data-cy') || '',
        selector: optimized.selector,
        optimized,
        candidates,
        playwrightCode: SelectorGenerator.buildPlaywrightSnippets(optimized.selector),
        position: {
          top: Math.round(rect.top),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          inViewport: DOMUtils.isInViewport(el)
        },
        accessibility: {
          role,
          ariaLabel,
          ariaLabelledBy: el.getAttribute('aria-labelledby') || '',
          ariaDescribedBy: el.getAttribute('aria-describedby') || '',
          ariaExpanded: el.getAttribute('aria-expanded') || '',
          tabIndex: el.getAttribute('tabindex') || ''
        },
        formInfo: {
          isFormElement: ['input', 'select', 'textarea', 'button'].includes(tag),
          label: formLabel,
          required: el.hasAttribute('required')
        },
        domContext: {
          nearbyHeading: this._nearbyHeading(el),
          parentTag: el.parentElement ? el.parentElement.tagName.toLowerCase() : '',
          parentText: (el.parentElement?.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80),
          siblings: this._siblingTexts(el),
          table: tableCtx,
          ancestors: this._ancestors(el, 4),
          structuralHierarchy: options.skipHierarchy ? [] : this.getStructuralHierarchy(el, 8)
        },
        frameInfo: { ...frameInfo, ...shadowInfo },
        dataAttributes,
        allAttributes,
        isVisible: DOMUtils.isVisible(el),
        isDisabled: Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true'),
        isContentEditable: el.isContentEditable,
        computedDisplay: comp.display,
        xpath: SelectorGenerator.getAbsoluteXPath(el),
        pageUrl: window.location.href,
        pageTitle: document.title,
        timestamp: new Date().toISOString()
      };
    }

    static _strSim(a, b) {
      const s1 = (a || '').trim().toLowerCase();
      const s2 = (b || '').trim().toLowerCase();
      if (!s1 || !s2) return 0;
      if (s1 === s2) return 1;
      if (s1.includes(s2) || s2.includes(s1)) return 0.75;
      const t1 = new Set(s1.split(/\s+/));
      const t2 = new Set(s2.split(/\s+/));
      let hit = 0;
      for (const t of t1) if (t2.has(t)) hit++;
      return hit / Math.max(t1.size, t2.size);
    }

    /**
     * Weighted deterministic similarity scoring (0-100) per Doc1.md:
     * accessibleName(25) + role(20) + text(20) + tag(10) + parentContext(10) + attributes(10) + position(5)
     */
    static computeSimilarity(saved, candidate) {
      if (!saved || !candidate) return 0;
      let earned = 0;
      let possible = 0;

      const sAcc = saved.accessibleName || saved.ariaLabel || '';
      if (sAcc) {
        possible += 25;
        earned += 25 * this._strSim(sAcc, candidate.accessibleName || candidate.ariaLabel);
      }
      if (saved.role) {
        possible += 20;
        earned += 20 * (candidate.role && saved.role === candidate.role ? 1 : 0);
      }
      const sTxt = saved.text || saved.label || '';
      if (sTxt) {
        possible += 20;
        earned += 20 * this._strSim(sTxt, candidate.text || candidate.label);
      }
      if (saved.tag) {
        possible += 10;
        earned += 10 * (saved.tag === candidate.tag ? 1 : 0);
      }

      if (saved.domContext?.nearbyHeading || saved.domContext?.parentText) {
        possible += 10;
        const parentSim = Math.max(
          this._strSim(saved.domContext?.nearbyHeading, candidate.domContext?.nearbyHeading),
          this._strSim(saved.domContext?.parentText, candidate.domContext?.parentText)
        );
        earned += 10 * parentSim;
      }

      let attrHits = 0;
      let attrTotal = 0;
      for (const k of ['name', 'type', 'placeholder', 'testId']) {
        if (saved[k]) {
          attrTotal++;
          if (saved[k] === candidate[k]) attrHits++;
        }
      }
      if (attrTotal > 0) {
        possible += 10;
        earned += 10 * (attrHits / attrTotal);
      }

      if (saved.position && candidate.position) {
        possible += 5;
        const dx = Math.abs((saved.position.left || 0) - (candidate.position.left || 0));
        const dy = Math.abs((saved.position.top || 0) - (candidate.position.top || 0));
        const dist = Math.hypot(dx, dy);
        earned += 5 * Math.max(0, 1 - dist / 400);
      }

      return possible > 0 ? Math.round((earned / possible) * 100) : 0;
    }

    static formatAIContext(meta) {
      if (!meta) return '';
      const opt = meta.optimized || {};
      return [
        `## Element: \`${meta.tag}${meta.id ? '#' + meta.id : ''}\``,
        `- **Best Selector**: \`${meta.selector}\` (${opt.strategy || 'unknown'}, score ${opt.score || 0}, unique=${opt.isUnique})`,
        `- **Role / Name**: ${meta.role || '—'} / "${meta.accessibleName || meta.label || '—'}"`,
        `- **Context**: Heading="${meta.domContext?.nearbyHeading || '—'}" | Frame=${meta.frameInfo?.isInFrame ? 'iframe' : 'top'} | Shadow=${meta.frameInfo?.isInShadowDOM}`,
        `- **Visible / Disabled**: ${meta.isVisible} / ${meta.isDisabled}`,
        '',
        '### Playwright (Python)',
        '```python',
        meta.playwrightCode?.click_python || '',
        meta.playwrightCode?.assert_python || '',
        '```'
      ].join('\n');
    }
  }

  HF.FingerprintExtractor = FingerprintExtractor;
})(globalThis.__HF);
