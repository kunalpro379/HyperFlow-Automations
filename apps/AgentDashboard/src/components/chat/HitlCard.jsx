import React, { useState } from 'react';
import {
  ShieldAlert, Shield, HelpCircle, Check, X, CheckCircle2, XCircle,
  ShieldCheck, Send,
} from 'lucide-react';

/**
 * Human-in-the-loop card supporting permission / options / true_false / input modes.
 * onDecide({decision, alwaysAllow, answer}) — submit to /harness/approval or custom handler.
 */
export default function HitlCard({ hitl, isDark = false, onDecide, submitting = false }) {
  const [answer, setAnswer] = useState('');
  if (!hitl) return null;

  const risk = String(hitl.risk || '').toUpperCase();
  const isSecurity = ['DANGEROUS', 'HIGH', 'CRITICAL', 'SECURITY'].includes(risk);
  const mode = hitl.mode || 'permission';
  const question = hitl.question || hitl.description || 'Agent requests permission to proceed.';
  const options = Array.isArray(hitl.options) ? hitl.options : [];

  const accent = isSecurity
    ? (isDark ? '#f87171' : '#dc2626')
    : mode === 'permission'
      ? (isDark ? '#fbbf24' : '#d97706')
      : (isDark ? '#34d399' : '#059669');
  const boxBg = isSecurity
    ? (isDark ? 'rgba(239,68,68,0.10)' : '#fef2f2')
    : mode === 'permission'
      ? (isDark ? 'rgba(245,158,11,0.10)' : '#fffbeb')
      : (isDark ? 'rgba(16,185,129,0.10)' : '#ecfdf5');
  const boxBorder = isSecurity
    ? (isDark ? '#ef4444' : '#dc2626')
    : mode === 'permission'
      ? (isDark ? '#f59e0b' : '#d97706')
      : (isDark ? '#10b981' : '#059669');

  const btn = (primary) => ({
    padding: '6px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600,
    cursor: submitting ? 'wait' : 'pointer', border: 'none',
    background: primary ? boxBorder : 'transparent',
    color: primary ? '#ffffff' : accent,
    borderWidth: primary ? 0 : '1px', borderStyle: 'solid', borderColor: boxBorder,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
    opacity: submitting ? 0.6 : 1,
  });

  return (
    <div style={{
      borderRadius: '10px', padding: '12px 14px', background: boxBg,
      border: `1px solid ${boxBorder}`, display: 'flex', flexDirection: 'column', gap: '10px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '12.5px', color: accent }}>
          {isSecurity ? <ShieldAlert size={15} /> : mode === 'permission' ? <Shield size={15} /> : <HelpCircle size={15} />}
          <span>{isSecurity ? 'Security Warning' : mode === 'permission' ? 'Approval Required' : 'Agent Question'}</span>
        </div>
        <span style={{
          fontSize: '10px', fontWeight: 600, padding: '2px 7px', borderRadius: '10px',
          background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.8)',
          color: accent, border: `1px solid ${boxBorder}`,
        }}>
          {hitl.risk || mode.toUpperCase()}
        </span>
      </div>

      <div style={{ fontSize: '12px', color: isDark ? '#e4e4e7' : '#1f2937', lineHeight: 1.45, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {question}
      </div>

      {(hitl.command || hitl.title || hitl.diff || hitl.diff_preview) && (
        <pre style={{
          margin: 0, padding: '8px', borderRadius: '6px', fontSize: '10.5px',
          background: isDark ? '#09090b' : '#ffffff',
          border: `1px solid ${isDark ? '#27272a' : '#e5e7eb'}`,
          color: accent, overflowX: 'auto', whiteSpace: 'pre-wrap', fontFamily: 'monospace',
        }}>
          {hitl.command || hitl.title || hitl.diff || hitl.diff_preview}
        </pre>
      )}

      {mode === 'permission' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={() => onDecide({ decision: false })} disabled={submitting} style={{ ...btn(false), flex: 1 }}>
              <X size={12} /> Reject
            </button>
            <button onClick={() => onDecide({ decision: true })} disabled={submitting} style={{ ...btn(true), flex: 1.2 }}>
              <Check size={12} /> Approve & Run
            </button>
          </div>
          <button onClick={() => onDecide({ decision: true, alwaysAllow: true })} disabled={submitting} style={{ ...btn(false), width: '100%' }}>
            <ShieldCheck size={13} /> Always Allow (Session)
          </button>
        </div>
      )}

      {mode === 'options' && options.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          {options.map((opt, i) => {
            const label = typeof opt === 'string' ? opt : (opt.label || opt.value || String(opt));
            return (
              <button key={i} onClick={() => onDecide({ decision: true, answer: label })} disabled={submitting}
                style={{ padding: '5px 10px', borderRadius: '6px', border: `1px solid ${boxBorder}`, background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', color: accent, fontSize: '11px', fontWeight: 500, cursor: 'pointer' }}>
                {label}
              </button>
            );
          })}
        </div>
      )}

      {mode === 'true_false' && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={() => onDecide({ decision: true, answer: 'True' })} disabled={submitting} style={{ ...btn(true), flex: 1 }}>
            <CheckCircle2 size={12} /> True
          </button>
          <button onClick={() => onDecide({ decision: true, answer: 'False' })} disabled={submitting} style={{ ...btn(false), flex: 1 }}>
            <XCircle size={12} /> False
          </button>
        </div>
      )}

      {mode === 'input' && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && answer.trim()) { e.preventDefault(); onDecide({ decision: true, answer: answer.trim() }); } }}
            placeholder="Enter response..."
            style={{
              flex: 1, padding: '6px 9px', borderRadius: '6px', fontSize: '11.5px',
              border: `1px solid ${boxBorder}`, outline: 'none',
              background: isDark ? '#0f172a' : '#ffffff', color: isDark ? '#f8fafc' : '#0f172a',
            }}
          />
          <button onClick={() => answer.trim() && onDecide({ decision: true, answer: answer.trim() })} disabled={submitting || !answer.trim()} style={btn(true)}>
            <Send size={11} /> Send
          </button>
        </div>
      )}
    </div>
  );
}
