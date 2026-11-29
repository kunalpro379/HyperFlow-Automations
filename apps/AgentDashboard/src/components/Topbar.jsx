import React, { useState } from 'react';
import {
  Webhook, Loader2, Moon, Sun, Trash2, Play, Pause, Square, Code2, Zap,
  Monitor, Download, Save, ChevronDown, Crosshair, Network, ListOrdered, Bot,
  Sparkles, Check, CheckCircle2, ChevronRight, CircleDot, User, SlidersHorizontal
} from 'lucide-react';

export default function Topbar({ 
  onDeploy, isDeploying, onClear, onRun, isRunning, isPaused, onPause, onResume, onStop,
  theme, onToggleTheme, onOpenCodeEditor, currentProject, onRecord, isRecording, onStopRecord, onPickElement, isPicking, useCodegen, setUseCodegen,
  canvasViewMode = 'canvas', setCanvasViewMode = () => {},
  user, license, onOpenAuth, onOpenProfile,
  onToggleLLMFeed, isLLMFeedOpen = false, llmMessageCount = 0,
  activeTab = 'files', isCanvasView = true
}) {
  const isDark = theme === 'dark';

  // Smooth VS Code sleek action item base
  const actionBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '28px',
    padding: '0 10px',
    borderRadius: '20px',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-muted)',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)',
    userSelect: 'none',
    whiteSpace: 'nowrap'
  };

  const iconBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.16s cubic-bezier(0.16, 1, 0.3, 1)'
  };

  return (
    <header
      style={{
        height: '42px',
        backgroundColor: isDark ? '#141417' : '#fcfcfd',
        borderBottom: `1px solid ${isDark ? '#232328' : '#e4e4e7'}`,
        display: 'flex',
        alignItems: 'center',
        padding: '0 12px 0 16px',
        gap: '12px',
        zIndex: 50,
        position: 'relative',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        userSelect: 'none'
      }}
    >
      {/* ── 1. Left: VS Code Clean Breadcrumb & Project Name ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <img
            src="/HyperflowLogo.png"
            alt="Hyperflow Logo"
            style={{ width: '18px', height: '18px', objectFit: 'contain', opacity: 0.95 }}
          />
          <span style={{ fontWeight: 750, fontSize: '13px', letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
            hyperflow
          </span>
        </div>

        <span style={{ color: isDark ? '#3f3f46' : '#cbd5e1', fontSize: '12px', userSelect: 'none' }}>/</span>

        <div
          onClick={onOpenAuth}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '2px 7px',
            borderRadius: '4px',
            color: 'var(--text-main)',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'background 0.15s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          title="Switch Workspace"
        >
          <span>{user ? `${user.displayName || user.username}’s workspace` : 'Workspace'}</span>
          <ChevronDown size={12} color="var(--text-muted)" />
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* ── 2. Center: Dynamic View Indicator / Segmented Switcher ── */}
      {isCanvasView ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: isDark ? '#1a1a1f' : '#f1f5f9',
            border: `1px solid ${isDark ? '#27272e' : '#e2e8f0'}`,
            borderRadius: '20px',
            padding: '2px',
            gap: '2px',
            transition: 'all 0.2s ease'
          }}
        >
          <button
            onClick={() => setCanvasViewMode('canvas')}
            title="Interactive Visual Graph Canvas"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 14px',
              borderRadius: '20px',
              border: 'none',
              fontSize: '11.5px',
              fontWeight: canvasViewMode === 'canvas' ? 600 : 450,
              cursor: 'pointer',
              background: canvasViewMode === 'canvas'
                ? (isDark ? '#272730' : '#ffffff')
                : 'transparent',
              color: canvasViewMode === 'canvas' ? 'var(--text-main)' : 'var(--text-muted)',
              boxShadow: canvasViewMode === 'canvas'
                ? (isDark ? '0 1px 3px rgba(0,0,0,0.35)' : '0 1px 2px rgba(0,0,0,0.06)')
                : 'none',
              transition: 'all 0.16s ease'
            }}
          >
            <Network size={13} strokeWidth={canvasViewMode === 'canvas' ? 2.2 : 1.7} />
            <span>Canvas</span>
          </button>

          <button
            onClick={() => setCanvasViewMode('sequence')}
            title="Linear Step-by-Step Flow (VS Code Editor View)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 14px',
              borderRadius: '20px',
              border: 'none',
              fontSize: '11.5px',
              fontWeight: canvasViewMode === 'sequence' ? 600 : 450,
              cursor: 'pointer',
              background: canvasViewMode === 'sequence'
                ? (isDark ? '#272730' : '#ffffff')
                : 'transparent',
              color: canvasViewMode === 'sequence' ? 'var(--text-main)' : 'var(--text-muted)',
              boxShadow: canvasViewMode === 'sequence'
                ? (isDark ? '0 1px 3px rgba(0,0,0,0.35)' : '0 1px 2px rgba(0,0,0,0.06)')
                : 'none',
              transition: 'all 0.16s ease'
            }}
          >
            <ListOrdered size={13} strokeWidth={canvasViewMode === 'sequence' ? 2.2 : 1.7} />
            <span>Sequence</span>
          </button>
        </div>
      ) : (
        /* Context Badge for Non-Canvas Tabs */
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            color: isDark ? '#a1a1aa' : '#52525b',
            background: isDark ? 'rgba(255,255,255,0.04)' : '#f4f4f5',
            padding: '4px 14px',
            borderRadius: '20px',
            border: `1px solid ${isDark ? '#27272e' : '#e4e4e7'}`,
            fontWeight: 500
          }}
        >
          {activeTab === 'harness' ? (
            <>
              <Bot size={14} color="#10b981" />
              <span>Hyperflow Agent • NVIDIA Nemotron</span>
            </>
          ) : activeTab === 'code' ? (
            <>
              <Code2 size={14} color="#0284c7" />
              <span>Code Studio • Automation Codebase</span>
            </>
          ) : (
            <span>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</span>
          )}
        </div>
      )}

      <div style={{ flex: 1 }} />

      {/* ── 3. Right: Seamless Integrated Toolbar (Contextual) ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        
        {/* Actions only shown in Canvas Actions mode */}
        {isCanvasView && canvasViewMode === 'canvas' && (
          <>
            {/* Smart Selectors Toggle */}
            <div
              onClick={() => setUseCodegen(!useCodegen)}
              title="Toggle Smart Selectors (Playwright Codegen)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 9px',
                borderRadius: '20px',
                cursor: 'pointer',
                background: 'transparent',
                border: 'none',
                transition: 'all 0.16s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <div
                style={{
                  width: '26px',
                  height: '14px',
                  background: useCodegen ? '#10b981' : (isDark ? '#3f3f46' : '#cbd5e1'),
                  borderRadius: '999px',
                  position: 'relative',
                  transition: 'background 0.2s ease'
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: '2px',
                    left: useCodegen ? '14px' : '2px',
                    width: '10px',
                    height: '10px',
                    background: '#ffffff',
                    borderRadius: '50%',
                    transition: 'left 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.25)'
                  }}
                />
              </div>
              <span style={{ fontSize: '11.5px', fontWeight: 500, color: useCodegen ? '#10b981' : 'var(--text-muted)' }}>
                Smart Selectors
              </span>
            </div>

            {/* Pick Element Button */}
            <button
              onClick={onPickElement}
              title="Pick Element from Browser Page"
              style={{
                ...actionBtnStyle,
                background: isPicking ? (isDark ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 63, 94, 0.1)') : 'transparent',
                color: isPicking ? '#f43f5e' : 'var(--text-muted)',
                border: `1px solid ${isPicking ? 'rgba(244, 63, 94, 0.3)' : 'transparent'}`
              }}
            >
              {isPicking ? <Loader2 size={13} style={{ animation: 'pspin 1s linear infinite' }} /> : <Crosshair size={13} />}
              <span>{isPicking ? 'Picking...' : 'Pick Element'}</span>
            </button>

            {/* Record Flow Button */}
            <button
              onClick={isRecording ? onStopRecord : onRecord}
              title={isRecording ? "Stop Recording Browser Actions" : "Record Browser Actions"}
              style={{
                ...actionBtnStyle,
                background: isRecording ? 'rgba(239, 68, 68, 0.16)' : 'transparent',
                color: isRecording ? '#ef4444' : 'var(--text-muted)',
                border: `1px solid ${isRecording ? 'rgba(239, 68, 68, 0.4)' : 'transparent'}`,
                cursor: 'pointer'
              }}
            >
              {isRecording ? <Square size={13} fill="#ef4444" color="#ef4444" /> : <Monitor size={13} />}
              <span>{isRecording ? 'Stop Recording' : 'Record'}</span>
            </button>
          </>
        )}

        {/* Deploy (Flat Action - only in Canvas / Sequence view) */}
        {isCanvasView && (
          <button
            onClick={onDeploy}
            disabled={isDeploying}
            title="Deploy Workflow"
            style={{
              ...actionBtnStyle,
              opacity: isDeploying ? 0.6 : 1,
              cursor: isDeploying ? 'not-allowed' : 'pointer'
            }}
            onMouseEnter={e => {
              if (!isDeploying) {
                e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
                e.currentTarget.style.color = 'var(--text-main)';
              }
            }}
            onMouseLeave={e => {
              if (!isDeploying) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted)';
              }
            }}
          >
            {isDeploying ? <Loader2 size={13} style={{ animation: 'pspin 1s linear infinite' }} /> : <Zap size={13} />}
            <span>{isDeploying ? 'Deploying...' : 'Deploy'}</span>
          </button>
        )}

        {/* ChatGPT Feed Toggle */}
        {onToggleLLMFeed && (
          <button
            onClick={onToggleLLMFeed}
            title={isLLMFeedOpen ? "Close AI Inspector" : "Open AI Inspector"}
            style={{
              ...actionBtnStyle,
              background: isLLMFeedOpen ? 'rgba(16, 163, 127, 0.1)' : 'transparent',
              color: isLLMFeedOpen ? '#10a37f' : 'var(--text-muted)'
            }}
            onMouseEnter={e => {
              if (!isLLMFeedOpen) {
                e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
                e.currentTarget.style.color = 'var(--text-main)';
              }
            }}
            onMouseLeave={e => {
              if (!isLLMFeedOpen) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted)';
              }
            }}
          >
            <Bot size={13} />
            <span>Feed</span>
            {llmMessageCount > 0 && (
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  background: '#10a37f',
                  color: '#ffffff',
                  padding: '0 5px',
                  borderRadius: '10px'
                }}
              >
                {llmMessageCount}
              </span>
            )}
          </button>
        )}

        <div style={{ width: '1px', height: '18px', background: isDark ? '#27272e' : '#e4e4e7', margin: '0 4px' }} />

        {/* Theme Toggle Icon Button */}
        <button
          onClick={onToggleTheme}
          style={iconBtnStyle}
          title="Toggle Theme"
          onMouseEnter={e => {
            e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
            e.currentTarget.style.color = 'var(--text-main)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--text-muted)';
          }}
        >
          {isDark ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* ── 4. Primary Run Workflow Button (VS Code Green Accent) ── */}
        {isRunning ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '4px' }}>
            {/* Running / Pause action */}
            <button
              onClick={isPaused ? onResume : onPause}
              title={isPaused ? "Resume Workflow" : "Pause Workflow"}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '28px',
                padding: '0 12px',
                borderRadius: '20px',
                border: 'none',
                background: isPaused ? 'rgba(245, 158, 11, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                color: isPaused ? '#d97706' : '#059669',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.16s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = isPaused ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = isPaused ? 'rgba(245, 158, 11, 0.12)' : 'rgba(16, 185, 129, 0.12)';
              }}
            >
              {isPaused ? <Play size={11} fill="currentColor" /> : <Loader2 size={12} style={{ animation: 'pspin 1s linear infinite' }} />}
              <span>{isPaused ? 'Paused' : 'Running...'}</span>
            </button>

            {/* Stop button (unfilled ghost with red on hover) */}
            <button
              onClick={onStop}
              title="Stop Workflow"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                height: '28px',
                padding: '0 10px',
                borderRadius: '20px',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-muted)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.16s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                e.currentTarget.style.color = '#ef4444';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted)';
              }}
            >
              <Square size={10} fill="currentColor" />
              <span>Stop</span>
            </button>
          </div>
        ) : (
          <button
            onClick={onRun}
            title="Execute Workflow"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              height: '28px',
              padding: '0 12px',
              borderRadius: '20px',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-main)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              marginLeft: '4px',
              transition: 'all 0.16s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)';
              e.currentTarget.style.color = '#059669';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--text-main)';
            }}
          >
            <Play size={12} fill="currentColor" />
            <span>Run</span>
          </button>
        )}

        {/* ── 5. User Profile / Subscription Status (VS Code subtle avatar/badge) ── */}
        {user ? (
          <div
            onClick={() => (onOpenProfile ? onOpenProfile() : onOpenAuth())}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: isDark ? '#3b82f6' : '#2563eb',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              marginLeft: '4px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              transition: 'transform 0.15s ease, opacity 0.15s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
            title={`Signed in as ${user.displayName || user.username || user.email}`}
          >
            {(user.username || user.email || 'U').charAt(0).toUpperCase()}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              height: '28px',
              padding: '0 12px',
              borderRadius: '20px',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
              background: 'transparent',
              color: 'var(--text-main)',
              fontSize: '11.5px',
              fontWeight: 500,
              cursor: 'pointer',
              marginLeft: '4px',
              transition: 'all 0.16s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
            }}
            title="Sign in with your hyperflow.in account"
          >
            <User size={12} />
            <span>Sign In</span>
          </button>
        )}

      </div>

      <style>{`@keyframes pspin { 100% { transform: rotate(360deg); } }`}</style>
    </header>
  );
}
