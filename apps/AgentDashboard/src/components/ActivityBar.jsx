import React, { useState } from 'react';
import { Files, Puzzle, LayoutTemplate, Settings, Wrench, Sparkles, Code, Blocks, Zap, Plug, Bot, ChevronLeft, ChevronRight } from 'lucide-react';

const ActivityBar = ({ activeTab, setActiveTab, agentActive }) => {
  const [showLabels, setShowLabels] = useState(true);

  const tabs = [
    { id: 'actions', icon: Zap, label: 'Actions' },
    { id: 'files', icon: Files, label: 'Files' },
    { id: 'templates', icon: LayoutTemplate, label: 'Templates' },
    { id: 'plugins', icon: Puzzle, label: 'Plugins' },
    { id: 'integrations', icon: Blocks, label: 'Integrations' },
    { id: 'code', icon: Code, label: 'Code' },
    { id: 'settings', icon: Settings, label: 'Settings' },
    { id: 'mcp', icon: Plug, label: 'MCP' },
    { id: 'llm_feed', icon: Bot, label: 'ChatGPT' },
  ];

  return (
    <div style={{
      width: '64px',
      backgroundColor: 'var(--activity-bg, var(--input-bg))',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: '8px',
      paddingBottom: '8px',
      gap: '4px',
      flexShrink: 0,
      transition: 'all 0.2s ease',
      overflow: 'hidden'
    }}>
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            title={tab.label}
            style={{
              cursor: 'pointer',
              width: '54px',
              minHeight: '48px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 2px',
              borderRadius: '6px',
              border: 'none',
              outline: 'none',
              color: isActive ? '#fff' : 'var(--text-muted)',
              background: isActive ? '#0f172a' : 'transparent',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'var(--border-color)';
                e.currentTarget.style.color = 'var(--text-main)';
              }
            }}
            onMouseLeave={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted)';
              }
            }}
          >
            <Icon size={20} strokeWidth={isActive ? 2.3 : 1.8} />
            <span style={{
              fontSize: '9.5px',
              fontWeight: isActive ? 600 : 500,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '50px'
            }}>
              {tab.label}
            </span>
          </button>
        );
      })}

      <div style={{ flex: 1 }} />

      {/* Agent at bottom */}
      {(() => {
        const isActive = agentActive;
        return (
          <button
            onClick={() => setActiveTab('agent')}
            title="Agent"
            style={{
              cursor: 'pointer',
              width: '54px',
              minHeight: '48px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 2px',
              borderRadius: '6px',
              border: 'none',
              outline: 'none',
              color: isActive ? '#fff' : 'var(--text-muted)',
              background: isActive ? '#0f172a' : 'transparent',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'var(--border-color)';
                e.currentTarget.style.color = 'var(--text-main)';
              }
            }}
            onMouseLeave={e => {
              if (!isActive) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-muted)';
              }
            }}
          >
            <Sparkles size={20} strokeWidth={isActive ? 2.3 : 1.8} />
            <span style={{
              fontSize: '9.5px',
              fontWeight: isActive ? 600 : 500,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              Agent
            </span>
          </button>
        );
      })()}
    </div>
  );
};

export default ActivityBar;
