import React, { useState } from 'react';
import LowPolyBackground from './LowPolyBackground';
import {
  FilePlus,
  FolderOpen,
  GitBranch,
  Play,
  Globe,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Workflow,
  ArrowRight,
  Code2,
  Terminal,
  Layers,
  Cpu,
  Monitor,
  User,
  LogIn
} from 'lucide-react';

export default function VSCodeWelcomeView({
  onNewWorkflow,
  onOpenProject,
  projects = [],
  user,
  license,
  onOpenAuth,
  showOnStartup,
  setShowOnStartup
}) {
  const [selectedWalkthrough, setSelectedWalkthrough] = useState('agents');

  const openWebsiteAuth = () => {
    const targetUrl = 'https://hyperflow.in/#waitlist';
    if (typeof window !== 'undefined' && window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(targetUrl);
    } else {
      window.open(targetUrl, '_blank');
    }
  };

  const walkthroughs = [
    {
      id: 'agents',
      title: 'Get started with Hyperflow Agents',
      tag: 'Core',
      badgeColor: '#0284c7',
      desc: 'Build multi-step autonomous LLM pipelines with planning, self-recovery, and MCP tooling.',
      icon: Sparkles
    },
    {
      id: 'browser',
      title: 'Browser & Chrome Automation',
      tag: 'New',
      badgeColor: '#10b981',
      desc: 'Drive persistent ChromeSessions, web forms, scraping, and live visual element recording.',
      icon: Globe
    },
    {
      id: 'windows',
      title: 'Windows Desktop Automation',
      tag: 'OS',
      badgeColor: '#8b5cf6',
      desc: 'Control Windows apps, UI elements, keyboard shortcuts, mouse events, and clipboard.',
      icon: Monitor
    },
    {
      id: 'mcp',
      title: 'Connect Native MCP Servers',
      tag: 'Ext',
      badgeColor: '#f59e0b',
      desc: 'Integrate Excel, Playwright, Filesystem, Slack, and external MCP agents with zero latency.',
      icon: Layers
    }
  ];

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: '#ffffff',
        color: '#1e293b',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflowY: 'auto',
        boxSizing: 'border-box',
        position: 'relative'
      }}
    >
      {/* 3D Low-Poly Architectural Faceted Background from Hyperflow Website */}
      <LowPolyBackground isDark={false} />

      {/* Editor Tab Strip (VS Code Welcome Tab) */}
      <div
        style={{
          height: '36px',
          backgroundColor: 'rgba(248, 250, 252, 0.85)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          padding: '0 8px',
          gap: '2px',
          flexShrink: 0,
          position: 'relative',
          zIndex: 10
        }}
      >
        <div
          style={{
            height: '35px',
            backgroundColor: '#ffffff',
            borderRight: '1px solid #e2e8f0',
            borderLeft: '1px solid #e2e8f0',
            borderTop: '2px solid #0284c7',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            fontWeight: 600,
            color: '#0f172a'
          }}
        >
          <img
            src="/HyperflowLogo.png"
            alt="Logo"
            style={{ width: '15px', height: '15px', objectFit: 'contain' }}
          />
          <span>Welcome</span>
        </div>
      </div>

      {/* Main Container */}
      <div
        style={{
          maxWidth: '1080px',
          width: '100%',
          margin: '0 auto',
          padding: '48px 36px 32px 36px',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          position: 'relative',
          zIndex: 5
        }}
      >
        {/* Hero Header */}
        <div style={{ marginBottom: '36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
            <img
              src="/HyperflowLogo.png"
              alt="Hyperflow Logo"
              style={{ width: '48px', height: '48px', objectFit: 'contain' }}
            />
            <div>
              <h1
                style={{
                  fontSize: '32px',
                  fontWeight: 700,
                  color: '#0f172a',
                  letterSpacing: '-0.03em',
                  margin: 0,
                  lineHeight: 1.15
                }}
              >
                Hyperflow Studio
              </h1>
              <p
                style={{
                  fontSize: '14px',
                  color: '#64748b',
                  margin: '4px 0 0 0',
                  fontWeight: 400
                }}
              >
                Autonomous agentic automation & visual orchestrator
              </p>
            </div>
          </div>

          {/* Authentication Banner if not logged in */}
          {!user && (
            <div
              style={{
                marginTop: '20px',
                padding: '14px 18px',
                borderRadius: '8px',
                backgroundColor: '#f0f9ff',
                border: '1px solid #bae6fd',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <LogIn size={16} />
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0369a1' }}>
                    Sign in with your hyperflow.in account
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#0284c7', marginTop: '2px' }}>
                    Authenticate with Google or GitHub on hyperflow.in to activate your 7-day trial and sync cloud workflows.
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={openWebsiteAuth}
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 1px 3px rgba(2, 132, 199, 0.3)',
                    transition: 'all 0.15s'
                  }}
                >
                  <Globe size={13} />
                  <span>Login on hyperflow.in</span>
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>
          )}

          {user && (
            <div
              style={{
                marginTop: '16px',
                padding: '10px 14px',
                borderRadius: '6px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700
                  }}
                >
                  {(user.displayName || user.username || user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a' }}>
                    {user.displayName || user.username || user.email}
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '8px' }}>
                    (Personal Workspace)
                  </span>
                </div>
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: '12px',
                  backgroundColor: license?.allowed ? '#ecfdf5' : '#fef2f2',
                  color: license?.allowed ? '#059669' : '#dc2626',
                  border: `1px solid ${license?.allowed ? '#a7f3d0' : '#fecaca'}`
                }}
              >
                {license?.allowed ? `${license?.trialDaysLeft ?? 7}D Trial Active` : 'Trial Expired'}
              </span>
            </div>
          )}
        </div>

        {/* 2-Column Grid (VS Code Layout) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '48px',
            flex: 1
          }}
        >
          {/* Left Column: Start & Recent */}
          <div>
            {/* Start Section */}
            <div style={{ marginBottom: '32px' }}>
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '14px'
                }}
              >
                Start
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  onClick={onNewWorkflow}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid transparent',
                    backgroundColor: 'transparent',
                    color: '#0284c7',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <FilePlus size={16} />
                  <span>New Workflow...</span>
                </button>

                <button
                  onClick={() => onOpenProject(null)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid transparent',
                    backgroundColor: 'transparent',
                    color: '#0284c7',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <FolderOpen size={16} />
                  <span>Open Project Folder...</span>
                </button>

                <button
                  onClick={openWebsiteAuth}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid transparent',
                    backgroundColor: 'transparent',
                    color: '#0284c7',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <Globe size={16} />
                  <span>Explore Cloud Templates (hyperflow.in)...</span>
                </button>
              </div>
            </div>

            {/* Recent Section */}
            <div>
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#475569',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '14px'
                }}
              >
                Recent
              </h2>

              {projects.length === 0 ? (
                <div style={{ fontSize: '12.5px', color: '#94a3b8', fontStyle: 'italic', padding: '4px 12px' }}>
                  No recent workflows opened yet
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {projects.slice(0, 6).map((proj) => (
                    <div
                      key={proj.id}
                      onClick={() => onOpenProject(proj)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        transition: 'all 0.15s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.backgroundColor = '#f1f5f9';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#0284c7' }}>
                        {proj.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {proj.directory || proj.folderPath || 'Personal / workflow'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Walkthroughs */}
          <div>
            <h2
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: '#475569',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '14px'
              }}
            >
              Walkthroughs
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {walkthroughs.map((w) => {
                const IconComponent = w.icon;
                const isSelected = selectedWalkthrough === w.id;

                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWalkthrough(w.id)}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${isSelected ? '#bae6fd' : '#e2e8f0'}`,
                      backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                    onMouseEnter={e => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                        e.currentTarget.style.borderColor = '#cbd5e1';
                      }
                    }}
                    onMouseLeave={e => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = '#ffffff';
                        e.currentTarget.style.borderColor = '#e2e8f0';
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <IconComponent size={16} color={w.badgeColor} />
                        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
                          {w.title}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: `${w.badgeColor}15`,
                          color: w.badgeColor
                        }}
                      >
                        {w.tag}
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: 1.45 }}>
                      {w.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Show welcome on startup */}
        <div
          style={{
            marginTop: '40px',
            paddingTop: '16px',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: '#64748b'
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              checked={showOnStartup}
              onChange={e => setShowOnStartup(e.target.checked)}
              style={{ cursor: 'pointer', accentColor: '#0284c7' }}
            />
            <span>Show welcome page on startup</span>
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span>Hyperflow v2.0 (Desktop Studio)</span>
            <span style={{ color: '#cbd5e1' }}>|</span>
            <a
              href="https://hyperflow.in/docs"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 500 }}
            >
              Documentation
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
