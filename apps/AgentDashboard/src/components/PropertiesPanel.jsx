import React, { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import {
  Settings, Globe, Sparkles, MessageSquare, Key, Activity,
  MousePointer, Type, Camera, Timer, ChevronDown, Code, Send,
  Search, CheckCircle, Loader, AlertCircle, Info, Eye, EyeOff,
  Copy, Crosshair, Upload, Hash, Cookie, Wifi, Move, Maximize,
  ArrowLeft, ArrowRight, RefreshCw, Target, CheckSquare, List, Sliders,
  Trash2, Maximize2, Minimize2, Terminal, Layers, Box, PenTool, Bot, Database,
  MemoryStick, Scissors, Zap, Server, GitBranch, Play, Clock, Network, UserCheck, Award, X, XCircle
} from 'lucide-react';
import HarnessMiniChat from './HarnessMiniChat';
import SelectorEditorModal from './SelectorEditorModal';
import { BrowserStepCard } from './chat';

// ── Base styles ───────────────────────────────────────────────────────────────

const S = {
  inp: {
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 10px', borderRadius: 0, fontSize: '12.5px',
    outline: 'none', width: '100%', fontFamily: 'inherit',
    transition: 'border-color 0.12s'
  },
  lbl: {
    fontSize: '10.5px', fontWeight: 700, color: '#aaa',
    textTransform: 'uppercase', letterSpacing: '0.55px',
    display: 'flex', alignItems: 'center', gap: '4px'
  },
  fld: { display: 'flex', flexDirection: 'column', gap: '5px' },
  hint: { fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.5 },
  divider: { border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' },
  sectionHead: {
    fontSize: '10px', fontWeight: 700, color: '#ccc',
    textTransform: 'uppercase', letterSpacing: '0.7px',
    padding: '12px 16px 6px',
  },
  mono: {
    fontFamily: 'Courier New, monospace', fontSize: '12px', resize: 'vertical',
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 10px', borderRadius: 0, outline: 'none', width: '100%'
  },
  codeBlk: {
    fontFamily: 'Courier New, monospace', fontSize: '12px', resize: 'vertical',
    background: '#111', color: 'var(--text-main)', border: '1px solid var(--border-color)',
    padding: '10px 12px', borderRadius: 0, outline: 'none', width: '100%'
  },
  spin: { animation: 'sp 1s linear infinite' }
};

// Global keyframes (injected once)
if (typeof document !== 'undefined' && !document.getElementById('ep-spin')) {
  const s = document.createElement('style'); s.id = 'ep-spin';
  s.textContent = '@keyframes sp{to{transform:rotate(360deg)}}';
  document.head?.appendChild(s);
}

// ── Picker Button — Dashboard controls the extension remotely ─────────────────


function PickerButton({ onPicked, nodeId }) {
  const [st, setSt] = useState('idle'); // idle | pending | active | done | error
  const [msg, setMsg] = useState('');
  const sseRef = useRef(null);

  const start = async () => {
    setSt('pending');
    setMsg('');

    // 1. Open SSE stream to listen for element_picked + picker_status
    const es = new EventSource('http://localhost:3000/api/stream');
    sseRef.current = es;

    es.addEventListener('picker_status', (e) => {
      const d = JSON.parse(e.data);
      if (d.status === 'active') {
        setSt('active');
        setMsg(d.tabUrl ? `Picking on: ${new URL(d.tabUrl).hostname}` : 'Picking on website...');
      }
      if (d.status === 'idle' && st !== 'done') {
        setSt('idle');
      }
      if (d.status === 'error') {
        setSt('error');
        setMsg(d.message || 'No website tab found.');
        setTimeout(() => { setSt('idle'); setMsg(''); }, 4000);
      }
    });

    es.addEventListener('element_picked', (e) => {
      const d = JSON.parse(e.data);
      if (!nodeId || d.nodeId === nodeId || !d.nodeId) {
        onPicked(d.selector, d.label, d);
        setSt('done');
        setMsg('');
        es.close(); sseRef.current = null;
        setTimeout(() => setSt('idle'), 3000);
      }
    });

    // 2. Tell server to fire activate_picker SSE to extension
    try {
      await fetch('http://localhost:3000/api/activate-picker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: nodeId || null })
      });
    } catch (err) {
      setSt('error');
      setMsg('Server not running at localhost:3000');
      es.close(); sseRef.current = null;
      setTimeout(() => { setSt('idle'); setMsg(''); }, 4000);
    }

    // Auto-cancel after 90s
    setTimeout(() => {
      if (sseRef.current) { sseRef.current.close(); sseRef.current = null; setSt('idle'); }
    }, 90000);
  };

  const cancel = async () => {
    if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
    setSt('idle'); setMsg('');
    await fetch('http://localhost:3000/api/deactivate-picker', { method: 'POST' }).catch(() => {});
  };

  if (st === 'error') return (
    <span style={{ fontSize: '10.5px', color: '#71717a', fontWeight: 500, flexShrink: 0 }}>{msg}</span>
  );

  if (st === 'pending') return (
    <button onClick={cancel} style={{
      padding: '4px 9px', background: '#09090b', border: '1px solid #09090b',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: '#ffffff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
    }}>
      <Loader size={10} style={{ animation: 'sp 1s linear infinite' }} />
      Activating...
    </button>
  );

  if (st === 'active') return (
    <button onClick={cancel} style={{
      padding: '4px 9px', background: '#09090b', border: '1px solid #09090b',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: '#ffffff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
    }}>
      <Loader size={10} style={{ animation: 'sp 1s linear infinite' }} />
      {msg || 'Picking...'} (cancel)
    </button>
  );

  if (st === 'done') return (
    <span style={{ fontSize: '11px', fontWeight: 600, color: '#09090b', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
      <CheckCircle size={11} /> Captured
    </span>
  );

  return (
    <button onClick={start} style={{
      padding: '4px 9px', background: '#09090b', border: '1px solid #09090b',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: '#ffffff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
      flexShrink: 0, whiteSpace: 'nowrap'
    }}>
      <Crosshair size={10} /> Pick Element
    </button>
  );
}

// ── Selector Field (Pick + Live Test + NL-to-Selector via Base Harness) ─────

function SelField({ label, name, value, onChange, ph = '#my-btn, .submit, input[name="q"]', nodeId, onMeta }) {
  const [lbl2, setLbl2] = useState('');
  const [nlQuery, setNlQuery] = useState('');
  const [nlOpen, setNlOpen] = useState(false);
  const [nlBusy, setNlBusy] = useState(false);
  const [testInfo, setTestInfo] = useState('');

  const handleTest = async () => {
    if (!value) return;
    setTestInfo('Testing...');
    try {
      const res = await fetch('http://localhost:3000/api/browser/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: 'TEST_SELECTOR', params: { selector: value } })
      });
      const d = await res.json();
      if (d.error) {
        setTestInfo(`Error: ${d.error}`);
      } else {
        setTestInfo(`${d.count || 0} match(es) • visible=${!!d.visible}`);
      }
    } catch {
      setTestInfo('Bridge :3000 unreachable');
    }
  };

  const handleNlResolve = async () => {
    if (!nlQuery.trim() || nlBusy) return;
    setNlBusy(true);
    setTestInfo('Resolving via Base Harness Agent...');
    try {
      const res = await fetch('http://localhost:3000/api/browser/query-to-selector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: nlQuery.trim() })
      });
      const d = await res.json();
      if (d.success && d.selector) {
        onChange({ target: { name, value: d.selector } });
        setLbl2(`${d.label || nlQuery} (${d.strategy || 'ai'} • ${d.score || 90})`);
        setTestInfo(d.validated ? 'Verified unique & visible on live tab' : 'Resolved (verify on tab)');
        if (onMeta) {
          onMeta({
            candidates: d.candidates || [],
            selectorStrategy: d.strategy || 'ai',
          });
        }
        setNlOpen(false);
      } else {
        setTestInfo(d.error || 'Could not resolve selector');
      }
    } catch {
      setTestInfo('Server :3000/:8000 unreachable');
    } finally {
      setNlBusy(false);
    }
  };

  return (
    <div style={S.fld}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
        <label style={S.lbl}><MousePointer size={10} /> {label}</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            onClick={() => setNlOpen(!nlOpen)}
            title="Find element via E1..En reference tree (Base Agent picks content; Python optimizes selector)"
            style={{
              padding: '4px 8px', background: nlOpen ? '#09090b' : '#ffffff', border: '1px solid #09090b',
              borderRadius: 0, fontSize: '10.5px', fontWeight: 600, color: nlOpen ? '#ffffff' : '#09090b',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px'
            }}
          >
            <Sparkles size={10} /> AI
          </button>
          <button
            type="button"
            onClick={handleTest}
            title="Test & highlight selector in active Chrome tab"
            style={{
              padding: '4px 8px', background: '#ffffff', border: '1px solid #d4d4d8',
              borderRadius: 0, fontSize: '10.5px', fontWeight: 600, color: '#09090b',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px'
            }}
          >
            <Target size={10} /> Test
          </button>
          <PickerButton
            nodeId={nodeId}
            onPicked={(sel, el, full) => {
              const strat = full?.optimized?.strategy ? ` (${full.optimized.strategy} • ${full.optimized.score})` : '';
              setLbl2((el || '') + strat);
              onChange({ target: { name, value: sel } });
              if (onMeta && full) {
                onMeta({
                  candidates: full.candidates || [],
                  fingerprint: full.fingerprint || full.metadata || null,
                  selectorStrategy: full.optimized?.strategy || '',
                });
              }
            }}
          />
        </div>
      </div>

      {nlOpen && (
        <div style={{ display: 'flex', gap: '4px', marginBottom: '2px' }}>
          <input
            type="text"
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleNlResolve()}
            placeholder="e.g. Submit Invoice button"
            style={{ ...S.inp, flex: 1, fontSize: '11.5px', padding: '5px 8px' }}
          />
          <button
            type="button"
            onClick={handleNlResolve}
            disabled={nlBusy}
            style={{
              padding: '0 10px', background: '#09090b', border: '1px solid #09090b', color: '#ffffff',
              borderRadius: 0, fontSize: '11px', fontWeight: 600, cursor: 'pointer', flexShrink: 0
            }}
          >
            {nlBusy ? '...' : 'Find'}
          </button>
        </div>
      )}

      <input type="text" name={name} value={value} onChange={onChange} placeholder={ph} style={S.inp} />
      {lbl2 && <span style={{ fontSize: '10.5px', color: '#09090b', fontWeight: 600 }}>Picked: &quot;{lbl2}&quot;</span>}
      {testInfo && <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>{testInfo}</span>}
    </div>
  );
}

// ── AI Prompt Resolver Preview (browser_automation node) ─────────────────────

function AIResolveBox({ prompt, action, tabId, onPin }) {
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState(null);

  const resolve = async () => {
    if (!prompt || !prompt.trim() || busy) return;
    setBusy(true);
    setInfo({ state: 'loading', text: 'Resolving via Base Harness Agent…' });
    try {
      const tid = parseInt(tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/query-to-selector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: prompt.trim(),
          actionFilter: action && action !== 'auto' ? action : '',
          ...(Number.isFinite(tid) ? { tabId: tid } : {})
        })
      });
      const d = await res.json();
      if (d.success && d.selector) {
        setInfo({
          state: 'ok',
          selector: d.selector,
          label: d.label || '',
          strategy: d.strategy || 'ai',
          score: d.score || '',
          validated: !!d.validated,
          reasoning: d.reasoning || ''
        });
      } else {
        setInfo({ state: 'err', text: d.error || 'Could not resolve element from prompt.' });
      }
    } catch {
      setInfo({ state: 'err', text: 'Bridge :3000 / Engine :8000 unreachable.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      border: '1px solid var(--border-color)', background: 'var(--input-bg)',
      padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <span style={{ ...S.lbl, marginBottom: 0 }}>
          <Sparkles size={10} /> Agent Resolution Preview
        </span>
        <button
          type="button"
          onClick={resolve}
          disabled={busy || !prompt || !prompt.trim()}
          style={{
            padding: '4px 10px', background: 'var(--text-main)', border: '1px solid var(--text-main)',
            color: 'var(--bg-color, #fff)', fontSize: '10.5px', fontWeight: 700,
            cursor: busy ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
            opacity: (!prompt || !prompt.trim()) ? 0.4 : 1
          }}
        >
          {busy ? <Loader size={10} style={S.spin} /> : <Search size={10} />}
          {busy ? 'Resolving…' : 'Preview'}
        </button>
      </div>

      {!info && (
        <span style={S.hint}>
          Dry-run the prompt against the live tab. The Base Agent picks the element; selector optimization runs in the background engine at execution time.
        </span>
      )}
      {info?.state === 'loading' && <span style={{ ...S.hint, color: 'var(--text-main)', fontWeight: 600 }}>{info.text}</span>}
      {info?.state === 'err' && <span style={{ fontSize: '11px', color: '#dc2626', fontWeight: 600 }}>{info.text}</span>}
      {info?.state === 'ok' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span className="badge" style={{ background: 'var(--text-main)', color: 'var(--bg-color, #fff)', border: '1px solid var(--text-main)' }}>{info.strategy}</span>
            {info.score !== '' && <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>score {info.score}</span>}
            {info.validated
              ? <span style={{ fontSize: '10px', color: 'var(--text-main)', fontWeight: 700 }}>● verified unique &amp; visible</span>
              : <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>unverified</span>}
          </div>
          <div style={{
            fontFamily: 'Courier New, monospace', fontSize: '11px', background: 'var(--bg-color, #fff)',
            border: '1px solid var(--border-color)', padding: '7px 9px',
            wordBreak: 'break-all', color: 'var(--text-main)'
          }}>{info.selector}</div>
          {info.label && <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>→ {info.label}</span>}
          {info.reasoning && <span style={S.hint}>{info.reasoning}</span>}
          {onPin && (
            <button
              type="button"
              onClick={() => onPin(info.selector)}
              style={{
                alignSelf: 'flex-start', padding: '4px 10px', background: 'transparent',
                border: '1px solid var(--border-color)', color: 'var(--text-main)',
                fontSize: '10.5px', fontWeight: 700, cursor: 'pointer'
              }}
            >
              Pin this selector (skip agent next run)
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Password Field ────────────────────────────────────────────────────────────

function PwdField({ label, name, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div style={S.fld}>
      <label style={S.lbl}><Key size={10} /> {label}</label>
      <div style={{ position: 'relative' }}>
        <input type={show ? 'text' : 'password'} name={name} value={value || ''} onChange={onChange}
          placeholder="••••••••" style={{ ...S.inp, paddingRight: '32px' }} />
        <button onClick={() => setShow(!show)} style={{
          position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
          background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', padding: 0
        }}>
          {show ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
    </div>
  );
}

// ── Row helper (two fields side by side) ─────────────────────────────────────

function Row({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>{children}</div>;
}

// ── Section divider with title ────────────────────────────────────────────────

function Sec({ title }) {
  return (
    <>
      <hr style={S.divider} />
      <div style={S.sectionHead}>{title}</div>
    </>
  );
}

// ── Field block (padding wrapper) ─────────────────────────────────────────────

function Fields({ children }) {
  return <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>{children}</div>;
}

// ── Label + input shorthand ───────────────────────────────────────────────────

function F({ label, icon: Icon, children }) {
  return (
    <div style={S.fld}>
      {label && <label style={S.lbl}>{Icon && <Icon size={10} />} {label}</label>}
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ── Responsive Browser Panel Sizing Helpers ───────────────────────────────────

const getExpandedBrowserWidth = () => {
  if (typeof window === 'undefined') return 1020;
  const reserve = window.innerWidth < 960 ? 72 : (window.innerWidth < 1280 ? 220 : 380);
  return Math.max(360, Math.min(1400, window.innerWidth - reserve));
};

const getCompactBrowserWidth = () => {
  if (typeof window === 'undefined') return 720;
  return Math.max(340, Math.min(720, window.innerWidth - 120));
};

// ── Browser Agent live feed + single unified prompt console ───────────────────

function BrowserAgentSection({ node, d, agentSteps, setNodes, setRightWidth, width, setAgentSteps, onDeleteNode, onClose }) {
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState('');
  const [mode, setMode] = useState(d.agentMode || 'live');
  const [expanded, setExpanded] = useState(true);
  const chatRef = useRef(null);
  const isStacked = (width || 1000) < 640;

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (setRightWidth) {
      setRightWidth(next ? getExpandedBrowserWidth() : getCompactBrowserWidth());
    }
  };

  const resetAgent = () => {
    if (setAgentSteps) setAgentSteps(prev => ({ ...prev, [node.id]: [] }));
    if (setNodes) {
      setNodes(ns => ns.map(n => n.id === node.id ? {
        ...n,
        data: { ...n.data, prompt: '', actionVars: {} }
      } : n));
    }
    chatRef.current?.reset?.();
    setRunning(false);
    setRunError('');
  };

  const steps = agentSteps?.[node.id] || [];
  const lastKind = steps.length ? steps[steps.length - 1].kind : null;
  const isLive = running || lastKind === 'start';

  const runAgentGoal = async (rawGoal) => {
    const goal = String(rawGoal || d.prompt || '').trim();
    if (!goal || running) return null;
    if (setNodes) {
      setNodes(ns => ns.map(n => n.id === node.id ? {
        ...n,
        data: {
          ...n.data,
          prompt: goal,
          agentMode: mode,
          outputVar: n.data.outputVar || 'browser_result',
          maxSteps: n.data.maxSteps || '8'
        }
      } : n));
    }
    setRunning(true);
    setRunError('');
    try {
      const tid = parseInt(d.tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/agent-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: goal,
          nodeId: node.id,
          mode,
          maxSteps: parseInt(d.maxSteps, 10) || 12,
          ...(Number.isFinite(tid) ? { tabId: tid } : {})
        })
      });
      const data = await res.json();
      if (!data.success) {
        const errText = data.error || 'Agent run failed.';
        setRunError(errText);
        return { error: errText };
      }
      return { summary: data.summary || `Completed ${(data.steps || []).length} step(s).` };
    } catch {
      const errText = 'Engine unreachable — start backend (:3000) and Core (:8000).';
      setRunError(errText);
      return { error: errText };
    } finally {
      setRunning(false);
    }
  };

  const ACTION_LABEL = {
    click: 'Click', fill: 'Fill', clear_fill: 'Clear & Fill', select: 'Select',
    check: 'Check', uncheck: 'Uncheck', hover: 'Hover', extract_text: 'Extract',
    navigate: 'Navigate', scroll: 'Scroll', wait: 'Wait', wait_visible: 'Wait',
    press: 'Press', double_click: 'Double Click', right_click: 'Right Click'
  };

  const actionSteps = steps.filter(s => s.kind === 'step');
  const actionVars = d.actionVars || {};
  const setActionVar = (step, field, val) => {
    if (!setNodes) return;
    setNodes(ns => ns.map(n => n.id === node.id ? {
      ...n,
      data: {
        ...n.data,
        actionVars: {
          ...(n.data.actionVars || {}),
          [step]: { ...(n.data.actionVars?.[step] || {}), [field]: val }
        }
      }
    } : n));
  };
  const varInputStyle = {
    flex: 1, minWidth: 0, fontSize: '9.5px', fontFamily: 'inherit', borderRadius: 0,
    border: '1px solid #e4e4e7', padding: '4px 7px',
    outline: 'none', color: '#09090b', background: '#fafafa'
  };

  // ── Finetuned Action Space (committed chat steps → node.data.actions) ──
  // These run deterministically via execute_action_sequence → execute_prompt_step
  // (selector-pinned = no AI; _attempt_self_heal only fires when a step FAILS).
  const committedActions = Array.isArray(d.actions) ? d.actions : [];
  const [finetuneStates, setFinetuneStates] = useState({});
  const [finetuneBusy, setFinetuneBusy] = useState(null); // idx | 'all' | null

  const actionToStep = (a, i) => ({
    id: a.id || `fa_${i}`,
    action: a.action || 'click',
    target: a.selector || a.eid || '',
    eid: a.eid || '',
    selector: a.selector || '',
    value: a.value || '',
    timeout: a.timeout || 8000,
    label: a.prompt || '',
    ok: true,
    step: i + 1,
    source: 'action_space',
  });

  const saveFinetunedAction = (idx, ns) => {
    if (!setNodes) return;
    const isEid = /^E\d+$/i.test(String(ns.target || '').trim());
    setNodes(nds => nds.map(n => n.id === node.id ? {
      ...n,
      data: {
        ...n.data,
        actions: (Array.isArray(n.data.actions) ? n.data.actions : []).map((a, i) => (i === idx ? {
          ...a,
          action: ns.action || a.action,
          prompt: ns.label || a.prompt,
          selector: isEid ? (a.selector || '') : (ns.target || ''),
          eid: isEid ? String(ns.target).trim().toUpperCase() : (a.eid || ''),
          value: ns.value ?? a.value,
          timeout: Number(ns.timeout) || a.timeout || 8000,
        } : a)),
      }
    } : n));
  };

  const removeFinetunedAction = (idx) => {
    if (!setNodes) return;
    setNodes(nds => nds.map(n => n.id === node.id ? {
      ...n,
      data: { ...n.data, actions: (Array.isArray(n.data.actions) ? n.data.actions : []).filter((_, i) => i !== idx) }
    } : n));
    setFinetuneStates(prev => {
      const next = { ...prev };
      delete next[idx];
      return next;
    });
  };

  const runFinetuned = async (idx) => {
    const item = committedActions[idx];
    if (!item || finetuneBusy !== null) return;
    setFinetuneBusy(idx);
    try {
      const tid = parseInt(item.tabId || d.tabId, 10);
      const res = await fetch('http://localhost:8000/action/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: node.id,
          type: 'browser_agent',
          label: item.prompt || item.action,
          action: item.action || 'click',
          prompt: item.prompt || '',
          selector: item.selector || '',
          candidates: item.candidates || [],
          eid: item.eid || '',
          value: item.value || '',
          timeout: item.timeout || 8000,
          pressKey: item.pressKey || '',
          useTrustedCdp: Boolean(item.useTrustedCdp),
          sessionId: d.sessionId || 'main',
          agentMode: mode,
          optimizeInBackground: mode === 'finetune' ? 'true' : 'false',
          ...(Number.isFinite(tid) ? { tabId: tid } : {})
        })
      });
      const out = await res.json();
      setFinetuneStates(prev => ({
        ...prev,
        [idx]: {
          ok: Boolean(out.success),
          output: String(out.output ?? '').slice(0, 300),
          error: String(out.error || '').slice(0, 300),
          healed: Boolean(out.healed),
        }
      }));
    } catch {
      setFinetuneStates(prev => ({ ...prev, [idx]: { ok: false, error: 'Engine :8000 unreachable.' } }));
    } finally {
      setFinetuneBusy(null);
    }
  };

  const runAllFinetuned = async () => {
    if (!committedActions.length || finetuneBusy !== null) return;
    setFinetuneBusy('all');
    try {
      const res = await fetch('http://localhost:8000/action/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: node.id,
          type: 'browser_agent',
          label: d.label || 'Browser Agent',
          actions: committedActions,
          sessionId: d.sessionId || 'main',
          tabId: d.tabId ? parseInt(d.tabId, 10) : undefined,
          agentMode: mode,
          optimizeInBackground: mode === 'finetune' ? 'true' : 'false'
        })
      });
      const out = await res.json();
      const rawSteps = Array.isArray(out.steps)
        ? out.steps
        : (Array.isArray(out.output?.steps) ? out.output.steps : null);
      if (rawSteps) {
        const nextStates = {};
        rawSteps.forEach((st, i) => {
          nextStates[i] = {
            ok: Boolean(st?.success),
            output: String(st?.output ?? '').slice(0, 300),
            error: String(st?.error ?? '').slice(0, 300),
            healed: Boolean(st?.healed),
          };
        });
        setFinetuneStates(nextStates);
      }
      if (out.error) {
        setFinetuneStates(prev => ({ ...prev, __seq: { ok: false, error: String(out.error).slice(0, 300) } }));
      }
    } catch {
      setFinetuneStates({ __seq: { ok: false, error: 'Engine :8000 unreachable.' } });
    } finally {
      setFinetuneBusy(null);
    }
  };

  return (
    <div style={{
      background: '#ffffff',
      display: 'flex', flexDirection: 'column',
      flex: 1, height: '100%', minHeight: 0, width: '100%',
      borderRadius: 0
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px',
        padding: '10px 14px', borderBottom: '1px solid #e4e4e7',
        background: '#ffffff', flexShrink: 0
      }}>
        <div style={{
          width: 26, height: 26, background: '#09090b', borderRadius: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          <Bot size={14} color="#ffffff" />
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#09090b', letterSpacing: '-0.01em' }}>Browser Agent</div>
          <div style={{ fontSize: '10px', color: '#71717a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {mode === 'finetune'
              ? 'Finetune · Reference Tree AI + Python Background Selector Optimizer'
              : 'Live · Reference Tree LLM Execution'}
          </div>
        </div>
        <button
          type="button"
          onClick={toggleExpand}
          title={expanded ? 'Collapse panel' : 'Expand to full space'}
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', borderRadius: 0,
            padding: '5px 9px', fontSize: '10px', fontWeight: 600,
            border: '1px solid #d4d4d8', background: '#ffffff',
            color: '#09090b', cursor: 'pointer'
          }}
        >
          {expanded ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
          {expanded ? 'Collapse' : 'Expand'}
        </button>
        <button
          type="button"
          onClick={resetAgent}
          title="Reset all actions, chat & variables"
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', borderRadius: 0,
            padding: '5px 9px', fontSize: '10px', fontWeight: 600,
            border: '1px solid #d4d4d8', background: '#ffffff',
            color: '#09090b', cursor: 'pointer'
          }}
        >
          <RefreshCw size={11} />
          Reset
        </button>
        <div style={{ display: 'flex', border: '1px solid #09090b', borderRadius: 0 }}>
          {[['live', 'Live'], ['finetune', 'Finetune']].map(([m, lbl]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                if (setNodes) setNodes(ns => ns.map(n => n.id === node.id ? { ...n, data: { ...n.data, agentMode: m } } : n));
              }}
              style={{
                padding: '4px 10px', fontSize: '10px', fontWeight: 700, borderRadius: 0,
                border: 'none', cursor: 'pointer', letterSpacing: '0.03em',
                background: mode === m ? '#09090b' : '#ffffff',
                color: mode === m ? '#ffffff' : '#71717a'
              }}
            >{lbl}</button>
          ))}
        </div>
        {isLive && (
          <span style={{
            display: 'flex', alignItems: 'center', gap: '5px', borderRadius: 0,
            fontSize: '10px', fontWeight: 700, color: '#09090b',
            background: '#ffffff', border: '1px solid #09090b',
            padding: '3px 8px', letterSpacing: '0.04em'
          }}>
            <span style={{ width: 6, height: 6, borderRadius: 0, background: '#09090b' }} />
            LIVE
          </span>
        )}
        {onDeleteNode && (
          <button
            type="button"
            title="Delete Node"
            onClick={onDeleteNode}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a', padding: '4px', display: 'flex' }}
          >
            <Trash2 size={14} />
          </button>
        )}
        {onClose && (
          <button
            type="button"
            title="Close Sidebar"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a', padding: '4px', display: 'flex' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {runError && (
        <div style={{
          padding: '6px 14px', borderBottom: '1px solid #e4e4e7', background: '#fafafa',
          fontSize: '11px', color: '#09090b', fontWeight: 600, flexShrink: 0
        }}>
          {runError}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: isStacked ? '1fr' : 'minmax(0,1.15fr) minmax(0,1fr)',
        gridTemplateRows: isStacked ? 'minmax(240px, 1fr) minmax(220px, 1fr)' : 'minmax(0, 1fr)',
        flex: 1, minHeight: 0
      }}>
        <div style={{
          borderRight: isStacked ? 'none' : '1px solid #e4e4e7',
          borderBottom: isStacked ? '1px solid #e4e4e7' : 'none',
          display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, background: '#fafafa'
        }}>
          <HarnessMiniChat
            ref={chatRef}
            nodeId={node.id}
            goal={d.prompt || ''}
            mode={mode}
            running={running}
            onRunGoal={runAgentGoal}
            contextActions={committedActions}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, background: '#ffffff' }}>
          <div style={{
            padding: '7px 14px', fontSize: '9.5px', fontWeight: 700,
            letterSpacing: '0.08em', color: '#71717a',
            borderBottom: '1px solid #e4e4e7',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0
          }}>
            <span>ACTIONS</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {committedActions.length > 0 && (
                <button
                  onClick={runAllFinetuned}
                  disabled={finetuneBusy !== null}
                  title="Run all finetuned actions deterministically (no AI — heals only on failure)"
                  style={{
                    fontSize: '9px', fontWeight: 700, letterSpacing: '0.04em',
                    border: '1px solid #09090b', background: '#09090b', color: '#ffffff',
                    padding: '3px 8px', cursor: finetuneBusy !== null ? 'wait' : 'pointer', borderRadius: 0,
                  }}
                >
                  {finetuneBusy === 'all' ? 'RUNNING…' : `RUN ${committedActions.length}`}
                </button>
              )}
              <span style={{ color: '#09090b' }}>{actionSteps.length}</span>
            </span>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', minHeight: 0 }}>
            {committedActions.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{
                  fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: '#71717a',
                  marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span>FINETUNED · ACTION SPACE</span>
                  <span style={{ color: '#a1a1aa', fontWeight: 500 }}>no AI · heal on fail</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {committedActions.map((a, i) => {
                    const st = finetuneStates[i];
                    const stepCard = { ...actionToStep(a, i), ...(st ? { ok: st.ok, error: st.error } : {}) };
                    return (
                      <div key={a.id || i}>
                        <BrowserStepCard
                          step={stepCard}
                          index={i + 1}
                          isDark={false}
                          busy={finetuneBusy === i}
                          onSave={(ns) => saveFinetunedAction(i, ns)}
                          onRun={() => runFinetuned(i)}
                        />
                        {st && (st.output || st.healed) && (
                          <div style={{ fontSize: '9.5px', color: '#71717a', marginTop: '3px', paddingLeft: '4px' }}>
                            {st.healed && <span style={{ fontWeight: 700, color: '#09090b' }}>HEALED · </span>}
                            {st.output || ''}
                          </div>
                        )}
                        <button
                          onClick={() => removeFinetunedAction(i)}
                          title="Remove from Action Space"
                          style={{
                            marginTop: '3px', fontSize: '9px', fontWeight: 600, color: '#a1a1aa',
                            background: 'transparent', border: 'none', cursor: 'pointer', padding: '0 4px',
                          }}
                        >✕ remove</button>
                      </div>
                    );
                  })}
                </div>
                {finetuneStates.__seq?.error && (
                  <div style={{ fontSize: '9.5px', color: '#dc2626', marginTop: '6px' }}>{finetuneStates.__seq.error}</div>
                )}
                <div style={{ borderTop: '1px solid #e4e4e7', margin: '10px 0' }} />
              </div>
            )}
            {actionSteps.length === 0 && committedActions.length === 0 && (
              <div style={{ color: '#a1a1aa', fontSize: '11px', textAlign: 'center', paddingTop: '46px' }}>
                No actions recorded yet — use → Actions in chat or Record
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {actionSteps.map((s, i) => {
                const ok = s.ok !== false;
                return (
                  <div key={i} style={{
                    border: `1px solid ${ok ? '#e4e4e7' : '#09090b'}`,
                    background: '#ffffff', borderRadius: 0,
                    padding: '8px 10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <span style={{
                        width: 18, height: 18, flexShrink: 0, borderRadius: 0,
                        background: ok ? '#09090b' : '#ffffff',
                        border: '1px solid #09090b',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {ok
                          ? <CheckCircle size={11} color="#ffffff" />
                          : <XCircle size={11} color="#09090b" />}
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#a1a1aa', width: 18 }}>#{s.step}</span>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#09090b', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ACTION_LABEL[s.action] || s.action}
                        {s.healed && (
                          <span style={{ marginLeft: '6px', fontSize: '8.5px', fontWeight: 800, letterSpacing: '0.05em', color: '#fff', background: '#09090b', padding: '1px 5px', verticalAlign: 'middle' }}>
                            HEALED
                          </span>
                        )}
                      </span>
                      {s.eid && (
                        <code style={{ fontSize: '9.5px', background: '#fafafa', border: '1px solid #e4e4e7', borderRadius: 0, padding: '1px 6px', color: '#09090b', flexShrink: 0 }}>
                          {s.eid}
                        </code>
                      )}
                    </div>
                    {(s.selector || s.value || s.text || s.error || s.page_url) && (
                      <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        {s.selector && <span style={{ fontSize: '9.5px', color: '#52525b', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.selector}</span>}
                        {s.value && <span style={{ fontSize: '9.5px', color: '#52525b' }}>value: <b>{String(s.value).slice(0, 60)}</b></span>}
                        {s.text && <span style={{ fontSize: '9.5px', color: '#09090b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(s.text).slice(0, 90)}</span>}
                        {s.error && <span style={{ fontSize: '9.5px', color: '#09090b', fontWeight: 700 }}>Error: {String(s.error).slice(0, 120)}</span>}
                        {s.page_url && <span style={{ fontSize: '9px', color: '#a1a1aa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.page_url}</span>}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '6px', marginTop: '7px' }}>
                      <input
                        value={actionVars[s.step]?.in || ''}
                        onChange={e => setActionVar(s.step, 'in', e.target.value)}
                        placeholder="in var"
                        title="Input variable this action reads"
                        style={varInputStyle}
                      />
                      <input
                        value={actionVars[s.step]?.out || ''}
                        onChange={e => setActionVar(s.step, 'out', e.target.value)}
                        placeholder={`out var -> [${actionVars[s.step]?.out || `step_${s.step}_result`}]`}
                        title="Output variable other nodes can read"
                        style={varInputStyle}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ── Browser Automation 2-Sidebar Connected Studio (Action Builder | Action Space) ──

const VALID_BROWSER_ACTIONS = new Set([
  'auto', 'navigate', 'go_back', 'go_forward', 'reload',
  'click', 'double_click', 'right_click', 'hover',
  'fill', 'clear_fill', 'select', 'check', 'uncheck',
  'extract_text', 'wait_visible', 'scroll', 'screenshot'
]);

const normalizeActionType = (act) => {
  const clean = String(act || '').trim();
  return VALID_BROWSER_ACTIONS.has(clean) ? clean : 'auto';
};

function BrowserAutomationSection({ node, d, setNodes, setRightWidth, width, onDeleteNode, onClose }) {
  const [mode, setMode] = useState(d.agentMode || 'finetune');
  const [expanded, setExpanded] = useState(true);
  const [rightTab, setRightTab] = useState('actions'); // 'actions' | 'code'
  const [editingIdx, setEditingIdx] = useState(null);
  const isStacked = (width || 1000) < 680;

  const actionsList = Array.isArray(d.actions) ? d.actions : [];

  const [draft, setDraft] = useState({
    action: normalizeActionType(d.action),
    prompt: d.prompt || '',
    selector: d.selector || '',
    value: d.value || '',
    tabId: d.tabId || '',
    inVar: '',
    outVar: `step_${actionsList.length + 1}_result`,
    candidates: d.candidates || [],
    selectorStrategy: d.selectorStrategy || '',
    hierarchy: d.hierarchy || [],
    fingerprint: d.fingerprint || null,
    eid: '',
    timeout: d.timeout || 8000,
    pressKey: d.pressKey || '',
    useTrustedCdp: Boolean(d.useTrustedCdp),
    autoHeal: d.autoHeal !== false
  });

  const [busyAi, setBusyAi] = useState(false);
  const [busyTest, setBusyTest] = useState(false);
  const [busyRunAll, setBusyRunAll] = useState(false);
  const [runningIdx, setRunningIdx] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [optPreview, setOptPreview] = useState(d.optimizedPreview || null);
  const [stepStates, setStepStates] = useState({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectorModal, setSelectorModal] = useState({
    isOpen: false,
    targetIdx: null,
    selector: '',
    hierarchy: [],
    candidates: [],
    fingerprint: null
  });

  useEffect(() => {
    const onPicked = (ev) => {
      const detail = ev?.detail;
      if (!detail || (detail.nodeId && detail.nodeId !== node.id)) return;
      const hier = detail.fingerprint?.domContext?.structuralHierarchy || detail.metadata?.domContext?.structuralHierarchy || [];
      setDraft(prev => ({
        ...prev,
        selector: detail.selector || prev.selector,
        prompt: prev.prompt || detail.label || '',
        candidates: detail.candidates || [],
        selectorStrategy: detail.optimized?.strategy || '',
        hierarchy: hier,
        fingerprint: detail.fingerprint || detail.metadata || null
      }));
      setStatusMsg(`Picked "${detail.label || detail.selector}" from Chrome Extension`);
    };
    window.addEventListener('hf-browser-automation-picked', onPicked);
    return () => window.removeEventListener('hf-browser-automation-picked', onPicked);
  }, [node.id]);

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (setRightWidth) {
      setRightWidth(next ? getExpandedBrowserWidth() : getCompactBrowserWidth());
    }
  };

  const resetAll = () => {
    setOptPreview(null);
    setStatusMsg('');
    setStepStates({});
    setEditingIdx(null);
    setBusyAi(false);
    setBusyTest(false);
    setBusyRunAll(false);
    setRunningIdx(null);
    setDraft({
      action: 'click',
      prompt: '',
      selector: '',
      value: '',
      tabId: '',
      inVar: '',
      outVar: 'step_1_result',
      candidates: [],
      selectorStrategy: '',
      eid: ''
    });
    if (setNodes) {
      setNodes(ns => ns.map(n => n.id === node.id ? {
        ...n,
        data: {
          ...n.data,
          actions: [],
          action: 'auto',
          prompt: '',
          selector: '',
          value: '',
          tabId: '',
          candidates: [],
          fingerprint: null,
          selectorStrategy: '',
          optimizedPreview: null
        }
      } : n));
    }
  };

  const saveDraftToNode = (nextActions) => {
    if (!setNodes) return;
    setNodes(ns => ns.map(n => n.id === node.id ? {
      ...n,
      data: {
        ...n.data,
        actions: nextActions,
        sessionId: d.sessionId || 'main',
        agentMode: mode,
        optimizeInBackground: mode === 'finetune' ? 'true' : 'false'
      }
    } : n));
  };

  const addOrUpdateAction = () => {
    const hasData = (draft.prompt || '').trim() || (draft.selector || '').trim() || (draft.value || '').trim() || ['go_back', 'go_forward', 'reload', 'scroll', 'screenshot'].includes(draft.action);
    if (!hasData) {
      setStatusMsg('Enter a prompt, selector, or value before adding.');
      return;
    }
    const item = {
      id: editingIdx !== null ? (actionsList[editingIdx]?.id || `act_${Date.now()}`) : `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action: normalizeActionType(draft.action),
      prompt: (draft.prompt || '').trim(),
      selector: (draft.selector || '').trim(),
      value: draft.value || '',
      tabId: draft.tabId || '',
      inVar: (draft.inVar || '').trim(),
      outVar: (draft.outVar || '').trim() || `step_${editingIdx !== null ? editingIdx + 1 : actionsList.length + 1}_result`,
      candidates: draft.candidates || [],
      selectorStrategy: draft.selectorStrategy || '',
      hierarchy: draft.hierarchy || [],
      fingerprint: draft.fingerprint || null,
      eid: draft.eid || '',
      timeout: Number(draft.timeout) || 8000,
      pressKey: draft.pressKey || '',
      useTrustedCdp: Boolean(draft.useTrustedCdp),
      autoHeal: draft.autoHeal !== false
    };
    let nextActions;
    if (editingIdx !== null && actionsList[editingIdx]) {
      nextActions = actionsList.map((a, idx) => (idx === editingIdx ? item : a));
      setStatusMsg(`Updated action #${editingIdx + 1} in Action Space`);
      setEditingIdx(null);
    } else {
      nextActions = [...actionsList, item];
      setStatusMsg(`Added #${nextActions.length} (${item.action}) to Action Space`);
    }
    saveDraftToNode(nextActions);
    setDraft(prev => ({
      ...prev,
      prompt: '',
      selector: '',
      value: '',
      inVar: '',
      outVar: `step_${nextActions.length + 1}_result`,
      candidates: [],
      selectorStrategy: '',
      hierarchy: [],
      fingerprint: null,
      eid: '',
      pressKey: ''
    }));
    setOptPreview(null);
  };

  const editAction = (idx) => {
    const item = actionsList[idx];
    if (!item) return;
    setEditingIdx(idx);
    setDraft({
      action: normalizeActionType(item.action),
      prompt: item.prompt || '',
      selector: item.selector || '',
      value: item.value || '',
      tabId: item.tabId || '',
      inVar: item.inVar || '',
      outVar: item.outVar || `step_${idx + 1}_result`,
      candidates: item.candidates || [],
      selectorStrategy: item.selectorStrategy || '',
      hierarchy: item.hierarchy || [],
      fingerprint: item.fingerprint || null,
      eid: item.eid || '',
      timeout: item.timeout || 8000,
      pressKey: item.pressKey || '',
      useTrustedCdp: Boolean(item.useTrustedCdp),
      autoHeal: item.autoHeal !== false
    });
  };

  const removeAction = (idx) => {
    const nextActions = actionsList.filter((_, i) => i !== idx);
    saveDraftToNode(nextActions);
    if (editingIdx === idx) setEditingIdx(null);
  };

  const moveAction = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= actionsList.length) return;
    const copy = [...actionsList];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    saveDraftToNode(copy);
  };

  const testElement = async () => {
    if (!draft.selector.trim() || busyTest) return;
    setBusyTest(true);
    setStatusMsg('Testing selector in active Chrome tab...');
    try {
      const tid = parseInt(draft.tabId || d.tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: 'TEST_SELECTOR',
          params: { selector: draft.selector.trim() },
          ...(Number.isFinite(tid) ? { tabId: tid } : {})
        })
      });
      const out = await res.json();
      if (out.error) setStatusMsg(`Extension: ${out.error}`);
      else setStatusMsg(`${out.count || 0} match(es) • visible=${Boolean(out.visible)} • enabled=${Boolean(out.enabled)}`);
    } catch {
      setStatusMsg('Extension bridge (:3000) unreachable.');
    } finally {
      setBusyTest(false);
    }
  };

  const runAiAnalyze = async () => {
    const promptText = draft.prompt.trim();
    if (!promptText || busyAi) return;
    setBusyAi(true);
    setStatusMsg(mode === 'finetune'
      ? 'Base Agent scanning E1..En reference tree; Python optimizing selector in background...'
      : 'Base Agent scanning live E1..En reference tree...');
    try {
      const tid = parseInt(draft.tabId || d.tabId, 10);
      if (mode === 'finetune') {
        const res = await fetch('http://localhost:3000/api/browser/automation/optimize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            actionFilter: draft.action && draft.action !== 'auto' ? draft.action : '',
            mode: 'finetune',
            ...(Number.isFinite(tid) ? { tabId: tid } : {})
          })
        });
        const job = await res.json();
        if (!job.success || !job.job_id) {
          setStatusMsg(job.error || 'Background optimization request failed.');
          setBusyAi(false);
          return;
        }
        let finalData = null;
        for (let i = 0; i < 90; i += 1) {
          await new Promise(r => setTimeout(r, 450));
          const poll = await fetch(`http://localhost:3000/api/browser/automation/status/${encodeURIComponent(job.job_id)}`);
          const pData = await poll.json();
          if (pData.status === 'completed' || pData.status === 'failed') {
            finalData = pData;
            break;
          }
        }
        if (finalData && finalData.selector) {
          setOptPreview(finalData);
          setDraft(prev => ({
            ...prev,
            selector: finalData.selector,
            candidates: finalData.candidates || [],
            selectorStrategy: finalData.strategy || 'python-optimized',
            hierarchy: finalData.hierarchy || [],
            fingerprint: finalData.entry || null,
            eid: finalData.eid || ''
          }));
          setStatusMsg(`Resolved ${finalData.eid || 'element'} -> ${finalData.strategy || 'python'} (${finalData.score || 90})`);
        } else {
          setStatusMsg(finalData?.error || 'Could not resolve element from reference tree.');
        }
      } else {
        const res = await fetch('http://localhost:3000/api/browser/query-to-selector', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: promptText,
            actionFilter: draft.action && draft.action !== 'auto' ? draft.action : '',
            ...(Number.isFinite(tid) ? { tabId: tid } : {})
          })
        });
        const out = await res.json();
        if (out.success && out.selector) {
          setOptPreview(out);
          setDraft(prev => ({
            ...prev,
            selector: out.selector,
            candidates: out.candidates || [],
            selectorStrategy: out.strategy || 'live-ref',
            hierarchy: out.hierarchy || [],
            fingerprint: out.entry || null,
            eid: out.eid || ''
          }));
          setStatusMsg(`Live Ref ${out.eid || 'E1'} resolved (${out.validated ? 'verified' : 'unverified'})`);
        } else {
          setStatusMsg(out.error || 'No matching element found in live tab.');
        }
      }
    } catch {
      setStatusMsg('Bridge :3000 / Engine :8000 unreachable.');
    } finally {
      setBusyAi(false);
    }
  };

  const formatSafeText = (val, fallback = '') => {
    if (val === null || val === undefined || val === '') return fallback;
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    if (typeof val === 'object') {
      if (typeof val.message === 'string') return val.message;
      if (typeof val.error === 'string') return val.error;
      if (typeof val.detail === 'string') return val.detail;
      if (typeof val.output === 'string') return val.output;
      if (Array.isArray(val.steps)) {
        const okCount = val.steps.filter(s => s?.success).length;
        return `Completed ${okCount}/${val.steps.length} step(s).`;
      }
      try {
        return JSON.stringify(val);
      } catch {
        return fallback || String(val);
      }
    }
    return String(val);
  };

  const runSingleAction = async (item, idx) => {
    setRunningIdx(idx);
    try {
      const tid = parseInt(item.tabId || d.tabId, 10);
      const res = await fetch('http://localhost:8000/action/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: node.id,
          type: 'browser_automation',
          label: item.prompt || item.action,
          action: normalizeActionType(item.action),
          prompt: item.prompt || '',
          selector: item.selector || '',
          candidates: item.candidates || [],
          value: item.value || '',
          timeout: item.timeout || 8000,
          pressKey: item.pressKey || '',
          useTrustedCdp: Boolean(item.useTrustedCdp),
          sessionId: d.sessionId || 'main',
          agentMode: mode,
          optimizeInBackground: mode === 'finetune' ? 'true' : 'false',
          ...(Number.isFinite(tid) ? { tabId: tid } : {})
        })
      });
      const out = await res.json();
      const outMsg = formatSafeText(out.output, out.success ? 'Done' : '');
      const errMsg = formatSafeText(out.error || out.detail, '');
      setStepStates(prev => ({
        ...prev,
        [idx]: {
          ok: Boolean(out.success),
          output: outMsg,
          error: errMsg,
          selector: typeof out.selector === 'string' ? out.selector : item.selector
        }
      }));
      if (typeof out.selector === 'string' && out.selector && !item.selector) {
        saveDraftToNode(actionsList.map((a, i) => (i === idx ? { ...a, selector: out.selector } : a)));
      }
    } catch {
      setStepStates(prev => ({ ...prev, [idx]: { ok: false, error: 'Engine :8000 unreachable.' } }));
    } finally {
      setRunningIdx(null);
    }
  };

  const runAllActions = async () => {
    if (busyRunAll) return;
    if (!actionsList.length) {
      if (!(draft.prompt || '').trim() && !(draft.selector || '').trim() && !(draft.value || '').trim()) return;
      await runSingleAction(draft, 0);
      return;
    }
    setBusyRunAll(true);
    setStatusMsg(`Running ${actionsList.length} action(s) in ${mode} mode...`);
    try {
      const res = await fetch('http://localhost:8000/action/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: node.id,
          type: 'browser_automation',
          label: d.label || 'Browser Automation',
          actions: actionsList,
          sessionId: d.sessionId || 'main',
          tabId: d.tabId ? parseInt(d.tabId, 10) : undefined,
          agentMode: mode,
          optimizeInBackground: mode === 'finetune' ? 'true' : 'false'
        })
      });
      const out = await res.json();
      const rawSteps = Array.isArray(out.steps)
        ? out.steps
        : (Array.isArray(out.output?.steps) ? out.output.steps : null);
      if (rawSteps) {
        const nextStates = {};
        rawSteps.forEach((st, i) => {
          nextStates[i] = {
            ok: Boolean(st?.success),
            output: formatSafeText(st?.output, ''),
            error: formatSafeText(st?.error, ''),
            selector: typeof st?.selector === 'string' ? st.selector : ''
          };
        });
        setStepStates(nextStates);
      }
      const seqSuccess = Boolean(out.success && out.output?.success !== false);
      setStatusMsg(
        seqSuccess
          ? formatSafeText(out.output, 'Sequence completed.')
          : `Error: ${formatSafeText(out.error || out.output?.error || out.detail, 'Sequence failed.')}`
      );
    } catch {
      setStatusMsg('Python Core (:8000) unreachable.');
    } finally {
      setBusyRunAll(false);
    }
  };

  const generatedPy = [
    'from playwright.async_api import async_playwright',
    '',
    'async def run_actions(page):',
    ...(actionsList.length
      ? actionsList.map((a, i) => {
          const sel = (a.selector || a.prompt || 'body').replace(/"/g, '\\"');
          const val = (a.value || '').replace(/"/g, '\\"');
          if (a.action === 'navigate') return `    await page.goto("${val}")  # #${i + 1}`;
          if (a.action === 'fill' || a.action === 'clear_fill') return `    await page.locator("${sel}").first.fill("${val}")  # #${i + 1}`;
          if (a.action === 'extract_text') return `    ${a.outVar || `step_${i + 1}_result`} = await page.locator("${sel}").first.inner_text()`;
          return `    await page.locator("${sel}").first.${a.action === 'hover' ? 'hover' : 'click'}()  # #${i + 1}`;
        })
      : ['    pass  # Add actions on the left to build sequence'])
  ].join('\n');

  const promptLines = Math.max(4, String(draft.prompt || '').split('\n').length);

  return (
    <div style={{
      background: '#ffffff', color: '#09090b',
      display: 'flex', flexDirection: 'column',
      flex: 1, height: '100%', minHeight: 0, width: '100%', borderRadius: 0
    }}>
      {/* Shared Top Studio Header */}
      <div style={{
        display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px',
        padding: '10px 14px', borderBottom: '1px solid #e4e4e7',
        background: '#ffffff', flexShrink: 0
      }}>
        <div style={{
          width: 26, height: 26, background: '#09090b', borderRadius: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          <Globe size={14} color="#ffffff" />
        </div>
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#09090b' }}>Browser Automation</div>
          <div style={{ fontSize: '10px', color: '#71717a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {mode === 'finetune'
              ? 'Finetune · Reference Tree AI + Python Background Selector Optimizer'
              : 'Live · Reference Tree + Chrome Extension'}
          </div>
        </div>
        <button
          type="button"
          onClick={toggleExpand}
          title={expanded ? 'Collapse panel' : 'Expand panel'}
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', borderRadius: 0,
            padding: '5px 9px', fontSize: '10px', fontWeight: 600,
            border: '1px solid #d4d4d8', background: '#ffffff', color: '#09090b', cursor: 'pointer'
          }}
        >
          {expanded ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
          {expanded ? 'Collapse' : 'Expand'}
        </button>
        <button
          type="button"
          onClick={resetAll}
          title="Reset all queued actions & builder fields"
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', borderRadius: 0,
            padding: '5px 9px', fontSize: '10px', fontWeight: 600,
            border: '1px solid #d4d4d8', background: '#ffffff', color: '#09090b', cursor: 'pointer'
          }}
        >
          <RefreshCw size={11} />
          Reset
        </button>
        <div style={{ display: 'flex', border: '1px solid #09090b', borderRadius: 0 }}>
          {[['live', 'Live'], ['finetune', 'Finetune']].map(([m, lbl]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                saveDraftToNode(actionsList);
              }}
              style={{
                padding: '4px 10px', fontSize: '10px', fontWeight: 700, borderRadius: 0,
                border: 'none', cursor: 'pointer',
                background: mode === m ? '#09090b' : '#ffffff',
                color: mode === m ? '#ffffff' : '#71717a'
              }}
            >{lbl}</button>
          ))}
        </div>
        <button
          type="button"
          onClick={runAllActions}
          disabled={busyRunAll}
          style={{
            display: 'flex', alignItems: 'center', gap: '4px', borderRadius: 0,
            padding: '5px 12px', fontSize: '10.5px', fontWeight: 700,
            border: '1px solid #09090b', background: '#09090b', color: '#ffffff',
            cursor: busyRunAll ? 'wait' : 'pointer'
          }}
        >
          <Play size={10} />
          {busyRunAll ? 'Running...' : (actionsList.length ? `Run (${actionsList.length})` : 'Run')}
        </button>
        {onDeleteNode && (
          <button type="button" title="Delete Node" onClick={onDeleteNode} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a', padding: '4px', display: 'flex' }}>
            <Trash2 size={14} />
          </button>
        )}
        {onClose && (
          <button type="button" title="Close Sidebar" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a', padding: '4px', display: 'flex' }}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* 2 Connected Sidebars: Left = Action Builder, Right = Action Space */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isStacked ? '1fr' : 'minmax(0,1.1fr) minmax(0,1fr)',
        gridTemplateRows: isStacked ? 'minmax(280px, 1.1fr) minmax(200px, 0.9fr)' : 'minmax(0, 1fr)',
        flex: 1, minHeight: 0
      }}>
        {/* LEFT CONNECTED SIDEBAR: ACTION SETTINGS + PROMPT BUILDER */}
        <div style={{
          borderRight: isStacked ? 'none' : '1px solid #e4e4e7',
          borderBottom: isStacked ? '1px solid #e4e4e7' : 'none',
          display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, background: '#fafafa'
        }}>
          <div style={{
            padding: '7px 14px', fontSize: '9.5px', fontWeight: 700,
            letterSpacing: '0.08em', color: '#71717a', borderBottom: '1px solid #e4e4e7',
            background: '#ffffff', display: 'flex', justifyContent: 'space-between', flexShrink: 0
          }}>
            <span>{editingIdx !== null ? `EDIT ACTION #${editingIdx + 1}` : 'ACTION BUILDER'}</span>
            <span style={{ color: '#a1a1aa' }}>NO NEW CANVAS NODES</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: 0 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={S.fld}>
                <label style={{ ...S.lbl, color: '#52525b' }}>Action Type</label>
                <select
                  value={draft.action}
                  onChange={e => setDraft(p => ({ ...p, action: e.target.value }))}
                  style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8' }}
                >
                  <option value="auto">Auto (Prompt-Driven)</option>
                  <optgroup label="Navigation">
                    <option value="navigate">Navigate to URL</option>
                    <option value="go_back">Go Back</option>
                    <option value="go_forward">Go Forward</option>
                    <option value="reload">Reload Page</option>
                  </optgroup>
                  <optgroup label="Mouse &amp; Input">
                    <option value="click">Click</option>
                    <option value="double_click">Double Click</option>
                    <option value="right_click">Right Click</option>
                    <option value="hover">Hover</option>
                    <option value="fill">Fill / Type</option>
                    <option value="clear_fill">Clear &amp; Fill</option>
                    <option value="select">Select Dropdown</option>
                    <option value="check">Check</option>
                    <option value="uncheck">Uncheck</option>
                  </optgroup>
                  <optgroup label="Extract &amp; Wait">
                    <option value="extract_text">Extract Text</option>
                    <option value="wait_visible">Wait Visible</option>
                    <option value="scroll">Scroll Page</option>
                    <option value="screenshot">Screenshot</option>
                  </optgroup>
                </select>
              </div>
              <div style={S.fld}>
                <label style={{ ...S.lbl, color: '#52525b' }}>Value / URL</label>
                <input
                  type="text"
                  value={draft.value}
                  onChange={e => setDraft(p => ({ ...p, value: e.target.value }))}
                  placeholder="URL, text, or [var]"
                  style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8' }}
                />
              </div>
            </div>

            {/* Code-style Prompt Textbox */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ ...S.lbl, color: '#52525b' }}><Code size={10} /> Prompt / Target Description</label>
                <span style={{ fontSize: '9.5px', color: '#71717a' }}>AI uses reference tree only</span>
              </div>
              <div style={{ display: 'flex', border: '1px solid #09090b', background: '#ffffff', minHeight: '96px' }}>
                <div style={{
                  width: '28px', padding: '8px 0', background: '#f4f4f5',
                  borderRight: '1px solid #e4e4e7', textAlign: 'center',
                  fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '10.5px', lineHeight: '1.55', color: '#a1a1aa'
                }}>
                  {Array.from({ length: promptLines }, (_, idx) => <div key={idx}>{idx + 1}</div>)}
                </div>
                <textarea
                  value={draft.prompt}
                  onChange={e => setDraft(p => ({ ...p, prompt: e.target.value }))}
                  placeholder={'# Describe what element/action to add...\ne.g. Click the Sign In button'}
                  style={{
                    flex: 1, border: 'none', outline: 'none', resize: 'none',
                    background: '#ffffff', color: '#09090b', padding: '8px 10px',
                    fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '11.5px', lineHeight: '1.55'
                  }}
                />
              </div>
            </div>

            {/* Target Selector + 4 Extension / Builder Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
                <label style={{ ...S.lbl, color: '#52525b' }}><MousePointer size={10} /> Target Selector</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                  <PickerButton
                    nodeId={node.id}
                    onPicked={(sel, el, full) => {
                      const hier = full?.fingerprint?.domContext?.structuralHierarchy || full?.metadata?.domContext?.structuralHierarchy || [];
                      setDraft(p => ({
                        ...p,
                        selector: sel,
                        prompt: p.prompt || el || '',
                        candidates: full?.candidates || [],
                        selectorStrategy: full?.optimized?.strategy || '',
                        hierarchy: hier,
                        fingerprint: full?.fingerprint || full?.metadata || null
                      }));
                      setStatusMsg(`Picked "${el || sel}" from Chrome Extension`);
                    }}
                  />
                  <button
                    type="button"
                    onClick={testElement}
                    disabled={busyTest || !draft.selector.trim()}
                    style={{
                      padding: '4px 8px', background: '#ffffff', border: '1px solid #d4d4d8',
                      borderRadius: 0, fontSize: '10.5px', fontWeight: 600, color: '#09090b',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                      opacity: !draft.selector.trim() ? 0.45 : 1
                    }}
                  >
                    <Target size={10} /> {busyTest ? 'Testing...' : 'Test Element'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectorModal({
                      isOpen: true,
                      targetIdx: null,
                      selector: draft.selector || '',
                      hierarchy: draft.hierarchy || [],
                      candidates: draft.candidates || [],
                      fingerprint: draft.fingerprint || null
                    })}
                    title="Open PowerAutomate-style Floating DOM Selector & Trial Optimizer"
                    style={{
                      padding: '4px 8px', background: '#ffffff', border: '1px solid #09090b',
                      borderRadius: 0, fontSize: '10.5px', fontWeight: 600, color: '#09090b',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                    }}
                  >
                    <Sliders size={10} /> Edit Selector
                  </button>
                  <button
                    type="button"
                    onClick={runAiAnalyze}
                    disabled={busyAi || !draft.prompt.trim()}
                    style={{
                      padding: '4px 9px', background: '#09090b', border: '1px solid #09090b',
                      borderRadius: 0, fontSize: '10.5px', fontWeight: 600, color: '#ffffff',
                      cursor: busyAi ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                      opacity: !draft.prompt.trim() ? 0.45 : 1
                    }}
                  >
                    <Sparkles size={10} /> {busyAi ? 'Analyzing...' : 'AI'}
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={draft.selector}
                onChange={e => setDraft(p => ({ ...p, selector: e.target.value }))}
                placeholder="CSS / role / data-testid selector (auto-filled by Pick or AI)"
                style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '11px' }}
              />
              {/:nth-(?:of-type|child)\(|#_r_/.test(draft.selector || '') && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', background: '#fafafa', border: '1px solid #d4d4d8', fontSize: '10px', color: '#52525b' }}>
                  <span>Fragile dynamic/positional selector detected.</span>
                  <button
                    type="button"
                    onClick={() => setSelectorModal({
                      isOpen: true,
                      targetIdx: null,
                      selector: draft.selector || '',
                      hierarchy: draft.hierarchy || [],
                      candidates: draft.candidates || [],
                      fingerprint: draft.fingerprint || null
                    })}
                    style={{ padding: '2px 7px', background: '#09090b', color: '#ffffff', border: 'none', fontSize: '9.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Optimize Structure
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              <div style={S.fld}>
                <label style={{ ...S.lbl, color: '#52525b' }}>Session</label>
                <input
                  type="text"
                  value={d.sessionId || 'main'}
                  onChange={e => setNodes && setNodes(ns => ns.map(n => n.id === node.id ? { ...n, data: { ...n.data, sessionId: e.target.value } } : n))}
                  style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '6px 8px', fontSize: '11px' }}
                />
              </div>
              <div style={S.fld}>
                <label style={{ ...S.lbl, color: '#52525b' }}>In Var</label>
                <input
                  type="text"
                  value={draft.inVar}
                  onChange={e => setDraft(p => ({ ...p, inVar: e.target.value }))}
                  placeholder="[var]"
                  style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '6px 8px', fontSize: '11px' }}
                />
              </div>
              <div style={S.fld}>
                <label style={{ ...S.lbl, color: '#52525b' }}>Out Var</label>
                <input
                  type="text"
                  value={draft.outVar}
                  onChange={e => setDraft(p => ({ ...p, outVar: e.target.value }))}
                  placeholder="step_1_result"
                  style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '6px 8px', fontSize: '11px' }}
                />
              </div>
            </div>

            {/* Collapsible Advanced Execution Options */}
            <div style={{ border: '1px solid #e4e4e7', background: '#ffffff' }}>
              <button
                type="button"
                onClick={() => setShowAdvanced(v => !v)}
                style={{
                  width: '100%', padding: '6px 10px', background: '#fafafa', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  fontSize: '10px', fontWeight: 700, letterSpacing: '0.05em', color: '#52525b', cursor: 'pointer'
                }}
              >
                <span>ADVANCED ENGINE OPTIONS</span>
                <span>{showAdvanced ? '−' : '+'}</span>
              </button>
              {showAdvanced && (
                <div style={{ padding: '8px 10px', borderTop: '1px solid #e4e4e7', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                  <div style={S.fld}>
                    <label style={{ ...S.lbl, color: '#52525b' }}>Timeout (ms)</label>
                    <input
                      type="number"
                      value={draft.timeout}
                      onChange={e => setDraft(p => ({ ...p, timeout: e.target.value }))}
                      style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '5px 7px', fontSize: '11px' }}
                    />
                  </div>
                  <div style={S.fld}>
                    <label style={{ ...S.lbl, color: '#52525b' }}>After Fill Key</label>
                    <select
                      value={draft.pressKey}
                      onChange={e => setDraft(p => ({ ...p, pressKey: e.target.value }))}
                      style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '5px 7px', fontSize: '11px' }}
                    >
                      <option value="">None</option>
                      <option value="Enter">Enter (Submit)</option>
                      <option value="Tab">Tab</option>
                    </select>
                  </div>
                  <div style={S.fld}>
                    <label style={{ ...S.lbl, color: '#52525b' }}>Tab ID</label>
                    <input
                      type="text"
                      value={draft.tabId}
                      onChange={e => setDraft(p => ({ ...p, tabId: e.target.value }))}
                      placeholder="Active"
                      style={{ ...S.inp, background: '#ffffff', borderColor: '#d4d4d8', padding: '5px 7px', fontSize: '11px' }}
                    />
                  </div>
                  <label style={{ gridColumn: 'span 3', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '10.5px', color: '#52525b', paddingTop: '2px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={Boolean(draft.useTrustedCdp)} onChange={e => setDraft(p => ({ ...p, useTrustedCdp: e.target.checked }))} />
                      Trusted CDP Events
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={draft.autoHeal !== false} onChange={e => setDraft(p => ({ ...p, autoHeal: e.target.checked }))} />
                      Auto-Heal Fallback Candidates
                    </span>
                  </label>
                </div>
              )}
            </div>

            {(statusMsg || optPreview?.candidates?.length > 0) && (
              <div style={{ border: '1px solid #e4e4e7', background: '#ffffff', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {statusMsg && (
                  <div style={{ fontSize: '11px', color: '#09090b', fontFamily: 'ui-monospace, Menlo, monospace', wordBreak: 'break-all' }}>
                    {formatSafeText(statusMsg)}
                  </div>
                )}
                {optPreview?.candidates?.slice(0, 3).map((c, cIdx) => (
                  <div key={cIdx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '10px', borderTop: '1px solid #f4f4f5', paddingTop: '4px' }}>
                    <span style={{ fontFamily: 'monospace', color: '#52525b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <b>{c.strategy}</b> ({c.score}): {c.selector}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraft(p => ({ ...p, selector: c.selector, selectorStrategy: c.strategy }))}
                      style={{ padding: '2px 6px', background: '#09090b', color: '#ffffff', border: 'none', fontSize: '9.5px', fontWeight: 600, cursor: 'pointer' }}
                    >Use</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Add / Save Action Bar */}
          <div style={{ borderTop: '1px solid #e4e4e7', padding: '10px 14px', background: '#ffffff', display: 'flex', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={addOrUpdateAction}
              style={{
                flex: 1, padding: '9px 12px', borderRadius: 0,
                background: '#09090b', color: '#ffffff', border: '1px solid #09090b',
                fontSize: '11.5px', fontWeight: 700, cursor: 'pointer'
              }}
            >
              {editingIdx !== null ? `Save Changes to #${editingIdx + 1}` : '+ Add Action to Action Space'}
            </button>
            {editingIdx !== null && (
              <button
                type="button"
                onClick={() => setEditingIdx(null)}
                style={{
                  padding: '9px 12px', borderRadius: 0, background: '#ffffff', color: '#09090b',
                  border: '1px solid #d4d4d8', fontSize: '11px', fontWeight: 600, cursor: 'pointer'
                }}
              >Cancel</button>
            )}
          </div>
        </div>

        {/* RIGHT CONNECTED SIDEBAR: ACTION SPACE */}
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, background: '#ffffff' }}>
          <div style={{
            padding: '7px 14px', fontSize: '9.5px', fontWeight: 700,
            letterSpacing: '0.08em', color: '#71717a', borderBottom: '1px solid #e4e4e7',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0
          }}>
            <span>ACTIONS ({actionsList.length})</span>
            <div style={{ display: 'flex', border: '1px solid #e4e4e7' }}>
              {[['actions', 'List'], ['code', 'Code']].map(([rt, rl]) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setRightTab(rt)}
                  style={{
                    padding: '2px 8px', fontSize: '9.5px', fontWeight: 700, border: 'none', cursor: 'pointer',
                    background: rightTab === rt ? '#09090b' : '#ffffff',
                    color: rightTab === rt ? '#ffffff' : '#71717a'
                  }}
                >{rl}</button>
              ))}
            </div>
          </div>

          {rightTab === 'code' ? (
            <div style={{ flex: 1, padding: '12px', overflowY: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <pre style={{
                margin: 0, padding: '10px 12px', background: '#fafafa', border: '1px solid #e4e4e7',
                fontFamily: 'ui-monospace, Menlo, monospace', fontSize: '11px', color: '#09090b',
                whiteSpace: 'pre-wrap', lineHeight: 1.55, flex: 1
              }}>{generatedPy}</pre>
            </div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', minHeight: 0 }}>
              {actionsList.length === 0 && (
                <div style={{ color: '#a1a1aa', fontSize: '11px', textAlign: 'center', paddingTop: '48px', lineHeight: 1.6 }}>
                  Action Space is empty.<br />
                  Configure an action on the left or pick/record via the extension,<br />
                  then click <strong>+ Add Action</strong> — everything stays in this node.
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {actionsList.map((act, idx) => {
                  const st = stepStates[idx];
                  const isEditing = editingIdx === idx;
                  const isStepRunning = runningIdx === idx;
                  return (
                    <div key={act.id || idx} style={{
                      border: `1px solid ${isEditing ? '#09090b' : '#e4e4e7'}`,
                      background: '#ffffff', padding: '8px 10px', borderRadius: 0
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <span style={{
                          width: 18, height: 18, flexShrink: 0,
                          background: st ? (st.ok ? '#09090b' : '#ffffff') : '#fafafa',
                          border: '1px solid #09090b',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '9.5px', fontWeight: 700,
                          color: st?.ok ? '#ffffff' : '#09090b'
                        }}>
                          {st ? (st.ok ? <CheckCircle size={11} color="#ffffff" /> : <XCircle size={11} color="#09090b" />) : (idx + 1)}
                        </span>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#09090b', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {act.action} {act.prompt ? `· ${act.prompt}` : ''}
                        </span>
                        {act.eid && (
                          <code style={{ fontSize: '9.5px', background: '#fafafa', border: '1px solid #e4e4e7', padding: '1px 5px', color: '#09090b' }}>
                            {act.eid}
                          </code>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                          <button type="button" onClick={() => moveAction(idx, -1)} title="Move up" style={{ border: '1px solid #e4e4e7', background: '#fff', color: '#52525b', fontSize: '9.5px', padding: '1px 5px', cursor: 'pointer' }}>↑</button>
                          <button type="button" onClick={() => moveAction(idx, 1)} title="Move down" style={{ border: '1px solid #e4e4e7', background: '#fff', color: '#52525b', fontSize: '9.5px', padding: '1px 5px', cursor: 'pointer' }}>↓</button>
                          <button
                            type="button"
                            onClick={() => setSelectorModal({
                              isOpen: true,
                              targetIdx: idx,
                              selector: act.selector || '',
                              hierarchy: act.hierarchy || [],
                              candidates: act.candidates || [],
                              fingerprint: act.fingerprint || null
                            })}
                            title="Open PowerAutomate-style Selector Builder"
                            style={{ border: '1px solid #d4d4d8', background: '#fff', color: '#09090b', fontSize: '9.5px', fontWeight: 600, padding: '2px 6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                          >
                            <Sliders size={9} /> Selector
                          </button>
                          <button type="button" onClick={() => editAction(idx)} style={{ border: '1px solid #d4d4d8', background: '#fff', color: '#09090b', fontSize: '9.5px', fontWeight: 600, padding: '2px 6px', cursor: 'pointer' }}>Edit</button>
                          <button type="button" onClick={() => runSingleAction(act, idx)} disabled={isStepRunning} style={{ border: '1px solid #09090b', background: '#09090b', color: '#fff', fontSize: '9.5px', fontWeight: 600, padding: '2px 6px', cursor: 'pointer' }}>
                            {isStepRunning ? '...' : 'Run'}
                          </button>
                          <button type="button" onClick={() => removeAction(idx)} title="Remove action" style={{ border: 'none', background: 'transparent', color: '#71717a', cursor: 'pointer', padding: '2px', display: 'flex' }}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      {(act.selector || act.value || act.outVar || st?.output || st?.error) && (
                        <div style={{ marginTop: '5px', display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '10px', color: '#52525b' }}>
                          {act.selector && <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{act.selector}</span>}
                          {act.value && <span>value: <b>{String(act.value).slice(0, 60)}</b></span>}
                          <span style={{ color: '#a1a1aa' }}>
                            {act.inVar ? `${act.inVar} -> ` : ''}[{act.outVar || `step_${idx + 1}_result`}]
                          </span>
                          {st?.output && <span style={{ color: '#09090b' }}>{String(st.output).slice(0, 120)}</span>}
                          {st?.error && <span style={{ color: '#09090b', fontWeight: 700 }}>Error: {String(st.error).slice(0, 120)}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <SelectorEditorModal
        isOpen={selectorModal.isOpen}
        initialSelector={selectorModal.selector}
        initialPrompt={selectorModal.targetIdx !== null ? (actionsList[selectorModal.targetIdx]?.prompt || '') : (draft.prompt || '')}
        initialHierarchy={selectorModal.hierarchy}
        initialCandidates={selectorModal.candidates}
        initialFingerprint={selectorModal.fingerprint}
        nodeId={node.id}
        tabId={draft.tabId || d.tabId}
        onClose={() => setSelectorModal(s => ({ ...s, isOpen: false }))}
        onSave={({ selector: savedSel, candidates: savedCands, hierarchy: savedHier, fingerprint: savedFp, strategy }) => {
          if (selectorModal.targetIdx !== null && actionsList[selectorModal.targetIdx]) {
            const nextActions = actionsList.map((a, idx) =>
              idx === selectorModal.targetIdx
                ? {
                    ...a,
                    selector: savedSel,
                    candidates: savedCands || a.candidates || [],
                    hierarchy: savedHier || a.hierarchy || [],
                    fingerprint: savedFp || a.fingerprint || null,
                    selectorStrategy: strategy || a.selectorStrategy || ''
                  }
                : a
            );
            saveDraftToNode(nextActions);
            if (editingIdx === selectorModal.targetIdx) {
              setDraft(p => ({
                ...p,
                selector: savedSel,
                candidates: savedCands || p.candidates,
                hierarchy: savedHier || p.hierarchy,
                fingerprint: savedFp || p.fingerprint,
                selectorStrategy: strategy || p.selectorStrategy
              }));
            }
            setStatusMsg(`Updated selector for #${selectorModal.targetIdx + 1}: ${savedSel}`);
          } else {
            setDraft(p => ({
              ...p,
              selector: savedSel,
              candidates: savedCands || p.candidates,
              hierarchy: savedHier || p.hierarchy,
              fingerprint: savedFp || p.fingerprint,
              selectorStrategy: strategy || p.selectorStrategy
            }));
            setStatusMsg(`Applied selector: ${savedSel}`);
          }
          setSelectorModal(s => ({ ...s, isOpen: false }));
        }}
      />
    </div>
  );
}

// Main Panel
// ─────────────────────────────────────────────────────────────────────────────

export default function PropertiesPanel(props) {
  const { selectedNodeId, nodes, setNodes, width, onClose, agentSteps } = props;
  const [tab, setTab] = useState('config');
  const [openWindows, setOpenWindows] = useState([]);
  const [loadingWindows, setLoadingWindows] = useState(false);

  const fetchWindows = async () => {
    setLoadingWindows(true);
    try {
      const res = await fetch('http://localhost:8000/windows');
      const data = await res.json();
      if (data.success) setOpenWindows(data.windows);
    } catch(e) {
      console.error(e);
    }
    setLoadingWindows(false);
  };

  const node = nodes?.find(n => n.id === selectedNodeId);

  useEffect(() => {
    if (!props.setRightWidth) return;
    const ntype = node?.data?.type;
    if (ntype === 'browser_agent' || ntype === 'browser_automation') {
      props.setRightWidth(getExpandedBrowserWidth());
    } else if (width > 560) {
      props.setRightWidth(380);
    }
  }, [node?.id, node?.data?.type]);

  if (!node) return null;

  const set = (name, val) => setNodes(nds => nds.map(n =>
    n.id === node.id ? { ...n, data: { ...n.data, [name]: val } } : n
  ));
  const ch = e => set(e.target.name, e.target.value);

  const t = node.data.type;
  const d = node.data;
  const isBr = t?.startsWith('browser_');
  const isFullBrowserPanel = t === 'browser_agent' || t === 'browser_automation';

  const handleDeleteNode = () => {
    setNodes(nds => nds.filter(n => n.id !== node.id));
    if (onClose) onClose();
  };

  const NEEDS_SEL = [
    'browser_click','browser_double_click','browser_right_click',
    'browser_fill','browser_type_slowly','browser_clear_fill','browser_focus',
    'browser_hover','browser_wait','browser_extract_text','browser_extract_html',
    'browser_extract_list','browser_extract_table','browser_get_attribute',
    'browser_get_all_attributes','browser_dropdown','browser_check',
    'browser_scroll_to','browser_highlight','browser_count_elements',
    'browser_element_exists','browser_file_upload',
  ];

  return (
    <div style={{
      width: width ? `${width}px` : '340px',
      maxWidth: 'calc(100vw - 64px)',
      minWidth: 0,
      height: '100%',
      minHeight: 0,
      flexShrink: 0,
      borderLeft: '1px solid var(--border-color)',
      background: isFullBrowserPanel ? '#ffffff' : 'var(--panel-bg)',
      color: 'var(--text-main)',
      display: 'flex',
      flexDirection: 'column',
      overflowY: isFullBrowserPanel ? 'hidden' : 'auto',
      borderRadius: 0
    }}>

      {/* Tabs & Controls (omitted completely for full-bleed Browser Agent / Browser Automation sidebars) */}
      {!isFullBrowserPanel && (
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', flexShrink: 0, alignItems: 'center' }}>
          {[['config', 'Configuration'], ['status', 'Live Status']].map(([id, lbl]) => (
            <div key={id} onClick={() => setTab(id)} style={{
              flex: 1, padding: '12px 0', textAlign: 'center',
              fontSize: '12px', fontWeight: 600, cursor: 'pointer',
              borderBottom: tab === id ? '2px solid var(--text-main)' : '2px solid transparent',
              color: tab === id ? 'var(--text-main)' : 'var(--text-muted)', transition: 'all 0.12s'
            }}>{lbl}</div>
          ))}
          <button 
            title="Delete Node" 
            onClick={handleDeleteNode} 
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '0 10px', display: 'flex', alignItems: 'center' }}>
            <Trash2 size={15} />
          </button>
          {onClose && (
            <button
              title="Close Parameters"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                padding: '0 12px 0 2px',
                display: 'flex',
                alignItems: 'center',
                transition: 'color 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
            >
              <X size={15} />
            </button>
          )}
        </div>
      )}

      {(tab === 'config' || isFullBrowserPanel) ? (
        <>
          {/* ── General (shown only for non-full-bleed nodes) ── */}
          {!isFullBrowserPanel && <Fields>
            <div style={{ height: '4px' }} />
            <F label="Action Name">
              <input type="text" name="label" value={d.label || ''} onChange={ch} style={S.inp} />
            </F>
            <F label="Output Variable Name">
              <input type="text" name="outputVar" placeholder="e.g. page_text, click_result" value={d.outputVar || ''} onChange={ch} style={S.inp} />
              <span style={S.hint}>Other nodes can read this via <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable_name]</code></span>
            </F>
          </Fields>}

          {/* ══════════ LangChain Chat Model (init_chat_model & Chain) ══════════ */}
          {(t === 'chain' || t === 'langchain_model') && <>
            <Sec title="Chat Model Configuration (init_chat_model)" />
            <Fields>
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="google_genai">Google GenAI (Gemini)</option>
                    <option value="aws">AWS Bedrock</option>
                    <option value="groq">Groq</option>
                    <option value="azure">Azure OpenAI</option>
                    <option value="ollama">Ollama (Local)</option>
                    <option value="fireworks">Fireworks AI</option>
                    <option value="nvidia">NVIDIA NIM</option>
                  </select>
                </F>
                <F label="Execution Mode">
                  <select name="mode" value={d.mode || 'invoke'} onChange={ch} style={S.inp}>
                    <option value="invoke">Invoke (Standard)</option>
                    <option value="stream">Stream (Chunks)</option>
                    <option value="batch">Batch (Multi-Prompt)</option>
                    <option value="bind_tools">Bind Tools</option>
                  </select>
                </F>
              </Row>
              <F label="Model Name" icon={Sparkles}>
                <input type="text" name="model" placeholder="gpt-4o, claude-3-5-sonnet, gemini-1.5-pro, or [model_var]" value={d.model || ''} onChange={ch} style={S.inp} />
              </F>
              {d.provider === 'bedrock' || d.provider === 'aws' ? <>
                <PwdField label="AWS Access Key ID" name="awsAccessKeyId" value={d.awsAccessKeyId} onChange={ch} />
                <PwdField label="AWS Secret Key" name="awsSecretAccessKey" value={d.awsSecretAccessKey} onChange={ch} />
                <F label="AWS Region" icon={Globe}><input type="text" name="awsRegion" placeholder="us-east-1" value={d.awsRegion || ''} onChange={ch} style={S.inp} /></F>
              </> : <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />}
              {d.provider === 'azure' && <F label="Azure Endpoint" icon={Globe}><input type="text" name="azureEndpoint" placeholder="https://resource.openai.azure.com/" value={d.azureEndpoint || ''} onChange={ch} style={S.inp} /></F>}
              <Row>
                <F label="Temperature (0.0 - 1.0)">
                  <input type="number" step="0.1" name="temperature" placeholder="0.7" value={d.temperature ?? '0.7'} onChange={ch} style={S.inp} />
                </F>
                <F label="Max Tokens">
                  <input type="number" name="max_tokens" placeholder="1000" value={d.max_tokens ?? '1000'} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <Row>
                <F label="Reasoning Effort">
                  <select name="reasoning_effort" value={d.reasoning_effort || ''} onChange={ch} style={S.inp}>
                    <option value="">Default (None)</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </F>
                <F label="Streaming">
                  <select name="streaming" value={d.streaming || 'true'} onChange={ch} style={S.inp}>
                    <option value="true">Enabled</option>
                    <option value="false">Disabled</option>
                  </select>
                </F>
              </Row>
              <F label="System Prompt" icon={MessageSquare}>
                <textarea name="systemPrompt" value={d.systemPrompt || ''} onChange={ch} rows={2} placeholder="You are a helpful assistant..." style={S.mono} />
              </F>
              <F label="User Prompt" icon={MessageSquare}>
                <textarea name="prompt" value={d.prompt || ''} onChange={ch} rows={4} placeholder="Enter prompt or [variable] to pipe data..." style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ LangChain Messages & Multimodal ══════════ */}
          {t === 'langchain_message' && <>
            <Sec title="Messages & Multimodal Payload" />
            <Fields>
              <F label="Role" icon={MessageSquare}>
                <select name="role" value={d.role || 'human'} onChange={ch} style={S.inp}>
                  <option value="human">Human (User)</option>
                  <option value="system">System</option>
                  <option value="ai">AI (Assistant)</option>
                  <option value="tool">Tool Output</option>
                </select>
              </F>
              <F label="Text Content">
                <textarea name="content" rows={3} placeholder="Message text or [variable_name]" value={d.content || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Image URL / Base64 (Optional)" icon={Camera}>
                <input type="text" name="imageUrl" placeholder="https://example.com/image.png or data:image/jpeg;base64,..." value={d.imageUrl || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Detail Level">
                <select name="detail" value={d.detail || 'auto'} onChange={ch} style={S.inp}>
                  <option value="auto">Auto</option>
                  <option value="low">Low Resolution</option>
                  <option value="high">High Resolution</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ LangChain Tool Definition ══════════ */}
          {t === 'langchain_tool' && <>
            <Sec title="Tool Definition (@tool)" />
            <Fields>
              <F label="Tool Name" icon={PenTool}>
                <input type="text" name="toolName" placeholder="e.g. search_database, send_email" value={d.toolName || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Description (LLM Instruction)">
                <textarea name="description" rows={2} placeholder="Explains when and how the agent should call this tool" value={d.description || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Args Schema (JSON Schema / Pydantic)">
                <textarea name="argsSchema" rows={4} placeholder={'{\n  "query": { "type": "string", "description": "Search keyword" }\n}'} value={d.argsSchema || ''} onChange={ch} style={S.mono} />
              </F>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-main)', cursor: 'pointer' }}>
                <input type="checkbox" checked={d.returnDirect === true || d.returnDirect === 'true'} onChange={e => set('returnDirect', e.target.checked)} />
                Return direct to user (bypass further LLM synthesis)
              </label>
            </Fields>
          </>}

          {/* ══════════ LangChain Event Streaming ══════════ */}
          {t === 'langchain_stream' && <>
            <Sec title="Event Streaming (v3 Projections)" />
            <Fields>
              <F label="Stream Mode" icon={Wifi}>
                <select name="streamMode" value={d.streamMode || 'messages'} onChange={ch} style={S.inp}>
                  <option value="messages">Messages (Token by Token)</option>
                  <option value="values">Values (Full State)</option>
                  <option value="updates">Node Updates (Deltas)</option>
                  <option value="custom">Custom Events (astream_events v2/v3)</option>
                </select>
              </F>
              <F label="Filter Projections">
                <input type="text" name="filterEvents" placeholder="on_chat_model_stream, on_tool_end" value={d.filterEvents || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {/* ══════════ LangChain Middleware ══════════ */}
          {t === 'langchain_middleware' && <>
            <Sec title="Middleware Catalog & Guardrails" />
            <Fields>
              <F label="Middleware Type" icon={Settings}>
                <select name="middlewareType" value={d.middlewareType || 'retry'} onChange={ch} style={S.inp}>
                  <option value="retry">Exponential Retry</option>
                  <option value="pii_redaction">PII Redaction (SSN, Phone, Email)</option>
                  <option value="call_limit">Model Call Limits</option>
                  <option value="human_in_the_loop">Human-In-The-Loop Approval</option>
                  <option value="context_editing">Context Editing / Trimming</option>
                  <option value="moderation">Content Moderation</option>
                </select>
              </F>
              <F label="Configuration (JSON)">
                <textarea name="middlewareConfig" rows={4} placeholder={'{\n  "max_retries": 3,\n  "redact_ssn": true\n}'} value={d.middlewareConfig || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ LangChain MCP Adapter ══════════ */}
          {t === 'langchain_mcp' && <>
            <Sec title="LangChain MCP Adapter & Fleet" />
            <Fields>
              <F label="Connection Type" icon={Server}>
                <select name="connectionType" value={d.connectionType || 'stdio'} onChange={ch} style={S.inp}>
                  <option value="stdio">Stdio Process</option>
                  <option value="sse">SSE (HTTP Server-Sent Events)</option>
                  <option value="client_group">ClientGroup Fleet</option>
                </select>
              </F>
              <F label="Server Command / SSE URL">
                <input type="text" name="serverCommand" placeholder="npx -y @modelcontextprotocol/server-excel or http://localhost:8000/sse" value={d.serverCommand || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Environment Variables (JSON)">
                <textarea name="envVars" rows={2} placeholder={'{"API_KEY": "xxx"}'} value={d.envVars || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Multiagent Subagent ══════════ */}
          {t === 'multiagent_subagent' && <>
            <Sec title="Subagent (Supervisor/Worker)" />
            <Fields>
              <F label="Agent Role" icon={Bot}>
                <input type="text" name="agentRole" placeholder="e.g. Researcher, Coder, Reviewer" value={d.agentRole || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Instructions / Persona">
                <textarea name="instructions" rows={3} placeholder="Specialized prompt for this worker subagent..." value={d.instructions || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Assigned Tools (comma separated)">
                <input type="text" name="tools" placeholder="web_search, python_interpreter, database_query" value={d.tools || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Delegation Pattern">
                <select name="pattern" value={d.pattern || 'supervisor'} onChange={ch} style={S.inp}>
                  <option value="supervisor">Supervisor Pattern</option>
                  <option value="tool_per_agent">Tool-per-Agent</option>
                  <option value="async_delegation">3-Tool Async Job Delegation</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Multiagent Handoff ══════════ */}
          {t === 'multiagent_handoff' && <>
            <Sec title="Agent Handoff" />
            <Fields>
              <F label="Target Agent" icon={GitBranch}>
                <input type="text" name="targetAgent" placeholder="e.g. BillingAgent, TechSupportAgent" value={d.targetAgent || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Handoff Mechanism">
                <select name="mechanism" value={d.mechanism || 'command'} onChange={ch} style={S.inp}>
                  <option value="command">Command Goto (Subgraph Transfer)</option>
                  <option value="step_prompt">Step-Prompt State Transfer</option>
                  <option value="shared_state">Shared State Overwrite</option>
                </select>
              </F>
              <F label="State Payload to Forward (JSON)">
                <textarea name="statePayload" rows={3} placeholder={'{\n  "conversation_history": "[history]",\n  "intent": "escalate"\n}'} value={d.statePayload || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Multiagent Skill ══════════ */}
          {t === 'multiagent_skill' && <>
            <Sec title="Agent Skills (Progressive Disclosure)" />
            <Fields>
              <F label="Skill Name" icon={Zap}>
                <input type="text" name="skillName" placeholder="e.g. financial_modeling, data_cleaning" value={d.skillName || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Trigger Condition">
                <input type="text" name="triggerCondition" placeholder="When user asks for financial calculations..." value={d.triggerCondition || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Progressive Prompt Instructions">
                <textarea name="skillPrompt" rows={4} placeholder="Full context instructions loaded dynamically upon trigger..." value={d.skillPrompt || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Multiagent Router ══════════ */}
          {t === 'multiagent_router' && <>
            <Sec title="Router & Dispatcher" />
            <Fields>
              <F label="Routing Strategy" icon={Network}>
                <select name="strategy" value={d.strategy || 'llm_classifier'} onChange={ch} style={S.inp}>
                  <option value="llm_classifier">LLM Intent Classifier</option>
                  <option value="embedding_match">Embedding Semantic Match</option>
                  <option value="rule_based">Rule / Keyword Regex</option>
                  <option value="fan_out_send">Fan-Out Send (Parallel Map)</option>
                </select>
              </F>
              <F label="Route Mappings (JSON)">
                <textarea name="routes" rows={4} placeholder={'{\n  "billing": "BillingSubagent",\n  "technical": "TechSubagent",\n  "general": "GeneralChat"\n}'} value={d.routes || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Multiagent Hybrid Workflow ══════════ */}
          {t === 'multiagent_workflow' && <>
            <Sec title="Custom Hybrid Workflow" />
            <Fields>
              <F label="Workflow Pipeline" icon={Layers}>
                <input type="text" name="pipeline" placeholder="Deterministic Retrieval + Agentic Answer" value={d.pipeline || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Stages Definition (JSON)">
                <textarea name="stages" rows={4} placeholder={'[\n  { "stage": "retrieve", "type": "deterministic" },\n  { "stage": "synthesize", "type": "agentic" }\n]'} value={d.stages || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ LangChain ACP Server ══════════ */}
          {t === 'langchain_acp' && <>
            <Sec title="ACP Server (Agent Client Protocol)" />
            <Fields>
              <F label="Protocol Mode" icon={Terminal}>
                <select name="protocolMode" value={d.protocolMode || 'stdio'} onChange={ch} style={S.inp}>
                  <option value="stdio">Stdio (Zed / Toad Editor Bridge)</option>
                  <option value="websocket">WebSocket</option>
                </select>
              </F>
              <F label="Export Agent Name">
                <input type="text" name="agentName" placeholder="HyperflowCodingAgent" value={d.agentName || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {/* ══════════ OpenWiki Nodes ══════════ */}
          {['openwiki', 'openwiki_init', 'openwiki_update', 'openwiki_search', 'openwiki_read', 'openwiki_claims', 'openwiki_visualize'].includes(t) && <>
            <Sec title="OpenWiki Curated Knowledge" />
            <Fields>
              <F label="Mode / Operation" icon={FileText}>
                <select name="operation" value={d.operation || (t.replace('openwiki_', '') || 'search')} onChange={ch} style={S.inp}>
                  <option value="search">Ranked Workspace Search</option>
                  <option value="read">Read Section / Wiki File</option>
                  <option value="claims">Inspect Grounded Claims & Evidence</option>
                  <option value="visualize">Export Interactive Markdown & Graph</option>
                  <option value="update">Update Curated Wiki</option>
                  <option value="init">Initialize Wiki (OKF v0.2)</option>
                </select>
              </F>
              <F label="Query / Path / Claim ID" icon={Search}>
                <input type="text" name="query" placeholder="e.g. architecture overview or repo://engine#L10-L40" value={d.query || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Wiki Root Directory">
                <input type="text" name="wikiDir" placeholder="./openwiki" value={d.wikiDir || './openwiki'} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Provider Integrations Catalog ══════════ */}
          {['provider_integration', 'provider_swap', 'provider_fallback', 'provider_vectorstore', 'provider_memory'].includes(t) && <>
            <Sec title="Provider Integrations Gateway" />
            <Fields>
              <Row>
                <F label="Primary Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google_genai">Google Cloud / Vertex AI</option>
                    <option value="aws">AWS Bedrock</option>
                    <option value="nvidia">NVIDIA NIM</option>
                    <option value="azure">Microsoft Azure</option>
                    <option value="ollama">Ollama (Local)</option>
                    <option value="groq">Groq</option>
                    <option value="fireworks">Fireworks</option>
                  </select>
                </F>
                <F label="Fallback Provider">
                  <select name="fallbackProvider" value={d.fallbackProvider || 'groq'} onChange={ch} style={S.inp}>
                    <option value="groq">Groq</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="openai">OpenAI</option>
                    <option value="ollama">Ollama</option>
                  </select>
                </F>
              </Row>
              <F label="Model Selection">
                <input type="text" name="model" placeholder="Primary model name" value={d.model || ''} onChange={ch} style={S.inp} />
              </F>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
              <F label="Prompt / Payload">
                <textarea name="prompt" rows={3} placeholder="Prompt with [variable] interpolation" value={d.prompt || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Component Catalog (RAG, Chat, Tool, Middleware, Sandbox) ══════════ */}
          {['component_rag_pipeline', 'component_chat', 'component_tool', 'component_middleware', 'component_sandbox', 'component_checkpointer', 'component_store', 'component_splitter', 'component_embedding', 'component_vectorstore', 'component_loader', 'component_integration'].includes(t) && <>
            <Sec title="Component Catalog & Factory" />
            <Fields>
              <F label="Component Type" icon={Box}>
                <select name="componentCategory" value={d.componentCategory || (t.replace('component_', ''))} onChange={ch} style={S.inp}>
                  <option value="rag_pipeline">End-to-End 6-Stage RAG Pipeline</option>
                  <option value="chat">Chat Models (150+ Catalog)</option>
                  <option value="tool">Tools & Toolkits (25+ Categories)</option>
                  <option value="middleware">Middleware Catalog (60+ Guards)</option>
                  <option value="sandbox">Sandboxes & Backends (Daytona, E2B, Modal)</option>
                  <option value="checkpointer">Checkpointer (Sqlite, Postgres, Memory)</option>
                  <option value="store">Store (LangGraph Key-Value Store)</option>
                  <option value="splitter">Text Splitter</option>
                  <option value="embedding">Embedding Models</option>
                  <option value="vectorstore">Vector Store</option>
                  <option value="loader">Document Loader</option>
                </select>
              </F>
              <F label="Factory Class / Identifier">
                <input type="text" name="componentClass" placeholder="e.g. ChatOpenAI, RecursiveCharacterTextSplitter, Chroma" value={d.componentClass || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Parameters (JSON)">
                <textarea name="params" rows={4} placeholder={'{\n  "chunk_size": 1000,\n  "chunk_overlap": 200\n}'} value={d.params || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Classic LangChain Nodes (Structured Output, Document, etc.) ══════════ */}
          {t === 'structured_output' && <>
            <Sec title="Structured Output" />
            <Fields>
              <F label="Target Schema (JSON or Pydantic class)">
                <textarea name="schema" rows={4} placeholder={'{\n  "name": "string",\n  "sentiment": "positive | negative | neutral",\n  "confidence": "float"\n}'} value={d.schema || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Prompt / Text Input">
                <textarea name="prompt" rows={3} placeholder="Text to structure or [variable]" value={d.prompt || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'document' && <>
            <Sec title="Document Loader" />
            <Fields>
              <F label="Loader Type" icon={FileText}>
                <select name="loaderType" value={d.loaderType || 'text'} onChange={ch} style={S.inp}>
                  <option value="text">Text / Markdown</option>
                  <option value="pdf">PDF Document</option>
                  <option value="csv">CSV Spreadsheet</option>
                  <option value="json">JSON Document</option>
                  <option value="web">Web Page / URL</option>
                </select>
              </F>
              <F label="File Path or URL">
                <input type="text" name="source" placeholder="C:\path\to\doc.pdf or https://..." value={d.source || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'text_splitter' && <>
            <Sec title="Text Splitter" />
            <Fields>
              <Row>
                <F label="Chunk Size">
                  <input type="number" name="chunkSize" placeholder="1000" value={d.chunkSize || 1000} onChange={ch} style={S.inp} />
                </F>
                <F label="Chunk Overlap">
                  <input type="number" name="chunkOverlap" placeholder="200" value={d.chunkOverlap || 200} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <F label="Input Text or [Variable]">
                <textarea name="inputText" rows={3} placeholder="[document_content]" value={d.inputText || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'embeddings' && <>
            <Sec title="Embeddings" />
            <Fields>
              <F label="Provider" icon={Zap}>
                <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                  <option value="openai">OpenAI (text-embedding-3-small)</option>
                  <option value="gemini">Google Gemini Embeddings</option>
                  <option value="huggingface">HuggingFace / Local</option>
                  <option value="cohere">Cohere</option>
                </select>
              </F>
              <F label="Model Name">
                <input type="text" name="model" placeholder="text-embedding-3-small" value={d.model || ''} onChange={ch} style={S.inp} />
              </F>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
              <F label="Input Text to Embed">
                <textarea name="text" rows={2} placeholder="[chunks] or text..." value={d.text || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'retriever' && <>
            <Sec title="Vector Retriever" />
            <Fields>
              <F label="Vector Store" icon={Database}>
                <select name="storeType" value={d.storeType || 'chroma'} onChange={ch} style={S.inp}>
                  <option value="chroma">Chroma DB</option>
                  <option value="pinecone">Pinecone</option>
                  <option value="qdrant">Qdrant</option>
                  <option value="pgvector">PGVector</option>
                  <option value="faiss">FAISS (In-Memory)</option>
                </select>
              </F>
              <F label="Search Query">
                <input type="text" name="query" placeholder="Search keyword or [user_query]" value={d.query || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Top K Results">
                <input type="number" name="topK" placeholder="4" value={d.topK || 4} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'memory' && <>
            <Sec title="Chat Memory" />
            <Fields>
              <F label="Memory Type" icon={MemoryStick}>
                <select name="memoryType" value={d.memoryType || 'buffer'} onChange={ch} style={S.inp}>
                  <option value="buffer">Conversation Buffer</option>
                  <option value="window">Buffer Window (Last K turns)</option>
                  <option value="summary">Conversation Summary</option>
                  <option value="vector">Vector Store Backed Memory</option>
                </select>
              </F>
              <F label="Session / Thread ID">
                <input type="text" name="sessionId" placeholder="user_123" value={d.sessionId || 'default'} onChange={ch} style={S.inp} />
              </F>
              <F label="Input Message to Store">
                <textarea name="message" rows={2} placeholder="[user_input] or [ai_response]" value={d.message || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {(t === 'deep_agent' || t === 'managed_deep_agent') && <>
            <Sec title="Deep Agent (AI Specialist)" />
            <Fields>
              <F label="Agent Role & Purpose" icon={Bot}>
                <input type="text" name="label" placeholder="e.g. Lead Research Agent, Data Cleaner, Support Specialist" value={d.label || ''} onChange={ch} style={S.inp} />
              </F>
              <Row>
                <F label="AI Model" icon={Sparkles}>
                  <select name="model" value={d.model || 'gpt-4o'} onChange={ch} style={S.inp}>
                    <option value="gpt-4o">GPT-4o (Smart & Fast)</option>
                    <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Best Reasoning)</option>
                    <option value="gemini-1.5-pro">Gemini 1.5 Pro (Large Context)</option>
                    <option value="groq/llama-3.3-70b">Llama 3.3 70B (Ultra Fast)</option>
                  </select>
                </F>
                <F label="Agent Mode">
                  <select name="agentArchitecture" value={d.agentArchitecture || 'autonomous'} onChange={ch} style={S.inp}>
                    <option value="autonomous">Autonomous (Thinks & executes)</option>
                    <option value="supervisor">Team Supervisor (Delegates to subagents)</option>
                    <option value="reviewer">Reviewer (Checks & improves work)</option>
                  </select>
                </F>
              </Row>

              <F label="What should this Agent do? (Task / Goal)">
                <textarea name="goal" rows={3} placeholder="Example: Take user input, research on the web, query the database, and write an Excel summary..." value={d.goal || ''} onChange={ch} style={S.inp} />
              </F>

              <F label="Personality / Special Instructions (Optional)">
                <textarea name="systemPrompt" rows={2} placeholder="Optional instructions: Be concise, double-check all numbers, format responses as bullet points..." value={d.systemPrompt || ''} onChange={ch} style={S.inp} />
              </F>

              <Sec title="Capabilities & Tools (What can it access?)" />
              <F label="Enable Tools" icon={PenTool}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '6px 0' }}>
                  {[
                    { id: 'browser', label: 'Web Browser' },
                    { id: 'python', label: 'Python / Code' },
                    { id: 'search_web', label: 'Web Search' },
                    { id: 'database', label: 'SQL Database' },
                    { id: 'excel', label: 'Excel MCP' },
                    { id: 'filesystem', label: 'Local Files' }
                  ].map(tool => {
                    const currentTools = (d.tools || 'browser, python, search_web').split(',').map(s => s.trim().toLowerCase());
                    const isChecked = currentTools.includes(tool.id);
                    return (
                      <label key={tool.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', color: 'var(--text-main)' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            let next;
                            if (e.target.checked) {
                              next = [...currentTools, tool.id];
                            } else {
                              next = currentTools.filter(x => x !== tool.id);
                            }
                            ch({ target: { name: 'tools', value: next.join(', ') } });
                          }}
                        />
                        {tool.label}
                      </label>
                    );
                  })}
                </div>
              </F>

              <Sec title="Smart Memory & Sub-Workers" />
              <Row>
                <F label="Remember History?" icon={Database}>
                  <select name="memoryStore" value={d.memoryStore || 'cross_thread_store'} onChange={ch} style={S.inp}>
                    <option value="cross_thread_store">Yes (Remember across workflow runs)</option>
                    <option value="short_term_buffer">Current Run Only</option>
                    <option value="none">No Memory (Fresh every time)</option>
                  </select>
                </F>
                <F label="Speed vs Depth">
                  <select name="maxIterations" value={d.maxIterations || '20'} onChange={ch} style={S.inp}>
                    <option value="10">Fast (Max 10 steps)</option>
                    <option value="20">Standard (Max 20 steps)</option>
                    <option value="40">Thorough / Deep (Max 40 steps)</option>
                  </select>
                </F>
              </Row>
              <F label="Helper Sub-Agents (Optional)">
                <input type="text" name="subagents" placeholder="e.g. data_researcher, code_writer" value={d.subagents || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Type names of sub-agents this agent can call to help solve parts of the task.</span>
              </F>

              <Sec title="Inputs & Outputs" />
              <F label="Input Data (e.g. [previous_step_result])">
                <input type="text" name="inputContextMap" placeholder="[trigger_data], [last_result]" value={d.inputContextMap || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Save Output As Variable">
                <input type="text" name="outputVar" placeholder="e.g. agent_summary, research_result" value={d.outputVar || 'agent_result'} onChange={ch} style={S.inp} />
                <span style={S.hint}>Following nodes can access this answer using <code style={{ background: 'var(--input-bg)', padding: '1px 4px' }}>[{d.outputVar || 'agent_result'}]</code></span>
              </F>
            </Fields>
          </>}

          {/* ══════════ Web Scraper ══════════ */}
          {t === 'webscraper' && <>
            <Sec title="Web Scraper" />
            <Fields>
              <F label="Engine" icon={Globe}>
                <select name="provider" value={d.provider || 'playwright'} onChange={ch} style={S.inp}>
                  <option value="playwright">Playwright</option>
                  <option value="scrapling">Scrapling</option>
                  <option value="firecrawl">Firecrawl</option>
                  <option value="crawl4ai">Crawl4AI</option>
                  <option value="crawlee">Crawlee</option>
                </select>
              </F>
              <F label="Target URL" icon={Globe}><input type="text" name="url" placeholder="https://example.com" value={d.url || ''} onChange={ch} style={S.inp} /></F>
              {d.provider === 'firecrawl' && <PwdField label="Firecrawl API Key" name="apiKey" value={d.apiKey} onChange={ch} />}
            </Fields>
          </>}

          {/* ══════════ Browser Session (all browser nodes) ══════════ */}
          {isBr && !['browser_automation', 'browser_agent'].includes(t) && <>
            <Sec title="Browser Session" />
            <Fields>
              {(t === 'browser_navigate' || t === 'browser_new_tab') && (
                <F label="URL" icon={Globe}>
                  <input type="text" name="url" placeholder="https://example.com or [url_variable]" value={d.url || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              <Row>
                <F label="Session ID">
                  <input type="text" name="sessionId" placeholder="main" value={d.sessionId || ''} onChange={ch} style={S.inp} />
                </F>
                <F label="Browser">
                  <select name="channel" value={d.channel || 'chrome'} onChange={ch} style={S.inp}>
                    <option value="chrome">Google Chrome</option>
                    <option value="msedge">Edge</option>
                    <option value="">Chromium</option>
                  </select>
                </F>
              </Row>
              <span style={S.hint}>Same Session ID = shared browser window across nodes. Keep it the same to stay logged in between steps.</span>
            </Fields>
          </>}

          {/* ══════════ Browser Agent — live feed + single prompt bar ══════════ */}
          {t === 'browser_agent' && (
            <BrowserAgentSection
              key={node.id}
              node={node}
              d={d}
              agentSteps={agentSteps}
              setNodes={setNodes}
              setRightWidth={props.setRightWidth}
              width={width}
              setAgentSteps={props.setAgentSteps}
              onDeleteNode={handleDeleteNode}
              onClose={onClose}
            />
          )}

          {/* ══════════ AI Prompt Browser Automation Studio ══════════ */}
          {t === 'browser_automation' && (
            <BrowserAutomationSection
              key={node.id}
              node={node}
              d={d}
              ch={ch}
              setNodes={setNodes}
              setRightWidth={props.setRightWidth}
              width={width}
              onDeleteNode={handleDeleteNode}
              onClose={onClose}
            />
          )}

          {/* ══════════ CSS Selector ══════════ */}
          {NEEDS_SEL.includes(t) && <>
            <Sec title="Target Element" />
            <Fields>
              <SelField
                label="CSS / Semantic Selector"
                name="selector"
                value={d.selector || ''}
                onChange={ch}
                nodeId={node.id}
                onMeta={(meta) => {
                  setNodes(nds => nds.map(n =>
                    n.id === node.id ? { ...n, data: { ...n.data, ...meta } } : n
                  ));
                }}
              />
            </Fields>
          </>}

          {/* ══════════ Fill / Type ══════════ */}
          {['browser_fill','browser_type_slowly','browser_clear_fill'].includes(t) && <>
            <Sec title="Value to Type" />
            <Fields>
              <F label="Text" icon={Type}>
                <input type="text" name="value" placeholder="hello@example.com or [email_var]" value={d.value || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Use <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable]</code> to type data from a previous step.</span>
              </F>
              {t === 'browser_type_slowly' && <F label="Delay (ms per char)"><input type="number" name="delay" placeholder="80" value={d.delay || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {/* ══════════ Press Key ══════════ */}
          {(t === 'browser_press' || t === 'browser_key_combination') && <>
            <Sec title={t === 'browser_press' ? 'Key to Press' : 'Key Combination'} />
            <Fields>
              <F label={t === 'browser_press' ? 'Key' : 'Keys'} icon={Code}>
                <input type="text" name="key" placeholder={t === 'browser_press' ? 'Enter, Tab, F5, Escape' : 'Control+a, Control+Shift+I'} value={d.key || d.keys || ''} onChange={ch} style={S.inp} />
              </F>
              {t === 'browser_press' && <SelField label="On Element (optional)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave empty to press globally" />}
            </Fields>
          </>}

          {/* ══════════ Dropdown ══════════ */}
          {t === 'browser_dropdown' && <>
            <Sec title="Select Option" />
            <Fields>
              <F label="By Value"><input type="text" name="value" placeholder="option_value or [var]" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              <F label="By Label (visible text)"><input type="text" name="label" placeholder="January, Option A..." value={d.label || ''} onChange={ch} style={S.inp} /></F>
              <F label="By Index (0-based)"><input type="number" name="index" placeholder="0" value={d.index ?? ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Check ══════════ */}
          {t === 'browser_check' && <>
            <Sec title="Checkbox" />
            <Fields>
              <F label="Action" icon={CheckSquare}>
                <select name="action" value={d.action || 'check'} onChange={ch} style={S.inp}>
                  <option value="check">Check (tick)</option>
                  <option value="uncheck">Uncheck (untick)</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Wait ══════════ */}
          {t === 'browser_wait' && <>
            <Sec title="Wait Options" />
            <Fields>
              <Row>
                <F label="State">
                  <select name="state" value={d.state || 'visible'} onChange={ch} style={S.inp}>
                    <option value="visible">Visible</option>
                    <option value="hidden">Hidden</option>
                    <option value="attached">Attached</option>
                    <option value="detached">Detached</option>
                  </select>
                </F>
                <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="10000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Wait for URL ══════════ */}
          {t === 'browser_wait_for_url' && <>
            <Sec title="Wait for URL" />
            <Fields>
              <F label="URL Pattern" icon={Globe}><input type="text" name="urlPattern" placeholder="**/dashboard** or exact URL" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="15000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Wait for Load ══════════ */}
          {t === 'browser_wait_for_load' && <>
            <Sec title="Wait for Page Load" />
            <Fields>
              <F label="State">
                <select name="state" value={d.state || 'networkidle'} onChange={ch} style={S.inp}>
                  <option value="load">Load</option>
                  <option value="domcontentloaded">DOM Content Loaded</option>
                  <option value="networkidle">Network Idle (full)</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Wait for Response ══════════ */}
          {t === 'browser_wait_for_response' && <>
            <Sec title="Wait for Network Response" />
            <Fields>
              <F label="URL Pattern" icon={Wifi}><input type="text" name="urlPattern" placeholder="**/api/data**" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="15000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Get Attribute ══════════ */}
          {(t === 'browser_get_attribute' || t === 'browser_get_all_attributes') && <>
            <Sec title="Attribute" />
            <Fields>
              <F label="Attribute Name" icon={Search}><input type="text" name="attribute" placeholder="href, src, value, data-id" value={d.attribute || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Extract List ══════════ */}
          {t === 'browser_extract_list' && <>
            <Sec title="Extract List" />
            <Fields>
              <F label="Attribute (blank = inner text)" icon={List}><input type="text" name="attribute" placeholder="href, src — or leave blank" value={d.attribute || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Navigate extra ══════════ */}
          {t === 'browser_navigate' && <>
            <Sec title="Navigate Options" />
            <Fields>
              <F label="Wait Until">
                <select name="waitUntil" value={d.waitUntil || 'domcontentloaded'} onChange={ch} style={S.inp}>
                  <option value="domcontentloaded">DOM Content Loaded</option>
                  <option value="load">Page Load</option>
                  <option value="networkidle">Network Idle</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Screenshot ══════════ */}
          {t === 'browser_screenshot' && <>
            <Sec title="Screenshot" />
            <Fields>
              <F label="Save Path" icon={Camera}><input type="text" name="savePath" placeholder="C:\screenshots\page.png" value={d.savePath || ''} onChange={ch} style={S.inp} /></F>
              <SelField label="Element only (optional)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave blank for full page" />
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#374151', cursor: 'pointer', fontWeight: 500 }}>
                <input type="checkbox" checked={d.fullPage !== false} onChange={e => set('fullPage', e.target.checked)} />
                Full page (scroll down)
              </label>
            </Fields>
          </>}

          {/* ══════════ Scroll ══════════ */}
          {t === 'browser_scroll' && <>
            <Sec title="Scroll" />
            <Fields>
              <SelField label="Container (blank = window)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave blank to scroll the whole page" />
              <Row>
                <F label="Scroll X (px)"><input type="number" name="scrollX" placeholder="0" value={d.scrollX || ''} onChange={ch} style={S.inp} /></F>
                <F label="Scroll Y (px)"><input type="number" name="scrollY" placeholder="800" value={d.scrollY || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Drag & Drop ══════════ */}
          {t === 'browser_drag_drop' && <>
            <Sec title="Drag and Drop" />
            <Fields>
              <SelField label="Source Element" name="sourceSelector" value={d.sourceSelector || ''} onChange={ch} ph=".drag-item, #card-1" />
              <SelField label="Target / Drop Zone" name="targetSelector" value={d.targetSelector || ''} onChange={ch} ph=".drop-zone, #column-2" />
            </Fields>
          </>}

          {/* ══════════ File Upload ══════════ */}
          {t === 'browser_file_upload' && <>
            <Sec title="File Upload" />
            <Fields>
              <F label="File Path" icon={Upload}><input type="text" name="filePath" placeholder="C:\Users\me\file.pdf" value={d.filePath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Viewport ══════════ */}
          {t === 'browser_set_viewport' && <>
            <Sec title="Viewport Size" />
            <Fields>
              <Row>
                <F label="Width (px)"><input type="number" name="width" placeholder="1280" value={d.width || ''} onChange={ch} style={S.inp} /></F>
                <F label="Height (px)"><input type="number" name="height" placeholder="720" value={d.height || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Emulate Device ══════════ */}
          {t === 'browser_emulate_device' && <>
            <Sec title="Device Emulation" />
            <Fields>
              <F label="Device" icon={Maximize}>
                <select name="device" value={d.device || 'iPhone 12'} onChange={ch} style={S.inp}>
                  {['iPhone 12','iPhone SE','Pixel 5','Galaxy S8','iPad','iPad Pro','Desktop Chrome'].map(v => <option key={v}>{v}</option>)}
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Set Cookie ══════════ */}
          {t === 'browser_set_cookie' && <>
            <Sec title="Set Cookie" />
            <Fields>
              <Row>
                <F label="Name" icon={Cookie}><input type="text" name="name" placeholder="session_id" value={d.name || ''} onChange={ch} style={S.inp} /></F>
                <F label="Value"><input type="text" name="value" placeholder="abc123" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              </Row>
              <F label="Domain (optional)"><input type="text" name="domain" placeholder=".example.com" value={d.domain || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Handle Dialog ══════════ */}
          {t === 'browser_handle_dialog' && <>
            <Sec title="Handle Alert / Prompt" />
            <Fields>
              <Row>
                <F label="Action">
                  <select name="action" value={d.action || 'accept'} onChange={ch} style={S.inp}>
                    <option value="accept">Accept / OK</option>
                    <option value="dismiss">Dismiss / Cancel</option>
                  </select>
                </F>
                <F label="Prompt Text"><input type="text" name="promptText" placeholder="(if prompt dialog)" value={d.promptText || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Intercept Request ══════════ */}
          {t === 'browser_intercept_request' && <>
            <Sec title="Intercept Network Request" />
            <Fields>
              <F label="URL Pattern" icon={Wifi}><input type="text" name="urlPattern" placeholder="**/*.png or **/api/track**" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#374151', cursor: 'pointer' }}>
                <input type="checkbox" checked={d.block === 'true' || d.block === true} onChange={e => set('block', e.target.checked ? 'true' : 'false')} />
                Block matching requests
              </label>
            </Fields>
          </>}

          {/* ══════════ Highlight ══════════ */}
          {t === 'browser_highlight' && <>
            <Sec title="Highlight Duration" />
            <Fields>
              <F label="Duration (ms)" icon={Timer}><input type="number" name="duration" placeholder="1500" value={d.duration || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Execute JS ══════════ */}
          {t === 'browser_execute_js' && <>
            <Sec title="JavaScript Code" />
            <Fields>
              <textarea name="jsCode" rows={8} placeholder={"// Runs inside the browser\nreturn document.title;"} value={d.jsCode || ''} onChange={ch} style={S.codeBlk} />
              <span style={S.hint}>Use <code style={{ fontSize: '10.5px' }}>return</code> to pass a result to the output variable.</span>
            </Fields>
          </>}

          {/* ══════════ Submit Form ══════════ */}
          {t === 'browser_submit_form' && <>
            <Sec title="Submit Form" />
            <Fields>
              <F label="Fields (JSON — selector to value)">
                <textarea name="fields" rows={4} placeholder={'{\n  "#email": "user@example.com",\n  "#pw": "[password_var]"\n}'} value={d.fields || ''} onChange={ch} style={S.mono} />
                <span style={S.hint}>CSS Selector mapped to value. Supports [variable] interpolation.</span>
              </F>
              <SelField label="Submit Button" name="submitSelector" value={d.submitSelector || ''} onChange={ch} ph="[type=submit], #login-btn" />
            </Fields>
          </>}

          {/* ══════════ Code Scripts ══════════ */}
          {['script_py','script_js','script_vbs'].includes(t) && <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', marginTop: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#ccc', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t === 'script_py' ? 'Python Code' : t === 'script_js' ? 'JavaScript (Node.js)' : 'VBScript'}
              </span>
              {props.setRightWidth && (
                <button 
                  onClick={() => props.setRightWidth(w => w > 400 ? 300 : 700)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px' }}
                >
                  {props.width > 400 ? <><Minimize2 size={12}/> Shrink</> : <><Maximize2 size={12}/> Expand IDE</>}
                </button>
              )}
            </div>
            <Fields>
              <div style={{ height: props.width > 400 ? '450px' : '200px', border: '1px solid var(--border-color)' }}>
                <Editor 
                  height="100%" 
                  defaultLanguage={t === 'script_py' ? 'python' : t === 'script_js' ? 'javascript' : 'vb'} 
                  theme="vs-dark" 
                  value={d.code || ''}
                  onChange={(val) => onChange({ target: { name: 'code', value: val } })}
                  options={{ minimap: { enabled: false }, fontSize: 13, roundedSelection: false, scrollBeyondLastLine: false }}
                />
              </div>
              <span style={S.hint}>Stdout is captured as the output variable.</span>
            </Fields>
          </>}

          {/* ══════════ Run EXE ══════════ */}
          {t === 'run_exe' && <>
            <Sec title="Execute Program" />
            <Fields>
              <F label="Executable Path"><input type="text" name="exePath" placeholder="C:\path\to\app.exe" value={d.exePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Arguments (optional)"><input type="text" name="exeArgs" placeholder="--silent --mode=1" value={d.exeArgs || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Execute Code ══════════ */}
          {t === 'execute_code' && <>
            <Sec title="Execute Code Command" />
            <Fields>
              <F label="Working Directory"><input type="text" name="cwd" placeholder="C:\path\to\dir or ./" value={d.cwd || ''} onChange={ch} style={S.inp} /></F>
              <F label="Command"><input type="text" name="command" placeholder="python main.py" value={d.command || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ HTTP ══════════ */}
          {t === 'http' && <>
            <Sec title="HTTP Request" />
            <Fields>
              <Row>
                <F label="Method">
                  <select name="method" value={d.method || 'GET'} onChange={ch} style={S.inp}>
                    {['GET','POST','PUT','PATCH','DELETE'].map(m => <option key={m}>{m}</option>)}
                  </select>
                </F>
                <F label="URL"><input type="text" name="url" placeholder="https://api.example.com" value={d.url || ''} onChange={ch} style={S.inp} /></F>
              </Row>
              <F label="Headers (JSON)"><textarea name="headers" rows={2} placeholder={'{"Authorization": "Bearer [token]"}'} value={d.headers || ''} onChange={ch} style={S.mono} /></F>
              <F label="Body (JSON)"><textarea name="body" rows={3} placeholder={'{"key": "value"}'} value={d.body || ''} onChange={ch} style={S.mono} /></F>
            </Fields>
          </>}

          {/* ══════════ File Operations (readfile) ══════════ */}
          {t === 'readfile' && <>
            <Sec title="File Operations" />
            <Fields>
              <F label="Operation" icon={FolderSync}>
                <select name="operation" value={d.operation || 'read'} onChange={ch} style={S.inp}>
                  <option value="read">Read File (Text/UTF-8)</option>
                  <option value="write">Write File (Overwrite)</option>
                  <option value="append">Append to File</option>
                  <option value="exists">Check File Exists</option>
                  <option value="list_dir">List Directory</option>
                  <option value="delete">Delete File</option>
                </select>
              </F>
              <F label="File / Directory Path" icon={FileText}>
                <input type="text" name="path" placeholder="C:\path\to\file.txt or [file_path]" value={d.path || ''} onChange={ch} style={S.inp} />
              </F>
              {['write', 'append'].includes(d.operation) && (
                <F label="Content to Write">
                  <textarea name="content" rows={4} placeholder="File contents or [variable]" value={d.content || ''} onChange={ch} style={S.mono} />
                </F>
              )}
            </Fields>
          </>}

          {/* ══════════ Cloud & API Integration (190+) ══════════ */}
          {t === 'integration' && <>
            <Sec title="Cloud & API Integration (190+)" />
            <Fields>
              <F label="Provider / Service" icon={Layers}>
                <select name="integration_name" value={d.integration_name || 'aws'} onChange={ch} style={S.inp}>
                  <option value="aws">AWS (S3, Lambda, SQS, Bedrock)</option>
                  <option value="slack">Slack (Chat, Channels, Bots)</option>
                  <option value="stripe">Stripe (Payments, Customers, Invoices)</option>
                  <option value="github">GitHub (Issues, Repos, PRs)</option>
                  <option value="notion">Notion (Pages, Databases, Blocks)</option>
                  <option value="discord">Discord (Webhooks, Bot Messages)</option>
                  <option value="google_drive">Google Drive & Docs</option>
                  <option value="salesforce">Salesforce CRM</option>
                  <option value="hubspot">HubSpot</option>
                  <option value="airtable">Airtable</option>
                  <option value="jira">Jira & Confluence</option>
                  <option value="twilio">Twilio (SMS & Voice)</option>
                  <option value="sendgrid">SendGrid Email</option>
                </select>
              </F>
              <F label="Action / Endpoint">
                <input type="text" name="action_name" placeholder="e.g. send_message, create_customer, upload_file" value={d.action_name || ''} onChange={ch} style={S.inp} />
              </F>
              <PwdField label="API Key / Token / Secret" name="apiKey" value={d.apiKey} onChange={ch} />
              <F label="Payload / Parameters (JSON)">
                <textarea name="params" rows={4} placeholder={'{\n  "channel": "#general",\n  "text": "Hello [user]!"\n}'} value={d.params || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Universal MCP Node ══════════ */}
          {t === 'mcp_tool' && <>
            <Sec title="Model Context Protocol (MCP) Server" />
            <Fields>
              <F label="MCP Server Preset" icon={Server}>
                <select name="mcpServer" value={d.mcpServer || 'excel'} onChange={ch} style={S.inp}>
                  <option value="excel">Microsoft Excel (sbroenne/mcp-server-excel)</option>
                  <option value="playwright">Playwright Browser MCP</option>
                  <option value="filesystem">Local Filesystem MCP</option>
                  <option value="sqlite">SQLite Database MCP</option>
                  <option value="postgres">PostgreSQL MCP</option>
                  <option value="github">GitHub MCP</option>
                  <option value="custom">Custom Stdio / SSE Server</option>
                </select>
              </F>
              <F label="Tool / Method Name">
                <input type="text" name="toolName" placeholder="e.g. read_range, click, query, write_file" value={d.toolName || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Tool Arguments (JSON)">
                <textarea name="toolArgs" rows={4} placeholder={'{\n  "path": "C:\\data.xlsx",\n  "sheet": "Sheet1",\n  "range": "A1:C10"\n}'} value={d.toolArgs || ''} onChange={ch} style={S.mono} />
              </F>
              {d.mcpServer === 'custom' && (
                <>
                  <F label="Server Command / URL">
                    <input type="text" name="serverUrl" placeholder="npx -y @modelcontextprotocol/server-xxx or http://localhost:8080/sse" value={d.serverUrl || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Environment Variables (JSON)">
                    <textarea name="serverEnv" rows={2} placeholder={'{"API_KEY": "xxx"}'} value={d.serverEnv || ''} onChange={ch} style={S.mono} />
                  </F>
                </>
              )}
            </Fields>
          </>}

          {/* ══════════ Trigger ══════════ */}
          {t === 'trigger' && <>
            <Sec title="Webhook Trigger" />
            <Fields>
              <F label="Webhook URL">
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input readOnly value="http://localhost:3000/webhook/trigger" style={{ ...S.inp, background: '#f9fafb', color: '#6b7280', fontSize: '11.5px' }} />
                  <button onClick={() => navigator.clipboard.writeText('http://localhost:3000/webhook/trigger')}
                    style={{ padding: '0 10px', background: '#111827', color: '#fff', border: 'none', borderRadius: 0, cursor: 'pointer', flexShrink: 0 }}>
                    <Copy size={12} />
                  </button>
                </div>
                <span style={S.hint}>POST to this URL with any JSON body to start the workflow.</span>
              </F>
            </Fields>
          </>}

          {/* ══════════ Database ══════════ */}
          {t === 'database' && <>
            <Sec title="Database Operations" />
            <Fields>
              <F label="Connection String (URL)">
                <input type="text" name="connection_string" placeholder="sqlite:///test.db or postgresql://user:pass@host/db" value={d.connection_string || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Supports [variable]</span>
              </F>
              <F label="Operation">
                <select name="operation" value={d.operation || 'execute_script'} onChange={ch} style={S.inp}>
                  <option value="execute_script">Execute Custom Query</option>
                  <option value="get_table_names">Get All Table Names</option>
                  <option value="get_schema">Get Table Schema</option>
                  <option value="get_databases">Get All Databases</option>
                  <option value="create_table">Create New Table</option>
                  <option value="create_database">Create New Database</option>
                  <option value="insert_data">Insert Data</option>
                </select>
              </F>
              
              {(!d.operation || d.operation === 'execute_script') && (
                <F label="SQL Query">
                  <textarea name="query" rows={4} placeholder="SELECT * FROM users WHERE age > 18" value={d.query || ''} onChange={ch} style={S.mono} />
                </F>
              )}
              
              {['get_schema', 'create_table', 'insert_data'].includes(d.operation) && (
                <F label="Table Name">
                  <input type="text" name="table_name" value={d.table_name || ''} onChange={ch} style={S.inp} />
                </F>
              )}

              {d.operation === 'create_table' && (
                <F label="Schema Definition">
                  <textarea name="schema_def" rows={2} placeholder="id INT PRIMARY KEY, name VARCHAR(50)" value={d.schema_def || ''} onChange={ch} style={S.mono} />
                </F>
              )}

              {d.operation === 'create_database' && (
                <F label="Database Name">
                  <input type="text" name="db_name" value={d.db_name || ''} onChange={ch} style={S.inp} />
                </F>
              )}

              {d.operation === 'insert_data' && (
                <F label="Data (JSON or [variable])">
                  <textarea name="insert_data" rows={4} placeholder={'{"name": "John", "age": 30}'} value={d.insert_data || ''} onChange={ch} style={S.mono} />
                </F>
              )}
            </Fields>
          </>}

          {/* ══════════ Windows Automation ══════════ */}
          {t?.startsWith('win_') && <>
            <Sec title="Windows Automation" />
            <Fields>
              {(t === 'win_start_app') && <F label="App Path"><input type="text" name="path" value={d.path || ''} onChange={ch} style={S.inp} /></F>}
              {(t === 'win_start_app' || t === 'run_exe') && <F label="Arguments"><input type="text" name="args" value={d.args || ''} onChange={ch} style={S.inp} /></F>}
              {['win_connect_app', 'win_close_app', 'win_find_window', 'win_focus_window', 'win_resize_window', 'win_click', 'win_double_click', 'win_right_click', 'win_type_text', 'win_send_keys', 'win_get_text', 'win_wait_element', 'win_dropdown_select', 'win_check', 'win_screenshot'].includes(t) && 
                <F label="Window Title (Optional)">
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input type="text" list="window-titles" name="title" value={d.title || ''} onChange={ch} style={S.inp} placeholder="Select or type..." />
                    <button title="Refresh open windows" onClick={fetchWindows} style={{ padding: '0 8px', background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      {loadingWindows ? <Loader size={12} style={S.spin} /> : <RefreshCw size={12} color="#374151" />}
                    </button>
                  </div>
                  <datalist id="window-titles">
                    {openWindows.map(w => <option key={w} value={w} />)}
                  </datalist>
                </F>
              }
              {['win_click', 'win_double_click', 'win_right_click', 'win_type_text', 'win_get_text', 'win_get_element_info', 'win_wait_element', 'win_dropdown_select', 'win_check'].includes(t) && 
                <F label="Selector / Element target"><input type="text" name="selector" value={d.selector || ''} onChange={ch} style={S.inp} /></F>
              }
              {t === 'win_type_text' && <F label="Text to type"><input type="text" name="text" value={d.text || ''} onChange={ch} style={S.inp} /></F>}
              {t === 'win_send_keys' && <F label="Keys (e.g. ^a^c, {ENTER})"><input type="text" name="keys" value={d.keys || ''} onChange={ch} style={S.inp} /></F>}
              {t === 'win_dropdown_select' && <F label="Item Text"><input type="text" name="item_text" value={d.item_text || ''} onChange={ch} style={S.inp} /></F>}
              {['win_mouse_move', 'win_mouse_click', 'win_mouse_drag'].includes(t) && <>
                <F label="X Coordinate"><input type="number" name="x" value={d.x || ''} onChange={ch} style={S.inp} /></F>
                <F label="Y Coordinate"><input type="number" name="y" value={d.y || ''} onChange={ch} style={S.inp} /></F>
              </>}
              {t === 'win_run_cmd' && <>
                <F label="Command"><input type="text" name="command" value={d.command || ''} onChange={ch} style={S.inp} /></F>
                <F label="Wait for completion"><select name="wait" value={d.wait !== false} onChange={e=>set('wait', e.target.value==='true')} style={S.inp}><option value="true">Yes</option><option value="false">No</option></select></F>
              </>}
              {t === 'win_os_action' && <>
                <F label="Action"><select name="os_action" value={d.os_action || 'sleep'} onChange={ch} style={S.inp}>
                  <option value="sleep">Sleep</option>
                  <option value="mkdir">Make Directory</option>
                  <option value="shutdown">Shutdown</option>
                  <option value="restart">Restart</option>
                  <option value="logoff">Logoff</option>
                </select></F>
                {d.os_action === 'sleep' && <F label="Seconds"><input type="number" name="params.seconds" value={d.params?.seconds || '1'} onChange={e => set('params', {...(d.params||{}), seconds: e.target.value})} style={S.inp} /></F>}
                {d.os_action === 'mkdir' && <F label="Path"><input type="text" name="params.path" value={d.params?.path || ''} onChange={e => set('params', {...(d.params||{}), path: e.target.value})} style={S.inp} /></F>}
              </>}
            </Fields>
          </>}

          {/* ══════════ Excel Automation ══════════ */}
          {t.startsWith('excel_') && <>
            <Sec title="Excel Configuration" />
            <Fields>
              {(t === 'excel_create_workbook' || t === 'excel_open_workbook' || t === 'excel_save_workbook' || t === 'excel_close_workbook' || t === 'excel_read_cell' || t === 'excel_write_cell' || t === 'excel_read_range' || t === 'excel_write_range' || t === 'excel_add_sheet' || t === 'excel_delete_sheet') && (
                <F label="Session ID" icon={Hash}><input type="text" name="sessionId" placeholder="default" value={d.sessionId || 'default'} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_open_workbook' || t === 'excel_save_workbook') && (
                <F label="File Path" icon={FileText}><input type="text" name="filePath" placeholder="C:\path\to\excel.xlsx" value={d.filePath || ''} onChange={ch} style={S.inp} /></F>
              )}

              {(t === 'excel_read_cell' || t === 'excel_write_cell') && (
                <F label="Cell (e.g. A1)"><input type="text" name="cell" placeholder="A1" value={d.cell || ''} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_read_range') && (
                <F label="Range (e.g. A1:C10)"><input type="text" name="range" placeholder="A1:C10" value={d.range || ''} onChange={ch} style={S.inp} /></F>
              )}

              {(t === 'excel_write_range') && (
                <>
                  <F label="Start Cell (e.g. A1)"><input type="text" name="startCell" placeholder="A1" value={d.startCell || ''} onChange={ch} style={S.inp} /></F>
                  <F label="Data (JSON Array)">
                    <textarea name="data" rows={4} placeholder={'[ ["Name", "Age"], ["John", 30] ]'} value={d.data || ''} onChange={ch} style={S.mono} />
                  </F>
                </>
              )}

              {(t === 'excel_write_cell') && (
                <F label="Value"><input type="text" name="value" placeholder="Hello World" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_read_cell' || t === 'excel_write_cell' || t === 'excel_read_range' || t === 'excel_write_range' || t === 'excel_add_sheet' || t === 'excel_delete_sheet') && (
                <F label="Sheet Name (Optional)"><input type="text" name="sheetName" placeholder="Sheet1" value={d.sheetName || ''} onChange={ch} style={S.inp} /></F>
              )}
            </Fields>
          </>}

          {/* ══════════ Display ══════════ */}
          {t === 'display' && <>
            <Sec title="Display Output" />
            <Fields>
              <F label="Title"><input type="text" name="title" placeholder="e.g. Scraped Results" value={d.title || ''} onChange={ch} style={S.inp} /></F>
              <F label="Variable to Display"><input type="text" name="displayVar" placeholder="[my_variable] or variable_name" value={d.displayVar || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Leave blank to show all context variables.</span>
              </F>
              <F label="Format">
                <select name="formatType" value={d.formatType || 'auto'} onChange={ch} style={S.inp}>
                  <option value="auto">Auto Detect</option>
                  <option value="text">Plain Text</option>
                  <option value="json">JSON</option>
                  <option value="table">Table</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Interactive Forms ══════════ */}
          {t === 'form_input' && <>
            <Sec title="Plug & Play Form" />
            <Fields>
              <F label="Form Title"><input type="text" name="title" placeholder="Please enter details" value={d.title || ''} onChange={ch} style={S.inp} /></F>
              
              {(() => {
                let schemaList = [];
                try { schemaList = JSON.parse(d.schema || '[]'); } catch(e) {}
                if (!Array.isArray(schemaList)) schemaList = [];
                
                const updateSchema = (newList) => set('schema', JSON.stringify(newList));
                
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={S.lbl}>Fields (Builder)</label>
                    {schemaList.map((f, i) => (
                      <div key={i} style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                        <input type="text" placeholder="ID (e.g. email)" value={f.name || ''} onChange={e => { const l = [...schemaList]; l[i].name = e.target.value; updateSchema(l); }} style={{ ...S.inp, flex: 1, padding: '4px 6px', fontSize: '11px' }} />
                        <input type="text" placeholder="Label (e.g. Email)" value={f.label || ''} onChange={e => { const l = [...schemaList]; l[i].label = e.target.value; updateSchema(l); }} style={{ ...S.inp, flex: 1, padding: '4px 6px', fontSize: '11px' }} />
                        <select value={f.type || 'text'} onChange={e => { const l = [...schemaList]; l[i].type = e.target.value; updateSchema(l); }} style={{ ...S.inp, width: '70px', padding: '4px', fontSize: '11px' }}>
                          <option value="text">text</option>
                          <option value="number">num</option>
                          <option value="password">pass</option>
                        </select>
                        <button onClick={() => { const l = [...schemaList]; l.splice(i, 1); updateSchema(l); }} style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', borderRadius: 0, cursor: 'pointer', padding: '0 6px', fontSize: '12px', fontWeight: 'bold' }}>X</button>
                      </div>
                    ))}
                    <button onClick={() => updateSchema([...schemaList, { name: '', label: '', type: 'text' }])} style={{ width: '100%', background: '#f3f4f6', border: '1px dashed #d1d5db', padding: '6px', borderRadius: 0, cursor: 'pointer', fontSize: '11px', fontWeight: 600, color: '#4b5563', marginTop: '2px' }}>
                      + Add Field
                    </button>
                  </div>
                );
              })()}
            </Fields>
          </>}

          {t === 'form_selection' && <>
            <Sec title="Selection Form" />
            <Fields>
              <F label="Prompt / Question"><input type="text" name="prompt" placeholder="Choose an option:" value={d.prompt || ''} onChange={ch} style={S.inp} /></F>
              <F label="Options (comma separated)"><input type="text" name="options" placeholder="Option A, Option B, Option C" value={d.options || ''} onChange={ch} style={S.inp} /></F>
              <F label="Allow Multiple?"><select name="multiple" value={d.multiple || 'false'} onChange={ch} style={S.inp}><option value="false">No (Radio/Dropdown)</option><option value="true">Yes (Checkboxes)</option></select></F>
            </Fields>
          </>}

          {/* ══════════ Datetime Utils ══════════ */}
          {t === 'util_get_datetime' && <>
            <Sec title="Get Datetime" />
            <Fields>
              <F label="Timezone"><input type="text" name="timezone" placeholder="UTC or local" value={d.timezone || 'UTC'} onChange={ch} style={S.inp} /></F>
              <F label="Return Format"><select name="format" value={d.format || 'iso'} onChange={ch} style={S.inp}><option value="iso">ISO 8601 String</option><option value="timestamp">Unix Timestamp</option><option value="custom">Custom Format</option></select></F>
              {d.format === 'custom' && <F label="Custom Format (strftime)"><input type="text" name="customFormat" placeholder="%Y-%m-%d %H:%M:%S" value={d.customFormat || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}
          
          {t === 'util_format_datetime' && <>
            <Sec title="Format Datetime" />
            <Fields>
              <F label="Input Datetime String"><input type="text" name="input_date" placeholder="[date_var] or 2026-10-04" value={d.input_date || ''} onChange={ch} style={S.inp} /></F>
              <F label="Input Format (Optional)"><input type="text" name="input_format" placeholder="%Y-%m-%d (blank for auto-detect)" value={d.input_format || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Format"><input type="text" name="output_format" placeholder="%B %d, %Y" value={d.output_format || '%Y-%m-%d %H:%M:%S'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_pdf_to_images' && <>
            <Sec title="PDF to Images" />
            <Fields>
              <F label="PDF File Path" icon={FileText}><input type="text" name="pdfPath" placeholder="C:\path\to\document.pdf" value={d.pdfPath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Folder" icon={FolderSync}><input type="text" name="outputFolder" placeholder="C:\path\to\output_folder" value={d.outputFolder || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['util_excel_to_csv', 'util_csv_to_excel', 'util_tsv_to_excel', 'util_json_to_csv', 'util_csv_to_json'].includes(t) && <>
            <Sec title="File Format Conversion" />
            <Fields>
              <F label="Source File Path" icon={FileText}><input type="text" name="sourcePath" placeholder="C:\path\to\source_file" value={d.sourcePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Destination File Path" icon={FileText}><input type="text" name="destPath" placeholder="C:\path\to\destination_file" value={d.destPath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_zip_files' && <>
            <Sec title="Zip Files" />
            <Fields>
              <F label="Source Folder/File" icon={FolderSync}><input type="text" name="sourcePath" placeholder="C:\path\to\folder" value={d.sourcePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Zip Path" icon={FileText}><input type="text" name="zipPath" placeholder="C:\path\to\archive.zip" value={d.zipPath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_unzip_file' && <>
            <Sec title="Unzip File" />
            <Fields>
              <F label="Zip File Path" icon={FileText}><input type="text" name="zipPath" placeholder="C:\path\to\archive.zip" value={d.zipPath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Extract To Folder" icon={FolderSync}><input type="text" name="extractTo" placeholder="C:\path\to\extract_folder" value={d.extractTo || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_base64_encode' && <>
            <Sec title="Base64 Encode" />
            <Fields>
              <F label="Text or [Variable]" icon={Type}><input type="text" name="text" placeholder="Hello World" value={d.text || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_base64_decode' && <>
            <Sec title="Base64 Decode" />
            <Fields>
              <F label="Base64 String or [Variable]" icon={Code}><input type="text" name="base64Text" placeholder="SGVsbG8gV29ybGQ=" value={d.base64Text || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Logic & DS ══════════ */}
          {t === 'logic_if' && <>
            <Sec title="If / Else Condition" />
            <Fields>
              <F label="Condition Expression (Python)">
                <input type="text" name="condition" placeholder="contains" value={d.condition || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>e.g., contains, equals, greater_than</span>
              </F>
              <F label="Variable 1"><input type="text" name="variable1" value={d.variable1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Variable 2"><input type="text" name="variable2" value={d.variable2 || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_for_loop' && <>
            <Sec title="For Loop" />
            <Fields>
              <F label="Target List (Iterable)"><input type="text" name="targetList" placeholder="[list_var]" value={d.targetList || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Item Var"><input type="text" name="outputItemVar" placeholder="item" value={d.outputItemVar || 'item'} onChange={ch} style={S.inp} /></F>
              <F label="Output Index Var"><input type="text" name="outputIndexVar" placeholder="index" value={d.outputIndexVar || 'index'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'ds_list' && <>
            <Sec title="List Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Empty List</option><option value="append">Append Item</option><option value="insert">Insert at Index</option><option value="remove">Remove Item</option><option value="pop">Pop Last Item</option><option value="extend">Extend with List</option><option value="clear">Clear List</option><option value="get">Get Item by Index</option><option value="set">Set Item at Index</option><option value="length">Get Length</option></select></F>
              {d.operation === 'create' && <F label="Initial Data (JSON array)"><input type="text" name="listData" placeholder="[1, 2, 3]" value={d.listData || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation !== 'create' && <F label="List Variable"><input type="text" name="list_var" placeholder="[my_list]" value={d.list_var || ''} onChange={ch} style={S.inp} /></F>}
              {['append', 'remove', 'insert', 'set'].includes(d.operation) && <F label="Value"><input type="text" name="value" placeholder="Item to add/remove/set" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['insert', 'get', 'set'].includes(d.operation) && <F label="Index"><input type="number" name="index" placeholder="0" value={d.index || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation === 'extend' && <F label="Other List Variable"><input type="text" name="otherList" placeholder="[other_list]" value={d.otherList || ''} onChange={ch} style={S.inp} /></F>}
              {['create', 'get', 'length', 'pop'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_dict' && <>
            <Sec title="Dictionary Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Empty Dict</option><option value="set">Set Key/Value</option><option value="get">Get Value by Key</option><option value="remove">Remove Key</option><option value="has_key">Check if Has Key</option><option value="keys">Get All Keys</option><option value="values">Get All Values</option><option value="clear">Clear Dict</option></select></F>
              {d.operation === 'create' && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="my_dict" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation !== 'create' && <F label="Dict Variable"><input type="text" name="dictVar" placeholder="[my_dict]" value={d.dictVar || ''} onChange={ch} style={S.inp} /></F>}
              {['set', 'get', 'remove', 'has_key'].includes(d.operation) && <F label="Key"><input type="text" name="key" placeholder="my_key" value={d.key || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation === 'set' && <F label="Value"><input type="text" name="value" placeholder="my_value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['get', 'has_key', 'keys', 'values'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_string' && <>
            <Sec title="String Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'concat'} onChange={ch} style={S.inp}><option value="concat">Concat</option><option value="substring">Substring</option><option value="replace">Replace</option><option value="lower">To Lowercase</option><option value="upper">To Uppercase</option><option value="trim">Trim</option><option value="split">Split</option><option value="join">Join List</option><option value="length">Get Length</option><option value="contains">Contains</option><option value="match">Regex Match</option></select></F>
              <F label="Input String/Variable"><input type="text" name="inputStr" placeholder="Hello" value={d.inputStr || ''} onChange={ch} style={S.inp} /></F>
              {['concat', 'replace', 'split', 'join', 'contains', 'match'].includes(d.operation) && <F label={d.operation === 'join' ? 'List Variable' : 'Argument (Target/Separator)'}><input type="text" name="arg1" value={d.arg1 || ''} onChange={ch} style={S.inp} /></F>}
              {['replace', 'substring'].includes(d.operation) && <F label={d.operation === 'substring' ? 'End Index / Length' : 'Replacement'}><input type="text" name="arg2" value={d.arg2 || ''} onChange={ch} style={S.inp} /></F>}
              <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'ds_set' && <>
            <Sec title="Set (Unique Collection)" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Set</option><option value="add">Add Item</option><option value="remove">Remove Item</option><option value="has">Check Has Item</option><option value="union">Union</option><option value="intersection">Intersection</option><option value="difference">Difference</option></select></F>
              <F label="Set Variable 1"><input type="text" name="set1" placeholder="[my_set]" value={d.set1 || ''} onChange={ch} style={S.inp} /></F>
              {['add', 'remove', 'has'].includes(d.operation) && <F label="Value"><input type="text" name="value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['union', 'intersection', 'difference'].includes(d.operation) && <F label="Set Variable 2"><input type="text" name="set2" placeholder="[other_set]" value={d.set2 || ''} onChange={ch} style={S.inp} /></F>}
              {['create', 'has', 'union', 'intersection', 'difference'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_stack_queue' && <>
            <Sec title="Stack / Queue Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'push'} onChange={ch} style={S.inp}><option value="push">Push (Add to End)</option><option value="pop">Pop (Remove from End)</option><option value="unshift">Unshift (Add to Start)</option><option value="shift">Shift (Remove from Start)</option></select></F>
              <F label="Array/List Variable"><input type="text" name="listVar" placeholder="[my_list]" value={d.listVar || ''} onChange={ch} style={S.inp} /></F>
              {['push', 'unshift'].includes(d.operation) && <F label="Value"><input type="text" name="value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['pop', 'shift'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_math' && <>
            <Sec title="Math Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'add'} onChange={ch} style={S.inp}><option value="add">Add (+)</option><option value="subtract">Subtract (-)</option><option value="multiply">Multiply (*)</option><option value="divide">Divide (/)</option></select></F>
              <F label="Operand 1"><input type="text" name="operand1" placeholder="9" value={d.operand1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Operand 2"><input type="text" name="operand2" placeholder="[current_num]" value={d.operand2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_switch' && <>
            <Sec title="Switch Case" />
            <Fields>
              <F label="Switch Variable"><input type="text" name="switchVar" value={d.switchVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Case Values (comma separated)"><input type="text" name="cases" placeholder="pending, approved, rejected" value={d.cases || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_compare' && <>
            <Sec title="Compare" />
            <Fields>
              <F label="Operator"><select name="operator" value={d.operator || '=='} onChange={ch} style={S.inp}><option value="==">==</option><option value="!=">!=</option><option value=">">&gt;</option><option value="<">&lt;</option></select></F>
              <F label="Value 1"><input type="text" name="val1" value={d.val1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Value 2"><input type="text" name="val2" value={d.val2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['logic_and', 'logic_or'].includes(t) && <>
            <Sec title={t === 'logic_and' ? "AND" : "OR"} />
            <Fields>
              <F label="Condition 1"><input type="text" name="cond1" placeholder="[var1]" value={d.cond1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Condition 2"><input type="text" name="cond2" placeholder="[var2]" value={d.cond2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_not' && <>
            <Sec title="NOT" />
            <Fields>
              <F label="Condition"><input type="text" name="cond" placeholder="[var]" value={d.cond || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_set_var' && <>
            <Sec title="Set Variable" />
            <Fields>
              <F label="Variable Name"><input type="text" name="outputVar" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Value"><input type="text" name="val" value={d.val || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_for_each' && <>
            <Sec title="For Each" />
            <Fields>
              <F label="List Variable"><input type="text" name="listVar" placeholder="[items]" value={d.listVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Item Output Var"><input type="text" name="itemVar" placeholder="item" value={d.itemVar || 'item'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_while' && <>
            <Sec title="While Loop" />
            <Fields>
              <F label="Condition Expression"><input type="text" name="cond" placeholder="count < 5" value={d.cond || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['logic_break', 'logic_continue'].includes(t) && <>
            <Sec title={t === 'logic_break' ? "Break" : "Continue"} />
            <div style={{...S.hint, padding: '10px'}}>Interrupts or continues the current loop.</div>
          </>}

          {t === 'logic_retry' && <>
            <Sec title="Retry Block" />
            <Fields>
              <F label="Max Attempts"><input type="number" name="attempts" value={d.attempts || 3} onChange={ch} style={S.inp} /></F>
              <F label="Delay (ms)"><input type="number" name="delay" value={d.delay || 1000} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_try_catch' && <>
            <Sec title="Try / Catch" />
            <div style={{...S.hint, padding: '10px'}}>Connect 'try' and 'catch' paths from this node.</div>
            <Fields>
              <F label="Error Output Var"><input type="text" name="errorVar" value={d.errorVar || 'error_msg'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'flow_parallel' && <>
            <Sec title="Parallel Branching" />
            <div style={{...S.hint, padding: '10px'}}>Executes all connected outputs concurrently.</div>
          </>}

          {t === 'flow_wait' && <>
            <Sec title="Wait / Delay" />
            <Fields>
              <F label="Duration (ms)"><input type="number" name="duration" placeholder="1000" value={d.duration || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'flow_subworkflow' && <>
            <Sec title="Subworkflow" />
            <Fields>
              <F label="Workflow ID"><input type="text" name="workflowId" placeholder="123456789" value={d.workflowId || ''} onChange={ch} style={S.inp} /></F>
              <F label="Input Data (JSON)"><input type="text" name="inputJson" placeholder='{"status":"pending"}' value={d.inputJson || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ LangGraph & Agents ══════════ */}
          {t === 'functional_api' && <>
            <Sec title="LangGraph Functional API (@entrypoint / @task)" />
            <Fields>
              <F label="Entrypoint Name" icon={Code}>
                <input type="text" name="entrypointName" placeholder="main_workflow or run_agent" value={d.entrypointName || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Tasks (comma separated)">
                <input type="text" name="taskList" placeholder="fetch_data, transform_state, call_llm" value={d.taskList || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Interrupt / Human In Loop">
                <select name="interruptMode" value={d.interruptMode || 'none'} onChange={ch} style={S.inp}>
                  <option value="none">None (Full Auto)</option>
                  <option value="interrupt_before">interrupt() before tasks</option>
                  <option value="interrupt_resume">interrupt() with Resume Value</option>
                  <option value="entrypoint_final">entrypoint.final stream</option>
                </select>
              </F>
              <F label="Input Payload (JSON or [variable])">
                <textarea name="payload" rows={3} placeholder={'{\n  "query": "[user_query]"\n}'} value={d.payload || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'graph_api_deep' && <>
            <Sec title="LangGraph Graph API Deep-Dive" />
            <Fields>
              <F label="State Schema Strategy" icon={GitBranch}>
                <select name="schemaStrategy" value={d.schemaStrategy || 'multiple_schemas'} onChange={ch} style={S.inp}>
                  <option value="multiple_schemas">Multiple State Schemas (Input/Output/Private)</option>
                  <option value="reducer_overwrite">Custom Reducers (Annotated, Overwrite)</option>
                  <option value="subgraph_parent">Command.PARENT Multi-Graph Navigation</option>
                  <option value="cached_nodes">Node Caching (lru_cache / ttl)</option>
                </select>
              </F>
              <F label="State Definitions (JSON / TypedDict)">
                <textarea name="stateDef" rows={4} placeholder={'{\n  "messages": "Annotated[list, add_messages]",\n  "scratchpad": "Overwrite[dict]"\n}'} value={d.stateDef || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'observability' && <>
            <Sec title="LangSmith Observability & Tracing" />
            <Fields>
              <F label="Project Name" icon={Eye}>
                <input type="text" name="projectName" placeholder="hyperflow-production" value={d.projectName || ''} onChange={ch} style={S.inp} />
              </F>
              <PwdField label="LangSmith API Key" name="apiKey" value={d.apiKey} onChange={ch} />
              <F label="Tracing Options">
                <select name="tracingLevel" value={d.tracingLevel || 'full'} onChange={ch} style={S.inp}>
                  <option value="full">Full Tracing (Inputs, Outputs & Intermediate Tokens)</option>
                  <option value="selective">Selective Context Tracing</option>
                  <option value="anonymize_ssn">SSN & PII Anonymizer Filter</option>
                </select>
              </F>
              <F label="Tags (comma separated)">
                <input type="text" name="tags" placeholder="prod, v2, deep-agent" value={d.tags || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'compat' && <>
            <Sec title="Backward Compatibility & Deployment" />
            <Fields>
              <F label="Schema Evolution Rule" icon={Box}>
                <select name="compatRule" value={d.compatRule || 'not_required'} onChange={ch} style={S.inp}>
                  <option value="not_required">NotRequired optional keys</option>
                  <option value="versioned_migration">Versioned State Migrator</option>
                  <option value="cloud_deploy">LangGraph Cloud Deployment (langgraph.json)</option>
                </select>
              </F>
              <F label="Target Version / Config File">
                <input type="text" name="versionConfig" placeholder="v2.1 or ./langgraph.json" value={d.versionConfig || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'langgraph_tool' && <>
            <Sec title="Agent Tool Node (ToolNode)" />
            <Fields>
              <F label="Connected Tools (comma separated)" icon={PenTool}>
                <input type="text" name="tools" placeholder="search_web, execute_sql, fetch_weather" value={d.tools || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Error Handling">
                <select name="handleToolErrors" value={d.handleToolErrors || 'return_direct'} onChange={ch} style={S.inp}>
                  <option value="return_direct">Return Error String to Agent</option>
                  <option value="raise">Raise Exception</option>
                  <option value="custom_fallback">Custom Fallback Tool</option>
                </select>
              </F>
            </Fields>
          </>}

          {t === 'langgraph_router' && <>
            <Sec title="Conditional Router" />
            <Fields>
              <F label="Routing Key / Condition" icon={GitBranch}>
                <input type="text" name="condition" placeholder="messages[-1].tool_calls or [intent]" value={d.condition || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Edge Branches (JSON)">
                <textarea name="routes" rows={4} placeholder={'{\n  "continue": "tools",\n  "end": "__end__",\n  "ask_human": "human_approval"\n}'} value={d.routes || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'prompt_chain' && <>
            <Sec title="Prompt Chaining" />
            <Fields>
              <F label="Step 1: Generator Prompt" icon={Link}>
                <textarea name="prompt1" rows={2} placeholder="Generate draft response for [topic]..." value={d.prompt1 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Step 2: Gate / Validator Condition">
                <input type="text" name="gateCondition" placeholder="length > 100 and 'source' in draft" value={d.gateCondition || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Step 3: Refinement Prompt">
                <textarea name="prompt2" rows={2} placeholder="Refine and polish draft: [draft]" value={d.prompt2 || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'parallel_builder' && <>
            <Sec title="Parallelization (Fan-Out & Fan-In)" />
            <Fields>
              <F label="Branches (comma separated)" icon={Network}>
                <input type="text" name="branches" placeholder="research_branch, summary_branch, code_branch" value={d.branches || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Aggregator Node">
                <input type="text" name="aggregator" placeholder="synthesizer_node" value={d.aggregator || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'orchestrator_worker' && <>
            <Sec title="Orchestrator-Worker Pattern" />
            <Fields>
              <F label="Orchestrator Plan Prompt" icon={Cpu}>
                <textarea name="planPrompt" rows={3} placeholder="Decompose high level request into subtasks..." value={d.planPrompt || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Worker Types (comma separated)">
                <input type="text" name="workerTypes" placeholder="extractor, validator, formatter" value={d.workerTypes || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Synthesis Node">
                <input type="text" name="synthesizer" placeholder="final_assembler" value={d.synthesizer || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'evaluator_optimizer' && <>
            <Sec title="Evaluator-Optimizer Loop" />
            <Fields>
              <F label="Generator Node / Prompt" icon={RefreshCw}>
                <textarea name="generatorPrompt" rows={2} placeholder="Generate solution for [task]..." value={d.generatorPrompt || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Evaluation Criteria / Rubric">
                <textarea name="rubric" rows={2} placeholder="Verify syntax, check edge cases, score 1-10..." value={d.rubric || ''} onChange={ch} style={S.mono} />
              </F>
              <Row>
                <F label="Passing Score (e.g. 8)">
                  <input type="number" name="passScore" placeholder="8" value={d.passScore || 8} onChange={ch} style={S.inp} />
                </F>
                <F label="Max Iterations">
                  <input type="number" name="maxIterations" placeholder="5" value={d.maxIterations || 5} onChange={ch} style={S.inp} />
                </F>
              </Row>
            </Fields>
          </>}

          {t === 'langgraph_store' && <>
            <Sec title="LangGraph Cross-Thread Store" />
            <Fields>
              <F label="Namespace" icon={Database}>
                <input type="text" name="namespace" placeholder="users, user_123, preferences" value={d.namespace || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Key">
                <input type="text" name="key" placeholder="profile, memory, settings" value={d.key || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Operation">
                <select name="operation" value={d.operation || 'get'} onChange={ch} style={S.inp}>
                  <option value="get">Get Item</option>
                  <option value="put">Put / Save Item</option>
                  <option value="search">Semantic Search</option>
                  <option value="delete">Delete Item</option>
                </select>
              </F>
              {d.operation === 'put' && (
                <F label="Value (JSON)">
                  <textarea name="value" rows={3} placeholder={'{\n  "theme": "dark",\n  "notes": "[user_notes]"\n}'} value={d.value || ''} onChange={ch} style={S.mono} />
                </F>
              )}
            </Fields>
          </>}

          {t === 'fault_tolerance' && <>
            <Sec title="Fault Tolerance & Fallback Policies" />
            <Fields>
              <F label="Retry Strategy" icon={Zap}>
                <select name="retryStrategy" value={d.retryStrategy || 'exponential_backoff'} onChange={ch} style={S.inp}>
                  <option value="exponential_backoff">Exponential Backoff</option>
                  <option value="fallback_node">Route to Fallback Subgraph</option>
                  <option value="circuit_breaker">Circuit Breaker</option>
                </select>
              </F>
              <Row>
                <F label="Max Retries">
                  <input type="number" name="maxRetries" placeholder="3" value={d.maxRetries || 3} onChange={ch} style={S.inp} />
                </F>
                <F label="Initial Delay (ms)">
                  <input type="number" name="initialDelay" placeholder="1000" value={d.initialDelay || 1000} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <F label="Fallback Node / Target">
                <input type="text" name="fallbackNode" placeholder="e.g. secondary_llm_node" value={d.fallbackNode || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'reducer_overwrite' && <>
            <Sec title="Reducers & Overwrite Pattern" />
            <Fields>
              <F label="Target State Key" icon={Layers}>
                <input type="text" name="stateKey" placeholder="e.g. active_task, results" value={d.stateKey || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Reducer Type">
                <select name="reducerType" value={d.reducerType || 'overwrite'} onChange={ch} style={S.inp}>
                  <option value="overwrite">Overwrite (Replace completely)</option>
                  <option value="append">Append List (add_messages)</option>
                  <option value="merge_dict">Merge Dictionaries</option>
                </select>
              </F>
              <F label="Value to Apply">
                <textarea name="value" rows={3} placeholder="Value, list, or [variable]" value={d.value || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'command_node' && <>
            <Sec title="Command (State Update + Goto Navigation)" />
            <Fields>
              <F label="Destination Node (goto)" icon={GitBranch}>
                <input type="text" name="gotoNode" placeholder="e.g. agent_node, supervisor, __end__" value={d.gotoNode || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Graph Target">
                <select name="graphTarget" value={d.graphTarget || 'current'} onChange={ch} style={S.inp}>
                  <option value="current">Current Subgraph</option>
                  <option value="parent">Command.PARENT (Outer Graph)</option>
                </select>
              </F>
              <F label="State Updates (JSON)">
                <textarea name="updateState" rows={4} placeholder={'{\n  "status": "in_progress",\n  "step": 2\n}'} value={d.updateState || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'loop_controller' && <>
            <Sec title="Loop Controller & Recursion Guard" />
            <Fields>
              <Row>
                <F label="Max Recursion Limit" icon={Repeat}>
                  <input type="number" name="recursionLimit" placeholder="25" value={d.recursionLimit || 25} onChange={ch} style={S.inp} />
                </F>
                <F label="On Limit Exceeded">
                  <select name="onLimit" value={d.onLimit || 'terminate'} onChange={ch} style={S.inp}>
                    <option value="terminate">Terminate Flow</option>
                    <option value="human_escalate">Escalate to Human</option>
                    <option value="fallback">Jump to Fallback</option>
                  </select>
                </F>
              </Row>
            </Fields>
          </>}

          {t === 'mermaid_visualizer' && <>
            <Sec title="Mermaid Visualizer" />
            <Fields>
              <F label="Diagram Direction" icon={Maximize2}>
                <select name="direction" value={d.direction || 'TD'} onChange={ch} style={S.inp}>
                  <option value="TD">Top to Down (TD)</option>
                  <option value="LR">Left to Right (LR)</option>
                </select>
              </F>
              <F label="Output Format">
                <select name="format" value={d.format || 'mermaid_code'} onChange={ch} style={S.inp}>
                  <option value="mermaid_code">Mermaid Markdown Code</option>
                  <option value="ascii">ASCII Text Art</option>
                  <option value="png_url">Rendered PNG URL</option>
                </select>
              </F>
            </Fields>
          </>}

          {t === 'state_manager' && <>
            <Sec title="State Manager" />
            <Fields>
              <F label="State Schema / Keys (JSON)" icon={Layers}>
                <textarea name="schema" rows={4} placeholder={'{\n  "user_id": "string",\n  "history": "list",\n  "attempts": "int"\n}'} value={d.schema || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Initial State Values (JSON)">
                <textarea name="initialValues" rows={3} placeholder={'{\n  "attempts": 0\n}'} value={d.initialValues || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'send_map' && <>
            <Sec title="Fan-Out / Map (Send API)" />
            <Fields>
              <F label="Items Variable (Iterable)" icon={Network}>
                <input type="text" name="itemsVar" placeholder="[records_list]" value={d.itemsVar || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Target Worker Node">
                <input type="text" name="targetNode" placeholder="worker_agent" value={d.targetNode || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Item Payload Mapping (JSON)">
                <textarea name="itemMapping" rows={3} placeholder={'{\n  "item": "[item]",\n  "index": "[index]"\n}'} value={d.itemMapping || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'checkpoint' && <>
            <Sec title="LangGraph Checkpoint Saver" />
            <Fields>
              <F label="Checkpointer Backend" icon={Save}>
                <select name="backend" value={d.backend || 'memory'} onChange={ch} style={S.inp}>
                  <option value="memory">MemorySaver (Ephemeral)</option>
                  <option value="sqlite">SqliteSaver (Local DB)</option>
                  <option value="postgres">PostgresSaver (Production DB)</option>
                </select>
              </F>
              <F label="Thread / Session ID">
                <input type="text" name="threadId" placeholder="thread_xyz or [thread_var]" value={d.threadId || 'default'} onChange={ch} style={S.inp} />
              </F>
              {d.backend !== 'memory' && (
                <F label="Database Connection String">
                  <input type="text" name="connString" placeholder="sqlite:///checkpoints.db or postgresql://..." value={d.connString || ''} onChange={ch} style={S.inp} />
                </F>
              )}
            </Fields>
          </>}

          {t === 'human' && <>
            <Sec title="Human Approval & Interrupt" />
            <Fields>
              <F label="Approval Prompt / Question" icon={UserCheck}>
                <textarea name="prompt" rows={3} placeholder="Please approve the following action: [action_summary]" value={d.prompt || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Allowed Actions">
                <select name="actionType" value={d.actionType || 'approve_reject'} onChange={ch} style={S.inp}>
                  <option value="approve_reject">Approve / Reject</option>
                  <option value="edit_feedback">Edit State / Provide Feedback</option>
                  <option value="custom_selection">Multi-choice Selection</option>
                </select>
              </F>
            </Fields>
          </>}

          {t === 'subagent' && <>
            <Sec title="Worker Subagent Node" />
            <Fields>
              <F label="Agent Specialization" icon={Cpu}>
                <input type="text" name="specialization" placeholder="e.g. Data Analyst, Content Reviewer" value={d.specialization || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Role Instructions">
                <textarea name="instructions" rows={3} placeholder="You are responsible for analyzing data..." value={d.instructions || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Available Tools (comma separated)">
                <input type="text" name="tools" placeholder="python, database, calculator" value={d.tools || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'mcp_browser' && <>
            <Sec title="MCP Browser Agent Node" />
            <Fields>
              <F label="Browser Session / Endpoint" icon={Globe}>
                <input type="text" name="endpoint" placeholder="ws://localhost:9222 or stdio" value={d.endpoint || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Starting URL">
                <input type="text" name="url" placeholder="https://google.com or [target_url]" value={d.url || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Objective / Task">
                <textarea name="objective" rows={3} placeholder="Navigate to website, log in, and scrape order table..." value={d.objective || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ Managed Deep Agents (MDA Suite) ══════════ */}
          {t?.startsWith('mda_') && <>
            <Sec title={`Managed Deep Agent: ${t.replace('mda_', '').replace(/_/g, ' ').toUpperCase()}`} />
            <Fields>
              <F label="Component Type" icon={Settings}>
                <input readOnly value={t} style={{ ...S.inp, background: 'var(--input-bg)', color: 'var(--text-muted)' }} />
              </F>
              <F label="Target Profile / Agent Name">
                <input type="text" name="agentProfile" placeholder="DefaultMDA or [profile_name]" value={d.agentProfile || ''} onChange={ch} style={S.inp} />
              </F>
              {['mda_channel_slack', 'mda_channel_http'].includes(t) && (
                <>
                  <F label="Webhook URL / Endpoint">
                    <input type="text" name="channelUrl" placeholder="https://hooks.slack.com/services/... or http://..." value={d.channelUrl || ''} onChange={ch} style={S.inp} />
                  </F>
                  <PwdField label="Channel Secret / Token" name="channelToken" value={d.channelToken} onChange={ch} />
                </>
              )}
              {t === 'mda_schedule' && (
                <Row>
                  <F label="Cron Schedule">
                    <input type="text" name="cron" placeholder="0 9 * * 1-5" value={d.cron || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Timezone">
                    <input type="text" name="tz" placeholder="UTC" value={d.tz || 'UTC'} onChange={ch} style={S.inp} />
                  </F>
                </Row>
              )}
              {t === 'mda_interrupt' && (
                <F label="Interrupt Condition">
                  <input type="text" name="condition" placeholder="confidence < 0.8 or requires_payment" value={d.condition || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              {t === 'mda_eval' && (
                <>
                  <F label="Evaluation Metric / Rubric">
                    <textarea name="rubric" rows={2} placeholder="Accuracy, toxicity, compliance score..." value={d.rubric || ''} onChange={ch} style={S.mono} />
                  </F>
                  <F label="Threshold Score">
                    <input type="number" step="0.1" name="threshold" placeholder="0.85" value={d.threshold || 0.85} onChange={ch} style={S.inp} />
                  </F>
                </>
              )}
              {t === 'mda_tools' && (
                <F label="Active Tool Names (comma separated)">
                  <input type="text" name="tools" placeholder="search, bash, code_runner, excel" value={d.tools || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              {t === 'mda_permissions' && (
                <F label="Permission Scope">
                  <select name="scope" value={d.scope || 'read_only'} onChange={ch} style={S.inp}>
                    <option value="read_only">Read-Only Safe Mode</option>
                    <option value="read_write">Read & Write</option>
                    <option value="admin">Full Autonomous Execution</option>
                  </select>
                </F>
              )}
              <F label="Parameters & Configuration (JSON)">
                <textarea name="mdaConfig" rows={4} placeholder={'{\n  "enabled": true,\n  "settings": {}\n}'} value={d.mdaConfig || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {/* ══════════ General Unrecognized Node Fallback (No raw JSON dump) ══════════ */}
          {!isBr && !t?.startsWith('win_') && !t?.startsWith('excel_') && !t?.startsWith('ds_') && !t?.startsWith('logic_') && !t?.startsWith('flow_') && !t?.startsWith('util_') && !t?.startsWith('openwiki') && !t?.startsWith('provider_') && !t?.startsWith('component_') && !t?.startsWith('mda_') && !['chain', 'langgraph', 'langchain_model', 'langchain_message', 'langchain_tool', 'langchain_stream', 'langchain_middleware', 'langchain_mcp', 'multiagent_subagent', 'multiagent_handoff', 'multiagent_skill', 'multiagent_router', 'multiagent_workflow', 'langchain_acp', 'structured_output', 'document', 'text_splitter', 'embeddings', 'retriever', 'memory', 'deep_agent', 'managed_deep_agent', 'functional_api', 'graph_api_deep', 'observability', 'compat', 'langgraph_tool', 'langgraph_router', 'prompt_chain', 'parallel_builder', 'orchestrator_worker', 'evaluator_optimizer', 'langgraph_store', 'fault_tolerance', 'reducer_overwrite', 'command_node', 'loop_controller', 'mermaid_visualizer', 'state_manager', 'send_map', 'checkpoint', 'human', 'subagent', 'mcp_browser', 'webscraper', 'http', 'database', 'readfile', 'integration', 'mcp_tool', 'trigger', 'script_py', 'script_js', 'script_vbs', 'run_exe', 'execute_code', 'display', 'form_input', 'form_selection'].includes(t) && <>
            <Sec title="Action Parameters" />
            <Fields>
              <F label="Input Data / Expression">
                <input type="text" name="inputExpr" placeholder="[variable] or input data" value={d.inputExpr || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Parameters (JSON)">
                <textarea name="parameters" rows={4} placeholder={'{\n  "option": "value"\n}'} value={d.parameters || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

        </>
      ) : (
        /* ── Live Status Tab ── */
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {d.runStatus && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px',
              borderRadius: 0, background: '#f9fafb', border: '1px solid #e5e7eb'
            }}>
              {d.runStatus.status === 'running' && <Loader size={12} style={{ animation: 'sp 1s linear infinite' }} />}
              {d.runStatus.status === 'success' && <CheckCircle size={12} color="#111827" />}
              {d.runStatus.status === 'error' && <AlertCircle size={12} color="#6b7280" />}
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#111827' }}>
                {d.runStatus.status === 'running' ? 'Executing...' : d.runStatus.status === 'success' ? 'Completed' : 'Failed'}
              </span>
              <style>{`@keyframes sp{to{transform:rotate(360deg)}}`}</style>
            </div>
          )}

          <div style={S.fld}>
            <label style={S.lbl}><Info size={10} /> Input Context</label>
            <div 
              onMouseEnter={e => e.currentTarget.style.background = 'var(--input-bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              style={{ padding: '10px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-main)', maxHeight: '160px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', transition: 'background 0.15s' }}>
              {d.runStatus?.context ? JSON.stringify(d.runStatus.context, null, 2) : 'No context yet.'}
            </div>
          </div>

          <div style={S.fld}>
            <label style={S.lbl}><Activity size={10} /> Output: <strong style={{ color: 'var(--text-main)' }}>{d.outputVar || 'unnamed'}</strong></label>
            <div 
              onMouseEnter={e => e.currentTarget.style.background = 'var(--input-bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              style={{
              padding: '10px', borderRadius: 0, fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)',
              maxHeight: '260px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', transition: 'background 0.15s',
              background: 'transparent',
              color: d.runStatus?.error ? '#f87171' : d.runStatus?.result ? 'var(--text-main)' : 'var(--text-muted)'
            }}>
              {d.runStatus?.status === 'running' && 'Executing...'}
              {d.runStatus?.error && `Error: ${d.runStatus.error}`}
              {d.runStatus?.result && (typeof d.runStatus.result === 'object' ? JSON.stringify(d.runStatus.result, null, 2) : d.runStatus.result)}
              {!d.runStatus && 'Not executed yet.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
