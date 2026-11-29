import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair, Camera, Wand2, Compass, Bandage, Sparkles,
  Braces, Code2, MonitorSmartphone, Loader2, ChevronDown, ChevronUp,
  Play, Disc, Square, ListPlus,
} from 'lucide-react';
import {
  activatePicker, activateDesktopPicker, activateLiveRecord, deactivatePicker,
  browserSnapshot,
  browserResolveSelector, browserHealStep, browserExploreStep,
  automationOptimize, automationStatus,
  browserCompile, browserCodegen, API_BASE,
} from './client';

const TOOL = {
  pick: { icon: Crosshair, label: 'Pick', title: 'Pick element in Chrome (Element Registry)' },
  desktop: { icon: MonitorSmartphone, label: 'Desk', title: 'Pick Windows desktop element' },
  record: { icon: Disc, label: 'Record', title: 'Live-record browser actions as editable steps' },
  snapshot: { icon: Camera, label: 'Snap', title: 'Fetch live E1..En element snapshot' },
  resolve: { icon: Wand2, label: 'Resolve', title: 'Natural language → element step (Harness resolver)' },
  explore: { icon: Compass, label: 'Explore', title: 'Plan next browser step for a goal' },
  heal: { icon: Bandage, label: 'Heal', title: 'Self-heal last failed browser step' },
  optimize: { icon: Sparkles, label: 'Optimize', title: 'Background selector optimization job' },
  compile: { icon: Braces, label: 'Compile', title: 'Compile recorded steps → WorkflowDSL' },
  codegen: { icon: Code2, label: 'Codegen', title: 'Generate Playwright script from steps' },
};

/**
 * Browser automation toolkit strip for chat surfaces.
 * onPostCard(card) — push a renderable card into the chat message list.
 * steps — current browser_step cards (used by Compile/Codegen).
 * lastFailedStep — most recent failed browser step (used by Heal).
 */
export default function BrowserToolkit({
  isDark = false, nodeId, disabled = false, steps = [], lastFailedStep = null,
  onPostCard, onStatus, onCommitAll, committedSteps = [],
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // 'resolve' | 'explore' | 'heal' | 'optimize'
  const [query, setQuery] = useState('');
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordCount, setRecordCount] = useState(0);
  const pickTimer = useRef(null);
  const pickES = useRef(null);
  const recordES = useRef(null);
  const recordCountRef = useRef(0);

  // Close any open picker/record SSE listeners on unmount
  useEffect(() => () => {
    const wasRecording = !!recordES.current;
    try { pickES.current?.close(); } catch {}
    try { recordES.current?.close(); } catch {}
    clearTimeout(pickTimer.current);
    if (wasRecording) { try { deactivatePicker(); } catch {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accent = isDark ? '#38bdf8' : '#0284c7';
  const border = isDark ? '#27272e' : '#e5e7eb';
  const bg = isDark ? '#18181c' : '#ffffff';
  const muted = isDark ? '#a1a1aa' : '#52525b';
  const faint = isDark ? '#71717a' : '#9ca3af';

  const post = (card) => onPostCard?.({ role: 'assistant', ...card });
  const status = (t) => onStatus?.(t);
  const inp = {
    flex: 1, fontSize: '11.5px', fontFamily: 'inherit', borderRadius: '6px',
    border: `1px solid ${border}`, padding: '6px 9px', outline: 'none',
    color: isDark ? '#f4f4f5' : '#18181b', background: isDark ? '#0f0f12' : '#ffffff',
  };

  const getSnapshot = async () => {
    const res = await browserSnapshot({ maxElements: 25, ...(nodeId ? { nodeId } : {}) });
    const data = await res.json().catch(() => ({}));
    if (!data.success && !data.snapshot) throw new Error(data.error || 'Snapshot failed — is the ElementPicker extension connected?');
    return data;
  };

  const run = async (key, fn) => {
    if (busy) return;
    setBusy(key);
    try { await fn(); }
    catch (e) { post({ type: 'browser_result', kind: 'error', title: TOOL[key]?.label || key, body: String(e?.message || e) }); }
    finally { setBusy(''); }
  };

  // ── Actions ──────────────────────────────────────────────────────────────
  const doPick = () => run('pick', async () => {
    await activatePicker(nodeId);
    post({ type: 'browser_result', kind: 'info', title: 'Element Picker', body: 'Picker armed — click any element in the Chrome tab to capture it as a browser step.' });
    status('Picker armed…');
    try {
      pickES.current?.close();
      const es = new EventSource(`${API_BASE}/api/stream`);
      pickES.current = es;
      const finish = () => { es.close(); pickES.current = null; clearTimeout(pickTimer.current); };
      es.addEventListener('element_picked', (ev) => {
        try {
          const d = JSON.parse(ev.data || '{}');
          post({
            type: 'browser_step',
            step: {
              action: 'click', target: d.selector || '', label: d.label || d.tagName || 'Picked element',
              value: '', ok: true, source: 'picker',
            },
          });
          status('Element captured');
        } catch {}
        finish();
      });
      pickTimer.current = setTimeout(finish, 90000);
    } catch {}
  });

  const doDesktopPick = () => run('desktop', async () => {
    await activateDesktopPicker(nodeId);
    post({ type: 'browser_result', kind: 'info', title: 'Desktop Picker', body: 'Windows desktop element picker launched.' });
  });

  // ── Live record: extension broadcasts live_record_node over :3000/api/stream ──
  const mapRecordAction = (nt, action) => {
    let a = String(action || nt || '').toLowerCase().replace(/^browser_/, '');
    if (['open', 'goto', 'navigate', 'new_tab'].includes(a)) return 'navigate';
    if (['input', 'type', 'type_text', 'set_value'].includes(a)) return 'fill';
    if (['dblclick', 'double'].includes(a)) return 'double_click';
    if (['api_request', 'api'].includes(a)) return 'navigate';
    const ok = ['click', 'fill', 'clear_fill', 'type_slowly', 'select', 'check', 'uncheck',
      'hover', 'press', 'key_combination', 'extract_text', 'extract_html', 'navigate',
      'go_back', 'reload', 'scroll', 'scroll_to', 'wait', 'wait_visible', 'wait_for_url',
      'screenshot', 'get_attribute', 'drag_drop', 'submit_form', 'file_upload', 'double_click', 'right_click'];
    return ok.includes(a) ? a : 'click';
  };

  const recordStepFromEvent = (d) => {
    const nt = d.nodeType || d.node_type || '';
    const action = mapRecordAction(nt, d.action);
    const isNav = action === 'navigate';
    return {
      action,
      target: isNav ? '' : (d.selector || ''),
      eid: '',
      value: isNav ? (d.url || d.value || '') : (d.value ?? d.key ?? d.url ?? ''),
      label: d.label || (isNav ? `Navigate → ${d.url || ''}` : `${action} ${d.selector || d.label || ''}`),
      selector: d.selector || '',
      ok: true,
      source: 'record',
      recordedAt: Date.now(),
    };
  };

  const stopRecording = async (silent = false) => {
    try { recordES.current?.close(); } catch {}
    recordES.current = null;
    try { await deactivatePicker(); } catch {}
    setRecording(false);
    if (!silent) {
      post({ type: 'browser_result', kind: 'info', title: 'Recording stopped', body: `Captured ${recordCountRef.current} editable step(s) — review, edit, then Compile or Codegen.` });
      status(`Recorded ${recordCountRef.current} steps`);
    }
  };

  const toggleRecord = async () => {
    if (recording) { await stopRecording(); return; }
    try {
      await activateLiveRecord();
      recordCountRef.current = 0;
      setRecordCount(0);
      setRecording(true);
      post({ type: 'browser_result', kind: 'info', title: 'Live Recording', body: 'Recording armed — interact with the Chrome tab. Each action becomes an editable step card. Press Record again to stop.' });
      status('Recording…');
      try { recordES.current?.close(); } catch {}
      const es = new EventSource(`${API_BASE}/api/stream`);
      recordES.current = es;
      es.addEventListener('live_record_node', (ev) => {
        try {
          const d = JSON.parse(ev.data || '{}');
          recordCountRef.current += 1;
          setRecordCount(recordCountRef.current);
          post({ type: 'browser_step', step: recordStepFromEvent(d) });
        } catch {}
      });
    } catch (e) {
      post({ type: 'browser_result', kind: 'error', title: 'Record failed', body: String(e?.message || e) });
    }
  };

  const doSnapshot = () => run('snapshot', async () => {
    const data = await getSnapshot();
    const snap = data.snapshot || {};
    const elements = snap.elements || data.llm_context?.elements || [];
    post({
      type: 'browser_snapshot',
      title: `Snapshot — ${snap.title || 'active tab'}`,
      url: snap.url || '',
      count: elements.length,
      elements: elements.slice(0, 30).map(e => ({
        eid: e.eid || e.id, label: e.label || e.name || e.accessibleName || e.text || '', action: e.action || e.role || '', tag: e.tag || '',
      })),
    });
    status(`Snapshot: ${elements.length} elements`);
  });

  const doResolve = () => run('resolve', async () => {
    const q = (query || goal || '').trim();
    if (!q) { post({ type: 'browser_result', kind: 'error', title: 'Resolve', body: 'Enter a target description first (e.g. "the login button").' }); return; }
    const snapData = await getSnapshot().catch(() => null);
    const snapshot = snapData?.snapshot || snapData?.llm_context || {};
    const res = await browserResolveSelector({ query: q, snapshot, ...(nodeId ? { nodeId } : {}) });
    const data = await res.json().catch(() => ({}));
    if (!data.element_id) {
      post({
        type: 'browser_result',
        kind: data.need_more_context ? 'info' : 'error',
        title: data.need_more_context ? 'Resolver needs more context' : 'Resolve failed',
        body: data.reasoning || data.error || 'No matching element in the current snapshot. Try Snapshot first or rephrase the target.',
      });
      return;
    }
    post({
      type: 'browser_step',
      step: {
        action: data.action || 'click',
        target: data.element_id || '',
        eid: data.element_id || '',
        label: data.label || data.reasoning || q,
        reasoning: data.reasoning || '',
        confidence: data.confidence,
        value: '', ok: true, source: 'resolve',
      },
    });
    setMode(null); setQuery('');
    status(`Resolved → ${data.element_id || '?'}`);
  });

  const doExplore = () => run('explore', async () => {
    const g = (goal || query || '').trim();
    if (!g) { post({ type: 'browser_result', kind: 'error', title: 'Explore', body: 'Enter a browser goal first.' }); return; }
    const snapData = await getSnapshot().catch(() => null);
    const snapshot = snapData?.snapshot || snapData?.llm_context || {};
    const res = await browserExploreStep({ goal: g, history: steps.map(s => s.step || {}), snapshot, ...(nodeId ? { nodeId } : {}) });
    const data = await res.json().catch(() => ({}));
    if (data.done) {
      post({ type: 'browser_result', kind: 'info', title: 'Explore — goal status', body: data.final_summary || data.reasoning || data.error || 'Planner reports done.' });
    } else if (data.element_id || data.action) {
      post({
        type: 'browser_step',
        step: {
          action: data.action || 'click', target: data.element_id || '', eid: data.element_id || '',
          value: data.value || '', content_choice: data.content_choice || '',
          label: data.reasoning || g, reasoning: data.reasoning || '',
          ok: data.success !== false, source: 'explore',
        },
      });
    } else {
      post({ type: 'browser_result', kind: 'error', title: 'Explore failed', body: data.error || 'No step planned.' });
    }
    setMode(null); setGoal(''); setQuery('');
  });

  const doHeal = () => run('heal', async () => {
    const failed = lastFailedStep;
    if (!failed) { post({ type: 'browser_result', kind: 'error', title: 'Heal', body: 'No failed browser step to heal yet.' }); return; }
    const snapData = await getSnapshot().catch(() => null);
    const snapshot = snapData?.snapshot || snapData?.llm_context || {};
    const res = await browserHealStep({
      failedStep: failed.step || failed,
      error: failed.error || '',
      fingerprint: failed.fingerprint || {},
      snapshot,
      ...(nodeId ? { nodeId } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.success && !data.element_id) {
      post({ type: 'browser_result', kind: 'error', title: 'Heal failed', body: data.error || 'Self-healer returned nothing.' });
      return;
    }
    post({
      type: 'browser_step',
      step: {
        ...failed.step, action: data.action || failed.step?.action || 'click',
        target: data.element_id || data.selector || failed.step?.target || '',
        eid: data.element_id || failed.step?.eid || '',
        label: `Healed → ${data.element_id || data.selector || '?'}`,
        reasoning: data.reasoning || '', ok: true, healed: true, source: 'heal',
      },
    });
    setMode(null);
    status('Step healed');
  });

  const doOptimize = () => run('optimize', async () => {
    const q = (query || goal || 'browser automation').trim();
    const res = await automationOptimize({ prompt: q, mode: 'finetune', ...(nodeId ? { nodeId } : {}) });
    const data = await res.json().catch(() => ({}));
    const jobId = data.job_id || data.jobId || data.id;
    if (!jobId && !data.success) {
      post({ type: 'browser_result', kind: 'error', title: 'Optimize', body: data.error || 'Could not queue optimization job.' });
      return;
    }
    post({ type: 'browser_result', kind: 'info', title: 'Optimize job', body: `Selector optimization queued${jobId ? ` (job ${String(jobId).slice(0, 8)})` : ''} — polling…` });
    setMode(null); setQuery('');
    // Poll status a few times
    for (let i = 0; i < 30 && jobId; i++) {
      await new Promise(r => setTimeout(r, 2000));
      try {
        const st = await automationStatus(jobId);
        const sd = await st.json().catch(() => ({}));
        if (sd.status === 'completed' || sd.result || sd.success) {
          post({ type: 'browser_result', kind: 'optimize', title: 'Optimization complete', body: JSON.stringify(sd.result || sd, null, 2).slice(0, 3000) });
          return;
        }
        if (sd.status === 'failed' || sd.error) {
          post({ type: 'browser_result', kind: 'error', title: 'Optimization failed', body: sd.error || 'Job failed.' });
          return;
        }
      } catch {}
    }
  });

  const doCompile = () => run('compile', async () => {
    const events = steps.map(s => s.step || s).filter(Boolean);
    if (!events.length) { post({ type: 'browser_result', kind: 'error', title: 'Compile', body: 'No browser steps recorded yet — run or add steps first.' }); return; }
    const res = await browserCompile({ id: `chat_${Date.now()}`, name: 'Chat Workflow', events, save: true });
    const data = await res.json().catch(() => ({}));
    post({
      type: 'browser_result', kind: 'dsl', title: 'Compiled WorkflowDSL',
      body: data.dsl || data.workflow || data.script || JSON.stringify(data, null, 2).slice(0, 4000),
    });
  });

  const doCodegen = () => run('codegen', async () => {
    const events = steps.map(s => s.step || s).filter(Boolean);
    if (!events.length) { post({ type: 'browser_result', kind: 'error', title: 'Codegen', body: 'No browser steps recorded yet.' }); return; }
    const res = await browserCodegen({ steps: events });
    const data = await res.json().catch(() => ({}));
    post({
      type: 'browser_result', kind: 'code', title: 'Playwright script',
      body: data.script || data.code || JSON.stringify(data, null, 2).slice(0, 4000),
    });
  });

  const toggleMode = (m) => {
    setMode(prev => (prev === m ? null : m));
    if (m !== 'resolve' && m !== 'explore') setQuery('');
  };

  const tbtn = (key) => {
    const t = TOOL[key];
    const isRec = key === 'record' && recording;
    const Icon = isRec ? Square : t.icon;
    const active = isRec || mode === key || (key === 'heal' && !!lastFailedStep && mode === 'heal');
    return (
      <button
        key={key}
        onClick={() => (key === 'pick' ? doPick() : key === 'desktop' ? doDesktopPick() : key === 'record' ? toggleRecord() : key === 'snapshot' ? doSnapshot() : key === 'compile' ? doCompile() : key === 'codegen' ? doCodegen() : toggleMode(key))}
        disabled={disabled || (busy !== '')}
        title={isRec ? `Stop recording (${recordCount} steps)` : t.title}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          padding: '4px 8px', fontSize: '10px', fontWeight: 600, borderRadius: '6px',
          border: `1px solid ${isRec ? '#ef4444' : active ? accent : border}`,
          background: isRec ? 'rgba(239,68,68,0.12)' : active ? (isDark ? 'rgba(56,189,248,0.12)' : '#e0f2fe') : 'transparent',
          color: isRec ? '#ef4444' : active ? accent : muted,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1, whiteSpace: 'nowrap',
        }}
      >
        {busy === key ? <Loader2 size={11} className="hf-tk-spin" /> : <Icon size={11} style={isRec ? { animation: 'hf-tk-rec 1s infinite' } : undefined} />}
        {isRec ? `Stop (${recordCount})` : t.label}
      </button>
    );
  };

  return (
    <div style={{ borderTop: `1px solid ${border}`, background: bg }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 10px', overflowX: 'auto', flexWrap: 'nowrap' }}>
        <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: faint, flexShrink: 0 }}>BROWSER</span>
        {Object.keys(TOOL).map(tbtn)}
        {onCommitAll && (() => {
          const pending = (steps || []).filter(s => s && !s.committed && !committedSteps.includes(s.id || s));
          if (!pending.length) return null;
          return (
            <button
              onClick={() => onCommitAll(pending)}
              disabled={disabled || busy !== ''}
              title={`Commit ${pending.length} step(s) to Action Space as finetuned deterministic actions`}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '4px',
                padding: '4px 8px', fontSize: '10px', fontWeight: 700, borderRadius: '6px',
                border: `1px solid ${accent}`, background: 'transparent', color: accent,
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              <ListPlus size={11} /> Commit {pending.length}
            </button>
          );
        })()}
        <button
          onClick={() => setOpen(o => !o)}
          title="Hide/show labels"
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: faint, padding: '2px', display: 'flex', marginLeft: 'auto', flexShrink: 0 }}
        >
          {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {/* Inline form for resolve / explore / heal / optimize */}
      {(mode === 'resolve' || mode === 'explore' || mode === 'heal' || mode === 'optimize') && (
        <div style={{ display: 'flex', gap: '6px', padding: '0 10px 8px', alignItems: 'center' }}>
          {mode === 'explore' ? (
            <input
              value={goal} onChange={e => setGoal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') doExplore(); }}
              placeholder='Browser goal… e.g. "search for cats on wikipedia"'
              style={inp}
            />
          ) : mode === 'heal' ? (
            <span style={{ fontSize: '11px', color: muted, flex: 1 }}>
              Heal <b>{lastFailedStep?.step?.action || lastFailedStep?.action || 'last failed step'}</b> against a fresh snapshot?
            </span>
          ) : (
            <input
              value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { if (mode === 'resolve') doResolve(); else doOptimize(); } }}
              placeholder={mode === 'resolve' ? 'Target description… e.g. "the search box"' : 'Optimization prompt…'}
              style={inp}
            />
          )}
          <button
            onClick={mode === 'resolve' ? doResolve : mode === 'explore' ? doExplore : mode === 'heal' ? doHeal : doOptimize}
            disabled={busy !== ''}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px',
              fontSize: '10.5px', fontWeight: 700, borderRadius: '6px', cursor: 'pointer',
              border: 'none', background: accent, color: '#ffffff', whiteSpace: 'nowrap',
            }}
          >
            {busy ? <Loader2 size={11} className="hf-tk-spin" /> : <Play size={11} />}
            {mode === 'resolve' ? 'Resolve' : mode === 'explore' ? 'Plan Step' : mode === 'heal' ? 'Heal' : 'Start'}
          </button>
          <button onClick={() => setMode(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: faint, fontSize: '11px', padding: '2px' }}>✕</button>
        </div>
      )}

      {busy && (
        <div style={{ fontSize: '10px', color: faint, padding: '0 10px 6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Loader2 size={10} className="hf-tk-spin" /> {busy}…
        </div>
      )}
      <style>{`@keyframes hf-tk-spin { to { transform: rotate(360deg); } } .hf-tk-spin { animation: hf-tk-spin 1s linear infinite; } @keyframes hf-tk-rec { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }`}</style>
    </div>
  );
}
