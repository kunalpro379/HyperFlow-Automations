// content.js — Element Picker v4
// Controlled by background.js (which is controlled by the Dashboard).
// Waits for ACTIVATE_PICKER message, then lets user click any element.

(function () {
  // Guard: don't double-inject
  if (window.__EP_INITIALIZED) return;
  window.__EP_INITIALIZED = true;

  let active = false;
  let nodeId = null;
  let isLiveRecord = false;

  // ── Inject styles ────────────────────────────────────────────────────────────

  if (!document.getElementById('__ep-style')) {
    const style = document.createElement('style');
    style.id = '__ep-style';
    style.textContent = `
      #__ep-overlay {
        position: fixed !important;
        pointer-events: none !important;
        z-index: 2147483647 !important;
        border: 3px solid #ef4444 !important;
        background: rgba(239,68,68,0.08) !important;
        border-radius: 3px !important;
        box-sizing: border-box !important;
        box-shadow: 0 0 0 1px rgba(239,68,68,0.4), 0 0 12px rgba(239,68,68,0.25) !important;
        transition: top 0.05s, left 0.05s, width 0.05s, height 0.05s !important;
      }
      #__ep-tooltip {
        position: fixed !important;
        z-index: 2147483647 !important;
        background: #111827 !important;
        color: #f9fafb !important;
        padding: 5px 10px !important;
        border-radius: 6px !important;
        border: 1px solid rgba(239,68,68,0.4) !important;
        font-family: 'Courier New', monospace !important;
        font-size: 11px !important;
        pointer-events: none !important;
        max-width: 320px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        letter-spacing: 0.2px !important;
        line-height: 1.6 !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
      }
      #__ep-banner {
        position: fixed !important;
        top: 12px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        z-index: 2147483647 !important;
        background: #111827 !important;
        color: #f9fafb !important;
        padding: 10px 20px !important;
        border-radius: 24px !important;
        border: 1px solid rgba(239,68,68,0.5) !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        letter-spacing: 0.2px !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.4), 0 0 0 1px rgba(239,68,68,0.3) !important;
        white-space: nowrap !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
      }
      #__ep-banner .ep-dot {
        width: 8px; height: 8px;
        background: #ef4444;
        border-radius: 50%;
        animation: ep-blink 1s infinite;
        display: inline-block;
        box-shadow: 0 0 6px rgba(239,68,68,0.6);
      }
      @keyframes ep-blink { 0%,100%{opacity:1} 50%{opacity:0.2} }
      #__ep-toast {
        position: fixed !important;
        top: 12px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        z-index: 2147483647 !important;
        background: #111827 !important;
        color: #f9fafb !important;
        padding: 10px 20px !important;
        border-radius: 24px !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.4) !important;
      }
    `;

    document.head.appendChild(style);
  }

  // ── DOM elements ─────────────────────────────────────────────────────────────
  let overlay, tooltip, banner;

  function createUI() {
    overlay = document.createElement('div');
    overlay.id = '__ep-overlay';
    document.body.appendChild(overlay);

    tooltip = document.createElement('div');
    tooltip.id = '__ep-tooltip';
    document.body.appendChild(tooltip);

    banner = document.createElement('div');
    banner.id = '__ep-banner';
    banner.innerHTML = '<span class="ep-dot"></span>Picker active — click any element to capture it &nbsp;<span style="opacity:0.5;font-weight:400">ESC to cancel</span>';
    document.body.appendChild(banner);
  }

  function removeUI() {
    overlay?.remove(); overlay = null;
    tooltip?.remove(); tooltip = null;
    banner?.remove();  banner = null;
  }

  // ── Helper: Detect dynamic IDs (React useId, MUI, Ember, GUIDs, hashes) ───────
  function isStableId(id) {
    if (!id || typeof id !== 'string') return false;
    id = id.trim();
    if (id.length < 2 || id.length > 50) return false;

    // React 18 useId / dynamic patterns e.g. :r0:, :r1a:
    if (/:r[0-9a-z]+:/i.test(id)) return false;

    // Dynamic UUIDs / GUIDs
    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(id)) return false;

    // Dynamic frameworks & generator prefixes/suffixes
    const dynamicPatterns = [
      /-\d+$/, /_\d+$/, /^\d+/, /\d{4,}/,
      /^id[-_]?\d+/i, /^ember\d+/i, /^input[-_]?\d+/i, /^btn[-_]?\d+/i,
      /^component[-_]?/i, /^guid[-_]?/i, /^chakra[-_]?/i, /^headlessui[-_]?/i,
      /^mui[-_]?/i, /^css[-_]?/i, /^jsx[-_]?/i, /^ng[-_]?/i, /^v[-_]?\d+/i
    ];
    for (const pat of dynamicPatterns) {
      if (pat.test(id)) return false;
    }

    // Pure hex or random string e.g. "a1b2c3d4"
    if (/^[a-f0-9]{8,}$/i.test(id)) return false;

    return true;
  }

  // ── Helper: Detect stable, non-hashed CSS class names ─────────────────────────
  function isStableClass(cls) {
    if (!cls || typeof cls !== 'string') return false;
    cls = cls.trim();
    if (cls.length < 2 || cls.length > 40) return false;

    // Reject Tailwind dynamic values e.g. top-[10px], w-1/2, bg-[#fff]
    if (/[\[\]\/\:\%]/.test(cls)) return false;

    // Reject CSS module / styled-components hashes e.g. css-1a2b3c, sc-bdVaJa, module__3x4y
    if (/^css-[a-z0-9]+/i.test(cls)) return false;
    if (/^sc-[a-z0-9]+/i.test(cls)) return false;
    if (/__[a-z0-9]{5,}/i.test(cls)) return false;
    if (/\b[a-z0-9]{6,12}\b/i.test(cls) && !/[-_]/.test(cls) && /\d/.test(cls)) return false;

    return true;
  }

  // ── Helper: Locate semantic label text for form inputs ─────────────────────────
  function getLabelForInput(el) {
    if (!['input', 'select', 'textarea'].includes(el.tagName.toLowerCase())) return null;

    // 1. Explicit <label for="id">
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl && lbl.innerText?.trim()) return lbl.innerText.trim();
    }

    // 2. Parent <label>
    const parentLabel = el.closest('label');
    if (parentLabel) {
      const clone = parentLabel.cloneNode(true);
      clone.querySelectorAll('input, select, textarea').forEach(i => i.remove());
      const txt = clone.innerText?.trim();
      if (txt) return txt;
    }

    // 3. Sibling or parent container label (e.g. form group)
    const container = el.closest('.form-group, .form-field, .field, .input-group, div, section, p');
    if (container) {
      const lbl = container.querySelector('label, .label, span.title, [class*="label"]');
      if (lbl && lbl.innerText?.trim()) return lbl.innerText.trim();
    }

    return null;
  }

  // ── Smart Resilient Selector Generator ────────────────────────────────────────
  function getSelector(el) {
    if (!el || el.nodeType !== 1) return '';

    const tag = el.tagName.toLowerCase();

    // 1. Check for Test / Automation Attributes (Highest Priority for E2E / Playwright)
    const testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-cy', 'data-qa', 'data-e2e', 'data-id'];
    for (const attr of testAttrs) {
      const val = el.getAttribute(attr);
      if (val && !/\d{5,}/.test(val)) {
        const s = `[${attr}="${val}"]`;
        if (document.querySelectorAll(s).length === 1) return s;
      }
    }

    // 2. Form Input Label-Bound Semantic Matching (Prevents position/reordering issues!)
    if (['input', 'select', 'textarea'].includes(tag)) {
      const labelText = getLabelForInput(el);
      if (labelText && labelText.length < 50) {
        const cleanLabel = labelText.replace(/[*:]/g, '').trim().replace(/"/g, '\\"');
        if (cleanLabel) {
          // Check placeholder matching label
          const placeholder = el.getAttribute('placeholder');
          if (placeholder && placeholder.trim()) {
            const s = `${tag}[placeholder*="${placeholder.trim()}"]`;
            if (document.querySelectorAll(s).length === 1) return s;
          }

          // Check aria-label matching label
          const aria = el.getAttribute('aria-label');
          if (aria && aria.trim()) {
            const s = `[aria-label*="${aria.trim()}"]`;
            if (document.querySelectorAll(s).length === 1) return s;
          }

          // Label text relative selector (Resilient to position changes!)
          const sLabel = `label:has-text("${cleanLabel}") ~ ${tag}, label:has-text("${cleanLabel}") ${tag}`;
          return sLabel;
        }
      }

      // Name or Autocomplete attribute
      if (el.name && isStableId(el.name)) {
        const s = `${tag}[name="${el.name}"]`;
        if (document.querySelectorAll(s).length === 1) return s;
      }
      const auto = el.getAttribute('autocomplete');
      if (auto && isStableId(auto)) {
        const s = `${tag}[autocomplete*="${auto}"]`;
        if (document.querySelectorAll(s).length === 1) return s;
      }
    }

    // 3. Accessibility / Semantic Attributes (aria-label, placeholder, alt, title)
    const ariaLabel = el.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim().length > 1 && ariaLabel.trim().length < 60) {
      const s = `[aria-label="${ariaLabel.trim()}"]`;
      if (document.querySelectorAll(s).length === 1) return s;
    }

    const placeholder = el.getAttribute('placeholder');
    if (placeholder && placeholder.trim()) {
      const s = `${tag}[placeholder="${placeholder.trim()}"]`;
      if (document.querySelectorAll(s).length === 1) return s;
    }

    const alt = el.getAttribute('alt');
    if (alt && alt.trim()) {
      const s = `${tag}[alt="${alt.trim()}"]`;
      if (document.querySelectorAll(s).length === 1) return s;
    }

    // 3. Form Field Name or Unique Input Type
    if (['input', 'select', 'textarea', 'button'].includes(tag)) {
      if (el.name && isStableId(el.name)) {
        const s = `${tag}[name="${el.name}"]`;
        if (document.querySelectorAll(s).length === 1) return s;
      }
      if (el.type && !['text', 'hidden'].includes(el.type)) {
        const val = el.value || el.getAttribute('value');
        if (val && val.trim().length < 30) {
          const s = `${tag}[type="${el.type}"][value="${val.trim()}"]`;
          if (document.querySelectorAll(s).length === 1) return s;
        }
      }
    }

    // 4. Playwright Text Matching for Buttons, Links, Clickable Elements
    const textContent = el.innerText?.trim() || el.textContent?.trim();
    if (textContent && textContent.length > 0 && textContent.length <= 40 && !/\n/.test(textContent)) {
      if (['button', 'a', 'label', 'summary', 'option', 'h1', 'h2', 'h3'].includes(tag) ||
          el.getAttribute('role') === 'button' ||
          el.getAttribute('role') === 'tab' ||
          el.onclick) {

        const cleanText = textContent.replace(/"/g, '\\"');
        const textSelector = ['button', 'a'].includes(tag) ? `${tag}:has-text("${cleanText}")` : `:text("${cleanText}")`;
        return textSelector;
      }
    }

    // 5. Stable ID (STRICT VERIFICATION)
    if (el.id && isStableId(el.id)) {
      const s = '#' + CSS.escape(el.id);
      if (document.querySelectorAll(s).length === 1) return s;
    }

    // 6. Stable Semantic Class Names
    if (el.className && typeof el.className === 'string') {
      const stableClasses = el.className.trim().split(/\s+/).filter(c => isStableClass(c));
      if (stableClasses.length > 0) {
        const s = tag + '.' + stableClasses.slice(0, 2).map(c => CSS.escape(c)).join('.');
        if (document.querySelectorAll(s).length === 1) return s;
      }
    }

    // 7. Scoped Ancestor Selector
    let parent = el.parentElement;
    while (parent && parent !== document.body) {
      if (parent.id && isStableId(parent.id)) {
        const parentSel = '#' + CSS.escape(parent.id);
        const subSel = getSubSelector(el);
        const scoped = `${parentSel} ${subSel}`;
        if (document.querySelectorAll(scoped).length === 1) return scoped;
        break;
      }
      if (parent.getAttribute('data-testid')) {
        const parentSel = `[data-testid="${parent.getAttribute('data-testid')}"]`;
        const subSel = getSubSelector(el);
        const scoped = `${parentSel} ${subSel}`;
        if (document.querySelectorAll(scoped).length === 1) return scoped;
        break;
      }
      parent = parent.parentElement;
    }

    // 8. Structural Path Fallback (ignoring dynamic IDs!)
    const path = [];
    let cur = el;
    while (cur && cur !== document.body) {
      let seg = cur.tagName.toLowerCase();
      if (cur.id && isStableId(cur.id)) {
        path.unshift('#' + CSS.escape(cur.id));
        break;
      }
      const sibs = cur.parentElement
        ? Array.from(cur.parentElement.children).filter(c => c.tagName === cur.tagName)
        : [];
      if (sibs.length > 1) {
        seg += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      path.unshift(seg);
      cur = cur.parentElement;
    }
    return path.join(' > ');
  }

  function getSubSelector(el) {
    const tag = el.tagName.toLowerCase();
    if (el.name && isStableId(el.name)) return `${tag}[name="${el.name}"]`;
    if (el.getAttribute('aria-label')) return `[aria-label="${el.getAttribute('aria-label')}"]`;
    if (el.getAttribute('placeholder')) return `${tag}[placeholder="${el.getAttribute('placeholder')}"]`;
    if (el.innerText?.trim() && ['button','a'].includes(tag)) return `${tag}:has-text("${el.innerText.trim()}")`;
    const sibs = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.tagName === el.tagName) : [];
    if (sibs.length > 1) return `${tag}:nth-of-type(${sibs.indexOf(el) + 1})`;
    return tag;
  }

  function getLabel(el) {
    return (
      el.getAttribute('placeholder') ||
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.getAttribute('alt') ||
      el.innerText?.trim().slice(0, 60) ||
      el.tagName.toLowerCase()
    );
  }

  // ── Event handlers ───────────────────────────────────────────────────────────
  function onMouseMove(e) {
    const el = e.target;
    if (!el || el.id?.startsWith('__ep')) return;
    const r = el.getBoundingClientRect();
    overlay.style.cssText = `
      position:fixed!important;pointer-events:none!important;z-index:2147483647!important;
      border:2px solid #ef4444!important;background:rgba(239,68,68,0.15)!important;
      border-radius:2px!important;box-sizing:border-box!important;
      top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;
    `;
    const tag = el.tagName.toLowerCase();
    const idPart = el.id ? ` #${el.id}` : '';
    const clsPart = el.className && typeof el.className === 'string'
      ? ' .' + el.className.trim().split(/\s+/).slice(0,2).join('.') : '';
    tooltip.innerHTML = `&lt;${tag}&gt;${idPart}${clsPart}`;

    let ty = r.bottom + 6, tx = r.left;
    if (ty + 30 > window.innerHeight) ty = r.top - 30;
    if (tx + 340 > window.innerWidth) tx = window.innerWidth - 345;
    tooltip.style.cssText = `
      position:fixed!important;z-index:2147483647!important;background:#111827!important;
      color:#f9fafb!important;padding:4px 8px!important;border-radius:4px!important;
      font-family:'Courier New',monospace!important;font-size:11px!important;
      pointer-events:none!important;top:${ty}px;left:${tx}px;
    `;
  }

  function onClick(e) {
    const el = e.target;
    if (!el || el.id?.startsWith('__ep')) return;
    
    // In normal mode we prevent default. In live record we let it happen so they can use the site!
    if (!isLiveRecord) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    const selector = getSelector(el);
    const label    = getLabel(el);
    const tagName  = el.tagName.toLowerCase();

    if (isLiveRecord) {
      showToast('Live: Click recorded');
      chrome.runtime.sendMessage({ type: 'LIVE_RECORD_NODE', nodeType: 'browser_click', selector, label, tagName });
    } else {
      deactivate();
      showToast('Captured — selector sent to Dashboard');
      chrome.runtime.sendMessage({ type: 'ELEMENT_PICKED', selector, label, tagName, nodeId });
    }
  }

  function onChange(e) {
    if (!isLiveRecord) return;
    const el = e.target;
    if (!el || el.id?.startsWith('__ep')) return;
    const selector = getSelector(el);
    const label    = getLabel(el);
    let value = el.value;
    if (el.type === 'checkbox' || el.type === 'radio') {
      value = el.checked;
      showToast(`Live: ${el.checked ? 'Checked' : 'Unchecked'}`);
      chrome.runtime.sendMessage({ type: 'LIVE_RECORD_NODE', nodeType: 'browser_check', selector, label, action: el.checked ? 'check' : 'uncheck' });
    } else {
      showToast('Live: Input recorded');
      chrome.runtime.sendMessage({ type: 'LIVE_RECORD_NODE', nodeType: 'browser_fill', selector, label, value });
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      deactivate();
      showToast(isLiveRecord ? 'Live Recording Stopped' : 'Picker cancelled');
      chrome.runtime.sendMessage({ type: 'PICKER_CANCELLED' });
    } else if (isLiveRecord && e.key === 'Enter') {
      const el = e.target;
      const selector = el ? getSelector(el) : '';
      showToast('Live: Enter key recorded');
      chrome.runtime.sendMessage({ type: 'LIVE_RECORD_NODE', nodeType: 'browser_press', selector, key: 'Enter' });
    }
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.id = '__ep-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  // ── Activate / Deactivate ────────────────────────────────────────────────────
  function activate(nid, live = false) {
    if (active) return;
    active = true;
    nodeId = nid;
    isLiveRecord = live;
    createUI();
    if (live) {
      banner.innerHTML = '<span class="ep-dot"></span>LIVE RECORD ACTIVE — use the page normally. &nbsp;<span style="opacity:0.5;font-weight:400">ESC to stop</span>';
      // Do not block cursor in live record
      document.body.style.cursor = 'crosshair';
      document.addEventListener('change', onChange, true);
    } else {
      document.body.style.cursor = 'crosshair';
    }
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click',     onClick,     true);
    document.addEventListener('keydown',   onKeydown,   true);
  }

  function deactivate() {
    if (!active) return;
    active = false;
    nodeId = null;
    isLiveRecord = false;
    removeUI();
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click',     onClick,     true);
    document.removeEventListener('keydown',   onKeydown,   true);
    document.removeEventListener('change',    onChange,    true);
    document.body.style.cursor = '';
  }

  // ── Listen for commands from background.js ───────────────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'ACTIVATE_PICKER')  activate(msg.nodeId || null, false);
    if (msg.type === 'ACTIVATE_LIVE_RECORD') activate(null, true);
    if (msg.type === 'CANCEL_PICKER')    deactivate();
  });

  // Auto-activate if background already sent the signal before this script loaded
  chrome.runtime.sendMessage({ type: 'CONTENT_READY' });

})();
