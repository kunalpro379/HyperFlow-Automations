// popup.js — Element Picker & Playwright CodeGen Controller v5.0

const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const btnActivatePicker = document.getElementById('btn-activate-picker');
const btnLiveRecord = document.getElementById('btn-live-record');
const pageUrlElem = document.getElementById('page-url');
const inspectOptSelector = document.getElementById('inspect-opt-selector');
const candidateList = document.getElementById('candidate-list');
const codegenPython = document.getElementById('codegen-python');
const codegenTs = document.getElementById('codegen-ts');
const btnCopyPython = document.getElementById('btn-copy-python');
const btnCopyTs = document.getElementById('btn-copy-ts');
const testSelectorInput = document.getElementById('test-selector-input');
const btnRunTester = document.getElementById('btn-run-tester');
const testerResult = document.getElementById('tester-result');
const metaBox = document.getElementById('element-meta-box');
const metaGrid = document.getElementById('meta-grid');
const btnAiContext = document.getElementById('btn-ai-context');
const btnPageAnalysis = document.getElementById('btn-page-analysis');
const toolsCard = document.getElementById('tools-result-card');
const toolsTitle = document.getElementById('tools-result-title');
const toolsContent = document.getElementById('tools-result-content');
const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

// ── Tab Navigation ────────────────────────────────────────────────────────────
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.getAttribute('data-tab');
    document.getElementById(target)?.classList.add('active');
    if (target === 'tab-history') {
      renderHistory();
    }
  });
});

// ── Load Current Tab Info ─────────────────────────────────────────────────────
async function initTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && pageUrlElem) {
    pageUrlElem.textContent = tab.url || 'Blank page';
  }

  // Load last picked element from extension storage
  chrome.storage.local.get(['last_picked_element'], (res) => {
    if (res.last_picked_element) {
      renderElementDetails(res.last_picked_element);
    }
  });
}
initTab();

// ── Render Picked Element Details ─────────────────────────────────────────────
function renderElementDetails(meta) {
  if (!meta) return;
  const opt = meta.optimized || {};
  const primarySel = opt.selector || meta.selector || 'No selector';
  inspectOptSelector.textContent = primarySel;

  // Render deep element metadata grid if available
  const m = meta.metadata || meta;
  if (metaGrid && m.tag) {
    metaBox.style.display = 'block';
    metaGrid.innerHTML = `
      <div class="kv-item"><div class="kv-key">Tag</div><div class="kv-val">${m.tag}</div></div>
      <div class="kv-item"><div class="kv-key">ID</div><div class="kv-val">${m.id || '—'}</div></div>
      <div class="kv-item"><div class="kv-key">Role</div><div class="kv-val">${m.role || m.accessibility?.role || '—'}</div></div>
      <div class="kv-item"><div class="kv-key">ARIA Label</div><div class="kv-val">${m.aria_label || m.accessibility?.ariaLabel || '—'}</div></div>
      <div class="kv-item"><div class="kv-key">Position</div><div class="kv-val">${m.position ? `${Math.round(m.position.width)}x${Math.round(m.position.height)} @ (${Math.round(m.position.left)},${Math.round(m.position.top)})` : '—'}</div></div>
      <div class="kv-item"><div class="kv-key">Text</div><div class="kv-val">${(m.text || '').slice(0, 25) || '—'}</div></div>
    `;
  }

  // Render candidate selectors
  candidateList.innerHTML = '';
  const candidates = meta.candidates || [];
  if (candidates.length === 0) {
    candidateList.innerHTML = `<div class="code-box">${meta.selector}</div>`;
  } else {
    candidates.forEach((cand, idx) => {
      const row = document.createElement('div');
      row.className = 'candidate-row';
      const isTop = idx === 0;
      row.innerHTML = `
        <div style="flex:1;overflow:hidden;">
          <div style="display:flex;align-items:center;gap:4px;margin-bottom:2px;">
            <span class="badge ${isTop ? 'badge-opt' : 'badge-uniq'}">${cand.strategy}</span>
            <span style="color:#64748b;font-size:10px;">Score: ${cand.score}</span>
            ${cand.isUnique ? '<span class="badge badge-opt">Unique (1)</span>' : `<span class="badge">${cand.matchCount || 1} matches</span>`}
          </div>
          <div class="code-box" style="padding:4px 6px;font-size:10.5px;">${cand.selector}</div>
        </div>
        <button class="btn btn-secondary btn-sm" data-sel="${encodeURIComponent(cand.selector)}" style="margin-left:6px;">Copy</button>
      `;
      candidateList.appendChild(row);
    });

    candidateList.querySelectorAll('button[data-sel]').forEach(b => {
      b.addEventListener('click', (e) => {
        const sel = decodeURIComponent(e.target.getAttribute('data-sel'));
        navigator.clipboard.writeText(sel);
        e.target.textContent = 'Copied!';
        setTimeout(() => e.target.textContent = 'Copy', 1500);
      });
    });
  }

  // Render Playwright Code Snippets
  const sel = primarySel;
  const pyCode = `# Click action\nawait page.locator("${sel}").click()\n\n# Fill action\nawait page.locator("${sel}").fill("value")\n\n# Assert visible\nfrom playwright.async_api import expect\nawait expect(page.locator("${sel}")).to_be_visible()`;
  const tsCode = `// Click action\nawait page.locator('${sel}').click();\n\n// Fill action\nawait page.locator('${sel}').fill('value');\n\n// Assert visible\nawait expect(page.locator('${sel}')).toBeVisible();`;

  codegenPython.textContent = pyCode;
  codegenTs.textContent = tsCode;

  // Pre-fill tester input
  testSelectorInput.value = sel;

  // Save to history
  saveToHistory(meta);
}

// ── Copy buttons ──────────────────────────────────────────────────────────────
btnCopyPython?.addEventListener('click', () => {
  navigator.clipboard.writeText(codegenPython.textContent);
  btnCopyPython.textContent = 'Copied Python Code!';
  setTimeout(() => btnCopyPython.textContent = 'Copy Python Code', 1500);
});

btnCopyTs?.addEventListener('click', () => {
  navigator.clipboard.writeText(codegenTs.textContent);
  btnCopyTs.textContent = 'Copied TypeScript Code!';
  setTimeout(() => btnCopyTs.textContent = 'Copy TypeScript Code', 1500);
});

// ── Activate Picker ───────────────────────────────────────────────────────────
btnActivatePicker?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    alert('Navigate to a regular website first to pick elements.');
    return;
  }
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
  chrome.tabs.sendMessage(tab.id, { type: 'ACTIVATE_PICKER' });
  window.close();
});

btnLiveRecord?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
  chrome.tabs.sendMessage(tab.id, { type: 'ACTIVATE_LIVE_RECORD' });
  window.close();
});

// ── Live Selector Tester ──────────────────────────────────────────────────────
btnRunTester?.addEventListener('click', async () => {
  const selector = testSelectorInput.value.trim();
  if (!selector) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });

  chrome.tabs.sendMessage(tab.id, { type: 'TEST_SELECTOR', selector }, (response) => {
    if (chrome.runtime.lastError || !response) {
      testerResult.textContent = 'Could not reach page script. Please reload the webpage.';
      return;
    }
    if (response.error) {
      testerResult.innerHTML = `<span style="color:#ef4444;">Invalid selector: ${response.error}</span>`;
    } else {
      const count = response.count || 0;
      const statusColor = count === 1 ? '#22c55e' : (count > 1 ? '#eab308' : '#ef4444');
      testerResult.innerHTML = `<span style="color:${statusColor};font-weight:600;">${count} element${count === 1 ? '' : 's'} matched & highlighted on page!</span>`;
    }
  });
});

// ── AI Context Tool ───────────────────────────────────────────────────────────
btnAiContext?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'GET_AI_CONTEXT' }, (res) => {
    toolsCard.style.display = 'block';
    toolsTitle.textContent = 'AI Automation Context';
    if (res && res.success) {
      toolsContent.textContent = res.context;
    } else {
      toolsContent.textContent = res?.error || 'Pick an element first to generate AI context.';
    }
  });
});

// ── Full Page Scan Tool ───────────────────────────────────────────────────────
btnPageAnalysis?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { type: 'GET_FULL_PAGE_ANALYSIS' }, (res) => {
    toolsCard.style.display = 'block';
    toolsTitle.textContent = 'Page Structure Scan';
    if (res && res.success) {
      toolsContent.textContent = JSON.stringify(res.analysis, null, 2);
    } else {
      toolsContent.textContent = res?.error || 'Could not analyze page.';
    }
  });
});

// ── Pick History ──────────────────────────────────────────────────────────────
function saveToHistory(item) {
  chrome.storage.local.get(['pick_history'], (res) => {
    let history = res.pick_history || [];
    const entry = {
      timestamp: new Date().toLocaleTimeString(),
      selector: item.optimized?.selector || item.selector,
      tag: item.tagName || item.tag || 'element',
      url: item.pageUrl || window.location.href,
      full: item
    };
    history.unshift(entry);
    if (history.length > 20) history = history.slice(0, 20);
    chrome.storage.local.set({ pick_history: history });
  });
}

function renderHistory() {
  chrome.storage.local.get(['pick_history'], (res) => {
    const list = res.pick_history || [];
    if (!historyList) return;
    if (list.length === 0) {
      historyList.innerHTML = '<div style="color:#64748b;font-size:11px;">No pick history yet.</div>';
      return;
    }
    historyList.innerHTML = '';
    list.forEach(item => {
      const d = document.createElement('div');
      d.className = 'candidate-row';
      d.style.cursor = 'pointer';
      d.innerHTML = `
        <div style="flex:1;overflow:hidden;">
          <div style="display:flex;gap:4px;align-items:center;">
            <span class="badge">${item.tag}</span>
            <span style="color:#64748b;font-size:9.5px;">${item.timestamp}</span>
          </div>
          <div class="code-box" style="margin-top:2px;padding:3px 6px;font-size:10px;">${item.selector}</div>
        </div>
      `;
      d.addEventListener('click', () => {
        renderElementDetails(item.full);
        tabBtns[1].click(); // switch to inspect tab
      });
      historyList.appendChild(d);
    });
  });
}

btnClearHistory?.addEventListener('click', () => {
  chrome.storage.local.remove(['pick_history'], () => {
    renderHistory();
  });
});

// ── Listen for Picked Element from background ─────────────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'ELEMENT_PICKED') {
    chrome.storage.local.set({ last_picked_element: msg });
    renderElementDetails(msg);
  }
});
