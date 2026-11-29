import React, { useState, useEffect, useRef } from 'react';
import {
  Minus, Square, Copy, X, ShieldCheck, Globe, ExternalLink,
  ChevronDown, ChevronRight, User, Layers, BarChart2, Settings, Keyboard, Palette
} from 'lucide-react';

export default function TitleBar({
  currentProject,
  user,
  license,
  onOpenAuth,
  onOpenProfile,
  onOpenSettings,
  onToggleTheme,
  theme = 'dark',
}) {
  const [isMaximized, setIsMaximized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isElectron = typeof window !== 'undefined' && !!window.electronAPI;
  const isLight = theme === 'light';

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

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

      {/* Right: Account Avatar Dropdown, Auth Status & Window Controls */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%', WebkitAppRegion: 'no-drag' }}>
        {!user && (
          <button
            onClick={() => (onOpenAuth ? onOpenAuth() : openWebsiteLogin())}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '3px 9px',
              marginRight: '8px',
              background: isLight ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.06)',
              border: `1px solid ${isLight ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)'}`,
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 500,
              color: isLight ? '#475569' : '#94a3b8',
              cursor: 'pointer',
            }}
            title="Sign in with your hyperflow.in account"
          >
            <Globe size={11} />
            <span>Login</span>
          </button>
        )}

        {/* Green Circular Initials Avatar + Windsurf-style Account Dropdown */}
        <div ref={menuRef} style={{ position: 'relative', marginRight: '8px' }}>
          <button
            type="button"
            onClick={() => setMenuOpen(prev => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 6px 2px 2px',
              borderRadius: '999px',
              border: `1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'}`,
              background: isLight ? '#ffffff' : 'rgba(255,255,255,0.06)',
              cursor: 'pointer',
            }}
            title="Account, Profiles & Settings"
          >
            <span
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: '#22c55e',
                color: '#ffffff',
                fontSize: '10px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {(user?.displayName || user?.username || user?.email || 'HF')
                .split(/\s+/)
                .map(w => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <ChevronDown size={11} color={isLight ? '#475569' : '#94a3b8'} />
          </button>

          {menuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '30px',
                right: 0,
                width: '292px',
                background: isLight ? '#ffffff' : '#18181b',
                border: `1px solid ${isLight ? '#e5e7eb' : '#27272a'}`,
                borderRadius: '10px',
                boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
                padding: '6px',
                zIndex: 100000,
                color: isLight ? '#111827' : '#f4f4f5',
                fontSize: '12.5px',
              }}
            >
              {[
                {
                  icon: User,
                  label: `Hyperflow Account (${user?.email || user?.username || 'Local'} - My Team)`,
                  onClick: () => (onOpenProfile ? onOpenProfile() : onOpenAuth?.()),
                },
                {
                  icon: Layers,
                  label: 'Profiles',
                  onClick: () => onOpenProfile?.(),
                },
                {
                  icon: BarChart2,
                  label: 'Hyperflow Usage',
                  onClick: () => onOpenSettings?.('plan'),
                },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    item.onClick();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '7px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    fontSize: '12.5px',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = isLight ? '#f3f4f6' : '#27272a'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <item.icon size={13} color={isLight ? '#6b7280' : '#9ca3af'} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
                </button>
              ))}

              <div style={{ height: '1px', background: isLight ? '#e5e7eb' : '#27272a', margin: '5px 0' }} />

              {[
                { icon: Settings, label: 'Editor Settings', onClick: () => onOpenSettings?.('general') },
                { icon: Keyboard, label: 'Open Keyboard Shortcuts', hint: 'Ctrl+K Ctrl+S', onClick: () => onOpenSettings?.('shortcuts') },
                { icon: Palette, label: `Themes (${isLight ? 'Light' : 'Dark'})`, arrow: true, onClick: () => onToggleTheme?.() },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    item.onClick();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = isLight ? '#f3f4f6' : '#27272a'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <item.icon size={13} color={isLight ? '#6b7280' : '#9ca3af'} />
                    <span>{item.label}</span>
                  </span>
                  {item.hint && <span style={{ fontSize: '11px', color: isLight ? '#9ca3af' : '#71717a' }}>{item.hint}</span>}
                  {item.arrow && <ChevronRight size={13} color={isLight ? '#9ca3af' : '#71717a'} />}
                </button>
              ))}

              <div style={{ height: '1px', background: isLight ? '#e5e7eb' : '#27272a', margin: '5px 0' }} />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth?.();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: 'transparent',
                  color: '#2563eb',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = isLight ? '#eff6ff' : 'rgba(37,99,235,0.14)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
              >
                <ShieldCheck size={13} />
                <span>{user ? 'Manage Access & Sign Out' : 'Sign In / Access Portal'}</span>
              </button>
            </div>
          )}
        </div>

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
