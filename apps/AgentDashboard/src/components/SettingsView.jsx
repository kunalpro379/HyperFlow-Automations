import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Search,
  Sparkles,
  User,
} from 'lucide-react';

const DEFAULT_PREFS = {
  galleryUrl: 'https://marketplace.hyperflow.in/gallery',
  itemUrl: 'https://marketplace.hyperflow.in/item',
  enableAcp: true,
  shareTerminal: true,
  shareEdits: true,
  dotGrid: true,
  explainInlayHint: true,
  inlayShortcuts: false,
  selectionPopup: true,
  scrollNextDiff: false,
  agentDiffZones: true,
  tabAggression: 'Medium',
  clipboardContext: false,
  completionMode: 'Supercomplete',
  tabToImport: true,
  tabToJump: true,
  bgCascade: true,
  arenaFullscreen: false,
  autoMemories: true,
  autoOpenEdited: true,
  browserPreview: true,
  webTools: true,
  explainCurrentConv: false,
  readHarnessConfig: true,
  detectProxy: false,
  maxWorkspaceFiles: 5000,
};

function ToggleSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: '40px',
        height: '22px',
        borderRadius: '999px',
        border: 'none',
        padding: '2px',
        cursor: 'pointer',
        background: checked ? '#2563eb' : '#cbd5e1',
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.15s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }}
      />
    </button>
  );
}

export default function SettingsView({
  theme = 'light',
  onToggleTheme,
  workflowTitle = 'Research & automate',
  setWorkflowTitle,
  onBack,
  onOpenProfile,
  onOpenAuth,
  user,
  license,
  isBypassed,
  initialSection = 'general',
}) {
  const isDark = theme === 'dark';
  const [activeNav, setActiveNav] = useState(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [agentSearch, setAgentSearch] = useState('');
  const [enabledAgents, setEnabledAgents] = useState({
    hyperflow_local: true,
    harness_square: true,
    claude_agent: false,
    codex: false,
    antigravity: false,
    auggie: false,
  });

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('hyperflow_ui_settings') || '{}');
      return { ...DEFAULT_PREFS, ...saved };
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('hyperflow_ui_settings', JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  const setPref = (key, val) => setPrefs(prev => ({ ...prev, [key]: val }));

  const bgPage = isDark ? '#0d0d10' : '#f8f9fa';
  const bgSidebar = isDark ? '#111115' : '#ffffff';
  const bgCard = isDark ? '#16161b' : '#ffffff';
  const borderCol = isDark ? '#27272e' : '#e5e7eb';
  const textMain = isDark ? '#f4f4f5' : '#111827';
  const textMuted = isDark ? '#a1a1aa' : '#6b7280';

  const navGroups = [
    {
      header: null,
      items: [
        { id: 'general', label: 'General' },
        { id: 'plan', label: 'Plan information' },
        { id: 'extensions', label: 'Extensions' },
        { id: 'agents', label: 'Agents' },
      ],
    },
    {
      header: 'Editor',
      items: [
        { id: 'ui', label: 'User interface' },
        { id: 'tab', label: 'Hyperflow Tab' },
        { id: 'shortcuts', label: 'Shortcuts' },
      ],
    },
    {
      header: 'Harness & Cascade',
      items: [
        { id: 'configuration', label: 'Configuration' },
        { id: 'customizations', label: 'Customizations' },
        { id: 'advanced', label: 'Advanced' },
      ],
    },
  ];

  const agentsCatalog = [
    { id: 'hyperflow_local', name: 'Hyperflow Local', desc: 'Coding & automation agent via Harness CLI', badge: 'HL' },
    { id: 'harness_square', name: 'Harness² Adaptive', desc: 'Recursive Propose–Probe–Compose self-improvement', badge: 'H²' },
    { id: 'claude_agent', name: 'Claude Agent', desc: 'ACP wrapper for Anthropic Claude', badge: 'CA' },
    { id: 'codex', name: 'Codex', desc: 'ACP adapter for OpenAI coding assistant', badge: 'CX' },
    { id: 'antigravity', name: 'Google Antigravity', desc: 'Google agentic coding assistant', badge: 'AG' },
    { id: 'auggie', name: 'Auggie CLI', desc: 'Context-indexed codebase assistant', badge: 'AU' },
  ].filter(a => a.name.toLowerCase().includes(agentSearch.toLowerCase()));

  const q = searchQuery.toLowerCase();
  const matches = (...words) => !q || words.some(w => w.toLowerCase().includes(q));

  const cardStyle = {
    background: bgCard,
    border: `1px solid ${borderCol}`,
    borderRadius: '10px',
    overflow: 'hidden',
    marginBottom: '22px',
  };

  const rowStyle = (isLast = false) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '15px 18px',
    borderBottom: isLast ? 'none' : `1px solid ${borderCol}`,
  });

  const actionBtnStyle = {
    padding: '6px 12px',
    borderRadius: '7px',
    border: `1px solid ${borderCol}`,
    background: bgPage,
    color: textMain,
    fontSize: '12.5px',
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  const scrollTo = id => {
    setActiveNav(id);
    document.getElementById(`settings-sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const email = user?.email || user?.username || 'local@hyperflow.in';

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
          <span style={{ fontSize: '11px', color: textMuted, fontWeight: 600 }}>SETTINGS</span>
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
            placeholder="Search settings"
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

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {navGroups.map((grp, gi) => (
            <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {grp.header && (
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: textMuted, padding: '4px 10px' }}>
                  {grp.header}
                </div>
              )}
              {grp.items.map(item => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => scrollTo(item.id)}
                    style={{
                      textAlign: 'left',
                      padding: '7px 10px',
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
          ))}
        </div>

        <div style={{ borderTop: `1px solid ${borderCol}`, paddingTop: '10px' }}>
          <button
            onClick={onOpenProfile}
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
            <User size={13} />
            <span>Open Profile & Account</span>
          </button>
        </div>
      </aside>

      {/* Main Scrollable Settings Pane */}
      <main style={{ flex: 1, overflowY: 'auto', padding: '32px 52px' }}>
        <div style={{ maxWidth: '740px', margin: '0 auto' }}>
          {/* General */}
          {matches('general', 'theme', 'workflow', 'profile') && (
            <section id="settings-sec-general">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>General</h2>
              <div style={cardStyle}>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Workflow name</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Display name for the active automation canvas</div>
                  </div>
                  <input
                    value={workflowTitle}
                    onChange={e => setWorkflowTitle?.(e.target.value)}
                    style={{
                      width: '230px',
                      padding: '7px 10px',
                      borderRadius: '7px',
                      border: `1px solid ${borderCol}`,
                      background: bgPage,
                      color: textMain,
                      fontSize: '13px',
                    }}
                  />
                </div>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Theme appearance</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Switch between Light and Dark workspace palettes</div>
                  </div>
                  <button onClick={onToggleTheme} style={actionBtnStyle}>
                    {isDark ? 'Switch to Light' : 'Switch to Dark'}
                  </button>
                </div>
                <div style={rowStyle(true)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Account & Profile settings</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Manage your identity, team profiles, and OAuth login</div>
                  </div>
                  <button onClick={onOpenProfile} style={actionBtnStyle}>
                    Open Profile
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Plan Information & Usage */}
          {matches('plan', 'usage', 'quota', 'trial') && (
            <section id="settings-sec-plan">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Plan information</h2>
              <div style={{ ...cardStyle, padding: '18px' }}>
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
                  {isBypassed ? 'Developer Mode' : license?.allowed ? 'Free Trial' : 'Free'}
                </div>
                <div style={{ fontSize: '12.5px', color: textMuted, margin: '4px 0 14px' }}>{email} - My Team</div>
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
                  <span>Purchase / Manage Access</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>

              <h3 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 4px' }}>Usage</h3>
              <div style={{ fontSize: '12px', color: textMuted, marginBottom: '10px' }}>Quota resets daily/weekly.</div>
              <div style={{ ...cardStyle, padding: '18px' }}>
                {[
                  { label: 'Daily quota usage', info: '0% used', pct: 2 },
                  { label: 'Weekly quota usage', info: '4% used', pct: 4 },
                ].map(item => (
                  <div key={item.label} style={{ marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 500 }}>{item.label}</span>
                      <span style={{ color: textMuted }}>{item.info}</span>
                    </div>
                    <div style={{ height: '6px', borderRadius: '999px', background: isDark ? '#27272e' : '#e5e7eb', overflow: 'hidden' }}>
                      <div style={{ width: `${item.pct}%`, height: '100%', background: '#2563eb' }} />
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', paddingTop: '6px', borderTop: `1px solid ${borderCol}` }}>
                  <span>Extra usage balance</span>
                  <strong>$0.00</strong>
                </div>
              </div>
            </section>
          )}

          {/* Extensions */}
          {matches('extensions', 'marketplace', 'gallery') && (
            <section id="settings-sec-extensions">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Extensions</h2>
              <div style={cardStyle}>
                <div style={{ padding: '16px 18px', borderBottom: `1px solid ${borderCol}` }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Marketplace extension gallery service URL</div>
                  <div style={{ fontSize: '12px', color: textMuted, margin: '4px 0 10px' }}>
                    Base URL for marketplace search results.
                  </div>
                  <input
                    value={prefs.galleryUrl}
                    onChange={e => setPref('galleryUrl', e.target.value)}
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
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Marketplace gallery item URL</div>
                  <div style={{ fontSize: '12px', color: textMuted, margin: '4px 0 10px' }}>
                    Base URL on each extension detail page.
                  </div>
                  <input
                    value={prefs.itemUrl}
                    onChange={e => setPref('itemUrl', e.target.value)}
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
            </section>
          )}

          {/* Agents */}
          {matches('agents', 'acp', 'harness', 'claude', 'codex', 'antigravity') && (
            <section id="settings-sec-agents">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Agents</h2>
              <div style={{ ...cardStyle, padding: '16px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Enable ACP</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Agents can be instantiated through the Agent Client Protocol</div>
                  </div>
                  <ToggleSwitch checked={prefs.enableAcp} onChange={v => setPref('enableAcp', v)} />
                </div>

                <input
                  value={agentSearch}
                  onChange={e => setAgentSearch(e.target.value)}
                  placeholder="Search agents..."
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '7px',
                    border: `1px solid ${borderCol}`,
                    background: bgPage,
                    color: textMain,
                    fontSize: '12.5px',
                    marginBottom: '12px',
                    boxSizing: 'border-box',
                  }}
                />

                <div style={{ border: `1px solid ${borderCol}`, borderRadius: '8px', overflow: 'hidden' }}>
                  {agentsCatalog.map((agent, idx) => {
                    const enabled = !!enabledAgents[agent.id];
                    return (
                      <div
                        key={agent.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '11px 14px',
                          borderBottom: idx === agentsCatalog.length - 1 ? 'none' : `1px solid ${borderCol}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '7px',
                              background: isDark ? '#27272e' : '#f3f4f6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: 700,
                            }}
                          >
                            {agent.badge}
                          </div>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{agent.name}</div>
                            <div style={{ fontSize: '11.5px', color: textMuted }}>{agent.desc}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => setEnabledAgents(prev => ({ ...prev, [agent.id]: !prev[agent.id] }))}
                          style={{
                            padding: '5px 11px',
                            borderRadius: '6px',
                            border: `1px solid ${enabled ? 'transparent' : borderCol}`,
                            background: enabled ? 'rgba(22,163,74,0.12)' : bgPage,
                            color: enabled ? '#16a34a' : textMain,
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {enabled ? 'Enabled' : 'Enable'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={cardStyle}>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Share terminal activity</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Let agents inspect commands and output from your integrated terminal</div>
                  </div>
                  <ToggleSwitch checked={prefs.shareTerminal} onChange={v => setPref('shareTerminal', v)} />
                </div>
                <div style={rowStyle(true)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Share user edits</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Let agents observe files edited or created in your workspace</div>
                  </div>
                  <ToggleSwitch checked={prefs.shareEdits} onChange={v => setPref('shareEdits', v)} />
                </div>
              </div>
            </section>
          )}

          {/* User interface */}
          {matches('user interface', 'ui', 'inlay', 'diff', 'grid') && (
            <section id="settings-sec-ui">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>User interface</h2>
              <div style={cardStyle}>
                {[
                  ['dotGrid', 'Dot grid canvas', 'Show architectural dot grid background on the workflow canvas'],
                  ['explainInlayHint', 'Show explain problem inlay hint', 'Show inline explain problem actions on error squiggles'],
                  ['inlayShortcuts', 'Show inlay shortcuts', 'Show inline shortcut actions on empty editor lines'],
                  ['selectionPopup', 'Show selection popup', 'Show clickable shortcut popup when selecting text'],
                  ['scrollNextDiff', 'Scroll to next diff on accept', 'Automatically scroll to next diff when accepting one'],
                  ['agentDiffZones', 'Agent diff zones', 'Show interactive diff zones with accept/reject controls'],
                ].map(([key, title, desc], i, arr) => (
                  <div key={key} style={rowStyle(i === arr.length - 1)}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{title}</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>{desc}</div>
                    </div>
                    <ToggleSwitch checked={!!prefs[key]} onChange={v => setPref(key, v)} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Hyperflow Tab */}
          {matches('tab', 'supercomplete', 'clipboard', 'completion') && (
            <section id="settings-sec-tab">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Hyperflow Tab</h2>
              <div style={cardStyle}>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Aggression</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Controls how proactively Supercomplete suggests edits</div>
                  </div>
                  <select
                    value={prefs.tabAggression}
                    onChange={e => setPref('tabAggression', e.target.value)}
                    style={actionBtnStyle}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Clipboard context</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Use clipboard content as completion context</div>
                  </div>
                  <ToggleSwitch checked={prefs.clipboardContext} onChange={v => setPref('clipboardContext', v)} />
                </div>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Completion mode</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Preferred code completion experience</div>
                  </div>
                  <select
                    value={prefs.completionMode}
                    onChange={e => setPref('completionMode', e.target.value)}
                    style={actionBtnStyle}
                  >
                    <option value="Supercomplete">Supercomplete</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
                <div style={rowStyle(false)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Tab to import</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Add and update imports with a Tab keypress</div>
                  </div>
                  <ToggleSwitch checked={prefs.tabToImport} onChange={v => setPref('tabToImport', v)} />
                </div>
                <div style={rowStyle(true)}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Tab to jump</div>
                    <div style={{ fontSize: '12px', color: textMuted }}>Predict next edit location and jump with Tab</div>
                  </div>
                  <ToggleSwitch checked={prefs.tabToJump} onChange={v => setPref('tabToJump', v)} />
                </div>
              </div>
            </section>
          )}

          {/* Shortcuts */}
          {matches('shortcuts', 'keyboard', 'ctrl') && (
            <section id="settings-sec-shortcuts">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Shortcuts</h2>
              <div style={cardStyle}>
                {[
                  ['Open command', ['Ctrl', 'I']],
                  ['Open chat with Harness', ['Ctrl', 'L']],
                  ['Command palette', ['Ctrl', 'K']],
                ].map(([label, keys]) => (
                  <div key={label} style={rowStyle(false)}>
                    <span style={{ fontSize: '13.5px', fontWeight: 600 }}>{label}</span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {keys.map(k => (
                        <kbd
                          key={k}
                          style={{
                            padding: '2px 7px',
                            borderRadius: '5px',
                            border: `1px solid ${borderCol}`,
                            background: bgPage,
                            fontSize: '11.5px',
                            color: textMuted,
                          }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
                <div style={rowStyle(true)}>
                  <span style={{ fontSize: '13.5px', fontWeight: 600 }}>Reset to default shortcuts</span>
                  <button
                    onClick={() => setPrefs({ ...DEFAULT_PREFS })}
                    style={actionBtnStyle}
                  >
                    Reset defaults
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Configuration */}
          {matches('configuration', 'mcp', 'memories', 'web', 'harness', 'cascade') && (
            <section id="settings-sec-configuration">
              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Configuration</h2>
              <div style={cardStyle}>
                {[
                  ['bgCascade', 'Allow Harness in background', 'Keep agent tasks running when switching views'],
                  ['arenaFullscreen', 'Arena always open fullscreen', 'Open comparison runs in fullscreen editor mode'],
                  ['autoMemories', 'Auto-generate memories', 'Automatically save important project context to .harness/memory'],
                  ['autoOpenEdited', 'Auto-open edited files', 'Open files created or edited by the agent automatically'],
                  ['browserPreview', 'Hyperflow browser preview', 'Open browser previews for running dev servers'],
                  ['webTools', 'Enable Harness web tools', 'Allow web searches and documentation lookups'],
                  ['readHarnessConfig', 'Read Harness² .agents config', 'Load prompts, skills, scripts, and roster dynamically'],
                ].map(([key, title, desc], i, arr) => (
                  <div key={key} style={rowStyle(i === arr.length - 1)}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{title}</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>{desc}</div>
                    </div>
                    <ToggleSwitch checked={!!prefs[key]} onChange={v => setPref(key, v)} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Customizations & Advanced */}
          {matches('customizations', 'rules', 'workflows', 'advanced', 'proxy', 'files') && (
            <>
              <section id="settings-sec-customizations">
                <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Customizations</h2>
                <div style={cardStyle}>
                  <div style={rowStyle(false)}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Rules</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>Persistent instructions shaping Harness behavior</div>
                    </div>
                    <button onClick={onBack} style={actionBtnStyle}>Manage rules</button>
                  </div>
                  <div style={rowStyle(true)}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Memories & Skills</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>View memories & .agents/skills registry</div>
                    </div>
                    <button onClick={onBack} style={actionBtnStyle}>View skills</button>
                  </div>
                </div>
              </section>

              <section id="settings-sec-advanced">
                <h2 style={{ fontSize: '17px', fontWeight: 600, margin: '0 0 12px' }}>Advanced</h2>
                <div style={cardStyle}>
                  <div style={rowStyle(false)}>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Detect proxy</div>
                      <div style={{ fontSize: '12px', color: textMuted }}>Automatically detect network proxy settings</div>
                    </div>
                    <ToggleSwitch checked={prefs.detectProxy} onChange={v => setPref('detectProxy', v)} />
                  </div>
                  <div style={{ padding: '16px 18px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>Search max workspace file count</div>
                    <div style={{ fontSize: '12px', color: textMuted, margin: '4px 0 10px' }}>
                      Maximum files indexed per workspace (0 or below means unlimited)
                    </div>
                    <input
                      type="number"
                      value={prefs.maxWorkspaceFiles}
                      onChange={e => setPref('maxWorkspaceFiles', Number(e.target.value || 0))}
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
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
