// src/ui/popup.js — OOP Popup & SidePanel Controller (Monochrome Studio Edition)

import { BrowserEnv } from '../shared/browser_env.js';
import { MSG, ENDPOINTS } from '../shared/protocol.js';

class PopupController {
  constructor() {
    this.lastPickedMeta = null;
    this.el = {
      connStatus: document.getElementById('conn-status'),
      pageUrl: document.getElementById('page-url'),
      recCount: document.getElementById('rec-count'),
      recPreview: document.getElementById('rec-preview'),
      optSelector: document.getElementById('inspect-opt-selector'),
      metaBox: document.getElementById('element-meta-box'),
      metaGrid: document.getElementById('meta-grid'),
      candidateList: document.getElementById('candidate-list'),
      codegenPy: document.getElementById('codegen-python'),
      codegenTs: document.getElementById('codegen-ts'),
      testInput: document.getElementById('test-selector-input'),
      testerResult: document.getElementById('tester-result'),
      snapshotQuery: document.getElementById('snapshot-query'),
      toolsCard: document.getElementById('tools-result-card'),
      toolsTitle: document.getElementById('tools-result-title'),
      toolsContent: document.getElementById('tools-result-content'),
      historyList: document.getElementById('history-list'),
      resolveResult: document.getElementById('resolve-result'),
      copyResolved: document.getElementById('btn-copy-resolved')
    };

    this._bindTabs();
    this._bindActions();
    this.init();
  }

  _sendBg(type, params = {}) {
    return new Promise((resolve) => {
      BrowserEnv.api.runtime.sendMessage({ type, target: 'background', params }, (res) => {
        resolve(res || {});
      });
    });
  }

  _bindTabs() {
    const btns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-content');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('active'));
        panels.forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.getAttribute('data-tab');
        document.getElementById(target)?.classList.add('active');
        if (target === 'tab-history') this.renderHistory();
      });
    });
  }

  _bindActions() {
    document.getElementById('btn-activate-picker')?.addEventListener('click', async () => {
      const tab = await BrowserEnv.getActiveTab();
      if (!tab || BrowserEnv.isRestrictedUrl(tab.url)) {
        alert('Navigate to a standard website tab first.');
        return;
      }
      await this._sendBg(MSG.ACTIVATE_PICKER);
      window.close();
    });

    document.getElementById('btn-live-record')?.addEventListener('click', async () => {
      const tab = await BrowserEnv.getActiveTab();
      if (!tab || BrowserEnv.isRestrictedUrl(tab.url)) {
        alert('Navigate to a standard website tab first.');
        return;
      }
      await this._sendBg(MSG.ACTIVATE_LIVE_RECORD);
      window.close();
    });

    document.getElementById('btn-open-sidepanel')?.addEventListener('click', async () => {
      if (!BrowserEnv.supportsSidePanel) {
        this._showToolOutput('Side Panel', 'Side Panel API is unavailable in this browser.');
        return;
      }
      const tab = await BrowserEnv.getActiveTab();
      if (tab?.windowId != null) {
        await BrowserEnv.api.sidePanel.open({ windowId: tab.windowId });
        window.close();
      }
    });

    document.getElementById('btn-clear-rec')?.addEventListener('click', async () => {
      await this._sendBg(MSG.CLEAR_RECORDED_SESSION);
      this.refreshRecordedSteps();
    });

    document.getElementById('btn-copy-top')?.addEventListener('click', (e) => {
      const txt = this.el.optSelector?.textContent || '';
      if (!txt || txt === 'No element picked yet.') return;
      navigator.clipboard.writeText(txt);
      e.target.textContent = 'Copied';
      setTimeout(() => (e.target.textContent = 'Copy'), 1200);
    });

    document.getElementById('btn-optimize-engine')?.addEventListener('click', async (e) => {
      const meta = this.lastPickedMeta?.metadata || this.lastPickedMeta;
      if (!meta) return;
      const prevLabel = e.target.textContent;
      e.target.textContent = 'Optimizing...';
      try {
        const res = await fetch(`${ENDPOINTS.PYTHON_ENGINE}/browser/selector/optimize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(meta)
        });
        const data = await res.json();
        if (data?.success && data.optimized?.selector) {
          const merged = {
            ...this.lastPickedMeta,
            selector: data.optimized.selector,
            optimized: data.optimized,
            candidates: data.candidates || this.lastPickedMeta.candidates
          };
          this.renderElementDetails(merged);
        }
      } catch (_) {}
      e.target.textContent = prevLabel;
    });

    document.getElementById('btn-ai-resolve')?.addEventListener('click', async (e) => {
      const query = this.el.snapshotQuery.value.trim();
      if (!query) {
        this.el.resolveResult.textContent = 'Enter a prompt describing the target element first.';
        return;
      }
      const prevLabel = e.target.textContent;
      e.target.textContent = 'Resolving…';
      e.target.disabled = true;
      this.el.resolveResult.textContent = 'Base Harness Agent is picking the element…';
      try {
        const res = await fetch(`${ENDPOINTS.PYTHON_ENGINE}/browser/query-to-selector`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query })
        });
        const d = await res.json();
        if (d.success && d.selector) {
          this.el.testInput.value = d.selector;
          this.el.resolveResult.innerHTML = `<strong>${d.label || query}</strong> — ${d.strategy || 'ai'} • score ${d.score ?? '—'} • ${d.validated ? 'verified' : 'unverified'}`;
          this._showToolOutput(
            `Agent Resolution: ${d.label || query}`,
            JSON.stringify({
              selector: d.selector,
              eid: d.eid,
              strategy: d.strategy,
              score: d.score,
              validated: d.validated,
              action: d.action,
              reasoning: d.reasoning,
              candidates: (d.candidates || []).slice(0, 8)
            }, null, 2)
          );
        } else {
          this.el.resolveResult.textContent = d.error || 'Could not resolve a selector for that prompt.';
        }
      } catch (_) {
        this.el.resolveResult.textContent = 'Python engine unreachable at :8000 — start the automation backend.';
      }
      e.target.textContent = prevLabel;
      e.target.disabled = false;
    });

    this.el.copyResolved?.addEventListener('click', () => {
      const sel = this.el.testInput.value.trim();
      if (!sel) return;
      navigator.clipboard.writeText(sel);
      this.el.copyResolved.textContent = 'Copied';
      setTimeout(() => (this.el.copyResolved.textContent = 'Copy Selector'), 1200);
    });

    document.getElementById('btn-snapshot')?.addEventListener('click', async () => {
      const query = this.el.snapshotQuery.value.trim();
      const res = await this._sendBg(MSG.GET_FILTERED_SNAPSHOT, { options: { query, maxElements: 20 } });
      this._showToolOutput('Filtered Element Registry (E1..En)', JSON.stringify(res.snapshot || res, null, 2));
    });

    document.getElementById('btn-ai-context')?.addEventListener('click', async () => {
      const res = await this._sendBg(MSG.GET_AI_CONTEXT);
      this._showToolOutput('Semantic Context', res.context || res.error || 'Pick an element first.');
    });

    document.getElementById('btn-cdp-attach')?.addEventListener('click', async () => {
      const res = await this._sendBg(MSG.CDP_ATTACH);
      this._showToolOutput('CDP Attach', JSON.stringify(res, null, 2));
    });

    document.getElementById('btn-cdp-ax')?.addEventListener('click', async () => {
      const res = await this._sendBg(MSG.CDP_AX_TREE, { maxNodes: 40 });
      this._showToolOutput('CDP Accessibility Tree', JSON.stringify(res, null, 2));
    });

    document.getElementById('btn-cdp-net')?.addEventListener('click', async () => {
      const res = await this._sendBg(MSG.CDP_NETWORK_STATUS, { quietMs: 500 });
      this._showToolOutput('CDP Network Idle Status', JSON.stringify(res, null, 2));
    });

    document.getElementById('btn-cdp-shot')?.addEventListener('click', async () => {
      const res = await this._sendBg(MSG.CDP_SCREENSHOT);
      const summary = res.success
        ? { success: true, via: res.via, bytes: res.base64?.length || 0 }
        : res;
      this._showToolOutput('Screenshot Capture', JSON.stringify(summary, null, 2));
    });

    document.getElementById('btn-run-tester')?.addEventListener('click', async () => {
      const selector = this.el.testInput.value.trim();
      if (!selector) return;
      const res = await this._sendBg(MSG.TEST_SELECTOR, { selector });
      if (res.error) {
        this.el.testerResult.innerHTML = `<span style="color:#09090b;font-weight:600;">Error:</span> <span>${res.error}</span>`;
      } else {
        const c = res.count || 0;
        const badgeText = c === 1 ? 'UNIQUE MATCH' : c > 1 ? `${c} MATCHES` : 'NO MATCH';
        this.el.testerResult.innerHTML = `<span class="badge ${c === 1 ? 'badge-opt' : ''}">${badgeText}</span> <span style="margin-left:6px;color:#09090b;font-weight:500;">visible=${res.visible} &middot; enabled=${res.enabled}</span>`;
      }
    });

    document.getElementById('btn-copy-python')?.addEventListener('click', (e) => {
      navigator.clipboard.writeText(this.el.codegenPy.textContent);
      e.target.textContent = 'Copied';
      setTimeout(() => (e.target.textContent = 'Copy Python'), 1200);
    });

    document.getElementById('btn-copy-ts')?.addEventListener('click', (e) => {
      navigator.clipboard.writeText(this.el.codegenTs.textContent);
      e.target.textContent = 'Copied';
      setTimeout(() => (e.target.textContent = 'Copy TS'), 1200);
    });

    document.getElementById('btn-clear-history')?.addEventListener('click', async () => {
      await BrowserEnv.storageRemove(['pick_history']);
      this.renderHistory();
    });
  }

  _showToolOutput(title, content) {
    this.el.toolsCard.style.display = 'block';
    this.el.toolsTitle.textContent = title;
    this.el.toolsContent.textContent = content;
  }

  async init() {
    const tab = await BrowserEnv.getActiveTab();
    if (tab && this.el.pageUrl) {
      this.el.pageUrl.textContent = tab.url || 'Blank page';
    }

    const status = await this._sendBg(MSG.GET_STATUS);
    if (status?.sseConnected) {
      this.el.connStatus.textContent = status.cdpSupported ? 'SSE + CDP' : 'Connected';
      this.el.connStatus.classList.remove('warn');
    } else {
      this.el.connStatus.textContent = status?.cdpSupported ? 'Local CDP' : 'Standalone';
    }

    const { last_picked_element } = await BrowserEnv.storageGet(['last_picked_element']);
    if (last_picked_element) this.renderElementDetails(last_picked_element);

    this.refreshRecordedSteps();
  }

  async refreshRecordedSteps() {
    const res = await this._sendBg(MSG.GET_RECORDED_SESSION);
    const steps = res?.steps || [];
    this.el.recCount.textContent = String(steps.length);
    this.el.recPreview.textContent = steps.length
      ? JSON.stringify(steps.slice(-5).map((s) => ({ type: s.nodeType, label: s.label, selector: s.selector, value: s.value })), null, 2)
      : 'No steps recorded yet.';
  }

  renderElementDetails(meta) {
    if (!meta) return;
    this.lastPickedMeta = meta;
    const opt = meta.optimized || {};
    const primarySel = opt.selector || meta.selector || '';
    this.el.optSelector.textContent = primarySel || 'No selector';
    this.el.testInput.value = primarySel;

    const m = meta.metadata || meta;
    if (m.tag) {
      this.el.metaBox.style.display = 'block';
      this.el.metaGrid.innerHTML = `
        <div class="kv-item"><div class="kv-key">Tag / Role</div><div class="kv-val">${m.tag} / ${m.role || '-'}</div></div>
        <div class="kv-item"><div class="kv-key">Name</div><div class="kv-val">${(m.accessibleName || m.label || '-').slice(0, 32)}</div></div>
        <div class="kv-item"><div class="kv-key">Heading</div><div class="kv-val">${(m.domContext?.nearbyHeading || '-').slice(0, 28)}</div></div>
        <div class="kv-item"><div class="kv-key">Frame / DOM</div><div class="kv-val">${m.frameInfo?.isInFrame ? 'iframe' : 'top'} / ${m.frameInfo?.isInShadowDOM ? 'shadow' : 'light'}</div></div>
      `;
    }

    this.el.candidateList.innerHTML = '';
    const candidates = meta.candidates || [];
    if (!candidates.length) {
      this.el.candidateList.innerHTML = `<div class="code-box">${primarySel}</div>`;
    } else {
      candidates.forEach((cand, idx) => {
        const row = document.createElement('div');
        row.className = 'candidate-row';
        row.innerHTML = `
          <div style="flex:1;overflow:hidden;">
            <div style="display:flex;align-items:center;gap:5px;margin-bottom:4px;">
              <span class="badge ${idx === 0 ? 'badge-opt' : 'badge-uniq'}">${cand.strategy}</span>
              <span style="color:#71717a;font-size:10px;font-weight:500;">Score ${cand.score}</span>
              ${cand.isUnique ? '<span class="badge badge-uniq">Unique</span>' : `<span class="badge">${cand.matchCount} matches</span>`}
            </div>
            <div class="code-box" style="padding:5px 7px;font-size:10.5px;"></div>
          </div>
          <button class="btn btn-secondary btn-sm">Copy</button>
        `;
        row.querySelector('.code-box').textContent = cand.selector;
        const copyBtn = row.querySelector('button');
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(cand.selector);
          copyBtn.textContent = 'Copied';
          setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
        });
        this.el.candidateList.appendChild(row);
      });
    }

    const safe = primarySel.replace(/'/g, "\\'");
    this.el.codegenPy.textContent = `await page.locator('${safe}').click()\nawait page.locator('${safe}').fill("value")\nawait expect(page.locator('${safe}')).to_be_visible()`;
    this.el.codegenTs.textContent = `await page.locator('${safe}').click();\nawait page.locator('${safe}').fill('value');\nawait expect(page.locator('${safe}')).toBeVisible();`;
  }

  async renderHistory() {
    const { pick_history = [] } = await BrowserEnv.storageGet(['pick_history']);
    if (!pick_history.length) {
      this.el.historyList.innerHTML = '<div class="muted-note">No pick history yet.</div>';
      return;
    }
    this.el.historyList.innerHTML = '';
    for (const item of pick_history) {
      const d = document.createElement('div');
      d.className = 'candidate-row';
      d.style.cursor = 'pointer';
      d.innerHTML = `
        <div style="flex:1;overflow:hidden;">
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;">
            <span class="badge badge-opt">${item.tag}</span>
            <span style="color:#71717a;font-size:10px;">${item.timestamp}</span>
          </div>
          <div class="code-box" style="padding:5px 7px;font-size:10.5px;"></div>
        </div>
      `;
      d.querySelector('.code-box').textContent = item.selector || '';
      d.addEventListener('click', () => {
        this.renderElementDetails(item.full);
        document.querySelector('[data-tab="tab-inspect"]')?.click();
      });
      this.el.historyList.appendChild(d);
    }
  }
}

new PopupController();
