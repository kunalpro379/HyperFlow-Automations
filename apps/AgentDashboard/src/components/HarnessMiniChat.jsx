import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';

const CHAT_URL = 'http://localhost:5050/harness/chat';
const CHAT_FALLBACK = 'http://localhost:5050/api/harness/chat';
const STREAM_URL = 'http://localhost:5050/harness/stream';
const APPROVAL_URL = 'http://localhost:5050/harness/approval';

async function postChat(payload) {
  try {
    return await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    return fetch(CHAT_FALLBACK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
  }
}

function applyStreamEvent(ev, setters) {
  const type = ev?.type || ev?.event || '';
  const payload = ev?.data || ev?.payload || ev || {};
  if (type === 'hitl_request' || type === 'hitl') {
    setters.setPendingHITL(payload);
    return;
  }
  const text = payload.text || payload.content || payload.delta || payload.reply || '';
  if (!text) return;
  if (type === 'text_delta' || type === 'delta' || type === 'token') {
    setters.appendAssistant(text);
  } else if (type === 'message' || type === 'assistant_message' || type === 'reply') {
    setters.pushAssistant(String(text));
  }
}

const HarnessMiniChat = forwardRef(function HarnessMiniChat(
  { nodeId, goal, mode = 'live', running = false, onRunGoal },
  ref
) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(goal || '');
  const [isThinking, setIsThinking] = useState(false);
  const [pendingHITL, setPendingHITL] = useState(null);
  const [online, setOnline] = useState(false);
  const scrollRef = useRef(null);
  const sseRef = useRef(null);

  useEffect(() => {
    if (goal && !input) setInput(goal);
  }, [goal]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, isThinking, running, pendingHITL]);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const r = await fetch('http://localhost:5050/harness/status');
        if (alive) setOnline(r.ok);
      } catch { if (alive) setOnline(false); }
    };
    check();
    const t = setInterval(check, 10000);
    try {
      const es = new EventSource(STREAM_URL);
      sseRef.current = es;
      es.onmessage = (e) => {
        try { applyStreamEvent(JSON.parse(e.data), api.current); } catch {}
      };
    } catch {}
    return () => { alive = false; clearInterval(t); sseRef.current?.close(); };
  }, []);

  const api = useRef({
    appendAssistant: (t) => setMessages(p => {
      const last = p[p.length - 1];
      if (last?.role === 'assistant' && last.streaming) {
        return [...p.slice(0, -1), { ...last, content: (last.content || '') + t }];
      }
      return [...p, { role: 'assistant', content: t, streaming: true }];
    }),
    pushAssistant: (t) => setMessages(p => {
      const last = p[p.length - 1];
      if (last?.role === 'assistant' && last.streaming) {
        return [...p.slice(0, -1), { ...last, content: t, streaming: false }];
      }
      return [...p, { role: 'assistant', content: t }];
    }),
    pushUser: (t) => setMessages(p => [...p, { role: 'user', content: t }]),
    pushSystem: (t) => setMessages(p => [...p, { role: 'system', content: t }]),
    setPendingHITL,
  });

  const sendHarnessChat = async (text) => {
    const msg = String(text || '').trim();
    if (!msg || isThinking) return;
    setMessages(p => [...p, { role: 'user', content: msg }]);
    setIsThinking(true);
    try {
      const res = await postChat({
        message: msg,
        model: '',
        activeWorkspace: 'Hyperflow',
        browserAgent: { nodeId, goal },
        history: messages.slice(-20)
      });
      const ctype = res.headers.get('content-type') || '';
      if (ctype.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith('data:')) continue;
            const js = t.slice(5).trim();
            if (!js || js === '[DONE]') continue;
            try { applyStreamEvent(JSON.parse(js), api.current); } catch {}
          }
        }
      } else {
        const data = await res.json().catch(() => ({}));
        const reply = data.reply || data.response;
        if (reply) api.current.pushAssistant(String(reply));
        if (data.hitl) setPendingHITL(data.hitl);
        if (data.command?.output) {
          api.current.pushAssistant(`\`\`\`\n${data.command.output}\n\`\`\``);
        }
      }
    } catch {
      api.current.pushAssistant('Harness service (:5050) offline.');
    } finally {
      setIsThinking(false);
      setMessages(p => p.map(m => m.streaming ? { ...m, streaming: false } : m));
    }
  };

  const handleSubmit = async () => {
    const msg = String(input || '').trim();
    if (!msg || running || isThinking) return;
    setInput('');
    if (onRunGoal) {
      api.current.pushUser(msg);
      const outcome = await onRunGoal(msg);
      if (outcome?.summary) {
        api.current.pushAssistant(outcome.summary);
      } else if (outcome?.error) {
        api.current.pushAssistant(`Error: ${outcome.error}`);
      }
      return;
    }
    await sendHarnessChat(msg);
  };

  const reset = () => {
    setMessages([]);
    setInput('');
    setIsThinking(false);
    setPendingHITL(null);
  };

  useImperativeHandle(ref, () => ({
    send: sendHarnessChat,
    pushAssistant: (t) => api.current.pushAssistant(t),
    pushSystem: (t) => api.current.pushSystem(t),
    pushUser: (t) => api.current.pushUser(t),
    reset
  }), [isThinking, messages, nodeId, goal]);

  const decide = async (approved, always = false) => {
    try {
      await fetch(APPROVAL_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionId: pendingHITL?.actionId || pendingHITL?.id || 'action_1',
          decision: approved,
          alwaysAllow: always
        })
      });
    } catch {}
    setMessages(p => [...p, {
      role: 'system',
      content: approved
        ? (always ? '[Approved — always allow]' : '[Approved]')
        : '[Rejected by user]'
    }]);
    setPendingHITL(null);
  };

  const bubble = (m, i) => {
    if (m.role === 'user') {
      return (
        <div key={i} style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{
            maxWidth: '88%', padding: '8px 12px', fontSize: '11.5px', lineHeight: 1.55,
            background: '#09090b', color: '#ffffff', borderRadius: 0,
            whiteSpace: 'pre-wrap', wordBreak: 'break-word'
          }}>{m.content}</div>
        </div>
      );
    }
    if (m.role === 'system') {
      return (
        <div key={i} style={{
          fontSize: '10px', color: '#71717a', textAlign: 'center', fontFamily: 'monospace',
          padding: '2px 0'
        }}>{m.content}</div>
      );
    }
    return (
      <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
        <div style={{
          width: 22, height: 22, flexShrink: 0, background: '#09090b', borderRadius: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '1px'
        }}>
          <span style={{ color: '#ffffff', fontSize: '10px', fontWeight: 800 }}>H</span>
        </div>
        <div style={{
          maxWidth: '88%', padding: '8px 12px', fontSize: '11.5px', lineHeight: 1.55,
          background: '#ffffff', color: '#09090b', borderRadius: 0,
          border: '1px solid #e4e4e7', whiteSpace: 'pre-wrap', wordBreak: 'break-word'
        }}>{m.content}{m.streaming && <span style={{ opacity: .5 }}>|</span>}</div>
      </div>
    );
  };

  const busy = running || isThinking;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: '#fafafa', borderRadius: 0 }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 12px',
        borderBottom: '1px solid #e4e4e7', fontSize: '9.5px', fontWeight: 700,
        letterSpacing: '0.08em', color: '#71717a', background: '#ffffff'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 6, height: 6, borderRadius: 0, background: online ? '#09090b' : '#d4d4d8' }} />
          <span>AGENT CONSOLE ({mode === 'finetune' ? 'FINETUNE · PY OPTIMIZER' : 'LIVE · REF TREE'})</span>
        </div>
        <span style={{ color: '#a1a1aa' }}>{online ? 'ONLINE' : 'ENGINE'}</span>
      </div>
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px', minHeight: 0 }}>
        {messages.length === 0 && !busy && (
          <div style={{ color: '#a1a1aa', fontSize: '11px', textAlign: 'center', paddingTop: '28px', lineHeight: 1.65 }}>
            Describe the browser goal below.<br />
            {mode === 'finetune'
              ? 'AI analyzes the E1..En reference tree; Python optimizes & caches selectors in the background.'
              : 'LLM inspects the live E1..En reference tree directly.'}
          </div>
        )}
        {messages.map(bubble)}
        {busy && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#52525b', fontSize: '10.5px', paddingLeft: 30 }}>
            <span style={{ display: 'inline-block', width: 6, height: 6, background: '#09090b' }} />
            <span>{running ? 'Running browser agent...' : 'Thinking...'}</span>
          </div>
        )}
        {pendingHITL && (
          <div style={{
            border: '1px solid #09090b', padding: '10px 12px', borderRadius: 0,
            background: '#ffffff', marginTop: '4px'
          }}>
            <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', color: '#09090b', marginBottom: '5px' }}>
              APPROVAL REQUIRED
            </div>
            <div style={{ fontSize: '11px', color: '#3f3f46', lineHeight: 1.5, marginBottom: '8px', whiteSpace: 'pre-wrap' }}>
              {pendingHITL.description || pendingHITL.action || 'Agent requests permission to proceed.'}
            </div>
            {pendingHITL.diff && (
              <pre style={{ fontSize: '9.5px', background: '#fafafa', border: '1px solid #e4e4e7', borderRadius: 0, padding: '6px', overflowX: 'auto', maxHeight: '90px' }}>{pendingHITL.diff}</pre>
            )}
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              <button onClick={() => decide(true)} style={{ flex: 1, padding: '6px 0', fontSize: '10.5px', fontWeight: 600, background: '#09090b', color: '#ffffff', border: '1px solid #09090b', borderRadius: 0, cursor: 'pointer' }}>Approve</button>
              <button onClick={() => decide(true, true)} style={{ flex: 1, padding: '6px 0', fontSize: '10.5px', fontWeight: 600, background: '#ffffff', color: '#09090b', border: '1px solid #09090b', borderRadius: 0, cursor: 'pointer' }}>Always</button>
              <button onClick={() => decide(false)} style={{ flex: 1, padding: '6px 0', fontSize: '10.5px', fontWeight: 600, background: '#ffffff', color: '#52525b', border: '1px solid #d4d4d8', borderRadius: 0, cursor: 'pointer' }}>Deny</button>
            </div>
          </div>
        )}
      </div>
      <div style={{ borderTop: '1px solid #e4e4e7', padding: '10px 12px', background: '#ffffff', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'stretch' }}>
          <textarea
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder='Write prompt or goal... (Enter to run, Shift+Enter newline)'
            style={{
              flex: 1, fontSize: '12px', fontFamily: 'inherit', resize: 'none', borderRadius: 0,
              border: '1px solid #d4d4d8', padding: '8px 10px', outline: 'none',
              color: '#09090b', background: '#ffffff', lineHeight: 1.45
            }}
            onFocus={e => { e.target.style.borderColor = '#09090b'; }}
            onBlur={e => { e.target.style.borderColor = '#d4d4d8'; }}
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!input.trim() || busy}
            style={{
              padding: '0 16px', fontSize: '11.5px', fontWeight: 600, borderRadius: 0,
              border: '1px solid #09090b', background: '#09090b', color: '#ffffff', cursor: busy ? 'wait' : 'pointer',
              opacity: (!input.trim() || busy) ? 0.45 : 1, whiteSpace: 'nowrap'
            }}
          >{busy ? 'Running' : 'Run'}</button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#a1a1aa' }}>
          <span>Enter runs goal · {mode === 'finetune' ? 'Finetune: Python selector optimization + caching' : 'Live: LLM inspects live reference tree'}</span>
        </div>
      </div>
    </div>
  );
});

export default HarnessMiniChat;
