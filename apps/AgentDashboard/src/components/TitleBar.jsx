import React, { useState, useEffect } from 'react';
import { Minus, Square, Copy, X, ShieldCheck, Zap, Globe, Lock, ExternalLink } from 'lucide-react';

export default function TitleBar({ currentProject, user, license, onOpenAuth, theme = 'dark' }) {
  const [isMaximized, setIsMaximized] = useState(false);
  const isElectron = typeof window !== 'undefined' && !!window.electronAPI;
  const isLight = theme === 'light';

  useEffect(() => {
    if (!isElectron) return;
    
    // Check initial maximized state
    window.electronAPI?.isMaximized?.().then(max => setIsMaximized(!!max)).catch(() => {});

    // Listen to maximize / unmaximize events if dispatched
    const handleResize = () => {
      window.electronAPI?.isMaximized?.().then(max => setIsMaximized(!!max)).catch(() => {});
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isElectron]);

  const handleMinimize = () => {
    if (window.electronAPI?.minimize) {
      window.electronAPI.minimize();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI?.maximize) {
      window.electronAPI.maximize();
      setIsMaximized(prev => !prev);
    }
  };

  const handleClose = () => {
    if (window.electronAPI?.close) {
      window.electronAPI.close();
    }
  };

  const openWebsiteLogin = () => {
    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal('https://www.hyperflow.in');
    } else {
      window.open('https://www.hyperflow.in', '_blank');
    }
  };

  return (
    <div
      style={{
        height: '36px',
        backgroundColor: isLight ? '#f3f3f3' : '#0a0a0c',
        borderBottom: isLight ? '1px solid #e5e5e5' : '1px solid #1f242d',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 0 0 12px',
        userSelect: 'none',
        WebkitAppRegion: 'drag',
        color: isLight ? '#333333' : '#c9d1d9',
        fontSize: '12px',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        zIndex: 99999,
        position: 'relative'
      }}
    >
      {/* Left: App Logo & Brand / Menu */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', WebkitAppRegion: 'no-drag' }}>
        <img
          src="/HyperflowLogo.png"
          alt="Hyperflow Logo"
          style={{
            width: '20px',
            height: '20px',
            objectFit: 'contain',
            borderRadius: '0px'
          }}
        />
        <span style={{ fontWeight: 800, letterSpacing: '-0.02em', color: isLight ? '#1e293b' : '#ffffff' }}>
          Hyperflow
        </span>
        <span style={{ color: isLight ? '#cbd5e1' : '#475569', fontSize: '11px', margin: '0 2px' }}>|</span>
        <span style={{ color: isLight ? '#64748b' : '#94a3b8', fontSize: '11px', fontWeight: 500 }}>
          {currentProject?.name ? `${currentProject.name} — Workspace` : 'Desktop Studio'}
        </span>
      </div>

      {/* Center: Search / Command Prompt Bar (VS Code / Cursor command palette) */}
      <div
        style={{
          flex: 1,
          maxWidth: '460px',
          height: '24px',
          background: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)',
          border: isLight ? '1px solid rgba(0, 0, 0, 0.08)' : '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontSize: '11.5px',
          color: isLight ? '#64748b' : '#94a3b8',
          margin: '0 16px',
          WebkitAppRegion: 'no-drag',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = isLight ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.08)';
          e.currentTarget.style.borderColor = isLight ? 'rgba(0, 0, 0, 0.15)' : 'rgba(255, 255, 255, 0.16)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)';
          e.currentTarget.style.borderColor = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)';
        }}
        onClick={() => {
          window.dispatchEvent(new CustomEvent('open-command-palette'));
        }}
      >
        <span style={{ fontWeight: 450 }}>Search actions, nodes or workflows</span>
        <span
          style={{
            fontSize: '9px',
            padding: '1px 5px',
            background: isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)',
            borderRadius: '4px',
            color: isLight ? '#475569' : '#cbd5e1',
            border: isLight ? '1px solid rgba(0, 0, 0, 0.1)' : '1px solid rgba(255, 255, 255, 0.12)',
            fontFamily: 'monospace'
          }}
        >
          Ctrl K
        </span>
      </div>

      {/* Right: Auth Status & Window Controls */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%', WebkitAppRegion: 'no-drag' }}>
        {/* Auth status badge */}
        {user ? (
          <div
            onClick={onOpenAuth}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '2px 9px',
              marginRight: '8px',
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              color: '#38bdf8',
              cursor: 'pointer',
              transition: 'background 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.18)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)'}
            title={
              license?.allowed
                ? `Trial started: ${license.trialStartedAt ? new Date(license.trialStartedAt).toLocaleString() : 'N/A'}\nTrial ends: ${license.trialEndsAt ? new Date(license.trialEndsAt).toLocaleString() : 'N/A'}\nTime left: ${license.trialDaysLeft ?? 0}d ${license.trialHoursLeft ?? 0}h`
                : 'Trial Expired'
            }
          >
            <ShieldCheck size={12} />
            <span>
              {license?.allowed
                ? `${license.trialDaysLeft ?? 7}d ${license.trialHoursLeft ? `${license.trialHoursLeft}h ` : ''}Trial`
                : 'Trial Expired'}
            </span>
          </div>
        ) : (
          <button
            onClick={openWebsiteLogin}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              marginRight: '8px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 500,
              color: '#94a3b8',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              e.currentTarget.style.color = '#94a3b8';
            }}
            title="Sign in with your hyperflow.in account"
          >
            <Globe size={11} />
            <span>Login</span>
            <ExternalLink size={10} />
          </button>
        )}

        {/* Window controls: Minimize, Maximize, Close */}
        <div style={{ display: 'flex', height: '100%' }}>
          <button
            onClick={handleMinimize}
            style={{
              width: '44px',
              height: '100%',
              background: 'transparent',
              border: 'none',
              color: isLight ? '#475569' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.color = isLight ? '#0f172a' : '#ffffff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = isLight ? '#475569' : '#94a3b8'; }}
            title="Minimize"
          >
            <Minus size={13} />
          </button>

          <button
            onClick={handleMaximize}
            style={{
              width: '44px',
              height: '100%',
              background: 'transparent',
              border: 'none',
              color: isLight ? '#475569' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = isLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.08)'; e.currentTarget.style.color = isLight ? '#0f172a' : '#ffffff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = isLight ? '#475569' : '#94a3b8'; }}
            title={isMaximized ? "Restore" : "Maximize"}
          >
            {isMaximized ? <Copy size={11} /> : <Square size={11} />}
          </button>

          <button
            onClick={handleClose}
            style={{
              width: '46px',
              height: '100%',
              background: 'transparent',
              border: 'none',
              color: isLight ? '#475569' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#e11d48'; e.currentTarget.style.color = '#ffffff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = isLight ? '#475569' : '#94a3b8'; }}
            title="Close"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
