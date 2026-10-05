import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import * as Icons from 'lucide-react';
import { Loader2, CheckCircle2, XCircle, MonitorPlay } from 'lucide-react';

export default memo(({ data, isConnectable, selected }) => {
  const Icon = Icons[data.icon] || Icons.HelpCircle;
  const { runStatus } = data;
  const isDisplay = data.type === 'display';

  const renderText = (text, highlight) => {
    if (!highlight || typeof text !== 'string') return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === highlight.toLowerCase()
        ? <span key={i} style={{ background: 'var(--text-main)', color: 'var(--bg-color)', borderRadius: '2px' }}>{part}</span>
        : part
    );
  };

  let border = selected ? '1px solid var(--text-main)' : '1px solid var(--border-color)';
  let shadow = selected ? '0 0 0 3px var(--border-color), 0 2px 8px rgba(0,0,0,0.12)' : '0 2px 6px rgba(0,0,0,0.08)';
  let statusIcon = null;
  let statusBadge = null;
  const nodeColor = data.color || 'var(--text-main)';

  if (runStatus?.status === 'running') {
    border = '1px solid var(--text-main)';
    shadow = '0 0 0 3px var(--border-color), 0 2px 8px rgba(0,0,0,0.12)';
    statusIcon = <Loader2 size={12} color="var(--text-main)" className="spin-anim" />;
  } else if (runStatus?.status === 'success') {
    border = '1px solid #10b981';
    shadow = '0 0 0 3px rgba(16,185,129,0.12)';
    statusIcon = <CheckCircle2 size={12} color="#10b981" />;
    statusBadge = (
      <div style={{
        position: 'absolute', top: '-9px', right: '-9px',
        width: '18px', height: '18px', borderRadius: '50%',
        background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 1px 4px rgba(16,185,129,0.5)', border: '2px solid var(--panel-bg)'
      }}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M2 5l2.5 2.5L8 3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
  } else if (runStatus?.status === 'error') {
    border = '1px solid #ef4444';
    shadow = '0 0 0 3px rgba(239,68,68,0.12)';
    statusIcon = <XCircle size={12} color="#ef4444" />;
    statusBadge = (
      <div style={{
        position: 'absolute', top: '-9px', right: '-9px',
        width: '18px', height: '18px', borderRadius: '50%',
        background: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 1px 4px rgba(239,68,68,0.5)', border: '2px solid var(--panel-bg)'
      }}>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M3 3l4 4M7 3l-4 4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      </div>
    );
  }

  if (isDisplay) {
    const displayData = runStatus?.result;
    return (
      <div style={{
        background: 'var(--node-bg)', border, borderRadius: '8px', boxShadow: shadow,
        minWidth: '260px', transition: 'all 0.2s', position: 'relative'
      }}>
        {statusBadge}
        <Handle type="target" position={Position.Left} isConnectable={isConnectable} className="circle-toggle custom-target-handle" />
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px',
          background: 'var(--input-bg)',
          borderRadius: displayData ? '8px 8px 0 0' : '8px',
          borderBottom: displayData ? '1px solid var(--border-color)' : 'none',
        }}>
          <MonitorPlay size={13} strokeWidth={1.8} color={nodeColor} />
          <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)', flex: 1 }}>
            {renderText(data.label || 'Display Output', data._highlight)}
          </span>
          {statusIcon && <span>{statusIcon}</span>}
        </div>
        {displayData && (
          <div style={{ padding: '10px 12px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '5px' }}>
              {displayData.title || 'Output'}
            </div>
            <div style={{
              background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '4px',
              padding: '8px', fontSize: '11.5px', fontFamily: "monospace", color: 'var(--text-main)',
              maxHeight: '100px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.5
            }}>
              {displayData.content || 'No output.'}
            </div>
          </div>
        )}
        <Handle type="source" position={Position.Right} isConnectable={isConnectable} className="circle-toggle custom-source-handle" />
        <style>{`
          @keyframes spin-keyframes{100%{transform:rotate(360deg)}}
          .spin-anim{animation:spin-keyframes 1s linear infinite}
        `}</style>
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--node-bg)', border, borderRadius: '8px', boxShadow: shadow,
      transition: 'all 0.2s', display: 'inline-flex', alignItems: 'center',
      gap: '8px', padding: '8px 12px', minWidth: '160px', maxWidth: '220px',
      position: 'relative'
    }}>
      {statusBadge}
      {data.type !== 'trigger' && (
        <Handle type="target" position={Position.Left} isConnectable={isConnectable} className="circle-toggle custom-target-handle" />
      )}
      <div style={{
        width: '24px', height: '24px', borderRadius: '6px',
        background: nodeColor + '22', border: '1px solid ' + nodeColor + '44',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
      }}>
        <Icon size={13} strokeWidth={1.8} color={nodeColor} />
      </div>
      <span style={{
        fontSize: '12px', fontWeight: 600, color: 'var(--text-main)',
        letterSpacing: '0.1px', lineHeight: 1.3, flex: 1,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
      }}>
        {renderText(data.label || 'Node', data._highlight)}
      </span>
      {statusIcon && <span style={{ flexShrink: 0 }}>{statusIcon}</span>}
      {data.type !== 'end' && (
        <Handle type="source" position={Position.Right} isConnectable={isConnectable} className="circle-toggle custom-source-handle" />
      )}
      <style>{`
        @keyframes spin-keyframes{100%{transform:rotate(360deg)}}
        .spin-anim{animation:spin-keyframes 1s linear infinite}
      `}</style>
    </div>
  );
});
