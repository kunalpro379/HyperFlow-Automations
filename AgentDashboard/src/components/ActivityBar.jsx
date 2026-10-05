import React from 'react';
import { Files, Puzzle, LayoutTemplate, Settings, Wrench, Sparkles, Code } from 'lucide-react';

const ActivityBar = ({ activeTab, setActiveTab, agentActive }) => {
  const tabs = [
    { id: 'files', icon: Files, tooltip: 'Files & Workflows' },
    { id: 'tools', icon: Wrench, tooltip: 'Node Tools' },
    { id: 'templates', icon: LayoutTemplate, tooltip: 'Templates' },
    { id: 'code', icon: Code, tooltip: 'Code Editor' },
    { id: 'extensions', icon: Puzzle, tooltip: 'Extensions' },
    { id: 'settings', icon: Settings, tooltip: 'Settings' },
  ];

  return (
    <div style={{
      width: '50px',
      backgroundColor: 'var(--activity-bg, var(--input-bg))',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: '8px',
      paddingBottom: '8px',
      gap: '2px',
      flexShrink: 0
    }}>
      {tabs.map(tab => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            title={tab.tooltip}
            className="circle-toggle"
            style={{
              cursor: 'pointer',
              width: '38px', height: '38px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: '50%',
              color: isActive ? 'var(--bg-color)' : 'var(--text-muted)',
              background: isActive ? 'var(--text-main)' : 'transparent',
              border: isActive ? '1px solid var(--text-main)' : '1px solid transparent',
              boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.18s',
              position: 'relative',
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.border = '1px solid var(--border-color)'; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.border = '1px solid transparent'; }}
          >
            {isActive && (
              <div style={{
                position: 'absolute', left: '-6px', top: '50%', transform: 'translateY(-50%)',
                width: '3px', height: '14px', background: 'var(--text-main)'
              }} />
            )}
            <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
          </div>
        );
      })}

      <div style={{ flex: 1 }} />

      {/* Gemini Agent at bottom */}
      {(() => {
        const isActive = agentActive;
        return (
          <div
            onClick={() => setActiveTab('agent')}
            title="Gemini Agent"
            className="circle-toggle"
            style={{
              cursor: 'pointer',
              width: '38px', height: '38px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: '50%',
              color: isActive ? 'var(--bg-color)' : 'var(--text-muted)',
              background: isActive ? 'var(--text-main)' : 'transparent',
              border: isActive ? '1px solid var(--text-main)' : '1px solid transparent',
              boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.18s',
              position: 'relative',
              marginBottom: '4px'
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.border = '1px solid var(--border-color)'; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.border = '1px solid transparent'; }}
          >
            {isActive && (
              <div style={{
                position: 'absolute', left: '-6px', top: '50%', transform: 'translateY(-50%)',
                width: '3px', height: '14px', background: 'var(--text-main)'
              }} />
            )}
            <Sparkles size={19} strokeWidth={isActive ? 2.2 : 1.8} />
          </div>
        );
      })()}
    </div>
  );
};

export default ActivityBar;
