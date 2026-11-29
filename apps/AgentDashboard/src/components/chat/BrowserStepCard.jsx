import React, { useState } from 'react';
import {
  MousePointerClick, Pencil, Check, X, Loader2,
  Wand2, Crosshair, Play, AlertTriangle, ListPlus,
} from 'lucide-react';

const BROWSER_ACTIONS = [
  'click', 'double_click', 'right_click', 'fill', 'clear_fill', 'type_slowly',
  'select', 'check', 'uncheck', 'hover', 'press', 'key_combination',
  'extract_text', 'extract_html', 'navigate', 'go_back', 'reload',
  'scroll', 'scroll_to', 'wait', 'wait_visible', 'wait_for_url',
  'screenshot', 'get_attribute', 'drag_drop', 'submit_form', 'file_upload',
];

const ACTION_LABEL = {
  click: 'Click', double_click: 'Double Click', right_click: 'Right Click',
  fill: 'Fill', clear_fill: 'Clear & Fill', type_slowly: 'Type Slowly',
  select: 'Select', check: 'Check', uncheck: 'Uncheck', hover: 'Hover',
  press: 'Press', key_combination: 'Key Combo',
  extract_text: 'Extract Text', extract_html: 'Extract HTML',
  navigate: 'Navigate', go_back: 'Go Back', reload: 'Reload',
  scroll: 'Scroll', scroll_to: 'Scroll To', wait: 'Wait',
  wait_visible: 'Wait Visible', wait_for_url: 'Wait URL',
  screenshot: 'Screenshot', get_attribute: 'Get Attribute',
  drag_drop: 'Drag & Drop', submit_form: 'Submit Form', file_upload: 'Upload File',
};

const NEEDS_TARGET = new Set([
  'click', 'double_click', 'right_click', 'fill', 'clear_fill', 'type_slowly',
  'select', 'check', 'uncheck', 'hover', 'get_attribute', 'scroll_to',
  'wait_visible', 'drag_drop', 'file_upload',
]);
const NEEDS_VALUE = new Set([
  'fill', 'clear_fill', 'type_slowly', 'select', 'press', 'key_combination',
  'navigate', 'wait', 'wait_for_url', 'extract_text', 'get_attribute',
]);

const inp = (isDark) => ({
  width: '100%', fontSize: '11px', fontFamily: 'inherit', borderRadius: '5px',
  border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, padding: '5px 8px',
  outline: 'none', color: isDark ? '#f4f4f5' : '#18181b',
  background: isDark ? '#0f0f12' : '#ffffff',
});

/**
 * Editable browser automation step card.
 * step: { action, target|eid|selector, value, timeout, ok, error, reasoning, label }
 */
export default function BrowserStepCard({
  step, index = 0, isDark = false, busy = false,
  onSave, onRun, onHeal, onResolve, onCommit, committed = false,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  const s = draft || step || {};
  const action = s.action || 'click';
  const target = s.target ?? s.eid ?? s.selector ?? '';
  const value = s.value ?? '';
  const ok = s.ok !== false && !s.error;
  const accent = isDark ? '#38bdf8' : '#0284c7';
  const border = isDark ? '#27272e' : '#e5e7eb';
  const bg = isDark ? '#18181c' : '#ffffff';
  const muted = isDark ? '#a1a1aa' : '#52525b';

  const startEdit = () => {
    setDraft({
      action,
      target: String(target),
      value: String(value ?? ''),
      timeout: s.timeout || 8000,
      label: s.label || '',
    });
    setEditing(true);
  };
  const cancelEdit = () => { setDraft(null); setEditing(false); };
  const saveEdit = () => {
    onSave?.({
      ...step,
      action: draft.action,
      target: draft.target.trim(),
      eid: /^E\d+$/i.test(draft.target.trim()) ? draft.target.trim().toUpperCase() : (step?.eid || ''),
      selector: /^E\d+$/i.test(draft.target.trim()) ? (step?.selector || '') : draft.target.trim(),
      value: draft.value,
      timeout: Number(draft.timeout) || 8000,
      label: draft.label || step?.label || '',
    });
    setDraft(null);
    setEditing(false);
  };

  return (
    <div style={{
      borderRadius: '10px', border: `1px solid ${ok ? border : (isDark ? '#7f1d1d' : '#fecaca')}`,
      background: bg, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '7px',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{
          width: 20, height: 20, borderRadius: '5px', flexShrink: 0,
          background: ok ? (isDark ? '#27272a' : '#f4f4f5') : (isDark ? '#450a0a' : '#fef2f2'),
          border: `1px solid ${ok ? border : (isDark ? '#7f1d1d' : '#fecaca')}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {ok
            ? <MousePointerClick size={11} color={accent} />
            : <AlertTriangle size={11} color={isDark ? '#f87171' : '#dc2626'} />}
        </span>
        <span style={{ fontSize: '10px', fontWeight: 700, color: isDark ? '#a1a1aa' : '#a1a1aa', width: 18 }}>#{index || s.step || 1}</span>
        <span style={{ fontSize: '11.5px', fontWeight: 700, color: isDark ? '#e4e4e7' : '#18181b', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {ACTION_LABEL[action] || action}
          {target ? <span style={{ color: muted, fontWeight: 500 }}> → {String(target).slice(0, 60)}</span> : null}
          {value ? <span style={{ color: muted, fontWeight: 500 }}> “{String(value).slice(0, 40)}”</span> : null}
        </span>
        <span style={{
          fontSize: '9.5px', fontWeight: 700, letterSpacing: '0.04em', padding: '2px 7px', borderRadius: '8px',
          background: ok ? (isDark ? 'rgba(74,222,128,0.12)' : '#f0fdf4') : (isDark ? 'rgba(248,113,113,0.12)' : '#fef2f2'),
          color: ok ? (isDark ? '#4ade80' : '#16a34a') : (isDark ? '#f87171' : '#dc2626'),
          border: `1px solid ${ok ? (isDark ? '#14532d' : '#bbf7d0') : (isDark ? '#7f1d1d' : '#fecaca')}`,
        }}>
          {ok ? 'READY' : 'FAILED'}
        </span>
      </div>

      {s.label || s.reasoning ? (
        <div style={{ fontSize: '10.5px', color: muted, lineHeight: 1.45 }}>
          {s.label}{s.reasoning ? ` — ${s.reasoning}` : ''}
        </div>
      ) : null}
      {s.error ? (
        <div style={{ fontSize: '10.5px', color: isDark ? '#f87171' : '#dc2626', fontFamily: 'monospace', wordBreak: 'break-word' }}>
          {s.error}
        </div>
      ) : null}
      {s.selector && !editing ? (
        <div style={{ fontSize: '9.5px', color: muted, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.selector}>
          {s.selector}
        </div>
      ) : null}

      {/* Edit form */}
      {editing && draft && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '4px', borderTop: `1px solid ${border}` }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <label style={{ fontSize: '9.5px', color: muted, display: 'flex', flexDirection: 'column', gap: '3px' }}>
              Action
              <select value={draft.action} onChange={e => setDraft({ ...draft, action: e.target.value })} style={inp(isDark)}>
                {BROWSER_ACTIONS.map(a => <option key={a} value={a}>{ACTION_LABEL[a] || a}</option>)}
              </select>
            </label>
            <label style={{ fontSize: '9.5px', color: muted, display: 'flex', flexDirection: 'column', gap: '3px' }}>
              Timeout (ms)
              <input type="number" value={draft.timeout} onChange={e => setDraft({ ...draft, timeout: e.target.value })} style={inp(isDark)} />
            </label>
          </div>
          {NEEDS_TARGET.has(draft.action) && (
            <label style={{ fontSize: '9.5px', color: muted, display: 'flex', flexDirection: 'column', gap: '3px' }}>
              Target — element ID (E1..) or CSS selector
              <input
                value={draft.target}
                onChange={e => setDraft({ ...draft, target: e.target.value })}
                placeholder="E3 or #submit-btn"
                style={{ ...inp(isDark), fontFamily: 'monospace' }}
              />
            </label>
          )}
          {NEEDS_VALUE.has(draft.action) && (
            <label style={{ fontSize: '9.5px', color: muted, display: 'flex', flexDirection: 'column', gap: '3px' }}>
              Value
              <input value={draft.value} onChange={e => setDraft({ ...draft, value: e.target.value })} placeholder="text / url / key" style={inp(isDark)} />
            </label>
          )}
          <label style={{ fontSize: '9.5px', color: muted, display: 'flex', flexDirection: 'column', gap: '3px' }}>
            Label (optional)
            <input value={draft.label} onChange={e => setDraft({ ...draft, label: e.target.value })} placeholder="e.g. Login button" style={inp(isDark)} />
          </label>
        </div>
      )}

      {/* Actions row */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {editing ? (
          <>
            <button onClick={saveEdit} disabled={busy} style={btn(isDark, true)}>
              <Check size={11} /> Save
            </button>
            <button onClick={cancelEdit} style={btn(isDark, false)}>
              <X size={11} /> Cancel
            </button>
          </>
        ) : (
          <>
            {onSave !== undefined && (
              <button onClick={startEdit} style={btn(isDark, false)} title="Edit step">
                <Pencil size={11} /> Edit
              </button>
            )}
            {onResolve && (
              <button onClick={() => onResolve(s)} disabled={busy} style={btn(isDark, false)} title="Resolve selector via Harness">
                <Crosshair size={11} /> Resolve
              </button>
            )}
            {onHeal && !ok && (
              <button onClick={() => onHeal(s)} disabled={busy} style={btn(isDark, false)} title="Self-heal broken step">
                {busy ? <Loader2 size={11} className="hf-spin" /> : <Wand2 size={11} />} Heal
              </button>
            )}
            {onRun && (
              <button onClick={() => onRun(s)} disabled={busy} style={btn(isDark, true)} title="Run this step">
                {busy ? <Loader2 size={11} className="hf-spin" /> : <Play size={11} />} Run
              </button>
            )}
            {onCommit && (
              <button
                onClick={() => onCommit(s)}
                disabled={busy || committed}
                style={btn(isDark, false)}
                title={committed ? 'Already in Action Space' : 'Commit as finetuned action (deterministic, heals on failure)'}
              >
                <ListPlus size={11} /> {committed ? 'In Actions' : '→ Actions'}
              </button>
            )}
          </>
        )}
      </div>
      <style>{`@keyframes hf-spin { to { transform: rotate(360deg); } } .hf-spin { animation: hf-spin 1s linear infinite; }`}</style>
    </div>
  );
}

function btn(isDark, primary) {
  return {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    padding: '4px 9px', fontSize: '10px', fontWeight: 600, borderRadius: '6px', cursor: 'pointer',
    border: primary ? 'none' : `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`,
    background: primary ? (isDark ? '#ffffff' : '#18181b') : 'transparent',
    color: primary ? (isDark ? '#18181b' : '#ffffff') : (isDark ? '#d4d4d8' : '#3f3f46'),
  };
}
