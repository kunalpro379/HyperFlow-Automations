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
        const parts = sel.split(',').map((s) => s.trim());
        const matched = new Set();
        for (const p of parts) {
          const hasText = p.match(/^([a-z0-9*_-]*):has-text\("([^"]+)"\)(?:\s*([~+\s>]+)\s*([a-z0-9*_-]+))?$/i);
          if (hasText) {
            const baseTag = hasText[1] || '*';
            const txt = hasText[2].toLowerCase();
            const combinator = (hasText[3] || '').trim();
            const targetTag = hasText[4];
            for (const el of DOMUtils.queryAllDeep(baseTag || '*')) {
              const t = (el.innerText || el.textContent || '').trim().toLowerCase();
              if (!t.includes(txt)) continue;
              if (!targetTag) {
                matched.add(el);
              } else if (combinator === '~' || combinator === '+') {
                let sib = el.nextElementSibling;
                while (sib) {
                  if (sib.matches(targetTag)) matched.add(sib);
                  if (combinator === '+') break;
                  sib = sib.nextElementSibling;
                }
              } else {
                el.querySelectorAll(targetTag).forEach((child) => matched.add(child));
              }
            }
            continue;
          }
          const txtOnly = p.match(/^(?::text\("([^"]+)"\)|text="([^"]+)")$/);
          if (txtOnly) {
            const txt = (txtOnly[1] || txtOnly[2] || '').toLowerCase();
            for (const el of DOMUtils.queryAllDeep('*')) {
              if (el.children.length === 0 && (el.innerText || '').trim().toLowerCase() === txt) {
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
      const path = [];
      let cur = el;
      while (cur && cur !== document.body && path.length < 12) {
        let seg = cur.tagName.toLowerCase();
        if (cur.id && HF.DOMUtils.isStableId(cur.id)) {
          path.unshift('#' + CSS.escape(cur.id));
          break;
        }
        const sibs = cur.parentElement
          ? Array.from(cur.parentElement.children).filter((c) => c.tagName === cur.tagName)
          : [];
        if (sibs.length > 1) {
          seg += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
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

      // Tier 2: Placeholder, Name, Text, Custom data-*
      const placeholder = (el.getAttribute('placeholder') || '').trim();
      if (placeholder) {
        add('placeholder', `${tag}[placeholder="${placeholder.replace(/"/g, '\\"')}"]`, 86, `Placeholder '${placeholder}'`);
      }
      if (el.name && DOMUtils.isStableId(el.name)) {
        add('name', `${tag}[name="${el.name}"]`, 84, `Name attribute '${el.name}'`);
      }
      if (text && text.length <= 40 && !/\n/.test(text) && (['button', 'a', 'summary', 'option'].includes(tag) || role === 'button')) {
        const cleanTxt = text.replace(/"/g, '\\"');
        const sel = ['button', 'a'].includes(tag) ? `${tag}:has-text("${cleanTxt}")` : `:text("${cleanTxt}")`;
        add('text', sel, 82, `Interactive text '${cleanTxt}'`);
      }
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.startsWith('data-') && !TEST_ATTRS.includes(attr.name) && attr.value && !/\d{5,}/.test(attr.value)) {
          add('data_attr', `[${attr.name}="${attr.value.replace(/"/g, '\\"')}"]`, 76, `Data attribute '${attr.name}'`);
          break;
        }
      }

      // Tier 3: Stable Class & Scoped Ancestor
      if (typeof el.className === 'string' && el.className.trim()) {
        const stable = el.className.trim().split(/\s+/).filter((c) => DOMUtils.isStableClass(c));
        if (stable.length > 0) {
          add('class', `${tag}.${stable.slice(0, 2).map((c) => CSS.escape(c)).join('.')}`, 72, 'Stable CSS classes');
        }
      }

      let parent = el.parentElement;
      while (parent && parent !== document.body) {
        if (parent.id && DOMUtils.isStableId(parent.id)) {
          add('scoped', `#${CSS.escape(parent.id)} ${tag}`, 68, `Scoped in #${parent.id}`);
          break;
        }
        const ptid = parent.getAttribute('data-testid');
        if (ptid) {
          add('scoped', `[data-testid="${ptid}"] ${tag}`, 70, 'Scoped in test-id parent');
          break;
        }
        parent = parent.parentElement;
      }

      // Tier 4: Relative/Text/Absolute XPath & CSS Path
      const relXPath = this.getRelativeXPath(el);
      if (relXPath) add('rel_xpath', relXPath, 60, 'Relative XPath from stable ancestor');

      if (text && ['button', 'a'].includes(tag)) {
        add('xpath', `//${tag}[contains(text(), '${text.replace(/'/g, "\\'")}')]`, 58, 'Text XPath');
      }

      const cssPath = this.getStructuralCssPath(el);
      if (cssPath) add('css_path', cssPath, 50, 'Structural CSS path');

      const absXPath = this.getAbsoluteXPath(el);
      if (absXPath) add('abs_xpath', absXPath, 30, 'Absolute XPath');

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
