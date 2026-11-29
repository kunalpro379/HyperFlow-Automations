import React, { useState } from 'react';
import { Files, Search, Puzzle, LayoutTemplate, Settings, Wrench, Sparkles, Code, Blocks, Zap, Plug, Bot } from 'lucide-react';
import { HYPERFLOWTriadIcon } from './HarnessAgentSidebar';

const ActivityBar = ({ activeTab, setActiveTab, agentActive, harnessActive, theme = 'light' }) => {
  const isDark = theme === 'dark';
  const activeColor = isDark ? '#ffffff' : '#000000';
  const inactiveColor = isDark ? '#a1a1aa' : '#64748b';
  const hoverColor = isDark ? '#ffffff' : '#000000';
  const barBg = isDark ? 'var(--activity-bg, #18181f)' : '#f8fafc';

  const tabs = [
    { id: 'harness', label: 'Harness Agent (HYPERFLOW Graph) [Ctrl+L]', isHarness: true },
    { id: 'files', icon: Files, label: 'Files' },
    { id: 'search', icon: Search, label: 'Search' },
    { id: 'actions', icon: Zap, label: 'Actions' },
    { id: 'templates', icon: LayoutTemplate, label: 'Templates' },
    { id: 'plugins', icon: Puzzle, label: 'Plugins' },
    { id: 'integrations', icon: Blocks, label: 'Integrations' },
    { id: 'code', icon: Code, label: 'Code' },
    { id: 'mcp', icon: Plug, label: 'MCP' },
    { id: 'llm_feed', icon: Bot, label: 'ChatGPT' },
  ];

  return (
    <div style={{
      width: '48px',
      backgroundColor: barBg,
      borderRight: `1px solid ${isDark ? '#27272a' : '#e2e8f0'}`,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: '6px',
      paddingBottom: '8px',
      gap: '2px',
      flexShrink: 0,
      userSelect: 'none',
      zIndex: 40
    }}>
      {/* Top Main Activity Icons */}
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = tab.id === 'harness' ? harnessActive : activeTab === tab.id;
        return (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            title={tab.label}
            style={{
              position: 'relative',
              width: '48px',
              height: '46px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: isActive ? activeColor : inactiveColor,
              transition: 'color 0.15s ease'
            }}
            onMouseEnter={e => {
              if (!isActive) e.currentTarget.style.color = hoverColor;
            }}
            onMouseLeave={e => {
              if (!isActive) e.currentTarget.style.color = inactiveColor;
            }}
          >
            {/* VS Code active left indicator bar */}
            {isActive && (
              <div style={{
                position: 'absolute',
                left: 0,
                top: '6px',
                bottom: '6px',
                width: '2px',
                background: activeColor,
                borderRadius: '0 2px 2px 0'
              }} />
            )}
            {tab.isHarness ? (
              <HYPERFLOWTriadIcon size={20} color={isActive ? activeColor : inactiveColor} />
            ) : (
              <Icon size={20} strokeWidth={isActive ? 2 : 1.6} />
            )}
          </div>
        );
      })}

      <div style={{ flex: 1 }} />

      {/* Agent Icon */}
      {(() => {
        const isActive = agentActive;
        return (
          <div
            onClick={() => setActiveTab('agent')}
            title="Agent"
            style={{
              position: 'relative',
              width: '48px',
              height: '46px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: isActive ? activeColor : inactiveColor,
              transition: 'color 0.15s ease'
            }}
            onMouseEnter={e => {
              if (!isActive) e.currentTarget.style.color = hoverColor;
            }}
            onMouseLeave={e => {
              if (!isActive) e.currentTarget.style.color = inactiveColor;
            }}
          >
            {isActive && (
              <div style={{
                position: 'absolute',
                left: 0,
                top: '6px',
                bottom: '6px',
                width: '2px',
                background: activeColor,
                borderRadius: '0 2px 2px 0'
              }} />
            )}
            <Sparkles size={19} strokeWidth={isActive ? 2 : 1.6} />
          </div>
        );
      })()}

      {/* Settings at bottom */}
      {(() => {
        const isActive = activeTab === 'settings';
        return (
          <div
            onClick={() => setActiveTab('settings')}
            title="Settings"
            style={{
              position: 'relative',
              width: '48px',
              height: '46px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: isActive ? activeColor : inactiveColor,
              transition: 'color 0.15s ease'
            }}
            onMouseEnter={e => {
              if (!isActive) e.currentTarget.style.color = hoverColor;
            }}
            onMouseLeave={e => {
              if (!isActive) e.currentTarget.style.color = inactiveColor;
            }}
          >
            {isActive && (
              <div style={{
                position: 'absolute',
                left: 0,
                top: '6px',
                bottom: '6px',
                width: '2px',
                background: activeColor,
                borderRadius: '0 2px 2px 0'
              }} />
            )}
            <Settings size={19} strokeWidth={isActive ? 2 : 1.6} />
          </div>
        );
      })()}
    </div>
  );
};

export default ActivityBar;
