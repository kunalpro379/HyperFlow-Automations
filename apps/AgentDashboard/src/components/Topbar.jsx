import React from 'react';
import { Webhook, Loader2, Moon, Sun, Trash2, Play, Pause, Square, Code2, Zap, Monitor, Download, Save, ChevronDown, Crosshair, Network, ListOrdered, Bot } from 'lucide-react';

export default function Topbar({ 
  onDeploy, isDeploying, onClear, onRun, isRunning, isPaused, onPause, onResume, onStop,
  theme, onToggleTheme, onOpenCodeEditor, currentProject, onRecord, isRecording, onPickElement, isPicking, useCodegen, setUseCodegen,
  canvasViewMode = 'canvas', setCanvasViewMode = () => {},
  user, license, onOpenAuth,
  onToggleLLMFeed, isLLMFeedOpen = false, llmMessageCount = 0
}) {
  const isDark = theme === 'dark';
  const btnBase = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
    height: '32px', padding: '0 14px', borderRadius: '5px',
    border: `1px solid var(--border-color)`,
    color: 'var(--text-main)', fontSize: '12.5px', fontWeight: 500,
    cursor: 'pointer', fontFamily: 'Inter, sans-serif',
    background: 'var(--input-bg)',
    transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)', boxSizing: 'border-box',
    boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
  };

  return (
    <div style={{
      height: '56px',
      borderBottom: '1px solid var(--border-color)',
      backgroundColor: 'var(--panel-bg)',
      display: 'flex', alignItems: 'center',
      padding: '0 20px 0 24px', gap: '8px', zIndex: 50, position: 'relative',
      fontFamily: 'Inter, sans-serif',
      overflowX: 'auto',
      scrollbarWidth: 'none'
    }}>

      {/* Breadcrumb Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
        <img
          src="/HyperflowLogo.png"
          alt="Hyperflow Logo"
          style={{ width: '20px', height: '20px', objectFit: 'contain' }}
        />
        <span style={{ cursor: 'pointer', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>hyperflow.</span>
        <span style={{ fontSize: '10px' }}>&gt;</span>
        <span style={{ color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 500 }}>
          {user ? `${user.displayName || user.username}’s workspace` : 'Workspace'}
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </span>
      </div>

      <div style={{ flex: 1 }} />

      {/* Center: High-End View Mode Segmented Control */}
      <div
        className="topbar-view-mode-pill"
        style={{
          display: 'flex',
          alignItems: 'center',
          background: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.04)',
          border: '1px solid var(--border-color)',
          borderRadius: '6px',
          padding: '3px',
          gap: '3px',
          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          flexShrink: 0
        }}
      >
        <button
          onClick={() => setCanvasViewMode('canvas')}
          title="Interactive Visual Graph Canvas"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 13px',
            borderRadius: '4px',
            border: canvasViewMode === 'canvas' ? '1px solid var(--border-color)' : '1px solid transparent',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            background: canvasViewMode === 'canvas' ? (isDark ? 'rgba(255, 255, 255, 0.08)' : '#ffffff') : 'transparent',
            color: canvasViewMode === 'canvas' ? 'var(--text-main)' : 'var(--text-muted)',
            boxShadow: canvasViewMode === 'canvas' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          <Network size={14} color="currentColor" />
          <span>Node Canvas</span>
        </button>
        <button
          onClick={() => setCanvasViewMode('sequence')}
          title="Linear Step-by-Step Flow (Power Automate View)"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 13px',
            borderRadius: '4px',
            border: canvasViewMode === 'sequence' ? '1px solid var(--border-color)' : '1px solid transparent',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            background: canvasViewMode === 'sequence' ? (isDark ? 'rgba(255, 255, 255, 0.08)' : '#ffffff') : 'transparent',
            color: canvasViewMode === 'sequence' ? 'var(--text-main)' : 'var(--text-muted)',
            boxShadow: canvasViewMode === 'sequence' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          <ListOrdered size={14} color="currentColor" />
          <span>Line-by-Line Flow</span>
        </button>
      </div>

      <div style={{ flex: 1 }} />

      {/* Right Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        
        {/* ChatGPT / LLM Response Sidebar Toggle */}
        {onToggleLLMFeed && (
          <button
            onClick={onToggleLLMFeed}
            title={isLLMFeedOpen ? "Close LLM Thoughts & Responses Sidebar" : "Open LLM Thoughts & Responses Sidebar"}
            style={{
              ...btnBase,
              background: isLLMFeedOpen ? 'rgba(16, 163, 127, 0.15)' : 'var(--input-bg)',
              color: isLLMFeedOpen ? '#10a37f' : 'var(--text-main)',
              borderColor: isLLMFeedOpen ? '#10a37f' : 'var(--border-color)',
              height: '32px',
              padding: '0 10px',
              fontWeight: 700,
              borderRadius: '5px',
              position: 'relative'
            }}
          >
            <div
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: '#10a37f',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <Bot size={11} />
            </div>
            <span>ChatGPT Feed</span>
            {llmMessageCount > 0 && (
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 800,
                  background: '#10a37f',
                  color: '#ffffff',
                  padding: '1px 5px',
                  borderRadius: '10px',
                  marginLeft: '2px'
                }}
              >
                {llmMessageCount}
              </span>
            )}
          </button>
        )}

        {/* Theme toggle */}
        <button onClick={onToggleTheme} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }} title="Toggle Theme">
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
          <div style={{ width: '6px', height: '6px', background: 'var(--success)', borderRadius: '50%' }}></div>
          Draft
        </div>

        {/* Download */}
        <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}>
          <Download size={16} />
        </button>

        {/* Save */}
        <button style={{ ...btnBase, background: 'transparent', height: '34px', padding: '0 12px' }} title="Save">
          <Save size={16} />
        </button>

        {/* Deploy */}
        <button onClick={onDeploy} disabled={isDeploying} style={{ ...btnBase, background: 'transparent', height: '34px', padding: '0 12px', opacity: isDeploying ? 0.75 : 1, cursor: isDeploying ? 'not-allowed' : 'pointer' }}>
          {isDeploying ? <Loader2 size={14} style={{ animation: 'pspin 1s linear infinite' }} /> : <Zap size={14} />}
          {isDeploying ? 'Deploying...' : 'Deploy'}
        </button>

        {/* Codegen Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 8px' }} title="Playwright Codegen">
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Smart Selectors</span>
          <div 
            onClick={() => setUseCodegen(!useCodegen)}
            style={{ 
              width: '32px', height: '18px', background: useCodegen ? 'var(--success)' : 'var(--border-color)',
              borderRadius: '99px', position: 'relative', cursor: 'pointer', transition: 'background 0.3s'
            }}
          >
             <div style={{ 
               position: 'absolute', top: '2px', left: useCodegen ? '16px' : '2px', 
               width: '14px', height: '14px', background: '#fff', borderRadius: '50%',
               transition: 'left 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
             }}></div>
          </div>
        </div>

        {/* Pick Element */}
        <button
          onClick={onPickElement}
          title="Pick Element from Browser Page"
          style={{
            ...btnBase,
            background: isPicking ? 'var(--text-main)' : 'var(--input-bg)',
            color: isPicking ? 'var(--bg-color)' : 'var(--text-main)',
            borderColor: isPicking ? 'var(--text-main)' : 'var(--border-color)',
            height: '32px',
            padding: '0 14px',
            fontWeight: 600,
            borderRadius: '5px'
          }}
        >
          {isPicking ? <Loader2 size={13} style={{ animation: 'pspin 1s linear infinite' }} /> : <Crosshair size={13} />}
          <span>{isPicking ? 'Cancel Picking...' : 'Pick Element'}</span>
        </button>

        {/* Record Flow */}
        <button
          onClick={onRecord}
          disabled={isRecording}
          title="Record Browser Actions"
          style={{
            ...btnBase,
            background: isRecording ? '#ef4444' : 'var(--input-bg)',
            color: isRecording ? '#ffffff' : 'var(--text-main)',
            borderColor: isRecording ? '#ef4444' : 'var(--border-color)',
            height: '32px',
            padding: '0 14px',
            fontWeight: 600,
            borderRadius: '5px',
            opacity: isRecording ? 0.9 : 1,
            cursor: isRecording ? 'not-allowed' : 'pointer'
          }}
        >
          {isRecording ? <Loader2 size={13} style={{ animation: 'pspin 1s linear infinite' }} /> : <Monitor size={13} />}
          <span>{isRecording ? 'Recording...' : 'Record'}</span>
        </button>

        {/* Workflow Execution Controls */}
        {isRunning ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {/* Pause / Resume Button */}
            <button
              onClick={isPaused ? onResume : onPause}
              title={isPaused ? "Resume Workflow" : "Pause Workflow"}
              style={{
                ...btnBase,
                background: isPaused ? '#f59e0b' : 'var(--text-main)',
                color: isPaused ? '#ffffff' : 'var(--bg-color)',
                borderColor: isPaused ? '#f59e0b' : 'var(--text-main)',
                height: '32px',
                padding: '0 13px',
                fontWeight: 600,
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              {isPaused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            {/* Stop (Square) Button */}
            <button
              onClick={onStop}
              title="Stop Workflow"
              style={{
                ...btnBase,
                background: '#ef4444',
                color: '#ffffff',
                borderColor: '#ef4444',
                height: '32px',
                padding: '0 13px',
                fontWeight: 600,
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              <Square size={12} fill="currentColor" />
              <span>Stop</span>
            </button>
          </div>
        ) : (
          <button
            onClick={onRun}
            title="Execute Workflow"
            style={{
              ...btnBase,
              background: 'var(--text-main)',
              color: 'var(--bg-color)',
              borderColor: 'var(--text-main)',
              height: '32px',
              padding: '0 15px',
              fontWeight: 600,
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            <Play size={13} fill="currentColor" stroke="none" />
            <span>Run workflow</span>
          </button>
        )}

        {/* 7-Day Trial Pill & Auth Button */}
        {user ? (
          <div
            onClick={onOpenAuth}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px 4px 6px',
              borderRadius: '0px',
              background: '#0a0a0a',
              border: `1px solid ${license?.allowed ? '#ffffff' : '#444444'}`,
              cursor: 'pointer',
              marginLeft: '6px'
            }}
            title="Account & Subscription Status"
          >
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '0px',
              background: '#ffffff',
              color: '#000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              fontWeight: 800
            }}>
              {(user.username || user.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: license?.allowed ? '#ffffff' : '#888888', letterSpacing: '0.04em' }}>
                {license?.allowed ? `${license.trialDaysLeft ?? 7}D TRIAL` : 'EXPIRED'}
              </span>
            </div>
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            style={{
              ...btnBase,
              background: '#ffffff',
              borderColor: '#ffffff',
              color: '#000000',
              height: '32px',
              padding: '0 12px',
              fontWeight: 800,
              borderRadius: '0px',
              cursor: 'pointer',
              marginLeft: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
            title="Sign in with GitHub or Google for 7-Day Trial"
          >
            <Zap size={13} fill="currentColor" />
            <span>Sign In (7d Trial)</span>
          </button>
        )}

      </div>

      <style>{`@keyframes pspin { 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
