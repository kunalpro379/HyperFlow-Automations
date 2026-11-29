import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Globe } from 'lucide-react';
import LowPolyBackground from './LowPolyBackground';
import { HyperflowTriadIcon } from './HarnessAgentView';

export default function AuthModal({ isOpen, onClose, theme = 'light', onOpenProfile }) {
  const { loginWithOAuth, devDemoLogin, user, license, logout, isBypassed, bypassAuthentication } = useAuth();
  const [emailInput, setEmailInput] = useState('');

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const bg = isDark ? '#0e0e11' : '#ffffff';
  const fg = isDark ? '#fafafa' : '#09090b';
  const muted = isDark ? '#a1a1aa' : '#71717a';
  const border = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(9,9,11,0.16)';
  const surface = isDark ? 'rgba(24,24,27,0.72)' : 'rgba(255,255,255,0.82)';

  const openPortal = () => {
    const url = 'https://www.hyperflow.in';
    if (window.electronAPI?.openExternal) window.electronAPI.openExternal(url);
    else window.open(url, '_blank');
  };

  const handleEmailLogin = (e) => {
    e.preventDefault();
    devDemoLogin();
    onClose();
  };

  const providerBtnStyle = {
    width: '100%',
    height: '38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '9px',
    background: surface,
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    border: `1px solid ${border}`,
    borderRadius: '4px',
    color: fg,
    fontSize: '12.5px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background 0.15s ease, border-color 0.15s ease',
  };

  const textBtnStyle = {
    background: 'transparent',
    border: 'none',
    padding: '4px 2px',
    color: muted,
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    textDecoration: 'none',
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: bg,
        color: fg,
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        overflowY: 'auto',
      }}
    >
      <LowPolyBackground isDark={isDark} />

      {/* Top Corner Header cleanly below TitleBar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 28px',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{ ...textBtnStyle, color: fg, fontSize: '13px', fontWeight: 500 }}
          onMouseEnter={e => { e.currentTarget.style.opacity = '0.65'; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>

        <span style={{ fontSize: '11.5px', color: muted, fontWeight: 500 }}>
          {isBypassed ? 'Developer Mode Active' : 'Hyperflow Access'}
        </span>
      </div>

      {/* Narrow Centered Monochrome Auth Form directly over Background */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px 24px 56px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '330px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Monochrome Brand Mark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' }}>
            <HyperflowTriadIcon size={22} color={fg} />
            <span style={{ fontSize: '20px', fontWeight: 600, letterSpacing: '-0.03em' }}>
              Hyperflow
            </span>
          </div>

          <div style={{ fontSize: '12.5px', color: muted, marginBottom: '24px', textAlign: 'center' }}>
            {user ? (
              <span>Signed in as {user.email || user.username}</span>
            ) : (
              <>
                <span>Don&apos;t have an account? </span>
                <button
                  type="button"
                  onClick={openPortal}
                  style={{ ...textBtnStyle, color: fg, textDecoration: 'underline', fontSize: '12.5px', padding: 0 }}
                >
                  Sign up
                </button>
              </>
            )}
          </div>

          {user ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  borderTop: `1px solid ${border}`,
                  borderBottom: `1px solid ${border}`,
                  padding: '12px 0',
                  fontSize: '12.5px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: muted }}>Account</span>
                  <span style={{ fontWeight: 600 }}>{user.displayName || user.username || user.email}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: muted }}>Access</span>
                  <span style={{ fontWeight: 600 }}>
                    {isBypassed
                      ? 'Unrestricted'
                      : license?.allowed
                      ? `${license?.trialDaysLeft ?? 7}d Remaining`
                      : 'Expired'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                style={{
                  width: '100%',
                  height: '38px',
                  background: fg,
                  color: bg,
                  border: 'none',
                  borderRadius: '0px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Enter Workspace
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginTop: '4px' }}>
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                    style={{ ...textBtnStyle, textDecoration: 'underline' }}
                  >
                    Open Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={logout}
                  style={{ ...textBtnStyle, textDecoration: 'underline', marginLeft: 'auto' }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '9px' }}>
              <button
                type="button"
                onClick={() => loginWithOAuth('github')}
                style={providerBtnStyle}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
                <span>Continue with GitHub</span>
              </button>

              <button
                type="button"
                onClick={openPortal}
                style={providerBtnStyle}
              >
                <Globe size={14} />
                <span>Continue with hyperflow.in</span>
              </button>

              <button
                type="button"
                onClick={() => loginWithOAuth('google')}
                style={providerBtnStyle}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '10px 0' }}>
                <div style={{ flex: 1, height: '1px', background: border }} />
                <span style={{ fontSize: '10.5px', color: muted, letterSpacing: '0.06em' }}>OR</span>
                <div style={{ flex: 1, height: '1px', background: border }} />
              </div>

              <form onSubmit={handleEmailLogin} style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                <input
                  type="email"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  placeholder="Email address"
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '0px',
                    border: `1px solid ${border}`,
                    background: surface,
                    color: fg,
                    fontSize: '13px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    height: '38px',
                    borderRadius: '0px',
                    border: 'none',
                    background: fg,
                    color: bg,
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Log in
                </button>
              </form>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '10px',
                  paddingTop: '10px',
                  borderTop: `1px solid ${border}`,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    bypassAuthentication();
                    onClose();
                  }}
                  style={{ ...textBtnStyle, textDecoration: 'underline' }}
                  onMouseEnter={e => { e.currentTarget.style.color = fg; }}
                  onMouseLeave={e => { e.currentTarget.style.color = muted; }}
                >
                  Bypass authentication
                </button>
                <button
                  type="button"
                  onClick={() => {
                    devDemoLogin();
                    onClose();
                  }}
                  style={{ ...textBtnStyle, textDecoration: 'underline' }}
                  onMouseEnter={e => { e.currentTarget.style.color = fg; }}
                  onMouseLeave={e => { e.currentTarget.style.color = muted; }}
                >
                  Local access
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
