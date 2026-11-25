import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Sparkles, 
  X, 
  Trash2, 
  Copy, 
  Check, 
  Zap, 
  Brain, 
  Terminal, 
  ChevronDown, 
  ArrowDownCircle,
  Clock,
  Layers,
  Cpu
} from 'lucide-react';

export default function LLMResponseSidebar({ isOpen, onClose, messages = [], onClear, theme = 'dark' }) {
  const [copiedId, setCopiedId] = useState(null);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'thinking' | 'response'
  const endRef = useRef(null);

  // Auto-scroll to bottom as new LLM messages arrive
  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredMessages = messages.filter(m => {
    if (filterType === 'all') return true;
    return m.type === filterType;
  });

  return (
    <aside
      style={{
        position: 'fixed',
        top: '36px',
        right: 0,
        bottom: 0,
        width: '420px',
        maxWidth: '92vw',
        background: 'var(--panel-bg, #ffffff)',
        borderLeft: '1px solid var(--border-color, #e5e5e5)',
        boxShadow: '-8px 0 28px rgba(0,0,0,0.12)',
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, -apple-system, sans-serif'
      }}
    >
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <div
        style={{
          height: '56px',
          padding: '0 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border-color, #262626)',
          background: 'var(--input-bg, #111111)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          {/* ChatGPT / OpenAI Style Icon */}
          <div
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '0px',
              background: '#10a37f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}
          >
            <Bot size={15} />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-main, #ffffff)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '6px' }}>
              LLM Responses & Thoughts
              <span
                style={{
                  fontSize: '9.5px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  background: 'rgba(16, 163, 127, 0.15)',
                  color: '#10a37f',
                  border: '1px solid rgba(16, 163, 127, 0.3)',
                  textTransform: 'uppercase'
                }}
              >
                Live Feed
              </span>
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted, #888888)' }}>
              Dedicated stream of LLM thinking & raw model completions
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {messages.length > 0 && onClear && (
            <button
              onClick={onClear}
              title="Clear all LLM responses"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted, #888888)',
                cursor: 'pointer',
                padding: '5px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '0px',
                transition: 'color 0.15s'
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted, #888888)'}
            >
              <Trash2 size={13} />
            </button>
          )}

          <button
            onClick={onClose}
            title="Close LLM Stream Sidebar"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted, #888888)',
              cursor: 'pointer',
              padding: '5px',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '0px'
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main, #ffffff)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted, #888888)'}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── Filter Tabs Bar ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 16px',
          borderBottom: '1px solid var(--border-color, #262626)',
          background: 'var(--panel-bg, #0a0a0a)',
          fontSize: '11px'
        }}
      >
        <span style={{ fontSize: '10.5px', color: 'var(--text-muted, #71717a)', fontWeight: 600 }}>Filter:</span>
        {[
          { id: 'all', label: `All (${messages.length})` },
          { id: 'response', label: `Completions (${messages.filter(m => m.type === 'response').length})` },
          { id: 'thinking', label: `Thinking (${messages.filter(m => m.type === 'thinking').length})` }
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilterType(f.id)}
            style={{
              background: filterType === f.id ? 'rgba(16, 163, 127, 0.1)' : 'transparent',
              border: `1px solid ${filterType === f.id ? 'rgba(16, 163, 127, 0.3)' : 'transparent'}`,
              color: filterType === f.id ? '#10a37f' : 'var(--text-muted, #71717a)',
              padding: '3px 10px',
              borderRadius: '20px',
              cursor: 'pointer',
              fontSize: '10.5px',
              fontWeight: 500,
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              if (filterType !== f.id) {
                e.currentTarget.style.background = 'rgba(0,0,0,0.04)';
                e.currentTarget.style.color = 'var(--text-main, #18181b)';
              }
            }}
            onMouseLeave={e => {
              if (filterType !== f.id) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted, #71717a)';
              }
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ── Scrollable Messages Container ───────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        {filteredMessages.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              color: 'var(--text-muted, #71717a)',
              padding: '40px 20px',
              gap: '10px'
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '0px',
                border: '1px solid var(--border-color, #262626)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10a37f',
                background: 'rgba(16, 163, 127, 0.06)'
              }}
            >
              <Brain size={22} />
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #ffffff)' }}>
              No LLM Messages Yet
            </div>
            <p style={{ fontSize: '11px', margin: 0, maxWidth: '260px', lineHeight: '1.4' }}>
              Run an LLM workflow, Prompt Chain, or AI Agent. Every internal thought, reasoning step, and final response will be appended here automatically.
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, index) => {
            const isThinking = msg.type === 'thinking';
            const isCopied = copiedId === msg.id;

            return (
              <div
                key={msg.id || index}
                style={{
                  border: `1px solid ${isThinking ? 'rgba(234, 179, 8, 0.25)' : 'rgba(16, 163, 127, 0.25)'}`,
                  background: isThinking ? 'rgba(234, 179, 8, 0.03)' : 'var(--input-bg, #111111)',
                  padding: '12px 14px',
                  borderRadius: '0px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  animation: 'fadeIn 0.2s ease-out'
                }}
              >
                {/* Message Meta Top Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div
                      style={{
                        padding: '2px 6px',
                        fontSize: '9px',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        borderRadius: '0px',
                        background: isThinking ? 'rgba(234, 179, 8, 0.15)' : 'rgba(16, 163, 127, 0.15)',
                        color: isThinking ? '#eab308' : '#10a37f',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      {isThinking ? <Brain size={10} /> : <Sparkles size={10} />}
                      {isThinking ? 'Thinking / Planning' : 'Response'}
                    </div>

                    {msg.nodeLabel && (
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main, #ffffff)' }}>
                        {msg.nodeLabel}
                      </span>
                    )}

                    {msg.model && (
                      <span
                        style={{
                          fontSize: '9.5px',
                          color: 'var(--text-muted, #71717a)',
                          fontFamily: 'monospace'
                        }}
                      >
                        [{msg.model}]
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {msg.timestamp && (
                      <span style={{ fontSize: '9px', color: 'var(--text-muted, #71717a)' }}>
                        {msg.timestamp}
                      </span>
                    )}

                    <button
                      onClick={() => handleCopy(msg.id, msg.response || msg.content || '')}
                      title="Copy response text"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: isCopied ? '#10a37f' : 'var(--text-muted, #71717a)',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      {isCopied ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </div>
                </div>

                {/* Prompt context snippet if available */}
                {msg.prompt && (
                  <div
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--text-muted, #888888)',
                      background: 'rgba(0,0,0,0.3)',
                      padding: '4px 8px',
                      borderLeft: '2px solid #52525b',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                    title={msg.prompt}
                  >
                    <span style={{ fontWeight: 600, color: 'var(--text-main, #ffffff)' }}>Prompt: </span>
                    {msg.prompt}
                  </div>
                )}

                {/* Main LLM Content / Thinking output */}
                <div
                  style={{
                    fontSize: '12px',
                    lineHeight: '1.55',
                    color: isThinking ? '#fef08a' : 'var(--text-main, #e4e4e7)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontFamily: isThinking ? 'Consolas, monospace' : 'Inter, sans-serif'
                  }}
                >
                  {msg.response || msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* ── Footer Status ───────────────────────────────────────────────────── */}
      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-color, #262626)',
          background: 'var(--input-bg, #111111)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '10.5px',
          color: 'var(--text-muted, #888888)',
          flexShrink: 0
        }}
      >
        <span>
          Auto-append active · {filteredMessages.length} message(s)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10a37f' }} />
          <span style={{ color: '#10a37f', fontWeight: 600 }}>Streaming Online</span>
        </div>
      </div>
    </aside>
  );
}
