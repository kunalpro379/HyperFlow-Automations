// src/content/dom/selector_engine.js — Multi-tier selector candidate generator, matcher & Playwright codegen

(function (HF) {
  if (HF.SelectorGenerator) return;

  const TEST_ATTRS = [
    'data-testid', 'data-test-id', 'data-test', 'data-cy',
    'data-qa', 'data-e2e', 'data-automation', 'data-id'
  ];

  class SelectorGenerator {
    static _countMatches(selector) {
      if (!selector) return 0;
      const DOMUtils = HF.DOMUtils;
      try {
        if (selector.startsWith('xpath=') || selector.startsWith('//') || selector.startsWith('/html/')) {
          const xp = selector.startsWith('xpath=') ? selector.slice(6) : selector;
          const snap = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
          return snap.snapshotLength;
        }
        if (selector.startsWith('role=')) {
          return this.queryBySelector(selector).length;
        }
        if (selector.includes(':has-text(') || selector.startsWith(':text(') || selector.startsWith('text=')) {
          return this.queryBySelector(selector).length;
        }
        return DOMUtils.queryAllDeep(selector).length;
      } catch (_) {
        return 0;
      }
    }

    static queryBySelector(selector) {
      if (!selector || typeof selector !== 'string') return [];
      const DOMUtils = HF.DOMUtils;
      const sel = selector.trim();

      if (sel.startsWith('xpath=') || sel.startsWith('//') || sel.startsWith('/html/')) {
        const xp = sel.startsWith('xpath=') ? sel.slice(6) : sel;
        const out = [];
        try {
          const snap = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
          for (let i = 0; i < snap.snapshotLength; i++) {
            const item = snap.snapshotItem(i);
            if (item instanceof Element) out.push(item);
          }
        } catch (_) {}
        return out;
      }

      if (sel.startsWith('role=')) {
        const m = sel.match(/^role=([a-z0-9_-]+)(?:\[name="([^"]+)"\])?$/i);
        if (m) {
          const role = m[1].toLowerCase();
          const name = (m[2] || '').toLowerCase();
          const candidates = DOMUtils.queryAllDeep(
            `[role="${role}"], button, a, input, select, textarea`
          );
          return candidates.filter((el) => {
            const elRole = (el.getAttribute('role') || this._implicitRole(el)).toLowerCase();
            if (elRole !== role) return false;
            if (!name) return true;
            const acc = (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().toLowerCase();
            return acc === name || acc.includes(name);
          });
        }
      }

      if (sel.includes(':has-text(') || sel.startsWith(':text(') || sel.startsWith('text=')) {
        const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
        const matched = new Set();
        for (const p of parts) {
          // Handle generic compound selectors ending with or containing :has-text("...")
          const hasTextMatch = p.match(/^(.*?):has-text\("([^"]+)"\)(?:\s*([~+\s>]+)\s*([a-z0-9*._\[\]="':-]+))?$/i);
          if (hasTextMatch) {
            const rawPrefix = (hasTextMatch[1] || '*').trim() || '*';
            const txt = hasTextMatch[2].toLowerCase();
            const combinator = (hasTextMatch[3] || '').trim();
            const targetSel = hasTextMatch[4];
            let baseEls = [];
            try {
              baseEls = DOMUtils.queryAllDeep(rawPrefix);
            } catch (_) {
              baseEls = [];
            }
            for (const el of baseEls) {
              const t = (el.innerText || el.textContent || el.value || el.getAttribute?.('aria-label') || '').trim().replace(/\s+/g, ' ').toLowerCase();
              if (!t.includes(txt)) continue;
              if (!targetSel) {
                matched.add(el);
              } else if (combinator === '~' || combinator === '+') {
                let sib = el.nextElementSibling;
                while (sib) {
                  try {
                    if (sib.matches(targetSel)) matched.add(sib);
                    else sib.querySelectorAll?.(targetSel).forEach((c) => matched.add(c));
                  } catch (_) {}
                  if (combinator === '+') break;
                  sib = sib.nextElementSibling;
                }
              } else {
                try {
                  el.querySelectorAll(targetSel).forEach((child) => matched.add(child));
                } catch (_) {}
              }
            }
            continue;
          }
          const txtOnly = p.match(/^(?::text\("([^"]+)"\)|text="([^"]+)"|text=([^\s]+))$/);
          if (txtOnly) {
            const txt = (txtOnly[1] || txtOnly[2] || txtOnly[3] || '').toLowerCase();
            for (const el of DOMUtils.queryAllDeep('*')) {
              const own = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').toLowerCase();
              if (el.children.length === 0 && (own === txt || own.includes(txt))) {
                matched.add(el);
              }
            }
          }
        }
        return Array.from(matched);
      }

      try {
        return DOMUtils.queryAllDeep(sel);
      } catch (_) {
        return [];
      }
    }

    static _implicitRole(el) {
      const tag = el.tagName.toLowerCase();
      if (tag === 'button') return 'button';
      if (tag === 'a' && el.hasAttribute('href')) return 'link';
      if (tag === 'select') return 'combobox';
      if (tag === 'textarea') return 'textbox';
      if (tag === 'input') {
        const type = (el.type || 'text').toLowerCase();
        if (type === 'checkbox') return 'checkbox';
        if (type === 'radio') return 'radio';
        if (['submit', 'button', 'reset'].includes(type)) return 'button';
        return 'textbox';
      }
      return '';
    }

    static getRelativeXPath(el) {
      const DOMUtils = HF.DOMUtils;
      let cur = el.parentElement;
      let depth = 0;
      while (cur && cur !== document.documentElement && depth < 10) {
        const tid = cur.getAttribute('data-testid');
        if ((cur.id && DOMUtils.isStableId(cur.id)) || tid) {
          const anchor = cur.id && DOMUtils.isStableId(cur.id)
            ? `//*[@id="${cur.id}"]`
            : `//*[@data-testid="${tid}"]`;
          const parts = [];
          let node = el;
          while (node && node !== cur) {
            let idx = 1;
            let sib = node.previousElementSibling;
            while (sib) {
              if (sib.tagName === node.tagName) idx++;
              sib = sib.previousElementSibling;
            }
            parts.unshift(`${node.tagName.toLowerCase()}[${idx}]`);
            node = node.parentElement;
          }
          return `${anchor}//${parts.join('/')}`;
        }
        cur = cur.parentElement;
        depth++;
      }
      return null;
    }

    static getAbsoluteXPath(el) {
      if (!el || el.nodeType !== 1) return '';
      if (el.id && HF.DOMUtils.isStableId(el.id)) return `//*[@id="${el.id}"]`;
      const parts = [];
      let cur = el;
      while (cur && cur.nodeType === 1 && cur !== document.documentElement) {
        let idx = 1;
        let sib = cur.previousElementSibling;
        while (sib) {
          if (sib.tagName === cur.tagName) idx++;
          sib = sib.previousElementSibling;
        }
        parts.unshift(`${cur.tagName.toLowerCase()}[${idx}]`);
        cur = cur.parentElement;
      }
      return '/html/' + parts.join('/');
    }

    static getStructuralCssPath(el) {
      const DOMUtils = HF.DOMUtils;
      const path = [];
      let cur = el;
      while (cur && cur !== document.body && path.length < 10) {
        const tag = cur.tagName.toLowerCase();
        if (cur.id && DOMUtils.isStableId(cur.id)) {
          path.unshift('#' + CSS.escape(cur.id));
          break;
        }
        const tid = cur.getAttribute?.('data-testid') || cur.getAttribute?.('data-test-id');
        if (tid && !/\d{5,}/.test(tid)) {
          path.unshift(`[data-testid="${tid.replace(/"/g, '\\"')}"]`);
          break;
        }
        let seg = tag;
        const aria = cur.getAttribute?.('aria-label');
        const role = cur.getAttribute?.('role');
        const nameAttr = cur.getAttribute?.('name');
        const stableClasses = typeof cur.className === 'string'
          ? cur.className.trim().split(/\s+/).filter((c) => DOMUtils.isStableClass(c)).slice(0, 2)
          : [];
        if (aria && aria.length <= 45) {
          seg += `[aria-label="${aria.replace(/"/g, '\\"')}"]`;
        } else if (nameAttr && DOMUtils.isStableId(nameAttr)) {
          seg += `[name="${nameAttr.replace(/"/g, '\\"')}"]`;
        } else if (role && !['presentation', 'none', 'generic'].includes(role)) {
          seg += `[role="${role}"]`;
        } else if (stableClasses.length > 0) {
          seg += '.' + stableClasses.map((c) => CSS.escape(c)).join('.');
        } else {
          const sibs = cur.parentElement
            ? Array.from(cur.parentElement.children).filter((c) => c.tagName === cur.tagName)
            : [];
          if (sibs.length > 1) {
            seg += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
          }
        }
        path.unshift(seg);
        cur = cur.parentElement;
      }
      return path.join(' > ');
    }

    static generateCandidates(el) {
      if (!el || el.nodeType !== 1) return [];
      const DOMUtils = HF.DOMUtils;
      const candidates = [];
      const tag = el.tagName.toLowerCase();
      const text = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 45);
      const role = el.getAttribute('role') || this._implicitRole(el);
      const ariaLabel = (el.getAttribute('aria-label') || '').trim();

      const add = (strategy, selector, baseScore, explanation) => {
        if (!selector) return;
        const count = this._countMatches(selector);
        const isUnique = count === 1;
        const score = isUnique ? baseScore : Math.max(baseScore - 40, 10);
        candidates.push({
          strategy,
          selector,
          score,
          isUnique,
          matchCount: count,
          explanation: `${explanation} (${count} match${count === 1 ? '' : 'es'})`
        });
      };

      // Tier 1: Test IDs, Role + Name, Label, Stable ID
      for (const attr of TEST_ATTRS) {
        const val = el.getAttribute(attr);
        if (val && !/\d{5,}/.test(val)) {
          add('test_id', `[${attr}="${val.replace(/"/g, '\\"')}"]`, 98, `Automation attribute '${attr}'`);
        }
      }

      const accName = ariaLabel || (['button', 'link', 'tab', 'menuitem'].includes(role) ? text : '');
      if (role && accName && accName.length <= 45) {
        add('role', `role=${role}[name="${accName.replace(/"/g, '\\"')}"]`, 95, `Semantic role '${role}'`);
      }

      if (['input', 'select', 'textarea'].includes(tag)) {
        const labelText = DOMUtils.getLabelForInput(el);
        if (labelText) {
          const clean = labelText.replace(/[*:]/g, '').trim().replace(/"/g, '\\"');
          if (clean && clean.length <= 50) {
            add('label', `label:has-text("${clean}") ~ ${tag}, label:has-text("${clean}") ${tag}`, 92, `Form label '${clean}'`);
          }
        }
      }

      if (el.id && DOMUtils.isStableId(el.id)) {
        add('id', `#${CSS.escape(el.id)}`, 90, `Stable HTML ID '#${el.id}'`);
      }

      if (ariaLabel && ariaLabel.length <= 60) {
        add('aria', `[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`, 88, 'ARIA label');
      }

      // Tier 2: Placeholder, Name, Title/Alt, Text, Href, Custom data-*
      const placeholder = (el.getAttribute('placeholder') || '').trim();
      if (placeholder) {
        add('placeholder', `${tag}[placeholder="${placeholder.replace(/"/g, '\\"')}"]`, 86, `Placeholder '${placeholder}'`);
      }
      if (el.name && DOMUtils.isStableId(el.name)) {
        add('name', `${tag}[name="${el.name}"]`, 84, `Name attribute '${el.name}'`);
      }
      const titleAttr = (el.getAttribute('title') || '').trim();
      if (titleAttr && titleAttr.length <= 50) {
        add('title', `${tag}[title="${titleAttr.replace(/"/g, '\\"')}"]`, 83, `Title attribute '${titleAttr}'`);
      }
      const altAttr = (el.getAttribute('alt') || '').trim();
      if (altAttr && altAttr.length <= 50) {
        add('alt', `${tag}[alt="${altAttr.replace(/"/g, '\\"')}"]`, 82, `Alt attribute '${altAttr}'`);
      }
      if (text && text.length <= 45 && !/\n/.test(text) && (['button', 'a', 'summary', 'option', 'label'].includes(tag) || ['button', 'link', 'tab', 'menuitem'].includes(role))) {
        const cleanTxt = text.replace(/"/g, '\\"');
        const sel = ['button', 'a'].includes(tag)
          ? `${tag}:has-text("${cleanTxt}")`
          : (role ? `[role="${role}"]:has-text("${cleanTxt}")` : `:text("${cleanTxt}")`);
        add('text', sel, 82, `Interactive text '${cleanTxt}'`);
      }
      if (tag === 'a') {
        const href = (el.getAttribute('href') || '').trim();
        if (href && href !== '#' && !href.startsWith('javascript:') && href.length <= 80 && !/[?&](token|session|sid|ts)=/i.test(href)) {
          add('href', `a[href="${href.replace(/"/g, '\\"')}"]`, 80, `Link href '${href}'`);
        }
      }
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.startsWith('data-') && !TEST_ATTRS.includes(attr.name) && attr.value && !/\d{5,}/.test(attr.value)) {
          add('data_attr', `[${attr.name}="${attr.value.replace(/"/g, '\\"')}"]`, 76, `Data attribute '${attr.name}'`);
          break;
        }
      }

      // Tier 3: Stable Class & Landmark-Anchored Semantic Descendants
      if (typeof el.className === 'string' && el.className.trim()) {
        const stable = el.className.trim().split(/\s+/).filter((c) => DOMUtils.isStableClass(c));
        if (stable.length > 0) {
          add('class', `${tag}.${stable.slice(0, 2).map((c) => CSS.escape(c)).join('.')}`, 72, 'Stable CSS classes');
        }
      }

      let parent = el.parentElement;
      let hop = 0;
      const targetSuffix = placeholder
        ? `${tag}[placeholder="${placeholder.replace(/"/g, '\\"')}"]`
        : (ariaLabel && ariaLabel.length <= 45
          ? `${tag}[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`
          : (el.name && DOMUtils.isStableId(el.name)
            ? `${tag}[name="${el.name}"]`
            : (text && text.length <= 35 && !/\n/.test(text)
              ? `${tag}:has-text("${text.replace(/"/g, '\\"')}")`
              : (el.type && tag === 'input' ? `input[type="${el.type}"]` : tag))));

      while (parent && parent !== document.body && hop < 8) {
        if (parent.id && DOMUtils.isStableId(parent.id)) {
          add('scoped', `#${CSS.escape(parent.id)} ${targetSuffix}`, targetSuffix === tag ? 70 : 81, `Landmark #${parent.id}`);
          if (targetSuffix !== tag) add('scoped_tag', `#${CSS.escape(parent.id)} ${tag}`, 68, `Scoped in #${parent.id}`);
          break;
        }
        const ptid = parent.getAttribute('data-testid');
        if (ptid && !/\d{5,}/.test(ptid)) {
          add('scoped', `[data-testid="${ptid}"] ${targetSuffix}`, targetSuffix === tag ? 72 : 83, `Landmark testid ${ptid}`);
          break;
        }
        const pRole = parent.getAttribute('role') || (['nav', 'header', 'main', 'form', 'aside', 'footer'].includes(parent.tagName.toLowerCase()) ? parent.tagName.toLowerCase() : '');
        if (pRole && ['navigation', 'banner', 'search', 'dialog', 'toolbar', 'main', 'form', 'nav', 'header'].includes(pRole)) {
          const anchor = ['nav', 'header', 'main', 'form'].includes(pRole) ? pRole : `[role="${pRole}"]`;
          if (targetSuffix !== tag) {
            add('landmark_semantic', `${anchor} ${targetSuffix}`, 79, `Landmark '${pRole}' + semantic target`);
            break;
          }
        }
        parent = parent.parentElement;
        hop++;
      }

      // Tier 4: Relative/Text/Absolute XPath & Structural CSS Path (penalized when positional)
      const relXPath = this.getRelativeXPath(el);
      if (relXPath) add('rel_xpath', relXPath, 60, 'Relative XPath from stable ancestor');

      if (text && ['button', 'a'].includes(tag)) {
        add('xpath', `//${tag}[contains(text(), '${text.replace(/'/g, "\\'")}')]`, 58, 'Text XPath');
      }

      const cssPath = this.getStructuralCssPath(el);
      if (cssPath) {
        const nthCount = (cssPath.match(/:nth-of-type/g) || []).length;
        const cssScore = nthCount > 0 ? Math.max(20, 46 - nthCount * 10) : 56;
        add('css_path', cssPath, cssScore, nthCount > 0 ? 'Positional CSS path' : 'Attribute CSS path');
      }

      const absXPath = this.getAbsoluteXPath(el);
      if (absXPath) add('abs_xpath', absXPath, 24, 'Absolute XPath');

      // Deduplicate & sort descending
      const seen = new Set();
      return candidates
        .filter((c) => (seen.has(c.selector) ? false : seen.add(c.selector)))
        .sort((a, b) => b.score - a.score);
    }

    static buildPlaywrightSnippets(selector) {
      const safe = (selector || '').replace(/'/g, "\\'");
      return {
        click_python: `await page.locator('${safe}').click()`,
        click_ts: `await page.locator('${safe}').click();`,
        fill_python: `await page.locator('${safe}').fill("value")`,
        fill_ts: `await page.locator('${safe}').fill('value');`,
        wait_python: `await page.locator('${safe}').wait_for(state="visible")`,
        assert_python: `await expect(page.locator('${safe}')).to_be_visible()`,
        assert_ts: `await expect(page.locator('${safe}')).toBeVisible();`,
        get_text_python: `text = await page.locator('${safe}').inner_text()`,
        get_text_ts: `const text = await page.locator('${safe}').innerText();`
      };
    }
  }

  HF.SelectorGenerator = SelectorGenerator;
})(globalThis.__HF);
