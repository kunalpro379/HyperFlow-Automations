import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Key,
  Layers,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';

export default function ProfileView({
  user,
  license,
  isBypassed,
  theme = 'light',
  onToggleTheme,
  onBack,
  onOpenSettings,
  onOpenAuth,
  onLogout,
}) {
  const isDark = theme === 'dark';
  const [section, setSection] = useState('account');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProfile, setActiveProfile] = useState(
    () => localStorage.getItem('hyperflow_active_profile') || 'default'
  );
  const [displayName, setDisplayName] = useState(
    user?.displayName || user?.username || 'Hyperflow Developer'
  );
  const [teamName, setTeamName] = useState('My Team');
  const [savedNotice, setSavedNotice] = useState('');

  const bgPage = isDark ? '#0d0d10' : '#f8f9fa';
  const bgSidebar = isDark ? '#111115' : '#ffffff';
  const bgCard = isDark ? '#16161b' : '#ffffff';
  const borderCol = isDark ? '#27272e' : '#e5e7eb';
  const textMain = isDark ? '#f4f4f5' : '#111827';
  const textMuted = isDark ? '#a1a1aa' : '#6b7280';

  const email = user?.email || user?.username || 'local@hyperflow.in';
  const initials = (displayName || email)
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const profilesList = [
    {
      id: 'default',
      name: 'Default Workspace',
      desc: 'Standard full-stack coding, workflow canvas, and browser automation.',
      badge: 'Primary',
    },
    {
      id: 'harness2',
      name: 'Harness² Self-Improving',
      desc: 'Enables recursive Propose–Probe–Compose sweeps & .agents/ evolution.',
      badge: 'Adaptive',
    },
    {
      id: 'browser',
      name: 'Browser & Selector Studio',
      desc: 'Tuned for Playwright codegen, DOM filtering, and Extension bridge.',
      badge: 'Automation',
    },
  ];

  const navItems = [
    { id: 'account', label: 'Account & Identity' },
    { id: 'profiles', label: 'Workspace Profiles' },
    { id: 'plan', label: 'Plan & Usage' },
    { id: 'security', label: 'Authentication & Keys' },
  ].filter(item => item.label.toLowerCase().includes(searchQuery.toLowerCase()));

  const cardStyle = {
    background: bgCard,
    border: `1px solid ${borderCol}`,
    borderRadius: '10px',
    padding: '20px',
    marginBottom: '18px',
  };

  const handleSaveIdentity = () => {
    setSavedNotice('Profile preferences updated');
    setTimeout(() => setSavedNotice(''), 2200);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: bgPage,
        color: textMain,
        display: 'flex',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* Left Navigation Sidebar */}
      <aside
        style={{
          width: '248px',
          backgroundColor: bgSidebar,
          borderRight: `1px solid ${borderCol}`,
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 12px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <button
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '7px',
              border: `1px solid ${borderCol}`,
              background: isDark ? '#1c1c22' : '#f3f4f6',
              color: textMain,
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
          <span style={{ fontSize: '11px', color: textMuted, fontWeight: 600 }}>PROFILE</span>
        </div>

        <div style={{ position: 'relative', marginBottom: '14px' }}>
          <Search
            size={13}
            style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: textMuted }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search profile"
            style={{
              width: '100%',
              padding: '7px 10px 7px 30px',
              borderRadius: '7px',
              border: `1px solid ${borderCol}`,
              background: bgPage,
              color: textMain,
              fontSize: '12.5px',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
          {navItems.map(item => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: active ? (isDark ? '#27272f' : '#eceef1') : 'transparent',
                  color: active ? textMain : textMuted,
                  fontSize: '13px',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div style={{ borderTop: `1px solid ${borderCol}`, paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button
            onClick={onOpenSettings}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '7px',
              border: `1px solid ${borderCol}`,
              background: isDark ? '#1c1c22' : '#f3f4f6',
              color: textMain,
              fontSize: '12.5px',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Settings size={13} />
            <span>Open Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Scrollable Profile Content */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '32px 48px' }}>
        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          {/* Account Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#22c55e',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '17px',
                  fontWeight: 700,
                }}
              >
                {initials}
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>{displayName}</h1>
                <div style={{ fontSize: '13px', color: textMuted, marginTop: '2px' }}>
                  {email} • {teamName}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={onToggleTheme}
                style={{
                  padding: '7px 12px',
                  borderRadius: '7px',
                  border: `1px solid ${borderCol}`,
                  background: bgCard,
                  color: textMain,
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {isDark ? 'Light Theme' : 'Dark Theme'}
              </button>
              {user && (
                <button
                  onClick={onLogout}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: '7px',
                    border: `1px solid ${borderCol}`,
                    background: bgCard,
                    color: '#ef4444',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={13} />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          {savedNotice && (
            <div
              style={{
                marginBottom: '14px',
                padding: '9px 12px',
                borderRadius: '8px',
                background: 'rgba(34, 197, 94, 0.12)',
                border: '1px solid rgba(34, 197, 94, 0.35)',
                color: '#16a34a',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {savedNotice}
            </div>
          )}

          {/* Account & Identity */}
          <h2 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 10px' }}>Account & Identity</h2>
          <div style={cardStyle}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: textMuted, marginBottom: '6px', fontWeight: 500 }}>
                  Display name
                </label>
                <input
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '7px',
                    border: `1px solid ${borderCol}`,
                    background: bgPage,
                    color: textMain,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: textMuted, marginBottom: '6px', fontWeight: 500 }}>
                  Team / Organization
                </label>
                <input
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '7px',
                    border: `1px solid ${borderCol}`,
                    background: bgPage,
                    color: textMain,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: textMuted }}>
                Status: <strong style={{ color: '#16a34a' }}>{isBypassed ? 'Developer Bypass Active' : 'Authenticated'}</strong>
              </span>
              <button
                onClick={handleSaveIdentity}
                style={{
                  padding: '7px 14px',
                  borderRadius: '7px',
                  border: 'none',
                  background: isDark ? '#ffffff' : '#111827',
                  color: isDark ? '#111827' : '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save Changes
              </button>
            </div>
          </div>

          {/* Workspace Profiles */}
          <h2 style={{ fontSize: '15px', fontWeight: 600, margin: '22px 0 10px' }}>Profiles</h2>
          <div style={cardStyle}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {profilesList.map(prof => {
                const isSelected = activeProfile === prof.id;
                return (
                  <div
                    key={prof.id}
                    onClick={() => {
                      setActiveProfile(prof.id);
                      localStorage.setItem('hyperflow_active_profile', prof.id);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      border: `1px solid ${isSelected ? '#2563eb' : borderCol}`,
                      background: isSelected ? (isDark ? 'rgba(37,99,235,0.12)' : '#eff6ff') : bgPage,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Layers size={15} color={isSelected ? '#2563eb' : textMuted} />
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{prof.name}</div>
                        <div style={{ fontSize: '12px', color: textMuted }}>{prof.desc}</div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: isSelected ? '#2563eb' : bgCard,
                        color: isSelected ? '#ffffff' : textMuted,
                        border: `1px solid ${isSelected ? '#2563eb' : borderCol}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {isSelected && <Check size={11} />}
                      <span>{isSelected ? 'Active' : prof.badge}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plan Information & Usage (Matching Image 3) */}
          <h2 style={{ fontSize: '15px', fontWeight: 600, margin: '22px 0 10px' }}>Plan information</h2>
          <div style={cardStyle}>
            <span
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '6px',
                background: isDark ? '#27272e' : '#f3f4f6',
                color: textMuted,
                marginBottom: '10px',
              }}
            >
              Current plan
            </span>
            <div style={{ fontSize: '17px', fontWeight: 700 }}>
              {isBypassed ? 'Developer Unrestricted' : license?.allowed ? 'Free Trial (7-Day)' : 'Free'}
            </div>
            <div style={{ fontSize: '12.5px', color: textMuted, margin: '4px 0 14px' }}>
              {email} - {teamName}
            </div>
            <button
              onClick={onOpenAuth}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: isDark ? '#ffffff' : '#111827',
                color: isDark ? '#111827' : '#ffffff',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>Manage account & access</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          <h2 style={{ fontSize: '15px', fontWeight: 600, margin: '22px 0 4px' }}>Usage</h2>
          <div style={{ fontSize: '12.5px', color: textMuted, marginBottom: '10px' }}>Quota resets daily/weekly.</div>
          <div style={cardStyle}>
            {[
              { label: 'Daily quota usage', reset: 'Resets in 18h • 0% used', pct: 2 },
              { label: 'Weekly quota usage', reset: 'Resets in 6d • 4% used', pct: 4 },
              { label: 'Harness² adaptation runs', reset: 'Unlimited local mode • 12% used', pct: 12 },
            ].map(row => (
              <div key={row.label} style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 500 }}>{row.label}</span>
                  <span style={{ color: textMuted }}>{row.reset}</span>
                </div>
                <div style={{ height: '6px', borderRadius: '999px', background: isDark ? '#27272e' : '#e5e7eb', overflow: 'hidden' }}>
                  <div style={{ width: `${row.pct}%`, height: '100%', background: '#2563eb', borderRadius: '999px' }} />
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: `1px solid ${borderCol}`, fontSize: '13px' }}>
              <span style={{ fontWeight: 500 }}>Extra usage balance</span>
              <span style={{ fontWeight: 600 }}>$0.00</span>
            </div>
          </div>

          {/* Connected Authentication */}
          <h2 style={{ fontSize: '15px', fontWeight: 600, margin: '22px 0 10px' }}>Authentication & Keys</h2>
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Key size={16} color="#2563eb" />
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Hyperflow Access & OAuth</div>
                  <div style={{ fontSize: '12px', color: textMuted }}>GitHub, Google, and Local Developer Bypass</div>
                </div>
              </div>
              <button
                onClick={onOpenAuth}
                style={{
                  padding: '7px 12px',
                  borderRadius: '7px',
                  border: `1px solid ${borderCol}`,
                  background: bgPage,
                  color: textMain,
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Open Auth Portal
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
