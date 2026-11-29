import React, { useState } from 'react';
import { Brain, ChevronDown, ChevronUp, Copy, Check, Loader2 } from 'lucide-react';

/** Collapsible "Thinking" block — harness-style reasoning display. */
export default function ThinkingBlock({ text = '', duration, streaming = false, isDark = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const clean = String(text || '').trim();

  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(clean).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const accent = isDark ? '#38bdf8' : '#0284c7';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      <div
        onClick={() => setCollapsed(c => !c)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '4px 6px', borderRadius: '6px', cursor: 'pointer', userSelect: 'none',
          background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: accent, fontWeight: 500 }}>
          <Brain size={14} style={{ animation: streaming ? 'hf-pulse 1.2s infinite' : 'none' }} />
          <span>Thinking{duration ? ` (${duration}s)` : ''}</span>
          {streaming && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: accent }}>
              <Loader2 size={10} className="hf-spin" />
              <span>Thinking...</span>
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isDark ? '#71717a' : '#9ca3af' }}>
          {clean && (
            <button onClick={copy} title="Copy thinking" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '2px', display: 'flex' }}>
              {copied ? <Check size={12} color={accent} /> : <Copy size={12} />}
            </button>
          )}
          {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </div>
      </div>
      {!collapsed && clean && (
        <div style={{
          padding: '8px 12px', borderRadius: '8px',
          background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
          borderLeft: `2.5px solid ${accent}`,
          fontSize: '12px', color: isDark ? '#cbd5e1' : '#475569',
          lineHeight: 1.55, wordBreak: 'break-word', whiteSpace: 'pre-wrap',
        }}>
          {clean}
          {streaming && <span style={{ display: 'inline-block', width: '5px', height: '11px', background: accent, marginLeft: '3px', verticalAlign: 'middle', animation: 'hf-pulse 0.8s infinite' }} />}
        </div>
      )}
      <style>{`@keyframes hf-pulse { 0%,100% {opacity:1} 50% {opacity:.4} } .hf-spin { animation: hf-rot 1s linear infinite; } @keyframes hf-rot { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
