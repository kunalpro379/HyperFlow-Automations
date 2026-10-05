import React from 'react';
import { Webhook, Loader2, Moon, Sun, Trash2, Play, Code2, Zap, Monitor } from 'lucide-react';

export default function Topbar({ onDeploy, isDeploying, onClear, onRun, isRunning, theme, onToggleTheme, onOpenCodeEditor, currentProject }) {
  const isDark = theme === 'dark';
  const btnBase = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    height: '32px', padding: '0 14px', borderRadius: '0',
    border: `1px solid var(--border-color)`,
    color: 'var(--text-main)', fontSize: '12.5px', fontWeight: 500,
    cursor: 'pointer', fontFamily: 'Inter, sans-serif',
    background: 'var(--input-bg)',
    transition: 'all 0.15s', boxSizing: 'border-box'
  };

  return (
    <div style={{
      height: '48px',
      borderBottom: '1px solid var(--border-color)',
      backgroundColor: 'var(--topbar-bg, var(--panel-bg))',
      display: 'flex', alignItems: 'center',
      padding: '0 16px', gap: '8px', zIndex: 50, position: 'relative'
    }}>

      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '4px' }}>
        <div style={{
          width: '26px', height: '26px',
          background: 'var(--text-main)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <Zap size={15} color="var(--bg-color)" strokeWidth={2.5} />
        </div>
        <div>
          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>KFusion</span>
          {currentProject && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '6px', fontWeight: 400 }}>/ {currentProject.name}</span>
          )}
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Clear button */}
      <button onClick={onClear} style={{ ...btnBase }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--text-main)'; e.currentTarget.style.color = 'var(--bg-color)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--input-bg)'; e.currentTarget.style.color = 'var(--text-main)'; }}>
        <Trash2 size={13} color="currentColor" /> Clear
      </button>



      {/* Theme toggle */}
      <button onClick={onToggleTheme} style={{ ...btnBase, padding: '0', width: '32px' }}
        title="Toggle Theme"
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--text-main)'; e.currentTarget.style.color = 'var(--bg-color)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--input-bg)'; e.currentTarget.style.color = 'var(--text-main)'; }}>
        {theme === 'dark' ? <Sun size={15} color="currentColor" /> : theme === 'lightpro' ? <Monitor size={15} color="currentColor" /> : <Moon size={15} color="currentColor" />}
      </button>

      <div style={{ width: '1px', height: '18px', background: 'var(--border-color)' }} />

      {/* Deploy */}
      <button onClick={onDeploy} disabled={isDeploying}
        style={{
          ...btnBase,
          background: 'var(--input-bg)',
          opacity: isDeploying ? 0.7 : 1,
          cursor: isDeploying ? 'not-allowed' : 'pointer'
        }}
        onMouseEnter={e => { if (!isDeploying) { e.currentTarget.style.background = 'var(--text-main)'; e.currentTarget.style.color = 'var(--bg-color)'; }}}
        onMouseLeave={e => { if (!isDeploying) { e.currentTarget.style.background = 'var(--input-bg)'; e.currentTarget.style.color = 'var(--text-main)'; }}}
      >
        {isDeploying
          ? <Loader2 size={13} color="currentColor" style={{ animation: 'pspin 1s linear infinite' }} />
          : <Webhook size={13} color="currentColor" />
        }
        {isDeploying ? 'Deploying...' : 'Deploy'}
      </button>

      {/* Run */}
      <button onClick={onRun} disabled={isRunning}
        style={{
          ...btnBase,
          background: isRunning ? 'var(--input-bg)' : 'var(--text-main)',
          border: '1px solid var(--text-main)',
          color: isRunning ? 'var(--text-muted)' : 'var(--bg-color)',
          fontWeight: 600,
          opacity: isRunning ? 0.75 : 1,
          cursor: isRunning ? 'not-allowed' : 'pointer'
        }}
        onMouseEnter={e => { if (!isRunning) { e.currentTarget.style.opacity = 0.8; }}}
        onMouseLeave={e => { if (!isRunning) { e.currentTarget.style.opacity = 1; }}}>
        {isRunning
          ? <Loader2 size={13} color="currentColor" style={{ animation: 'pspin 1s linear infinite' }} />
          : <Play size={13} color="currentColor" fill="currentColor" />
        }
        {isRunning ? 'Running...' : 'Run'}
      </button>

      <style>{`@keyframes pspin { 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
