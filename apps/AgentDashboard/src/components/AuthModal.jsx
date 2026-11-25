import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Check, Key, Lock, ArrowRight, X, Laptop, Zap, CheckCircle2 } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }) {
  const { loginWithOAuth, devDemoLogin, user, license, logout, isBypassed, bypassAuthentication } = useAuth();

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 9999,
      backgroundColor: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.02)',
        color: '#0f172a',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Top Minimalist Accent Line */}
        <div style={{
          height: '3px',
          width: '100%',
          background: 'linear-gradient(90deg, #0284c7 0%, #10b981 100%)'
        }} />

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: 'none',
            borderRadius: '50%',
            width: '28px',
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#64748b',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = '#0f172a'; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
        >
          <X size={16} />
        </button>

        <div style={{ padding: '28px 32px 24px' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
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
              <div style={{ fontSize: '15px', fontWeight: 700, letterSpacing: '-0.02em', color: '#0f172a' }}>
                Hyperflow Access
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', letterSpacing: '0.02em' }}>
                {isBypassed ? 'Developer Mode (Authentication Bypassed)' : '7-Day Full Access Trial'}
              </div>
            </div>
          </div>

          {/* Quick Bypass Button for Testing */}
          <div style={{ margin: '14px 0 10px 0' }}>
            <button
              onClick={() => {
                bypassAuthentication();
                onClose();
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: isBypassed ? '#ecfdf5' : '#10b981',
                border: `1px solid ${isBypassed ? '#a7f3d0' : '#059669'}`,
                color: isBypassed ? '#065f46' : '#ffffff',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: isBypassed ? 'none' : '0 2px 6px rgba(16, 185, 129, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => { if (!isBypassed) e.currentTarget.style.background = '#059669'; }}
              onMouseLeave={e => { if (!isBypassed) e.currentTarget.style.background = '#10b981'; }}
            >
              {isBypassed ? <CheckCircle2 size={15} color="#059669" /> : <Zap size={15} />}
              <span>{isBypassed ? '✓ Authentication Bypassed (All Features Active)' : '⚡ Bypass Authentication (Developer Test Mode)'}</span>
            </button>
          </div>

          {/* Current User State Badge */}
          {user ? (
            <div style={{
              margin: '12px 0',
              padding: '16px',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#64748b', fontWeight: 600, letterSpacing: '0.04em' }}>Logged in user</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a', marginTop: '2px' }}>{user.email || user.username}</div>
                </div>
                <span style={{
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  fontWeight: 600,
                  background: isBypassed || license?.allowed ? '#ecfdf5' : '#fef2f2',
                  color: isBypassed || license?.allowed ? '#059669' : '#dc2626',
                  border: `1px solid ${isBypassed || license?.allowed ? '#a7f3d0' : '#fecaca'}`
                }}>
                  {isBypassed ? 'Unrestricted Access' : (license?.allowed ? `${license?.trialDaysLeft ?? 7}d Remaining` : 'Trial Expired')}
                </span>
              </div>

              {/* Comprehensive Trial Timeline Breakdown */}
              <div style={{
                marginTop: '12px',
                padding: '10px 12px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '11.5px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Trial Started:</span>
                  <strong style={{ color: '#0f172a' }}>
                    {license?.trialStartedAt || user?.trialStartedAt
                      ? new Date(license?.trialStartedAt || user?.trialStartedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : 'Recently'}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                  <span>Trial Ending On:</span>
                  <strong style={{ color: isBypassed || license?.allowed ? '#0284c7' : '#dc2626' }}>
                    {isBypassed ? 'Unrestricted (Test Mode)' : (license?.trialEndsAt || user?.trialEndsAt
                      ? new Date(license?.trialEndsAt || user?.trialEndsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                      : 'In 30 Days')}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', borderTop: '1px dashed #e2e8f0', paddingTop: '6px' }}>
                  <span>Time Remaining:</span>
                  <span style={{ color: isBypassed || license?.allowed ? '#059669' : '#dc2626', fontWeight: 600 }}>
                    {isBypassed ? 'Infinite (Bypassed)' : (license?.allowed
                      ? `${license?.trialDaysLeft ?? 0} Days, ${license?.trialHoursLeft ?? 0} Hours`
                      : 'Expired')}
                  </span>
                </div>
              </div>

              {/* Expired / Test Mode Notice (Pricing removed) */}
              {!isBypassed && !license?.allowed && (
                <div style={{
                  marginTop: '14px',
                  padding: '12px',
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px'
                }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#166534', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={13} color="#16a34a" /> Developer Testing Mode Available
                  </div>
                  <div style={{ fontSize: '11px', color: '#15803d', marginTop: '4px', lineHeight: 1.4 }}>
                    Use the <strong>Bypass Authentication</strong> button to continue testing all features without subscription limits.
                  </div>
                </div>
              )}

              <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                <button
                  onClick={logout}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: '8px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#64748b',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.color = '#0f172a'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.color = '#64748b'; }}
                >
                  Sign Out
                </button>
                <button
                  onClick={onClose}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: '8px',
                    background: '#0f172a',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1e293b'}
                  onMouseLeave={e => e.currentTarget.style.background = '#0f172a'}
                >
                  Enter Workspace
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Monochromatic Notice */}
              <div style={{
                margin: '14px 0 18px',
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                color: '#64748b',
                lineHeight: 1.5
              }}>
                Sign in with <strong style={{ color: '#0f172a' }}>GitHub</strong> or <strong style={{ color: '#0f172a' }}>Google</strong> to activate your unique 7-day free trial on the central authentication cluster.
              </div>

              {/* OAuth Sign-in Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Official hyperflow.in Web Portal Authentication */}
                <button
                  onClick={() => {
                    const websiteUrl = 'https://www.hyperflow.in';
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
                    padding: '11px 16px',
                    borderRadius: '8px',
                    background: '#0284c7',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#0369a1'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#0284c7'; }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                  </svg>
                  <span>Authenticate on hyperflow.in</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0', gap: '8px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                  <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 500 }}>or direct provider</span>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                </div>

                <button
                  onClick={() => loginWithOAuth('github')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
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
                    padding: '10px 16px',
                    borderRadius: '8px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#94a3b8'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/>
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0', gap: '8px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                  <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 500 }}>or local access</span>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                </div>

                {/* Instant Guest / Offline Developer Mode Login */}
                <button
                  onClick={() => {
                    devDemoLogin();
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '11px 16px',
                    borderRadius: '8px',
                    background: '#10b981',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#059669'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = '#10b981'; }}
                >
                  <ShieldCheck size={16} />
                  <span>Instant Login (Offline / Developer Mode)</span>
                </button>
              </div>
            </>
          )}

          {/* Footer Guarantee */}
          <div style={{
            marginTop: '20px',
            paddingTop: '12px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '10.5px',
            color: '#94a3b8',
            letterSpacing: '0.02em'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Lock size={11} color="#64748b" /> RSA Keycloak Token
            </span>
            <span>AuthServer (8080)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
