import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, X, Loader2, Bot, User, RefreshCw, Copy, Check } from 'lucide-react';

const GEMINI_ICON = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M12 2C12 2 6.5 7 6.5 12C6.5 17 12 22 12 22C12 22 17.5 17 17.5 12C17.5 7 12 2 12 2Z" fill="currentColor"/>
    <path d="M2 12C2 12 7 6.5 12 6.5C17 6.5 22 12 22 12C22 12 17 17.5 12 17.5C7 17.5 2 12 2 12Z" fill="currentColor" opacity="0.7"/>
  </svg>
);

export default function AgentPanel({ onClose }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hey! I am your AI agent. I can help you build workflows, explain nodes, write scripts, and automate your tasks. What would you like to do today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:3000/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response || 'Sorry, I could not process that.' }]);
    } catch {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Could not connect to the agent server. Make sure the backend is running on port 3000.' 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyMsg = (content, idx) => {
    navigator.clipboard.writeText(content);
    setCopied(idx);
    setTimeout(() => setCopied(null), 1500);
  };

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: 'Chat cleared. How can I help you?'
    }]);
  };

  return (
    <div style={{
      width: '340px',
      background: 'var(--panel-bg)',
      borderLeft: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      color: 'var(--text-main)',
      fontFamily: "'Inter', sans-serif",
    }} className="slide-in">
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'var(--panel-bg)'
      }}>
        <div style={{
          width: '32px', height: '32px', borderRadius: '50%',
          background: 'var(--text-main)', color: 'var(--bg-color)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <GEMINI_ICON />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.2px' }}>AI Agent</div>
          <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Powered by Gemini</div>
        </div>
        <button onClick={clearChat} title="Clear chat" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px', borderRadius: '6px', display: 'flex' }}>
          <RefreshCw size={14} />
        </button>
        <button onClick={onClose} title="Close" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px', borderRadius: '6px', display: 'flex' }}>
          <X size={16} />
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row' }}>
            {/* Avatar */}
            <div style={{
              width: '26px', height: '26px', borderRadius: '50%', flexShrink: 0,
              background: msg.role === 'user' ? 'var(--input-bg)' : 'var(--text-main)',
              border: msg.role === 'user' ? '1px solid var(--border-color)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {msg.role === 'user' 
                ? <User size={13} color="var(--text-main)" /> 
                : <Bot size={13} color="var(--bg-color)" />}
            </div>
            
            {/* Bubble */}
            <div style={{ maxWidth: '80%', position: 'relative' }}>
              <div style={{
                padding: '9px 12px',
                borderRadius: msg.role === 'user' ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                background: msg.role === 'user' ? 'var(--input-bg)' : 'var(--node-bg)',
                border: '1px solid var(--border-color)',
                fontSize: '12.5px',
                color: 'var(--text-main)',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}>
                {msg.content}
              </div>
              <button onClick={() => copyMsg(msg.content, i)} style={{
                position: 'absolute', top: '6px', right: msg.role === 'user' ? 'auto' : '6px', left: msg.role === 'user' ? '6px' : 'auto',
                background: 'transparent', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', opacity: 0, transition: 'opacity 0.15s',
                padding: '2px', display: 'flex', borderRadius: '4px'
              }}
                className="msg-copy"
                onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.color = 'var(--text-main)'; }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '0'; }}
              >
                {copied === i ? <Check size={11} color="var(--text-main)" /> : <Copy size={11} />}
              </button>
            </div>
          </div>
        ))}
        
        {loading && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <div style={{
              width: '26px', height: '26px', borderRadius: '50%',
              background: 'var(--text-main)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Bot size={13} color="var(--bg-color)" />
            </div>
            <div style={{
              padding: '10px 14px', borderRadius: '4px 12px 12px 12px',
              background: 'var(--node-bg)', border: '1px solid var(--border-color)',
              display: 'flex', gap: '4px', alignItems: 'center'
            }}>
              {[0,1,2].map(d => (
                <div key={d} style={{
                  width: '6px', height: '6px', borderRadius: '50%',
                  background: 'var(--text-muted)',
                  animation: `bounce 1.2s ease-in-out ${d * 0.2}s infinite`
                }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid var(--border-color)',
        background: 'var(--panel-bg)'
      }}>
        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-end',
          background: 'var(--input-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '8px 10px',
          transition: 'border-color 0.15s',
        }}
          onFocusWithin={e => e.currentTarget.style.borderColor = 'var(--text-main)'}
          onBlur={e => e.currentTarget.style.borderColor = 'var(--border-color)'}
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
              color: 'var(--text-main)', fontSize: '12.5px', resize: 'none', fontFamily: "'Inter', sans-serif",
              lineHeight: 1.5, maxHeight: '80px', overflowY: 'auto'
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{
              width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
              background: input.trim() && !loading ? 'var(--text-main)' : 'var(--input-bg)',
              border: input.trim() && !loading ? 'none' : '1px solid var(--border-color)',
              cursor: input.trim() && !loading ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s'
            }}
          >
            {loading ? <Loader2 size={14} color="var(--text-muted)" style={{ animation: 'pspin 1s linear infinite' }} /> : <Send size={14} color={input.trim() && !loading ? 'var(--bg-color)' : 'var(--text-muted)'} />}
          </button>
        </div>
        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center' }}>
          Enter to send · Shift+Enter for new line
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.7); opacity: 0.5; }
          40% { transform: scale(1); opacity: 1; }
        }
        @keyframes pspin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

