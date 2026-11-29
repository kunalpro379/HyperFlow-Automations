import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ChatTimeline, HitlCard, BrowserToolkit,
  postHarnessChat, readSSEStream, submitHitlDecision,
  harnessStatus, STREAM_URL, applyAgentEvent, createEventDeduper, uid,
  browserStepToAction, commitStepsToNode, stepsToContextText,
  browserSnapshot, browserHealStep, browserResolveSelector, queryToSelector,
} from './chat';

const mdComponents = {
  p: ({ children }) => <p style={{ margin: '0.3em 0', lineHeight: 1.55 }}>{children}</p>,
  code: ({ children }) => (
    <code style={{
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      background: '#f4f4f5', padding: '1px 4px', borderRadius: '4px',
      fontSize: '10.5px', color: '#1d4ed8',
    }}>{children}</code>
  ),
};

const renderMd = (msg) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
    {typeof msg.content === 'string' ? msg.content : String(msg.content || '')}
  </ReactMarkdown>
);

const HarnessMiniChat = forwardRef(function HarnessMiniChat(
  { nodeId, goal, mode = 'live', running = false, contextActions = [] },
  ref
) {
  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pendingHITL, setPendingHITL] = useState(null);
  const [hitlBusy, setHitlBusy] = useState(false);
  const [online, setOnline] = useState(false);
  const [toolStatus, setToolStatus] = useState('');
  const [busyStepId, setBusyStepId] = useState(null);
  const scrollRef = useRef(null);
  const sseRef = useRef(null);
  const dedupeRef = useRef(createEventDeduper());

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, isThinking, running, pendingHITL, toolStatus]);

  // ── Health + global SSE event bus ──
  useEffect(() => {
    let alive = true;
    const check = async () => { if (alive) setOnline(await harnessStatus()); };
    check();
    const t = setInterval(check, 10000);
    try {
      const es = new EventSource(STREAM_URL);
      sseRef.current = es;
      es.onmessage = (e) => {
        try {
          const ev = JSON.parse(e.data);
          if (!dedupeRef.current(ev)) applyAgentEvent(ev, api.current);
        } catch {}
      };
    } catch {}
    return () => { alive = false; clearInterval(t); sseRef.current?.close(); };
  }, []);

  const api = useRef({
    setMessages,
    setIsThinking,
    setIsRunning,
    setPendingHITL,
    setSandbox: () => {},
    setPlan: () => {},
    thoughtTime: 1,
    pushAssistant: (t) => setMessages(p => {
      const last = p[p.length - 1];
      if (last?.role === 'assistant' && last.type === 'text' && last.isStreaming) {
        return [...p.slice(0, -1), { ...last, content: (last.content || '') + t }];
      }
      return [...p, { role: 'assistant', type: 'text', content: t, isStreaming: true }];
    }),
    pushSystem: (t) => setMessages(p => [...p, { role: 'system', type: 'text', content: t }]),
    pushUser: (t) => setMessages(p => [...p, { role: 'user', content: t, id: uid('u') }]),
  });

  const sendHarnessChat = async (text) => {
    const msg = String(text || '').trim();
    if (!msg || isThinking) return;
    setMessages(p => [...p, { role: 'user', content: msg, id: uid('u') }]);
    setIsThinking(true);
    setIsRunning(true);
    try {
      // Feed committed/recorded browser actions back as agent context (memory)
      const ctxActions = (contextActions || []).map(a => ({
        action: a.action, target: a.selector || a.eid || '', value: a.value, label: a.prompt,
      }));
      const ctxText = stepsToContextText([...contextStepsRef.current, ...ctxActions]);
      const res = await postHarnessChat({
        message: ctxText ? `${ctxText}\n\n${msg}` : msg,
        model: '',
        activeWorkspace: 'Hyperflow',
        browserAgent: { nodeId, goal },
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
        if (reply) api.current.pushAssistant(String(reply));
        if (data.hitl) setPendingHITL(data.hitl);
        if (data.command?.output) {
          setMessages(p => [...p, { role: 'assistant', type: 'command', command: data.command.cmd || 'cmd', cwd: data.command.cwd || '', output: data.command.output, status: 'Done' }]);
        }
      }
    } catch {
      api.current.pushAssistant('Harness service (:5050) offline.');
    } finally {
      setIsThinking(false);
      setIsRunning(false);
      setMessages(p => p.map(m => (m.type === 'thought_block' && m.isStreaming) || (m.type === 'text' && m.isStreaming) ? { ...m, isStreaming: false } : m));
    }
  };

  const truncateAndResend = (idx, newText) => {
    const kept = messages.slice(0, idx);
    setMessages(kept);
    sendHarnessChat(newText);
  };

  const reset = () => {
    setMessages([]);
    setIsThinking(false);
    setIsRunning(false);
    setPendingHITL(null);
  };

  useImperativeHandle(ref, () => ({
    send: sendHarnessChat,
    pushAssistant: (t) => api.current.pushAssistant(t),
    pushSystem: (t) => api.current.pushSystem(t),
    pushUser: (t) => api.current.pushUser(t),
    reset,
  }), [isThinking, isRunning, messages, nodeId, goal]);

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
        role: 'system', type: 'text', content: decision === false ? '[Rejected by user]' : (alwaysAllow ? '[Approved — always allow]' : '[Approved]'),
      }]);
      setPendingHITL(null);
    } else {
      setMessages(p => [...p, { role: 'system', type: 'text', content: '[Approval delivery failed — harness offline?]' }]);
    }
  };

  // ── Browser step handlers ──
  const browserSteps = messages
    .filter(m => m.type === 'browser_step')
    .map(m => m.step || {});
  const lastFailed = [...browserSteps].reverse().find(s => s.ok === false || s.error) || null;

  // ── Commit chat steps → Action Space (finetuned deterministic actions) ──
  const [committedSteps, setCommittedSteps] = useState([]);
  const contextStepsRef = useRef([]);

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
    commitStepsToNode(nodeId, list, actions);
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

  const getSnap = async () => {
    const res = await browserSnapshot({ maxElements: 25 });
    const d = await res.json().catch(() => ({}));
    return d.snapshot || d.llm_context || {};
  };

  const stepHandlers = {
    onSave: (idx, newStep) => patchStep(idx, newStep),
    onRun: async (s) => {
      const id = s.id || `run_${Date.now()}`;
      setBusyStepId(id);
      try {
        const q = s.label || s.target || s.action || '';
        const res = await queryToSelector({ query: q, actionFilter: s.action || 'click' });
        const d = await res.json().catch(() => ({}));
        const mi = messages.findIndex(m => m.type === 'browser_step' && (m.step?.id === s.id || m.step === s));
        if (d.success && d.selector) {
          if (mi !== -1) patchStep(mi, { selector: d.selector, eid: d.eid || s.eid, validated: true, ok: true, label: `Validated → ${d.eid || d.selector}` });
          setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'info', title: 'Step validated', body: `Selector: ${d.selector}\nStrategy: ${d.strategy || '-'} · Score: ${d.score ?? '-'}\nValidated: ${d.validated}` }]);
        } else {
          setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'error', title: 'Step validation failed', body: d.error || 'Could not resolve target on live tab.' }]);
        }
      } catch (e) {
        setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'error', title: 'Run failed', body: String(e?.message || e) }]);
      } finally { setBusyStepId(null); }
    },
    onHeal: async (s) => {
      const id = s.id || `heal_${Date.now()}`;
      setBusyStepId(id);
      try {
        const snapshot = await getSnap();
        const res = await browserHealStep({ failedStep: s, error: s.error || '', fingerprint: s.fingerprint || {}, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = messages.findIndex(m => m.type === 'browser_step' && (m.step?.id === s.id || m.step === s));
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), ok: true, healed: true, error: '', label: `Healed → ${newEid}`, reasoning: d.reasoning || '' });
        } else {
          setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'error', title: 'Heal failed', body: d.reasoning || d.error || 'No replacement element found.' }]);
        }
      } catch (e) {
        setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'error', title: 'Heal failed', body: String(e?.message || e) }]);
      } finally { setBusyStepId(null); }
    },
    onResolve: async (s) => {
      const id = s.id || `res_${Date.now()}`;
      setBusyStepId(id);
      try {
        const snapshot = await getSnap();
        const q = s.label && s.label !== s.target ? `${s.label} (${s.target || ''})` : (s.target || '');
        const res = await browserResolveSelector({ query: q, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = messages.findIndex(m => m.type === 'browser_step' && (m.step?.id === s.id || m.step === s));
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), action: d.action || s.action, ok: true, label: d.reasoning || s.label, confidence: d.confidence });
        } else {
          setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: d.need_more_context ? 'info' : 'error', title: 'Resolve failed', body: d.reasoning || d.error || 'No matching element in the current snapshot.' }]);
        }
      } catch (e) {
        setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind: 'error', title: 'Resolve failed', body: String(e?.message || e) }]);
      } finally { setBusyStepId(null); }
    },
    onCommit: (s) => commitSteps([s]),
    isCommitted: isCommittedStep,
  };

  const busy = running || isThinking || isRunning;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: '#fafafa', fontFamily: 'inherit' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px',
        borderBottom: '1px solid #e4e4e7', fontSize: '9.5px', fontWeight: 700,
        letterSpacing: '0.08em', color: '#71717a', background: '#ffffff', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 6, height: 6, background: online ? '#09090b' : '#d4d4d8' }} />
          <span>AGENT CONSOLE ({mode === 'finetune' ? 'FINETUNE · PY OPTIMIZER' : 'LIVE · REF TREE'})</span>
        </div>
        <span style={{ color: '#a1a1aa' }}>{online ? 'ONLINE' : 'ENGINE'}</span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '12px', minHeight: 0 }}>
        <ChatTimeline
          messages={messages}
          isDark={false}
          compact
          onEditUser={truncateAndResend}
          renderText={renderMd}
          stepHandlers={stepHandlers}
          busyStepId={busyStepId}
          emptyState={
            !busy && (
              <div style={{ color: '#a1a1aa', fontSize: '11px', textAlign: 'center', paddingTop: '28px', lineHeight: 1.65 }}>
                Use the BROWSER bar below — Pick, Record, Resolve, Explore.<br />
                {mode === 'finetune'
                  ? 'AI analyzes the E1..En reference tree; Python optimizes & caches selectors in the background.'
                  : 'LLM inspects the live E1..En reference tree directly. Edit any step before committing.'}
              </div>
            )
          }
        />

        {busy && !messages.some(m => m.isStreaming) && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#52525b', fontSize: '10.5px', paddingLeft: 30, marginTop: '9px' }}>
            <span style={{ display: 'inline-block', width: 6, height: 6, background: '#09090b' }} />
            <span>{isRunning ? 'Running browser agent...' : 'Thinking...'}</span>
          </div>
        )}

        {pendingHITL && (
          <div style={{ marginTop: '8px' }}>
            <HitlCard hitl={pendingHITL} isDark={false} onDecide={decide} submitting={hitlBusy} />
          </div>
        )}

        {toolStatus && (
          <div style={{ fontSize: '9.5px', color: '#a1a1aa', textAlign: 'center', padding: '4px 0' }}>{toolStatus}</div>
        )}
      </div>

      {/* Browser toolkit */}
      <BrowserToolkit
        isDark={false}
        nodeId={nodeId}
        disabled={busy}
        steps={browserSteps}
        lastFailedStep={lastFailed ? { ...lastFailed, step: lastFailed } : null}
        onPostCard={(card) => setMessages(p => [...p, card])}
        onStatus={setToolStatus}
        onCommitAll={(pending) => commitSteps(pending)}
        committedSteps={committedSteps}
      />

      {/* Bottom hint — goal input lives in the BROWSER toolkit (Explore) */}
      <div style={{
        borderTop: '1px solid #e4e4e7', padding: '5px 12px', background: '#ffffff',
        display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#a1a1aa', flexShrink: 0,
      }}>
        <span>{mode === 'finetune' ? 'Finetune: Python selector optimization + caching' : 'Live: LLM inspects live reference tree'}</span>
        <span>→ Actions commits steps · Pencil edits messages</span>
      </div>
    </div>
  );
});

export default HarnessMiniChat;
