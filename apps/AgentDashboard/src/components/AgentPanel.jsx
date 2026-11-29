import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Loader2, RefreshCw } from 'lucide-react';
import {
  ChatTimeline, HitlCard, BrowserToolkit,
  postHarnessChat, readSSEStream, submitHitlDecision,
  harnessStatus, STREAM_URL, applyAgentEvent, createEventDeduper, uid,
  browserSnapshot, browserHealStep, browserResolveSelector, queryToSelector,
  browserStepToAction, commitStepsToNode, stepsToContextText,
} from './chat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const mdComponents = {
  p: ({ children }) => <p style={{ margin: '0.35em 0', lineHeight: 1.6 }}>{children}</p>,
  code: ({ children }) => (
    <code style={{
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      background: 'var(--input-bg, #f1f5f9)', padding: '1px 5px', borderRadius: '4px',
      fontSize: '11px', color: 'var(--text-main, #0f172a)',
    }}>{children}</code>
  ),
};

const renderMd = (msg) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
    {typeof msg.content === 'string' ? msg.content : String(msg.content || '')}
  </ReactMarkdown>
);

export default function AgentPanel({ onClose }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', type: 'text', content: 'Hey! I am your Hyperflow agent. I can build workflows, automate the browser, explain nodes, and run tasks with full thinking & action traces. What would you like to do?' }
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pendingHITL, setPendingHITL] = useState(null);
  const [hitlBusy, setHitlBusy] = useState(false);
  const [online, setOnline] = useState(false);
  const [toolStatus, setToolStatus] = useState('');
  const [busyStepId, setBusyStepId] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const sseRef = useRef(null);
  const dedupeRef = useRef(createEventDeduper());
  const contextStepsRef = useRef([]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, pendingHITL, toolStatus]);

  // Health + global SSE bus
  useEffect(() => {
    let alive = true;
    const check = async () => { if (alive) setOnline(await harnessStatus()); };
    check();
    const t = setInterval(check, 10000);
    try {
      const es = new EventSource(STREAM_URL);
      sseRef.current = es;
      es.onmessage = (e) => {
        try { const ev = JSON.parse(e.data); if (!dedupeRef.current(ev)) applyAgentEvent(ev, api.current); } catch {}
      };
    } catch {}
    return () => { alive = false; clearInterval(t); sseRef.current?.close(); };
  }, []);

  const api = useRef({
    setMessages, setIsThinking, setIsRunning, setPendingHITL,
    setSandbox: () => {}, setPlan: () => {}, thoughtTime: 1,
  });

  const sendMessage = async (textOverride) => {
    const text = String(textOverride ?? input).trim();
    if (!text || isThinking) return;
    if (textOverride === undefined) setInput('');

    setMessages(prev => [...prev, { role: 'user', content: text, id: uid('u') }]);
    setIsThinking(true);
    setIsRunning(true);

    try {
      const ctxText = stepsToContextText(contextStepsRef.current);
      const res = await postHarnessChat({
        message: ctxText ? `${ctxText}\n\n${text}` : text,
        model: '',
        activeWorkspace: 'Hyperflow',
        history: messages
          .filter(m => (m.role === 'user' || (m.role === 'assistant' && (!m.type || m.type === 'text'))) && (m.content || '').trim())
          .slice(-20)
          .map(m => ({ role: m.role, content: m.content })),
      });
      const ctype = res.headers.get('content-type') || '';
      if (ctype.includes('text/event-stream') && res.body) {
        await readSSEStream(res, (ev) => { if (!dedupeRef.current(ev)) applyAgentEvent(ev, api.current); });
      } else {
        const data = await res.json().catch(() => ({}));
        const reply = data.reply || data.response;
        if (reply) {
          setMessages(prev => [...prev, { role: 'assistant', type: 'text', content: String(reply), isStreaming: false }]);
        } else if (!data.success) {
          setMessages(prev => [...prev, { role: 'assistant', type: 'text', content: `Error: ${data.error || 'Request failed'}` }]);
        }
        if (data.hitl) setPendingHITL(data.hitl);
      }
    } catch {
      // Fallback to the legacy Node agent endpoint if harness is offline
      try {
        const res2 = await fetch('http://localhost:3000/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: messages
              .filter(m => m.role === 'user' || m.role === 'assistant')
              .map(m => ({ role: m.role, content: m.content || '' }))
              .slice(-20)
          })
        });
        const data2 = await res2.json();
        setMessages(prev => [...prev, { role: 'assistant', type: 'text', content: data2.response || 'Sorry, I could not process that.' }]);
      } catch {
        setMessages(prev => [...prev, {
          role: 'assistant', type: 'text',
          content: 'Could not connect to the agent server. Make sure super.py services are running (Harness :5050, backend :3000).'
        }]);
      }
    } finally {
      setIsThinking(false);
      setIsRunning(false);
      setMessages(p => p.map(m => (m.type === 'thought_block' || m.type === 'text') && m.isStreaming ? { ...m, isStreaming: false } : m));
    }
  };

  const truncateAndResend = (idx, newText) => {
    setMessages(prev => prev.slice(0, idx));
    // send with explicit text — use a microtask so state flush isn't required
    setTimeout(() => sendMessage(newText), 0);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const decide = async ({ decision, alwaysAllow = false, answer } = {}) => {
    setHitlBusy(true);
    const ok = await submitHitlDecision({
      actionId: pendingHITL?.actionId || pendingHITL?.id || 'action_1',
      decision: decision !== false,
      alwaysAllow,
      answer,
    });
    setHitlBusy(false);
    if (ok) {
      setMessages(p => [...p, {
        role: 'system', type: 'text',
        content: decision === false ? '[Rejected by user]' : (alwaysAllow ? '[Approved — always allow]' : '[Approved]'),
      }]);
      setPendingHITL(null);
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant', type: 'text',
      content: 'Chat cleared. How can I help you?'
    }]);
  };

  // ── Browser step handlers (same as mini chat) ──
  const browserSteps = messages.filter(m => m.type === 'browser_step').map(m => m.step || {});
  const lastFailed = [...browserSteps].reverse().find(s => s.ok === false || s.error) || null;

  // ── Commit chat steps → Action Space (finetuned deterministic actions) ──
  const [committedSteps, setCommittedSteps] = useState([]);
  const isCommittedStep = (s) => committedSteps.some(c => c === s || (s?.id && c?.id === s.id));
  const commitSteps = async (steps) => {
    const list = (steps || []).filter(s => s && !isCommittedStep(s));
    if (!list.length) return;
    setToolStatus(`Resolving ${list.length} step(s) for Action Space…`);
    const actions = [];
    for (let i = 0; i < list.length; i++) {
      try {
        actions.push(await browserStepToAction(list[i], i));
      } catch {
        actions.push({
          action: list[i].action || 'click', prompt: list[i].label || '',
          selector: list[i].selector || '', value: list[i].value || '',
          autoHeal: true, source: 'chat',
        });
      }
    }
    commitStepsToNode(null, list, actions);
    setCommittedSteps(p => [...p, ...list]);
    contextStepsRef.current = [...contextStepsRef.current, ...list].slice(-30);
    setMessages(p => [...p, {
      role: 'system', type: 'text',
      content: `[Committed ${actions.length} step(s) to Action Space — deterministic run, self-heals only on failure]`,
    }]);
    setToolStatus('');
  };
  const patchStep = (idx, patch) => {
    setMessages(p => p.map((m, i) => (i === idx && m.type === 'browser_step') ? { ...m, step: { ...m.step, ...patch } } : m));
  };
  const findStepIdx = (s) => messages.findIndex(m => m.type === 'browser_step' && (m.step?.id === s.id || m.step === s));
  const getSnap = async () => {
    const res = await browserSnapshot({ maxElements: 25 });
    const d = await res.json().catch(() => ({}));
    return d.snapshot || d.llm_context || {};
  };
  const stepResult = (title, kind, body) => setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind, title, body }]);

  const stepHandlers = {
    onSave: (idx, newStep) => patchStep(idx, newStep),
    onRun: async (s) => {
      setBusyStepId(s.id || 'run');
      try {
        const q = s.label || s.target || s.action || '';
        const res = await queryToSelector({ query: q, actionFilter: s.action || 'click' });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        if (d.success && d.selector) {
          if (mi !== -1) patchStep(mi, { selector: d.selector, eid: d.eid || s.eid, validated: true, ok: true, label: `Validated → ${d.eid || d.selector}` });
          stepResult('Step validated', 'info', `Selector: ${d.selector}\nStrategy: ${d.strategy || '-'} · Score: ${d.score ?? '-'}\nValidated: ${d.validated}`);
        } else stepResult('Step validation failed', 'error', d.error || 'Could not resolve target on live tab.');
      } catch (e) { stepResult('Run failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onHeal: async (s) => {
      setBusyStepId(s.id || 'heal');
      try {
        const snapshot = await getSnap();
        const res = await browserHealStep({ failedStep: s, error: s.error || '', fingerprint: s.fingerprint || {}, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), ok: true, healed: true, error: '', label: `Healed → ${newEid}`, reasoning: d.reasoning || '' });
        } else stepResult('Heal failed', 'error', d.reasoning || d.error || 'No replacement element found.');
      } catch (e) { stepResult('Heal failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onResolve: async (s) => {
      setBusyStepId(s.id || 'res');
      try {
        const snapshot = await getSnap();
        const q = s.label && s.label !== s.target ? `${s.label} (${s.target || ''})` : (s.target || '');
        const res = await browserResolveSelector({ query: q, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), action: d.action || s.action, ok: true, label: d.reasoning || s.label, confidence: d.confidence });
        } else stepResult('Resolve failed', d.need_more_context ? 'info' : 'error', d.reasoning || d.error || 'No matching element in the current snapshot.');
      } catch (e) { stepResult('Resolve failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onCommit: (s) => commitSteps([s]),
    isCommitted: isCommittedStep,
  };

  const busy = isThinking || isRunning;

  return (
    <div style={{
      width: '400px',
      background: 'var(--panel-bg, #ffffff)',
      borderLeft: '1px solid var(--border-color, #e2e8f0)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      color: 'var(--text-main, #0f172a)',
      fontFamily: "'Inter', sans-serif",
    }} className="slide-in">
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-color, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'var(--panel-bg, #ffffff)',
        flexShrink: 0,
      }}>
        <div style={{
          width: '32px', height: '32px', borderRadius: '50%',
          background: 'var(--text-main, #0f172a)', color: 'var(--bg-color, #ffffff)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '13px', fontWeight: 800,
        }}>
          H
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            Hyperflow Agent
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: online ? '#10b981' : '#cbd5e1' }} title={online ? 'Harness online' : 'Harness offline'} />
          </div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-muted, #64748b)' }}>Thinking + actions + browser tools</div>
        </div>
        <button onClick={clearChat} title="Clear chat" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)', padding: '4px', borderRadius: '6px', display: 'flex' }}>
          <RefreshCw size={14} />
        </button>
        <button onClick={onClose} title="Close" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted, #64748b)', padding: '4px', borderRadius: '6px', display: 'flex' }}>
          <X size={16} />
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column' }}>
        <ChatTimeline
          messages={messages}
          isDark={false}
          compact
          onEditUser={truncateAndResend}
          renderText={renderMd}
          stepHandlers={stepHandlers}
          busyStepId={busyStepId}
          emptyState={null}
        />

        {busy && !messages.some(m => m.isStreaming) && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--text-muted, #64748b)', fontSize: '11px', marginTop: '10px' }}>
            <Loader2 size={12} style={{ animation: 'ap-spin 1s linear infinite' }} />
            <span>{isRunning ? 'Running agent…' : 'Thinking…'}</span>
          </div>
        )}

        {pendingHITL && (
          <div style={{ marginTop: '10px' }}>
            <HitlCard hitl={pendingHITL} isDark={false} onDecide={decide} submitting={hitlBusy} />
          </div>
        )}

        {toolStatus && (
          <div style={{ fontSize: '10px', color: 'var(--text-muted, #94a3b8)', textAlign: 'center', padding: '4px 0' }}>{toolStatus}</div>
        )}
        <div ref={endRef} />
      </div>

      {/* Browser toolkit */}
      <BrowserToolkit
        isDark={false}
        disabled={busy}
        steps={browserSteps}
        lastFailedStep={lastFailed ? { ...lastFailed, step: lastFailed } : null}
        onPostCard={(card) => setMessages(p => [...p, card])}
        onStatus={setToolStatus}
        onCommitAll={(pending) => commitSteps(pending)}
        committedSteps={committedSteps}
      />

      {/* Input */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid var(--border-color, #e2e8f0)',
        background: 'var(--panel-bg, #ffffff)',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-end',
          background: 'var(--input-bg, #f8fafc)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '12px',
          padding: '8px 10px',
          transition: 'border-color 0.15s',
        }}
          onFocusWithin={e => e.currentTarget.style.borderColor = 'var(--text-main, #0f172a)'}
          onBlur={e => e.currentTarget.style.borderColor = 'var(--border-color, #e2e8f0)'}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask AI anything..."
            rows={1}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--text-main, #0f172a)', fontSize: '12.5px', resize: 'none', fontFamily: "'Inter', sans-serif",
              lineHeight: 1.5, maxHeight: '80px', overflowY: 'auto'
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={busy || !input.trim()}
            style={{
              width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
              background: input.trim() && !busy ? 'var(--text-main, #0f172a)' : 'var(--input-bg, #f8fafc)',
              border: input.trim() && !busy ? 'none' : '1px solid var(--border-color, #e2e8f0)',
              cursor: input.trim() && !busy ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s'
            }}
          >
            {busy ? <Loader2 size={14} color="var(--text-muted, #94a3b8)" style={{ animation: 'ap-spin 1s linear infinite' }} /> : <Send size={14} color={input.trim() && !busy ? 'var(--bg-color, #ffffff)' : 'var(--text-muted, #94a3b8)'} />}
          </button>
        </div>
        <div style={{ fontSize: '10.5px', color: 'var(--text-muted, #94a3b8)', marginTop: '6px', textAlign: 'center' }}>
          Enter to send · Shift+Enter for new line · Pencil edits messages
        </div>
      </div>

      <style>{`
        @keyframes ap-spin { 100% { transform: rotate(360deg); } }
        .slide-in { animation: ap-slide 0.2s ease-out; }
        @keyframes ap-slide { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </div>
  );
}
