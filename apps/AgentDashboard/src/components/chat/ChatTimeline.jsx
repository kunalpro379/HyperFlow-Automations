import React, { useState } from 'react';
import {
  Bot, Pencil, Check, X, Camera, FileCode, Braces, Sparkles,
  AlertTriangle, Info,
} from 'lucide-react';
import ThinkingBlock from './ThinkingBlock';
import ActionCard from './ActionCard';
import BrowserStepCard from './BrowserStepCard';

const card = (isDark) => ({
  borderRadius: '10px',
  border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
  background: isDark ? '#18181c' : '#fafafa',
  padding: '10px 12px',
});

function ChecklistCard({ msg, isDark }) {
  const steps = msg.steps || [];
  return (
    <div style={{ ...card(isDark), display: 'flex', flexDirection: 'column', gap: '7px' }}>
      {msg.focus && <div style={{ fontSize: '11px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a' }}>{msg.focus}</div>}
      {steps.map((s, i) => {
        const done = s.status === 'done' || s.status === 'completed';
        const prog = s.status === 'in_progress' || s.status === 'working';
        return (
          <div key={s.id || i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span style={{
              width: 14, height: 14, borderRadius: '50%', flexShrink: 0,
              border: `1.5px solid ${done ? (isDark ? '#4ade80' : '#16a34a') : prog ? (isDark ? '#38bdf8' : '#0284c7') : (isDark ? '#3f3f46' : '#d4d4d8')}`,
              background: done ? (isDark ? '#4ade80' : '#16a34a') : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {prog && <span style={{ width: 6, height: 6, borderRadius: '50%', background: isDark ? '#38bdf8' : '#0284c7', animation: 'hf-tc-pulse 1s infinite' }} />}
            </span>
            <span style={{ color: done ? (isDark ? '#71717a' : '#a1a1aa') : isDark ? '#e4e4e7' : '#27272a', fontWeight: prog ? 600 : 400 }}>
              {s.title}
            </span>
          </div>
        );
      })}
      <style>{`@keyframes hf-tc-pulse { 50% { opacity: .3 } }`}</style>
    </div>
  );
}

function SimpleListCard({ msg, isDark, title }) {
  const items = msg.tasks || msg.nodes || [];
  return (
    <div style={{ ...card(isDark), display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <div style={{ fontSize: '11px', fontWeight: 700, color: isDark ? '#e4e4e7' : '#27272a' }}>{title}</div>
      {items.map((t, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: isDark ? '#d4d4d8' : '#3f3f46' }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
            background: t.status === 'completed' || t.status === 'done' ? (isDark ? '#4ade80' : '#16a34a')
              : t.status === 'failed' ? (isDark ? '#f87171' : '#dc2626')
              : t.status === 'handoff' ? (isDark ? '#38bdf8' : '#0284c7')
              : (isDark ? '#52525b' : '#d4d4d8'),
          }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {t.orchestrator ? `[${t.orchestrator}] ` : ''}{t.title || t.name || t.kind || 'task'}
          </span>
          <span style={{ marginLeft: 'auto', fontSize: '10px', color: isDark ? '#71717a' : '#a1a1aa' }}>{t.status || ''}</span>
        </div>
      ))}
    </div>
  );
}

function SnapshotCard({ msg, isDark }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ ...card(isDark) }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', userSelect: 'none' }}>
        <Camera size={13} color={isDark ? '#38bdf8' : '#0284c7'} />
        <span style={{ fontSize: '11.5px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {msg.title || 'Element Snapshot'}
        </span>
        <span style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#71717a' }}>{msg.count ?? (msg.elements || []).length} elements</span>
      </div>
      {msg.url && <div style={{ fontSize: '10px', color: isDark ? '#71717a' : '#a1a1aa', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{msg.url}</div>}
      {open && (
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '180px', overflowY: 'auto' }}>
          {(msg.elements || []).map((e, i) => (
            <div key={i} style={{ display: 'flex', gap: '6px', fontSize: '10.5px', fontFamily: 'monospace', color: isDark ? '#cbd5e1' : '#475569' }}>
              <span style={{ color: isDark ? '#38bdf8' : '#0284c7', fontWeight: 700, minWidth: 26 }}>{e.eid}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label || e.action || e.tag || ''}</span>
              {e.action && <span style={{ color: isDark ? '#71717a' : '#a1a1aa' }}>{e.action}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const RESULT_META = {
  info: { icon: Info, color: '#0284c7' },
  error: { icon: AlertTriangle, color: '#dc2626' },
  dsl: { icon: Braces, color: '#7c3aed' },
  code: { icon: FileCode, color: '#059669' },
  optimize: { icon: Sparkles, color: '#d97706' },
};

function BrowserResultCard({ msg, isDark }) {
  const meta = RESULT_META[msg.kind] || RESULT_META.info;
  const Icon = meta.icon;
  const [open, setOpen] = useState(false);
  const isCode = msg.kind === 'code' || msg.kind === 'dsl';
  return (
    <div style={{ ...card(isDark) }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: msg.body ? 'pointer' : 'default', userSelect: 'none' }}>
        <Icon size={13} color={isDark ? meta.color : meta.color} />
        <span style={{ fontSize: '11.5px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {msg.title || 'Browser result'}
        </span>
      </div>
      {msg.body && !open && (
        <div style={{ fontSize: '11px', color: isDark ? '#a1a1aa' : '#52525b', marginTop: '5px', whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: '60px', overflow: 'hidden' }}>
          {String(msg.body).slice(0, 220)}
        </div>
      )}
      {open && msg.body && (
        <pre style={{
          margin: '8px 0 0', padding: '8px', borderRadius: '6px', fontSize: '10.5px',
          background: isDark ? '#09090b' : '#ffffff', border: `1px solid ${isDark ? '#27272a' : '#e5e7eb'}`,
          color: isDark ? '#cbd5e1' : '#334155', overflowX: 'auto', whiteSpace: 'pre-wrap',
          fontFamily: isCode ? 'monospace' : 'inherit', maxHeight: '260px', overflowY: 'auto',
        }}>
          {String(msg.body)}
        </pre>
      )}
    </div>
  );
}

/**
 * Unified chat timeline renderer.
 * messages: normalized blocks from events.js / surfaces.
 * onEditUser(idx, newText): enables pencil-edit on user bubbles.
 * stepHandlers: {onSave, onRun, onHeal, onResolve} for browser_step cards.
 * renderText(msg): optional custom assistant-text renderer (e.g. markdown).
 */
export default function ChatTimeline({
  messages = [], isDark = false, onEditUser, renderText,
  stepHandlers = {}, busyStepId = null, emptyState = null, compact = false,
}) {
  const [editing, setEditing] = useState(null); // {idx, text}
  const faint = isDark ? '#71717a' : '#9ca3af';

  const commitEdit = () => {
    if (editing && onEditUser) onEditUser(editing.idx, editing.text.trim());
    setEditing(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '10px' : '14px' }}>
      {messages.length === 0 && emptyState}
      {messages.map((msg, idx) => {
        // ── User bubble (editable) ──
        if (msg.role === 'user') {
          if (editing && editing.idx === idx) {
            return (
              <div key={idx} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ width: '88%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <textarea
                    value={editing.text}
                    onChange={e => setEditing({ ...editing, text: e.target.value })}
                    rows={2} autoFocus
                    style={{
                      width: '100%', resize: 'none', fontSize: '13px', lineHeight: 1.5,
                      borderRadius: '14px', border: `1px solid ${isDark ? '#38bdf8' : '#0284c7'}`,
                      padding: '10px 14px', outline: 'none', fontFamily: 'inherit',
                      background: isDark ? '#26262d' : '#f0f0f2', color: isDark ? '#f4f4f5' : '#18181b',
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                    <button onClick={() => setEditing(null)} style={miniBtn(isDark, false)}><X size={11} /> Cancel</button>
                    <button onClick={commitEdit} disabled={!editing.text.trim()} style={miniBtn(isDark, true)}><Check size={11} /> Save & Resend</button>
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div key={idx} style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', gap: '6px' }}>
              {onEditUser && (
                <button
                  onClick={() => setEditing({ idx, text: msg.content || '' })}
                  title="Edit message"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: faint, padding: '4px', display: 'flex', opacity: 0.7 }}
                  className="hf-edit-hover"
                >
                  <Pencil size={12} />
                </button>
              )}
              <div style={{
                background: isDark ? '#26262d' : '#f0f0f2',
                color: isDark ? '#f4f4f5' : '#18181b',
                padding: '9px 15px', borderRadius: '16px 16px 4px 16px',
                fontSize: compact ? '12px' : '13.5px', lineHeight: 1.5,
                maxWidth: '85%', wordBreak: 'break-word', whiteSpace: 'pre-wrap',
              }}>
                {msg.content}
              </div>
            </div>
          );
        }

        // ── System line ──
        if (msg.role === 'system') {
          return (
            <div key={idx} style={{ fontSize: '10.5px', color: faint, textAlign: 'center', fontFamily: 'monospace', padding: '2px 0' }}>
              {msg.content}
            </div>
          );
        }

        // ── Thinking ──
        if (msg.type === 'thought_block') {
          return <ThinkingBlock key={idx} text={msg.thoughtText} duration={msg.duration} streaming={msg.isStreaming} isDark={isDark} />;
        }

        // ── Actions ──
        if (msg.type === 'command') {
          return (
            <ActionCard key={idx} kind="command"
              title={msg.command} subtitle={msg.cwd} output={msg.output}
              status={msg.status || 'Done'} isDark={isDark} />
          );
        }
        if (msg.type === 'read_action') {
          return (
            <ActionCard key={idx} kind="read"
              title={msg.file} subtitle={msg.line} output={msg.snippet || ''}
              status="Read" isDark={isDark} />
          );
        }
        if (msg.type === 'tool_action' || msg.type === 'action') {
          return (
            <ActionCard key={idx} kind="tool"
              title={msg.name || msg.title} subtitle={msg.detail}
              output={typeof msg.output === 'string' ? msg.output : JSON.stringify(msg.output || '', null, 2)}
              status={msg.status || 'Done'} isDark={isDark} />
          );
        }
        if (msg.type === 'checklist') {
          return <ChecklistCard key={idx} msg={msg} isDark={isDark} />;
        }
        if (msg.type === 'subagents_block' || msg.type === 'background_tasks') {
          return <SimpleListCard key={idx} msg={msg} isDark={isDark} title={msg.type === 'subagents_block' ? 'Subagents' : 'Background Workers'} />;
        }
        if (msg.type === 'subsystems') {
          return <SimpleListCard key={idx} msg={msg} isDark={isDark} title="Agent Subsystems" />;
        }

        // ── Browser automation ──
        if (msg.type === 'browser_step') {
          const s = msg.step || msg;
          return (
            <BrowserStepCard
              key={idx} step={s} index={s.step || idx + 1} isDark={isDark}
              busy={busyStepId === (s.id || idx)}
              onSave={stepHandlers.onSave ? (ns) => stepHandlers.onSave(idx, ns) : undefined}
              onRun={stepHandlers.onRun ? () => stepHandlers.onRun(s) : undefined}
              onHeal={stepHandlers.onHeal ? () => stepHandlers.onHeal(s) : undefined}
              onResolve={stepHandlers.onResolve ? () => stepHandlers.onResolve(s) : undefined}
              onCommit={stepHandlers.onCommit ? () => stepHandlers.onCommit(s) : undefined}
              committed={!!(s.committed || stepHandlers.isCommitted?.(s))}
            />
          );
        }
        if (msg.type === 'browser_snapshot') {
          return <SnapshotCard key={idx} msg={msg} isDark={isDark} />;
        }
        if (msg.type === 'browser_result') {
          return <BrowserResultCard key={idx} msg={msg} isDark={isDark} />;
        }

        // ── Assistant text (markdown-capable via renderText) ──
        if (msg.role === 'assistant' || msg.type === 'text' || msg.content) {
          return (
            <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <div style={{
                width: 24, height: 24, borderRadius: '50%', flexShrink: 0, marginTop: '1px',
                background: isDark ? '#27272a' : '#18181b',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Bot size={12} color={isDark ? '#f4f4f5' : '#ffffff'} />
              </div>
              <div style={{ flex: 1, minWidth: 0, fontSize: compact ? '12px' : '13px', lineHeight: 1.6, color: isDark ? '#e4e4e7' : '#18181b', wordBreak: 'break-word' }}>
                {renderText ? renderText(msg) : (
                  <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
                )}
                {msg.isStreaming && <span style={{ display: 'inline-block', width: '6px', height: '12px', background: isDark ? '#38bdf8' : '#0284c7', marginLeft: '3px', verticalAlign: 'middle', animation: 'hf-tc-pulse 0.8s infinite' }} />}
              </div>
            </div>
          );
        }

        return null;
      })}
      <style>{`@keyframes hf-tc-pulse { 0%,100% {opacity:1} 50% {opacity:.3} }`}</style>
    </div>
  );
}

function miniBtn(isDark, primary) {
  return {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '5px 10px', fontSize: '11px', fontWeight: 600, borderRadius: '7px', cursor: 'pointer',
    border: primary ? 'none' : `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`,
    background: primary ? (isDark ? '#ffffff' : '#18181b') : 'transparent',
    color: primary ? (isDark ? '#18181b' : '#ffffff') : (isDark ? '#d4d4d8' : '#3f3f46'),
  };
}
