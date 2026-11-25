// content.js — Deep Element Inspector v5.0, Multi-Attribute Optimizer & Playwright Code Generator
// Injected into live web pages by ElementPickerExtension

(function () {
  if (window.__HYPERFLOW_EP_INITIALIZED) return;
  window.__HYPERFLOW_EP_INITIALIZED = true;

  let active = false;
  let nodeId = null;
  let isLiveRecord = false;
  let selectedElement = null;

  // ── Inject Styles ──────────────────────────────────────────────────────────
  if (!document.getElementById('__hf-ep-style')) {
    const style = document.createElement('style');
    style.id = '__hf-ep-style';
    style.textContent = `
      #__hf-ep-overlay {
        position: fixed !important;
        pointer-events: none !important;
        z-index: 2147483647 !important;
        border: 2px solid #3b82f6 !important;
        background: rgba(59, 130, 246, 0.12) !important;
        border-radius: 4px !important;
        box-sizing: border-box !important;
        box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.5), 0 0 16px rgba(59, 130, 246, 0.3) !important;
        transition: top 0.04s, left 0.04s, width 0.04s, height 0.04s !important;
      }
      #__hf-ep-badge {
        position: absolute !important;
        top: -24px !important;
        left: 0 !important;
        background: #1e293b !important;
        color: #38bdf8 !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;
        font-size: 11px !important;
        font-weight: 600 !important;
        padding: 2px 8px !important;
        border-radius: 4px !important;
        border: 1px solid rgba(56, 189, 248, 0.4) !important;
        white-space: nowrap !important;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4) !important;
      }
      #__hf-ep-banner {
        position: fixed !important;
        top: 14px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        z-index: 2147483647 !important;
        background: #0f172a !important;
        color: #f8fafc !important;
        padding: 10px 22px !important;
        border-radius: 30px !important;
        border: 1px solid rgba(59, 130, 246, 0.6) !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        box-shadow: 0 8px 30px rgba(0,0,0,0.5), 0 0 0 1px rgba(59, 130, 246, 0.4) !important;
        display: flex !important;
        align-items: center !important;
        gap: 12px !important;
      }
      .hf-dot {
        width: 9px; height: 9px;
        background: #3b82f6;
        border-radius: 50%;
        animation: hf-pulse 1s infinite alternate;
        box-shadow: 0 0 8px #3b82f6;
      }
      @keyframes hf-pulse { from { opacity: 0.4; transform: scale(0.9); } to { opacity: 1; transform: scale(1.1); } }
      #__hf-ep-toast {
        position: fixed !important;
        bottom: 24px !important;
        right: 24px !important;
        z-index: 2147483647 !important;
        background: #0f172a !important;
        color: #f8fafc !important;
        padding: 12px 20px !important;
        border-radius: 10px !important;
        border: 1px solid rgba(34, 197, 94, 0.5) !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        box-shadow: 0 8px 30px rgba(0,0,0,0.4) !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        animation: hf-slide-up 0.25s ease-out;
      }
      @keyframes hf-slide-up { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      .hf-highlight-tester {
        outline: 3px solid #10b981 !important;
        background: rgba(16, 185, 129, 0.15) !important;
      }
    `;
    document.head.appendChild(style);
  }

  let overlay = null;
  let badge = null;
  let banner = null;

  function createUI() {
    overlay = document.createElement('div');
    overlay.id = '__hf-ep-overlay';

    badge = document.createElement('div');
    badge.id = '__hf-ep-badge';
    overlay.appendChild(badge);

    document.body.appendChild(overlay);

    banner = document.createElement('div');
    banner.id = '__hf-ep-banner';
    banner.innerHTML = '<span class="hf-dot"></span><span>Element Picker Active — Click any component to inspect &amp; capture</span><span style="opacity:0.6;font-size:11px;margin-left:8px;">[ESC to cancel]</span>';
    document.body.appendChild(banner);
  }

  function removeUI() {
    overlay?.remove(); overlay = null;
    badge = null;
    banner?.remove(); banner = null;
    document.querySelectorAll('.hf-highlight-tester').forEach(el => el.classList.remove('hf-highlight-tester'));
  }

  // ── Helper: Detect stable IDs ──────────────────────────────────────────────
  function isStableId(id) {
    if (!id || typeof id !== 'string') return false;
    id = id.trim();
    if (id.length < 2 || id.length > 50) return false;
    if (/:r[0-9a-z]+:/i.test(id)) return false;
    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(id)) return false;
    const dynamicPatterns = [
      /-\d+$/, /_\d+$/, /^\d+/, /\d{4,}/,
      /^id[-_]?\d+/i, /^ember\d+/i, /^input[-_]?\d+/i, /^btn[-_]?\d+/i,
      /^component[-_]?/i, /^guid[-_]?/i, /^chakra[-_]?/i, /^headlessui[-_]?/i,
      /^mui[-_]?/i, /^css[-_]?/i, /^jsx[-_]?/i, /^ng[-_]?/i, /^v[-_]?\d+/i
    ];
    for (const pat of dynamicPatterns) {
      if (pat.test(id)) return false;
    }
    if (/^[a-f0-9]{8,}$/i.test(id)) return false;
    return true;
  }

  // ── Helper: Detect stable classes ──────────────────────────────────────────
  function isStableClass(cls) {
    if (!cls || typeof cls !== 'string') return false;
    cls = cls.trim();
    if (cls.length < 2 || cls.length > 40) return false;
    if (/[\[\]\/\:\%]/.test(cls)) return false;
    if (/^css-[a-z0-9]+/i.test(cls)) return false;
    if (/^sc-[a-z0-9]+/i.test(cls)) return false;
    if (/__[a-z0-9]{5,}/i.test(cls)) return false;
    if (/\b[a-z0-9]{6,12}\b/i.test(cls) && ![-_]/.test(cls) && /\d/.test(cls)) return false;
    return true;
  }

  function getLabelForInput(el) {
    if (!['input', 'select', 'textarea'].includes(el.tagName.toLowerCase())) return null;
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl && lbl.innerText?.trim()) return lbl.innerText.trim();
    }
    const parentLabel = el.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true);
      clone.querySelectorAll('input, select, textarea').forEach(i => i.remove());
      const txt = clone.innerText?.trim();
      if (txt) return txt;
    }
    const container = el.closest('.form-group, .form-field, .field, .input-group, div, section, p');
    if (container) {
      const lbl = container.querySelector('label, .label, span.title, [class*="label"]');
      if (lbl && lbl.innerText?.trim()) return lbl.innerText.trim();
    }
    return null;
  }

  // ── Relative XPath from nearest stable ancestor ────────────────────────────
  function getRelativeXPath(el) {
    let cur = el.parentElement;
    let depth = 0;
    while (cur && cur !== document.documentElement && depth < 10) {
      if ((cur.id && isStableId(cur.id)) || cur.getAttribute('data-testid')) {
        // Build relative path from this ancestor
        const anchorSel = cur.id && isStableId(cur.id)
          ? `//*[@id="${cur.id}"]`
          : `//*[@data-testid="${cur.getAttribute('data-testid')}"]`;
        const parts = [];
        let node = el;
        while (node && node !== cur) {
          let idx = 1;
          let sib = node.previousElementSibling;
          while (sib) { if (sib.tagName === node.tagName) idx++; sib = sib.previousElementSibling; }
          parts.unshift(`${node.tagName.toLowerCase()}[${idx}]`);
          node = node.parentElement;
        }
        return `${anchorSel}//${parts.join('/')}`;
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  // ── Full Absolute XPath ────────────────────────────────────────────────────
  function getAbsoluteXPath(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id && isStableId(el.id)) return `//*[@id="${el.id}"]`;
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.documentElement) {
      let idx = 1;
      let sib = cur.previousElementSibling;
      while (sib) { if (sib.tagName === cur.tagName) idx++; sib = sib.previousElementSibling; }
      parts.unshift(`${cur.tagName.toLowerCase()}[${idx}]`);
      cur = cur.parentElement;
    }
    return '/html/' + parts.join('/');
  }

  // ── Multi-Strategy Candidate Generator v2 with Uniqueness Verification ─────
  function generateCandidateSelectors(el) {
    if (!el || el.nodeType !== 1) return [];

    const candidates = [];
    const tag = el.tagName.toLowerCase();

    function addCandidate(strategy, selector, baseScore, explanation) {
      if (!selector) return;
      let count = 0;
      try {
        count = document.querySelectorAll(selector).length;
      } catch (_) {
        count = 1;
      }
      const isUnique = count === 1;
      const score = isUnique ? baseScore : Math.max(baseScore - 40, 10);
      candidates.push({
        strategy,
        selector,
        score,
        isUnique,
        matchCount: count,
        explanation: `${explanation} (${count} match${count === 1 ? '' : 'es'} in page)`
      });
    }

    // 1. Automation Test Attributes (Priority #1)
    const testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-cy', 'data-qa', 'data-e2e', 'data-id'];
    for (const attr of testAttrs) {
      const val = el.getAttribute(attr);
      if (val && !/\d{5,}/.test(val)) {
        addCandidate('test_id', `[${attr}="${val}"]`, 98, `Dedicated automation test attribute '${attr}'`);
      }
    }

    // 2. Stable ID
    if (el.id && isStableId(el.id)) {
      addCandidate('id', `#${CSS.escape(el.id)}`, 94, `Unique stable ID '#${el.id}'`);
    }

    // 3. ARIA Role & Accessible Name
    const role = el.getAttribute('role');
    const ariaLabel = el.getAttribute('aria-label');
    const textContent = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').substring(0, 40);
    const accessibleName = ariaLabel || (['button', 'a', 'tab'].includes(role || tag) ? textContent : '');

    if (role && accessibleName) {
      addCandidate('role', `role=${role}[name="${accessibleName.replace(/"/g, '\\"')}"]`, 90, `Semantic ARIA role '${role}'`);
    }
    if (ariaLabel) {
      addCandidate('aria', `[aria-label="${ariaLabel.trim().replace(/"/g, '\\"')}"]`, 88, 'Accessible aria-label attribute');
    }

    // 4. Input Label-Bound Relative Selector
    if (['input', 'select', 'textarea'].includes(tag)) {
      const labelText = getLabelForInput(el);
      if (labelText) {
        const cleanLabel = labelText.replace(/[*:]/g, '').trim().replace(/"/g, '\\"');
        if (cleanLabel) {
          addCandidate('label', `label:has-text("${cleanLabel}") ~ ${tag}, label:has-text("${cleanLabel}") ${tag}`, 86, `Label-bound input for '${cleanLabel}'`);
        }
      }

      // 4b. By visible text content (placeholder)
      const placeholder = el.getAttribute('placeholder');
      if (placeholder) {
        addCandidate('placeholder', `${tag}[placeholder="${placeholder.trim().replace(/"/g, '\\"')}"]`, 85, `Input placeholder '${placeholder}'`);
      }

      // 4c. By name attribute
      if (el.name && isStableId(el.name)) {
        addCandidate('name', `${tag}[name="${el.name}"]`, 84, `Form field name '${el.name}'`);
      }

      // 4d. By type+value combination
      const elType = el.getAttribute('type');
      const elValue = el.getAttribute('value');
      if (elType && elValue) {
        addCandidate('type_value', `${tag}[type="${elType}"][value="${elValue}"]`, 78, `Type+value combo '${elType}/${elValue}'`);
      }
    }

    // 5. Text Selector for Buttons, Links, Clickable Elements
    if (textContent && textContent.length <= 35 && !/\n/.test(textContent)) {
      if (['button', 'a', 'summary', 'option'].includes(tag) || role === 'button') {
        const cleanText = textContent.replace(/"/g, '\\"');
        const textSel = ['button', 'a'].includes(tag) ? `${tag}:has-text("${cleanText}")` : `:text("${cleanText}")`;
        addCandidate('text', textSel, 82, `Interactive text match '${cleanText}'`);
      }
    }

    // 6. All data-* attributes found
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.startsWith('data-') && !testAttrs.includes(attr.name) && attr.value && !/\d{5,}/.test(attr.value)) {
        addCandidate('data_attr', `[${attr.name}="${attr.value}"]`, 76, `Custom data attribute '${attr.name}'`);
      }
    }

    // 7. Semantic Stable Classes
    if (el.className && typeof el.className === 'string') {
      const stableClasses = el.className.trim().split(/\s+/).filter(c => isStableClass(c));
      if (stableClasses.length > 0) {
        addCandidate('class', `${tag}.${stableClasses.slice(0, 2).map(c => CSS.escape(c)).join('.')}`, 72, 'Semantic stable CSS classes');
      }
    }

    // 8. Scoped Hierarchy with Parent (by parent+class path)
    let parent = el.parentElement;
    while (parent && parent !== document.body) {
      if (parent.id && isStableId(parent.id)) {
        addCandidate('scoped', `#${CSS.escape(parent.id)} ${tag}`, 68, `Scoped inside stable parent #${parent.id}`);
        break;
      }
      if (parent.getAttribute('data-testid')) {
        addCandidate('scoped', `[data-testid="${parent.getAttribute('data-testid')}"] ${tag}`, 70, 'Scoped inside test-id parent');
        break;
      }
      // parent+class path
      if (el.className && typeof el.className === 'string') {
        const stableClasses = el.className.trim().split(/\s+/).filter(c => isStableClass(c));
        if (stableClasses.length > 0 && parent.className && typeof parent.className === 'string') {
          const parentStable = parent.className.trim().split(/\s+/).filter(c => isStableClass(c));
          if (parentStable.length > 0) {
            const parentCls = `.${CSS.escape(parentStable[0])}`;
            const childCls = `.${stableClasses.slice(0, 2).map(c => CSS.escape(c)).join('.')}`;
            addCandidate('parent_class', `${parentCls} ${childCls}`, 65, `Parent+class path`);
            break;
          }
        }
      }
      parent = parent.parentElement;
    }

    // 9. Relative XPath from nearest stable ancestor
    const relXPath = getRelativeXPath(el);
    if (relXPath) {
      addCandidate('rel_xpath', relXPath, 60, 'Relative XPath from nearest stable ancestor');
    }

    // 10. Clean XPath (text-based for buttons/links)
    if (textContent && ['button', 'a'].includes(tag)) {
      addCandidate('xpath', `//${tag}[contains(text(), '${textContent.replace(/'/g, "\\'")}')]`, 58, 'XPath text locator');
    }

    // 11. Full absolute XPath
    const absXPath = getAbsoluteXPath(el);
    if (absXPath) {
      addCandidate('abs_xpath', absXPath, 30, 'Full absolute XPath');
    }

    // 12. Structural CSS Path Fallback
    const path = [];
    let cur = el;
    while (cur && cur !== document.body) {
      let seg = cur.tagName.toLowerCase();
      if (cur.id && isStableId(cur.id)) {
        path.unshift('#' + CSS.escape(cur.id));
        break;
      }
      const sibs = cur.parentElement ? Array.from(cur.parentElement.children).filter(c => c.tagName === cur.tagName) : [];
      if (sibs.length > 1) {
        seg += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      path.unshift(seg);
      cur = cur.parentElement;
    }
    const cssPath = path.join(' > ');
    addCandidate('css_path', cssPath, 50, 'Full structural CSS path');

    // Deduplicate and sort candidates by score descending
    const seen = new Set();
    const uniqueCandidates = [];
    for (const c of candidates) {
      if (!seen.has(c.selector)) {
        seen.add(c.selector);
        uniqueCandidates.push(c);
      }
    }
    uniqueCandidates.sort((a, b) => b.score - a.score);
    return uniqueCandidates;
  }

  // ── Helpers: XPath, form context ──────────────────────────────────────────
  function getXPath(el) {
    return getAbsoluteXPath(el);
  }

  function getFormContext(el) {
    const form = el.closest('form');
    if (!form) return null;
    return {
      action: form.getAttribute('action') || '',
      method: (form.getAttribute('method') || 'get').toUpperCase(),
      id: form.id || '',
      name: form.getAttribute('name') || '',
      fields: Array.from(form.querySelectorAll('input,select,textarea'))
        .slice(0, 20)
        .map(f => ({
          tag: f.tagName.toLowerCase(),
          name: f.getAttribute('name') || '',
          type: f.getAttribute('type') || f.tagName.toLowerCase(),
          id: f.id || '',
          placeholder: f.getAttribute('placeholder') || ''
        }))
    };
  }

  // ── Infer likely events from element ──────────────────────────────────────
  function inferLikelyEvents(el) {
    const tag = el.tagName.toLowerCase();
    const type = el.getAttribute('type') || '';
    const role = el.getAttribute('role') || '';
    const events = [];

    if (['a', 'button'].includes(tag) || role === 'button' || role === 'link') events.push('click');
    if (['input', 'textarea'].includes(tag) && !['checkbox', 'radio', 'submit', 'button', 'file'].includes(type)) {
      events.push('input', 'change', 'focus', 'blur');
    }
    if (type === 'checkbox' || type === 'radio') events.push('change', 'click');
    if (tag === 'select') events.push('change');
    if (tag === 'form') events.push('submit');
    if (type === 'file') events.push('change');
    if (el.isContentEditable) events.push('input', 'keydown', 'paste');
    if (tag === 'img') events.push('load', 'error');

    // Infer from onclick/event attrs
    if (el.getAttribute('onclick') || el.getAttribute('ng-click') || el.getAttribute('@click')) {
      if (!events.includes('click')) events.push('click');
    }
    return [...new Set(events)];
  }

  // ── Ancestors chain (5 levels) ─────────────────────────────────────────────
  function getAncestors(el, levels = 5) {
    const ancestors = [];
    let cur = el.parentElement;
    let depth = 0;
    while (cur && cur !== document.documentElement && depth < levels) {
      const stableClasses = cur.className && typeof cur.className === 'string'
        ? cur.className.trim().split(/\s+/).filter(c => isStableClass(c)).slice(0, 2).join(' ')
        : '';
      const sel = cur.id && isStableId(cur.id)
        ? `#${cur.id}`
        : stableClasses
          ? `${cur.tagName.toLowerCase()}.${stableClasses.replace(/\s+/g, '.')}`
          : cur.tagName.toLowerCase();
      ancestors.push({
        tag: cur.tagName.toLowerCase(),
        id: cur.id || '',
        class: stableClasses,
        selector: sel
      });
      cur = cur.parentElement;
      depth++;
    }
    return ancestors;
  }

  // ── Frame / Shadow DOM Info ────────────────────────────────────────────────
  function getFrameInfo() {
    const isInFrame = window.self !== window.top;
    let frameSrc = '';
    let frameId = '';
    if (isInFrame) {
      try {
        frameSrc = window.location.href;
        // Try to get the iframe element from parent
        const iframes = window.parent.document.querySelectorAll('iframe');
        for (const iframe of iframes) {
          try {
            if (iframe.contentWindow === window) {
              frameSrc = iframe.src || '';
              frameId = iframe.id || '';
              break;
            }
          } catch (_) {}
        }
      } catch (_) {}
    }
    return { isInFrame, frameId, frameSrc };
  }

  function getShadowInfo(el) {
    let cur = el;
    while (cur) {
      const root = cur.getRootNode();
      if (root instanceof ShadowRoot) {
        return {
          isInShadowDOM: true,
          shadowHost: root.host ? (root.host.id || root.host.tagName.toLowerCase()) : ''
        };
      }
      cur = cur.parentElement;
    }
    return { isInShadowDOM: false, shadowHost: '' };
  }

  // ── Extract Comprehensive Element Metadata v2 ──────────────────────────────
  function extractElementMetadata(el) {
    const rect = el.getBoundingClientRect();
    const comp = window.getComputedStyle(el);
    const tag = el.tagName.toLowerCase();

    // All attributes map
    const allAttributes = {};
    const dataAttributes = {};
    for (const a of Array.from(el.attributes)) {
      allAttributes[a.name] = a.value;
      if (a.name.startsWith('data-')) {
        dataAttributes[a.name] = a.value;
      }
    }

    const candidates = generateCandidateSelectors(el);
    const optimized = candidates[0] || {
      strategy: 'fallback',
      selector: tag,
      score: 30,
      isUnique: false,
      matchCount: 1,
      explanation: 'Fallback'
    };

    const label = (
      el.getAttribute('placeholder') ||
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.getAttribute('alt') ||
      (el.innerText || '').trim().substring(0, 50) ||
      tag
    );

    // Position & dimensions
    const inViewport = (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
    const position = {
      top: Math.round(rect.top),
      left: Math.round(rect.left),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      inViewport
    };

    // Computed styles (most important ones)
    const computedStyles = {
      color: comp.color,
      backgroundColor: comp.backgroundColor,
      fontSize: comp.fontSize,
      fontWeight: comp.fontWeight,
      display: comp.display,
      visibility: comp.visibility,
      opacity: comp.opacity,
      zIndex: comp.zIndex,
      position: comp.position
    };

    // ARIA & Accessibility
    const tabIdx = el.getAttribute('tabindex');
    const isFocusable = (
      ['a', 'button', 'input', 'select', 'textarea'].includes(tag) ||
      el.isContentEditable ||
      (tabIdx !== null && parseInt(tabIdx, 10) >= 0)
    );
    const accessibility = {
      role: el.getAttribute('role') || '',
      ariaLabel: el.getAttribute('aria-label') || '',
      ariaLabelledBy: el.getAttribute('aria-labelledby') || '',
      ariaDescribedBy: el.getAttribute('aria-describedby') || '',
      ariaExpanded: el.getAttribute('aria-expanded') || '',
      ariaSelected: el.getAttribute('aria-selected') || '',
      ariaChecked: el.getAttribute('aria-checked') || '',
      tabIndex: tabIdx || '',
      isFocusable
    };

    // Form info
    const isFormElement = ['input', 'select', 'textarea', 'button'].includes(tag);
    const formEl = el.closest('form');
    const associatedLabel = getLabelForInput(el);
    const formInfo = {
      isFormElement,
      formId: formEl ? (formEl.id || '') : '',
      formName: formEl ? (formEl.getAttribute('name') || '') : '',
      label: associatedLabel || '',
      required: el.hasAttribute('required'),
      pattern: el.getAttribute('pattern') || ''
    };

    // Children summary
    const childTypes = Array.from(el.children).map(c => c.tagName.toLowerCase());
    const children = {
      count: el.children.length,
      types: [...new Set(childTypes)],
      hasText: (el.childNodes && Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent?.trim()))
    };

    // Frame & Shadow info
    const frameBase = getFrameInfo();
    const shadowInfo = getShadowInfo(el);
    const frameInfo = { ...frameBase, ...shadowInfo };

    // Likely events
    const likelyEvents = inferLikelyEvents(el);

    // Ancestors
    const ancestors = getAncestors(el, 5);

    // Playwright code snippets
    const optSel = optimized.selector;
    const playwrightCode = {
      click_python: `await page.locator('${optSel}').click()`,
      click_ts: `await page.locator('${optSel}').click();`,
      fill_python: `await page.locator('${optSel}').fill("value")`,
      fill_ts: `await page.locator('${optSel}').fill('value');`,
      wait_python: `await page.locator('${optSel}').wait_for(state="visible")`,
      assert_python: `await expect(page.locator('${optSel}')).to_be_visible()`,
      assert_ts: `await expect(page.locator('${optSel}')).toBeVisible();`,
      screenshot_python: `await page.locator('${optSel}').screenshot(path='element.png')`,
      get_text_python: `text = await page.locator('${optSel}').inner_text()`,
      get_text_ts: `const text = await page.locator('${optSel}').innerText();`
    };

    const tsCode = `// Click\nawait page.locator('${optSel}').click();\n\n// Fill\nawait page.locator('${optSel}').fill('value');\n\n// Assert visible\nawait expect(page.locator('${optSel}')).toBeVisible();`;

    return {
      // Core existing fields
      tag, tagName: tag,
      id: el.id || '',
      classes: Array.from(el.classList),
      name: el.getAttribute('name') || '',
      type: el.getAttribute('type') || '',
      value: el.value || '',
      placeholder: el.getAttribute('placeholder') || '',
      role: el.getAttribute('role') || '',
      ariaLabel: el.getAttribute('aria-label') || '',
      testId: el.getAttribute('data-testid') || el.getAttribute('data-cy') || '',
      text: (el.innerText || el.textContent || '').trim().substring(0, 100),
      label,
      selector: optSel,
      optimized,
      candidates,
      playwrightCode,
      tsCode,
      // Position & dimensions
      position,
      rect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      },
      // Computed styles
      computedStyles,
      // ARIA & Accessibility
      accessibility,
      // Data attributes
      dataAttributes,
      // All attributes
      allAttributes,
      // Form info
      formInfo,
      // Ancestors
      ancestors,
      // Children
      children,
      // Frame/shadow
      frameInfo,
      // Likely events
      likelyEvents,
      // Legacy / extended fields
      xpath: getXPath(el),
      outerHTML: (el.outerHTML || '').slice(0, 600),
      formContext: getFormContext(el),
      isVisible: (() => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && comp.display !== 'none' && comp.visibility !== 'hidden';
      })(),
      isDisabled: !!el.disabled,
      isContentEditable: el.isContentEditable,
      tabIndex: el.getAttribute('tabindex'),
      href: el.getAttribute('href') || (tag === 'a' ? el.href : ''),
      src: el.getAttribute('src') || '',
      alt: el.getAttribute('alt') || '',
      title: el.getAttribute('title') || '',
      lang: el.getAttribute('lang') || '',
      dir: el.getAttribute('dir') || '',
      parentTag: el.parentElement ? el.parentElement.tagName.toLowerCase() : '',
      parentId: el.parentElement ? (el.parentElement.id || '') : '',
      childCount: el.children ? el.children.length : 0,
      textLength: (el.innerText || el.textContent || '').trim().length,
      viewport: {
        scrollX: window.scrollX,
        scrollY: window.scrollY,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight
      },
      pageUrl: window.location.href,
      pageTitle: document.title,
      timestamp: new Date().toISOString()
    };
  }

  // ── AI Context Generation ──────────────────────────────────────────────────
  function generateAIContext(elementInfo) {
    if (!elementInfo) return '';
    const el = elementInfo;
    const tag = el.tag || el.tagName || 'unknown';
    const id = el.id ? `#${el.id}` : '';
    const cls = (el.classes || []).slice(0, 2).map(c => `.${c}`).join('');
    const optSel = el.selector || '';

    // Determine element type label
    let typeLabel = tag.charAt(0).toUpperCase() + tag.slice(1);
    if (tag === 'button' || el.role === 'button') typeLabel = 'Button';
    else if (tag === 'a') typeLabel = 'Link';
    else if (tag === 'input') {
      const t = el.type || 'text';
      typeLabel = t === 'submit' ? 'Submit Button' : t === 'checkbox' ? 'Checkbox' : t === 'radio' ? 'Radio' : `Input (${t})`;
    }
    else if (tag === 'select') typeLabel = 'Dropdown Select';
    else if (tag === 'textarea') typeLabel = 'Text Area';
    else if (tag === 'img') typeLabel = 'Image';
    else if (tag === 'form') typeLabel = 'Form';

    // Recommended Playwright action
    let action = 'click()';
    if (tag === 'input' && !['submit', 'checkbox', 'radio', 'button'].includes(el.type || '')) action = 'fill("value")';
    else if (el.type === 'checkbox' || el.type === 'radio') action = 'check() / uncheck()';
    else if (tag === 'select') action = 'selectOption("value")';
    else if (tag === 'textarea') action = 'fill("text")';

    // Selector reasoning
    const opt = el.optimized || {};
    const strategyMap = {
      test_id: 'Uses a dedicated test automation attribute — most stable and recommended',
      id: 'Uses a unique stable HTML ID — very reliable',
      aria: 'Uses ARIA label — semantically meaningful and stable',
      role: 'Uses ARIA role with accessible name — semantic and robust',
      label: 'Uses form label association — mirrors how users identify the field',
      placeholder: 'Uses placeholder text — readable but may change',
      name: 'Uses form field name — stable for form submissions',
      text: 'Uses visible text content — human-readable but fragile if text changes',
      class: 'Uses CSS class names — moderate stability',
      scoped: 'Scoped within a stable parent — reduces false matches',
      xpath: 'XPath text locator — fallback, avoid if possible',
      css_path: 'Full structural CSS path — fragile, last resort',
      abs_xpath: 'Absolute XPath — most fragile, avoid'
    };
    const reasoning = strategyMap[opt.strategy] || 'Best available selector from multiple strategies';

    const scenarios = [];
    scenarios.push(`Verify that the element is visible on page load`);
    if (['button', 'a'].includes(tag) || el.role === 'button') {
      scenarios.push(`Test clicking triggers the expected action or navigation`);
      scenarios.push(`Verify element is not disabled when it should be interactive`);
    }
    if (['input', 'textarea'].includes(tag) && !['checkbox', 'radio', 'submit'].includes(el.type || '')) {
      scenarios.push(`Test filling with valid input updates the field value`);
      scenarios.push(`Test validation for empty / invalid input shows error`);
      if (el.formInfo?.required) scenarios.push(`Verify required field validation triggers on form submit`);
    }
    if (el.type === 'checkbox' || el.type === 'radio') {
      scenarios.push(`Test checking/unchecking changes state correctly`);
    }
    if (tag === 'select') {
      scenarios.push(`Test selecting each option produces correct behavior`);
    }
    if (el.accessibility?.ariaLabel || el.accessibility?.role) {
      scenarios.push(`Verify ARIA attributes are present for accessibility compliance`);
    }

    return `## Element: \`${tag}${id}${cls}\`

**Type**: ${typeLabel}
**Best Selector**: \`${optSel}\`
**Recommended Playwright Action**: \`page.locator('${optSel}').${action}\`
**Strategy Used**: ${opt.strategy || 'unknown'} (Score: ${opt.score || 0})

### Element Details
- **Position**: ${el.position ? `${el.position.top}px top, ${el.position.left}px left, ${el.position.width}x${el.position.height}px` : 'unknown'}
- **Visible**: ${el.isVisible ? 'Yes' : 'No'} | **Disabled**: ${el.isDisabled ? 'Yes' : 'No'}
- **In Viewport**: ${el.position?.inViewport ? 'Yes' : 'No'}
${el.text ? `- **Text Content**: "${el.text.substring(0, 60)}"` : ''}
${el.formInfo?.label ? `- **Label**: "${el.formInfo.label}"` : ''}
${el.accessibility?.ariaLabel ? `- **ARIA Label**: "${el.accessibility.ariaLabel}"` : ''}

### Suggested Test Scenarios
${scenarios.map((s, i) => `${i + 1}. ${s}`).join('\n')}

### Selector Reasoning
${reasoning}

### Playwright Snippets
\`\`\`python
# Python (async)
await page.locator('${optSel}').${action}
await expect(page.locator('${optSel}')).to_be_visible()
\`\`\`

\`\`\`typescript
// TypeScript
await page.locator('${optSel}').${action.replace(/\(/, '(').replace(/fill\("value"\)/, "fill('value')")};
await expect(page.locator('${optSel}')).toBeVisible();
\`\`\`
`;
  }

  // ── Full Page Analysis ─────────────────────────────────────────────────────
  function getFullPageAnalysis() {
    const analysis = {
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      totalElements: document.querySelectorAll('*').length,
      interactiveElements: {},
      forms: [],
      buttons: [],
      links: [],
      inputs: [],
      images: [],
      iframes: [],
      headings: []
    };

    // Interactive elements by type
    const interactiveTags = ['button', 'a', 'input', 'select', 'textarea', '[role="button"]', '[role="link"]', '[role="checkbox"]', '[role="radio"]', '[role="tab"]', '[role="menuitem"]'];
    for (const sel of interactiveTags) {
      try {
        const count = document.querySelectorAll(sel).length;
        if (count > 0) analysis.interactiveElements[sel] = count;
      } catch (_) {}
    }

    // Forms
    document.querySelectorAll('form').forEach(form => {
      const fields = Array.from(form.querySelectorAll('input,select,textarea')).map(f => ({
        tag: f.tagName.toLowerCase(),
        name: f.getAttribute('name') || '',
        type: f.getAttribute('type') || f.tagName.toLowerCase(),
        id: f.id || '',
        placeholder: f.getAttribute('placeholder') || '',
        required: f.hasAttribute('required')
      }));
      analysis.forms.push({
        id: form.id || '',
        name: form.getAttribute('name') || '',
        action: form.getAttribute('action') || '',
        method: form.getAttribute('method') || 'get',
        fieldCount: fields.length,
        fields
      });
    });

    // Buttons
    document.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"]').forEach(btn => {
      const text = (btn.innerText || btn.value || btn.getAttribute('aria-label') || '').trim().substring(0, 60);
      analysis.buttons.push({ text, id: btn.id || '', disabled: !!btn.disabled });
    });
    analysis.buttons = analysis.buttons.slice(0, 50);

    // Links
    document.querySelectorAll('a[href]').forEach(a => {
      analysis.links.push({
        text: (a.innerText || '').trim().substring(0, 60),
        href: a.getAttribute('href') || '',
        target: a.getAttribute('target') || ''
      });
    });
    analysis.links = analysis.links.slice(0, 50);

    // Inputs
    document.querySelectorAll('input, select, textarea').forEach(inp => {
      const sel = inp.id && isStableId(inp.id) ? `#${inp.id}` :
        inp.getAttribute('name') ? `[name="${inp.getAttribute('name')}"]` :
        inp.tagName.toLowerCase();
      analysis.inputs.push({
        selector: sel,
        type: inp.getAttribute('type') || inp.tagName.toLowerCase(),
        name: inp.getAttribute('name') || '',
        placeholder: inp.getAttribute('placeholder') || '',
        required: inp.hasAttribute('required')
      });
    });
    analysis.inputs = analysis.inputs.slice(0, 50);

    // Images
    document.querySelectorAll('img').forEach(img => {
      analysis.images.push({
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        width: img.width,
        height: img.height
      });
    });
    analysis.images = analysis.images.slice(0, 30);

    // iframes
    document.querySelectorAll('iframe').forEach(fr => {
      analysis.iframes.push({
        src: fr.getAttribute('src') || '',
        id: fr.id || '',
        name: fr.getAttribute('name') || ''
      });
    });

    // Headings
    document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
      analysis.headings.push({
        level: h.tagName.toLowerCase(),
        text: (h.innerText || '').trim().substring(0, 100)
      });
    });

    return analysis;
  }

  // ── Event Handlers ─────────────────────────────────────────────────────────
  function onMouseMove(e) {
    const el = e.target;
    if (!el || el.id?.startsWith('__hf-ep')) return;
    const r = el.getBoundingClientRect();
    overlay.style.cssText = `
      position:fixed!important;pointer-events:none!important;z-index:2147483647!important;
      border:2px solid #3b82f6!important;background:rgba(59,130,246,0.12)!important;
      border-radius:3px!important;box-sizing:border-box!important;
      top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;
    `;
    const tag = el.tagName.toLowerCase();
    const idPart = el.id && isStableId(el.id) ? `#${el.id}` : '';
    const testPart = el.getAttribute('data-testid') ? ` [data-testid="${el.getAttribute('data-testid')}"]` : '';
    badge.textContent = `<${tag}>${idPart}${testPart} (${Math.round(r.width)}x${Math.round(r.height)})`;
  }

  function onClick(e) {
    const el = e.target;
    if (!el || el.id?.startsWith('__hf-ep')) return;

    if (!isLiveRecord) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    const meta = extractElementMetadata(el);
    selectedElement = meta;

    if (isLiveRecord) {
      showToast('Live Step Recorded: ' + meta.label);
      chrome.runtime.sendMessage({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_click',
        selector: meta.selector,
        label: meta.label,
        metadata: meta
      });
    } else {
      deactivate();
      showToast(`Captured: ${meta.selector} (Score: ${meta.optimized.score})`);
      chrome.runtime.sendMessage({
        type: 'ELEMENT_PICKED',
        selector: meta.selector,
        label: meta.label,
        tagName: meta.tagName,
        nodeId: nodeId,
        candidates: meta.candidates,
        optimized: meta.optimized,
        metadata: meta,
        playwrightCode: meta.playwrightCode
      });
    }
  }

  function onChange(e) {
    if (!isLiveRecord) return;
    const el = e.target;
    if (!el || el.id?.startsWith('__hf-ep')) return;
    const meta = extractElementMetadata(el);

    if (el.type === 'checkbox' || el.type === 'radio') {
      showToast(`Live Recorded: ${el.checked ? 'Checked' : 'Unchecked'}`);
      chrome.runtime.sendMessage({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_check',
        selector: meta.selector,
        label: meta.label,
        action: el.checked ? 'check' : 'uncheck'
      });
    } else {
      showToast('Live Recorded: Fill Input');
      chrome.runtime.sendMessage({
        type: 'LIVE_RECORD_NODE',
        nodeType: 'browser_fill',
        selector: meta.selector,
        label: meta.label,
        value: el.value
      });
    }
  }

  // ── Enhanced: Keyboard Shortcuts, Form Submit, Paste ─────────────────────
  function onKeyDownLive(e) {
    if (e.key === 'Escape') {
      deactivate();
      showToast('Picker cancelled');
      chrome.runtime.sendMessage({ type: 'PICKER_CANCELLED' });
      return;
    }
    // Capture keyboard shortcuts (Ctrl, Alt, Meta combos) in live mode
    if (!isLiveRecord) return;
    if (e.ctrlKey || e.altKey || e.metaKey) {
      const shortcut = [
        e.ctrlKey ? 'Ctrl' : '',
        e.altKey ? 'Alt' : '',
        e.metaKey ? 'Meta' : '',
        e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Meta' ? e.key : ''
      ].filter(Boolean).join('+');
      if (shortcut && e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Meta') {
        showToast(`Live Recorded: Shortcut ${shortcut}`);
        chrome.runtime.sendMessage({
          type: 'LIVE_RECORD_NODE',
          nodeType: 'keyboard_shortcut',
          shortcut,
          label: `Press ${shortcut}`
        });
      }
    }
  }

  function onFormSubmit(e) {
    if (!isLiveRecord) return;
    const form = e.target;
    if (!form || form.id?.startsWith('__hf-ep')) return;
    const sel = form.id && isStableId(form.id) ? `#${form.id}` : 'form';
    showToast('Live Recorded: Form Submit');
    chrome.runtime.sendMessage({
      type: 'LIVE_RECORD_NODE',
      nodeType: 'form_submit',
      selector: sel,
      label: `Submit form${form.id ? ' #' + form.id : ''}`
    });
  }

  function onPaste(e) {
    if (!isLiveRecord) return;
    const el = e.target;
    if (!el || el.id?.startsWith('__hf-ep')) return;
    if (!['input', 'textarea'].includes(el.tagName.toLowerCase()) && !el.isContentEditable) return;
    const meta = extractElementMetadata(el);
    const pastedText = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    showToast('Live Recorded: Paste');
    chrome.runtime.sendMessage({
      type: 'LIVE_RECORD_NODE',
      nodeType: 'browser_paste',
      selector: meta.selector,
      label: meta.label,
      pastedText: pastedText.substring(0, 200)
    });
  }

  function showToast(msg) {
    const existing = document.getElementById('__hf-ep-toast');
    if (existing) existing.remove();
    const t = document.createElement('div');
    t.id = '__hf-ep-toast';
    t.innerHTML = `<span style="color:#22c55e;">&#x2714;</span> <span>${msg}</span>`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }

  // ── Activate / Deactivate ──────────────────────────────────────────────────
  function activate(nid, live = false) {
    if (active) return;
    active = true;
    nodeId = nid;
    isLiveRecord = live;
    createUI();
    document.body.style.cursor = 'crosshair';
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDownLive, true);
    if (live) {
      document.addEventListener('change', onChange, true);
      document.addEventListener('submit', onFormSubmit, true);
      document.addEventListener('paste', onPaste, true);
      banner.innerHTML = '<span class="hf-dot"></span><span>LIVE RECORDING ACTIVE — interact with webpage naturally</span><span style="opacity:0.6;font-size:11px;margin-left:8px;">[ESC to finish]</span>';
    }
  }

  function deactivate() {
    if (!active) return;
    active = false;
    nodeId = null;
    isLiveRecord = false;
    removeUI();
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDownLive, true);
    document.removeEventListener('change', onChange, true);
    document.removeEventListener('submit', onFormSubmit, true);
    document.removeEventListener('paste', onPaste, true);
    document.body.style.cursor = '';
  }

  // ── In-Page Selector Tester ────────────────────────────────────────────────
  function testSelectorOnPage(selector) {
    document.querySelectorAll('.hf-highlight-tester').forEach(el => el.classList.remove('hf-highlight-tester'));
    if (!selector) return { count: 0 };
    try {
      const matches = Array.from(document.querySelectorAll(selector));
      matches.forEach(el => el.classList.add('hf-highlight-tester'));
      if (matches[0]) {
        matches[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return { count: matches.length, success: true };
    } catch (e) {
      return { count: 0, error: e.message };
    }
  }

  // ── Listen for Commands from Extension ─────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'ACTIVATE_PICKER') activate(msg.nodeId || null, false);
    if (msg.type === 'ACTIVATE_LIVE_RECORD') activate(null, true);
    if (msg.type === 'CANCEL_PICKER') deactivate();

    if (msg.type === 'TEST_SELECTOR') {
      const res = testSelectorOnPage(msg.selector);
      sendResponse(res);
      return true;
    }

    if (msg.type === 'GET_PAGE_METRICS') {
      sendResponse({
        url: window.location.href,
        title: document.title,
        elementCount: document.querySelectorAll('*').length
      });
      return true;
    }

    if (msg.type === 'GET_FULL_PAGE_ANALYSIS') {
      try {
        const analysis = getFullPageAnalysis();
        sendResponse({ success: true, analysis });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
      return true;
    }

    if (msg.type === 'GET_AI_CONTEXT') {
      try {
        chrome.storage.local.get(['last_picked_element'], (res) => {
          const meta = res.last_picked_element?.metadata || res.last_picked_element;
          if (meta) {
            const ctx = generateAIContext(meta);
            sendResponse({ success: true, context: ctx });
          } else {
            sendResponse({ success: false, error: 'No element picked yet' });
          }
        });
      } catch (e) {
        sendResponse({ success: false, error: e.message });
      }
      return true;
    }
  });

  chrome.runtime.sendMessage({ type: 'CONTENT_READY' });
})();
