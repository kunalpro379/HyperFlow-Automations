import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Check, Key, Lock, ArrowRight, X, Laptop } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }) {
  const { loginWithOAuth, user, license, logout } = useAuth();

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '460px',
        backgroundColor: '#0a0a0a',
        borderRadius: '0px',
        border: '1px solid #2a2a2a',
        boxShadow: '0 30px 60px rgba(0, 0, 0, 0.9)',
        color: '#ffffff',
        position: 'relative'
      }}>
        {/* Top Minimalist Line */}
        <div style={{
          height: '2px',
          width: '100%',
          background: '#ffffff'
        }} />

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: '1px solid #333333',
            borderRadius: '0px',
            width: '28px',
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#888888',
            cursor: 'pointer'
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#ffffff'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#888888'; e.currentTarget.style.borderColor = '#333333'; }}
        >
          <X size={14} />
        </button>

        <div style={{ padding: '32px' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <img
              src="/HyperflowLogo.png"
              alt="Hyperflow Logo"
              style={{
                width: '32px',
                height: '32px',
                objectFit: 'contain'
              }}
            />
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff', textTransform: 'uppercase' }}>
                HYPERFLOW ACCESS
              </div>
              <div style={{ fontSize: '11px', color: '#777777', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Central Keycloak 7-Day Trial
              </div>
            </div>
          </div>

          {/* Current User State Badge */}
          {user ? (
            <div style={{
              margin: '20px 0',
              padding: '16px',
              borderRadius: '0px',
              background: '#050505',
              border: `1px solid ${license?.allowed ? '#222222' : '#ffffff'}`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#666666', fontWeight: 700, letterSpacing: '0.05em' }}>Logged in user</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#ffffff', marginTop: '2px' }}>{user.email || user.username}</div>
                </div>
                <span style={{
                  padding: '3px 9px',
                  borderRadius: '0px',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  background: license?.allowed ? '#ffffff' : '#000000',
                  color: license?.allowed ? '#000000' : '#ffffff',
                  border: '1px solid #ffffff'
                }}>
                  {license?.allowed ? `${license?.trialDaysLeft ?? 7}D TRIAL ACTIVE` : 'TRIAL EXPIRED'}
                </span>
              </div>

              {/* Expired Details & Purchase Prompt */}
              {!license?.allowed && (
                <div style={{
                  marginTop: '16px',
                  padding: '14px',
                  background: '#0f0f0f',
                  border: '1px solid #333333',
                  borderRadius: '0px'
                }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Lock size={13} color="#ffffff" /> 7-Day Free Trial Ended
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#aaaaaa', marginTop: '6px', lineHeight: 1.5 }}>
                    Your evaluation license on <strong>Hyperflow</strong> has expired. Automation executions, live streams, and workflow triggers are currently locked.
                  </div>
                  <div style={{ marginTop: '12px', borderTop: '1px solid #222222', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#777777' }}>
                    <div><strong>User ID:</strong> {user.keycloakId || user.email}</div>
                    <div><strong>Status:</strong> License Blocked / Subscription Required</div>
                    <div><strong>Plan Required:</strong> Starter ($10/mo) or Pro ($49/mo)</div>
                  </div>
                  <a
                    href="#pricing"
                    onClick={(e) => {
                      e.preventDefault();
                      onClose();
                      window.location.hash = 'pricing';
                      window.dispatchEvent(new CustomEvent('open-pricing-tab'));
                    }}
                    style={{
                      marginTop: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '10px 14px',
                      background: '#ffffff',
                      color: '#000000',
                      border: '1px solid #ffffff',
                      fontSize: '12px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      textDecoration: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <span>Purchase Subscription</span>
                    <ArrowRight size={13} strokeWidth={2.5} />
                  </a>
                </div>
              )}

              <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                <button
                  onClick={logout}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '0px',
                    background: '#0a0a0a',
                    border: '1px solid #333333',
                    color: '#888888',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}
                >
                  Sign Out
                </button>
                {license?.allowed && (
                  <button
                    onClick={onClose}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '0px',
                      background: '#ffffff',
                      border: '1px solid #ffffff',
                      color: '#000000',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em'
                    }}
                  >
                    Enter Workspace
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Monochromatic Notice */}
              <div style={{
                margin: '18px 0 20px',
                padding: '12px 14px',
                borderRadius: '0px',
                background: '#050505',
                border: '1px solid #222222',
                fontSize: '12px',
                color: '#aaaaaa',
                lineHeight: 1.5
              }}>
                Sign in with <strong style={{ color: '#fff' }}>GitHub</strong> or <strong style={{ color: '#fff' }}>Google</strong> to activate your unique 7-day free trial on the central authentication cluster.
              </div>

              {/* OAuth Sign-in Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Official hyperflow.in Web Portal Authentication */}
                <button
                  onClick={() => {
                    const websiteUrl = 'https://hyperflow.in/#waitlist';
                    if (window.electronAPI?.openExternal) {
                      window.electronAPI.openExternal(websiteUrl);
                    } else {
                      window.open(websiteUrl, '_blank');
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '12px 18px',
                    borderRadius: '0px',
                    background: '#0284c7',
                    border: '1px solid #38bdf8',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    boxShadow: '0 2px 10px rgba(2, 132, 199, 0.4)'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#0369a1'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#0284c7'; }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                  </svg>
                  <span>Authenticate on hyperflow.in</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0', gap: '8px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#262626' }} />
                  <span style={{ fontSize: '10px', color: '#666', textTransform: 'uppercase', letterSpacing: '0.05em' }}>or direct provider</span>
                  <div style={{ flex: 1, height: '1px', background: '#262626' }} />
                </div>

                <button
                  onClick={() => loginWithOAuth('github')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '11px 18px',
                    borderRadius: '0px',
                    background: '#141414',
                    border: '1px solid #333333',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#222222'; e.currentTarget.style.borderColor = '#ffffff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#141414'; e.currentTarget.style.borderColor = '#333333'; }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
                  </svg>
                  <span>Continue with GitHub</span>
                </button>

                <button
                  onClick={() => loginWithOAuth('google')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '11px 18px',
                    borderRadius: '0px',
                    background: '#141414',
                    border: '1px solid #333333',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#222222'; e.currentTarget.style.borderColor = '#ffffff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#141414'; e.currentTarget.style.borderColor = '#333333'; }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </div>
            </>
          )}

          {/* Footer Guarantee */}
          <div style={{
            marginTop: '22px',
            paddingTop: '14px',
            borderTop: '1px solid #1a1a1a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '10.5px',
            color: '#666666',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Lock size={11} color="#ffffff" /> RSA Keycloak Token
            </span>
            <span>AuthServer (8080)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
