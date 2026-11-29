import React, { useState } from 'react';
import {
  Terminal, FileText, Wrench, CheckCircle2, XCircle, Loader2,
  ChevronDown, ChevronUp, Pencil, Play, Copy, Check,
} from 'lucide-react';

const KIND_META = {
  command: { icon: Terminal, label: 'Command' },
  read: { icon: FileText, label: 'Read' },
  tool: { icon: Wrench, label: 'Tool' },
  action: { icon: Wrench, label: 'Action' },
};

/**
 * Collapsible action card for command_exec / file_read / tool events.
 * Props: kind, title, subtitle, output, status, isStreaming, isDark,
 *        onEdit (optional), onRun (optional), defaultOpen
 */
export default function ActionCard({
  kind = 'command', title, subtitle, output = '', status = 'Done',
  isDark = false, defaultOpen = false, onEdit, onRun, extra,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);
  const meta = KIND_META[kind] || KIND_META.action;
  const Icon = meta.icon;
  const ok = !/fail|error|cancel/i.test(String(status || ''));
  const running = /run|progress|analyz|pending|queued|working/i.test(String(status || ''));

  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(output || title || '').catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const accent = isDark ? '#38bdf8' : '#0284c7';
  const border = isDark ? '#27272e' : '#e5e7eb';
  const bg = isDark ? '#18181c' : '#ffffff';
  const muted = isDark ? '#a1a1aa' : '#52525b';
  const faint = isDark ? '#71717a' : '#9ca3af';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none',
          padding: '3px 4px', borderRadius: '6px',
        }}
      >
        {running
          ? <Loader2 size={13} color={accent} className="hf-spin" />
          : ok
            ? <CheckCircle2 size={13} color={isDark ? '#4ade80' : '#16a34a'} />
            : <XCircle size={13} color={isDark ? '#f87171' : '#dc2626'} />}
        <Icon size={13} color={accent} />
        <span style={{ fontSize: '11.5px', color: faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }}>
          {meta.label}{title ? ` ${title}` : ''}{subtitle ? ` in ${subtitle}` : ''}
        </span>
        <span style={{ fontSize: '10.5px', color: ok ? (isDark ? '#4ade80' : '#16a34a') : (isDark ? '#f87171' : '#dc2626'), fontWeight: 600, flexShrink: 0 }}>
          {status}
        </span>
        {open ? <ChevronUp size={13} color={faint} /> : <ChevronDown size={13} color={faint} />}
      </div>

      {open && (
        <div style={{
          borderRadius: '10px', border: `1px solid ${border}`, background: bg,
          padding: '10px 12px', fontSize: '12px',
          fontFamily: kind === 'command' ? "'JetBrains Mono', 'Fira Code', monospace" : 'inherit',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: output ? '6px' : '0' }}>
            <span style={{ fontSize: '11px', color: muted, display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Icon size={12} color={accent} />
              {title || meta.label}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {output && (
                <button onClick={copy} title="Copy output" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: faint, padding: '2px', display: 'flex' }}>
                  {copied ? <Check size={11} color={accent} /> : <Copy size={11} />}
                </button>
              )}
              {onRun && (
                <button onClick={(e) => { e.stopPropagation(); onRun(); }} title="Re-run" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: accent, padding: '2px', display: 'flex' }}>
                  <Play size={11} />
                </button>
              )}
              {onEdit && (
                <button onClick={(e) => { e.stopPropagation(); onEdit(); }} title="Edit" style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: accent, padding: '2px', display: 'flex' }}>
                  <Pencil size={11} />
                </button>
              )}
            </div>
          </div>
          {output && (
            <div style={{ color: muted, whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '11.5px', wordBreak: 'break-word' }}>
              {output}
            </div>
          )}
          {extra}
        </div>
      )}
      <style>{`@keyframes hf-spin { to { transform: rotate(360deg); } } .hf-spin { animation: hf-spin 1s linear infinite; }`}</style>
    </div>
  );
}
