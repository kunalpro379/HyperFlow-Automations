import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Server, 
  Cpu, 
  ShieldCheck, 
  Check, 
  Copy, 
  RotateCcw, 
  Terminal, 
  FileCode,
  Layers,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Bot,
  Key,
  Eye,
  EyeOff,
  Zap,
  ExternalLink
} from 'lucide-react';

export const DEFAULT_MCP_SERVERS_CONFIG = `# Dynamic MCP Server Configuration
# Add or remove servers here. Agent will discover and route tools automatically.
# No hardcoding in Python code.

servers:
  # Primary browser automation via CUA Driver (browser + desktop)
  computer_use:
    enabled: true
    name: "Computer Use Driver"
    transport: "stdio"
    command: "cua-driver"
    args:
      - "mcp"
    env:
      # Optional environment variables for the server
    timeout_seconds: 30
    retry_attempts: 3
    capabilities:
      - browser
      - desktop
      - window_control
      - screenshot
      - keyboard
      - mouse
    health_check:
      enabled: true
      interval_seconds: 60
    
  # Alternative: Playwright MCP for browser-only automation
  playwright_mcp:
    enabled: true  # Active browser automation via MCP protocol
    name: "Playwright MCP Server"
    transport: "stdio"
    command: "npx"
    args:
      - "-y"
      - "@playwright/mcp@latest"
    env:
      PLAYWRIGHT_LAUNCH_ARGS: "--disable-blink-features=AutomationControlled"
    timeout_seconds: 30
    retry_attempts: 3
    capabilities:
      - browser
      - navigation
      - dom_interaction
      - screenshot
      - trace_recording
    health_check:
      enabled: true
      interval_seconds: 60

  # Windows UI Automation via Windows-MCP
  windows_mcp:
    enabled: false
    name: "Windows UI Automation"
    transport: "stdio"
    command: "python"
    args:
      - "-m"
      - "windows_mcp"
    timeout_seconds: 30
    retry_attempts: 3
    capabilities:
      - windows_ui
      - accessibility
      - window_control
      - screenshot
    health_check:
      enabled: true
      interval_seconds: 60

  # Selenium-based browser automation
  selenium_mcp:
    enabled: false
    name: "Selenium MCP"
    transport: "stdio"
    command: "python"
    args:
      - "-m"
      - "selenium_mcp"
    timeout_seconds: 45
    retry_attempts: 2
    capabilities:
      - browser
      - webdriver
      - element_interaction
    health_check:
      enabled: true
      interval_seconds: 60

  # Chrome DevTools Protocol
  chrome_devtools:
    enabled: false
    name: "Chrome DevTools"
    transport: "stdio"
    command: "python"
    args:
      - "-m"
      - "chrome_devtools_mcp"
    env:
      CDP_HOST: "localhost"
      CDP_PORT: "9222"
    timeout_seconds: 30
    retry_attempts: 2
    capabilities:
      - browser_debugging
      - performance_monitoring
      - network_inspection
    health_check:
      enabled: true
      interval_seconds: 60

tool_discovery:
  cache_ttl_minutes: 60
  max_tools_per_request: 50
  exclude_patterns:
    - "^_.*"
    - "^debug_.*"

capability_mapping:
  browser: ["browser", "navigation", "dom_interaction"]
  desktop: ["desktop", "window_control", "screenshot", "keyboard", "mouse"]
  windows: ["windows_ui", "accessibility"]
  debugging: ["browser_debugging", "performance_monitoring"]`;

export const DEFAULT_MCP_PROMPT = `You are an Autonomous Agent Layer powered by Model Context Protocol (MCP) Tools.
You are orchestrating and executing browser and desktop workflows step-by-step.

Execution Strategy:
1. Context Ingestion: Ingest recorded workflow actions (clicks, navigation, inputs, extracts) as context.
2. Optimized Execution: Prefer direct MCP tools first for zero-error execution and minimal latency.
3. Self-Healing & Self-Recovery: If an element selector is changed, page redirects, or an unexpected modal/popup appears, inspect the DOM via MCP tools and self-correct automatically.
4. Selective LLM Invocation: Use expensive LLM reasoning ONLY when deterministic execution or MCP heuristics encounter an unrecoverable state.
5. Task Completion: Verify every step and output the final structured result accurately.`;

export default function McpPromptDrawer({
  isOpen,
  onClose,
  mcpPrompt,
  setMcpPrompt,
  mcpConfigYaml,
  setMcpConfigYaml,
  mcpSupport,
  setMcpSupport,
  mcpLlmProvider = 'groq',
  setMcpLlmProvider,
  mcpApiKey = '',
  setMcpApiKey,
  mcpModel = 'llama-3.3-70b-versatile',
  setMcpModel,
  theme = 'dark'
}) {
  const [activeTab, setActiveTab] = useState('llm'); // 'prompt' | 'servers' | 'ecosystem' | 'llm'
  const [isCopied, setIsCopied] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeySavedNotice, setApiKeySavedNotice] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(activeTab === 'prompt' ? mcpPrompt : mcpConfigYaml);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleResetPrompt = () => {
    if (activeTab === 'prompt') {
      setMcpPrompt(DEFAULT_MCP_PROMPT);
    } else {
      setMcpConfigYaml(DEFAULT_MCP_SERVERS_CONFIG);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        width: '560px',
        maxWidth: '92vw',
        height: '100vh',
        background: 'var(--panel-bg, #18181b)',
        borderLeft: '1px solid var(--border-color, #27272a)',
        zIndex: 1050,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '-8px 0 35px rgba(0, 0, 0, 0.45)',
        fontFamily: 'Inter, system-ui, sans-serif',
        animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
      }}
    >
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-color, #27272a)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-color, #121212)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: mcpSupport ? 'rgba(16, 185, 129, 0.15)' : 'rgba(99, 102, 241, 0.15)',
              border: `1px solid ${mcpSupport ? 'rgba(16, 185, 129, 0.4)' : 'rgba(99, 102, 241, 0.3)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: mcpSupport ? '#10b981' : '#818cf8'
            }}
          >
            <Sparkles size={17} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-main, #f4f4f5)' }}>
                MCP Agent Configuration
              </h2>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '10px',
                  background: mcpSupport ? 'rgba(16, 185, 129, 0.2)' : 'rgba(161, 161, 170, 0.15)',
                  color: mcpSupport ? '#10b981' : 'var(--text-muted, #a1a1aa)',
                  border: `1px solid ${mcpSupport ? 'rgba(16, 185, 129, 0.4)' : 'transparent'}`
                }}
              >
                {mcpSupport ? 'ACTIVE' : 'STANDBY'}
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: 'var(--text-muted, #a1a1aa)' }}>
              Agent Layer + MCP Tool Orchestration Context
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted, #a1a1aa)',
            cursor: 'pointer',
            padding: '6px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.15s, color 0.15s'
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--input-bg)'; e.currentTarget.style.color = 'var(--text-main)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Mode Status Pill Banner */}
      <div
        style={{
          padding: '12px 20px',
          background: mcpSupport ? 'rgba(16, 185, 129, 0.08)' : 'rgba(234, 179, 8, 0.06)',
          borderBottom: '1px solid var(--border-color, #27272a)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: mcpSupport ? '#10b981' : '#eab308',
              boxShadow: mcpSupport ? '0 0 8px rgba(16, 185, 129, 0.7)' : '0 0 6px rgba(234, 179, 8, 0.5)'
            }}
          />
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
            MCP Layer: <strong style={{ color: mcpSupport ? '#10b981' : '#eab308' }}>{mcpSupport ? 'Enabled (Auto Self-Healing)' : 'Disabled (Standard Pipeline)'}</strong>
          </span>
        </div>

        <button
          onClick={async () => {
            const next = !mcpSupport;
            setMcpSupport(next);
            try {
              await fetch('http://localhost:3000/api/mcp/toggle-all', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled: next })
              });
            } catch (e) {
              fetch('http://localhost:8000/mcp/toggle-all', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled: next })
              }).catch(() => {});
            }
          }}
          style={{
            background: mcpSupport ? '#10b981' : 'var(--input-bg)',
            color: mcpSupport ? '#ffffff' : 'var(--text-main)',
            border: `1px solid ${mcpSupport ? '#10b981' : 'var(--border-color)'}`,
            padding: '4px 12px',
            borderRadius: '6px',
            fontSize: '11.5px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.15s'
          }}
        >
          {mcpSupport ? 'Turn OFF' : 'Turn ON'}
        </button>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-color, #27272a)',
          background: 'var(--bg-color, #121212)',
          padding: '0 16px',
          gap: '4px'
        }}
      >
        <button
          onClick={() => setActiveTab('prompt')}
          style={{
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'prompt' ? '2px solid #10b981' : '2px solid transparent',
            color: activeTab === 'prompt' ? 'var(--text-main)' : 'var(--text-muted)',
            fontSize: '12.5px',
            fontWeight: activeTab === 'prompt' ? 600 : 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'color 0.15s'
          }}
        >
          <Sparkles size={13} color={activeTab === 'prompt' ? '#10b981' : 'currentColor'} />
          Agent System Prompt
        </button>

        <button
          onClick={() => setActiveTab('servers')}
          style={{
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'servers' ? '2px solid #10b981' : '2px solid transparent',
            color: activeTab === 'servers' ? 'var(--text-main)' : 'var(--text-muted)',
            fontSize: '12.5px',
            fontWeight: activeTab === 'servers' ? 600 : 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'color 0.15s'
          }}
        >
          <Server size={13} color={activeTab === 'servers' ? '#10b981' : 'currentColor'} />
          Dynamic MCP Servers
        </button>

        <button
          onClick={() => setActiveTab('ecosystem')}
          style={{
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'ecosystem' ? '2px solid #10b981' : '2px solid transparent',
            color: activeTab === 'ecosystem' ? 'var(--text-main)' : 'var(--text-muted)',
            fontSize: '12.5px',
            fontWeight: activeTab === 'ecosystem' ? 600 : 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'color 0.15s'
          }}
        >
          <Cpu size={13} color={activeTab === 'ecosystem' ? '#10b981' : 'currentColor'} />
          Runtime Catalog
        </button>

        <button
          onClick={() => setActiveTab('llm')}
          style={{
            padding: '10px 14px',
            background: activeTab === 'llm' ? (mcpLlmProvider === 'nvidia' ? 'rgba(118, 185, 0, 0.08)' : 'rgba(249, 115, 22, 0.08)') : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'llm' ? `2px solid ${mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316'}` : '2px solid transparent',
            color: activeTab === 'llm' ? (mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316') : 'var(--text-muted)',
            fontSize: '12.5px',
            fontWeight: activeTab === 'llm' ? 600 : 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s'
          }}
        >
          <Zap size={13} color={activeTab === 'llm' ? (mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316') : 'currentColor'} />
          LLM & Provider
          <span
            style={{
              fontSize: '9.5px',
              padding: '1px 5px',
              borderRadius: '4px',
              background: mcpApiKey ? 'rgba(16, 185, 129, 0.2)' : 'rgba(249, 115, 22, 0.2)',
              color: mcpApiKey ? '#10b981' : '#f97316',
              fontWeight: 700
            }}
          >
            {mcpApiKey ? 'KEY SET' : 'CONFIG'}
          </span>
        </button>
      </div>

      {/* Body Area with large editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 20px', overflowY: 'auto' }}>
        {activeTab === 'prompt' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
                System Instruction & Behavioral Prompt
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={handleResetPrompt}
                  title="Reset to default prompt"
                  style={{
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-muted)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <RotateCcw size={11} /> Reset
                </button>
                <button
                  onClick={handleCopyPrompt}
                  style={{
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {isCopied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Big Prompt Text Editor */}
            <textarea
              value={mcpPrompt}
              onChange={e => setMcpPrompt(e.target.value)}
              placeholder="Enter comprehensive instructions for the MCP Agent layer..."
              style={{
                flex: 1,
                minHeight: '360px',
                width: '100%',
                background: 'var(--input-bg, #27272a)',
                color: 'var(--text-main, #f4f4f5)',
                border: '1px solid var(--border-color, #3f3f46)',
                borderRadius: '8px',
                padding: '14px',
                fontFamily: 'Consolas, "Fira Code", monospace',
                fontSize: '12.5px',
                lineHeight: '1.6',
                resize: 'none',
                outline: 'none',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)',
                boxSizing: 'border-box'
              }}
            />

            {/* Quick Context Chips */}
            <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                How Context Flows into Agent:
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div style={{ padding: '8px 10px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '11px' }}>
                  <strong style={{ color: '#10b981' }}>1. Flow as Context:</strong> Each canvas node (click, fill, navigate) is fed sequentially to the Agent.
                </div>
                <div style={{ padding: '8px 10px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '11px' }}>
                  <strong style={{ color: '#818cf8' }}>2. MCP First:</strong> Direct MCP protocol execution is attempted with zero-latency heuristics.
                </div>
                <div style={{ padding: '8px 10px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '11px' }}>
                  <strong style={{ color: '#f59e0b' }}>3. Self-Recovery:</strong> If an action fails or element relocates, Agent auto-locates via DOM inspection.
                </div>
                <div style={{ padding: '8px 10px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '11px' }}>
                  <strong style={{ color: '#38bdf8' }}>4. LLM On-Demand:</strong> High-order LLM reasoning triggers strictly if self-recovery needs cognitive planning.
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'servers' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
                Dynamic YAML Configuration (CUA Driver, Playwright, Windows MCP)
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={handleResetPrompt}
                  style={{
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-muted)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <RotateCcw size={11} /> Reset YAML
                </button>
                <button
                  onClick={handleCopyPrompt}
                  style={{
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {isCopied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <textarea
              value={mcpConfigYaml}
              onChange={e => setMcpConfigYaml(e.target.value)}
              placeholder="Dynamic YAML Server Configuration..."
              style={{
                flex: 1,
                minHeight: '360px',
                width: '100%',
                background: 'var(--input-bg, #27272a)',
                color: 'var(--text-main, #f4f4f5)',
                border: '1px solid var(--border-color, #3f3f46)',
                borderRadius: '8px',
                padding: '14px',
                fontFamily: 'Consolas, "Fira Code", monospace',
                fontSize: '12px',
                lineHeight: '1.5',
                resize: 'none',
                outline: 'none',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)',
                boxSizing: 'border-box'
              }}
            />

            <div style={{ marginTop: '12px', padding: '10px 12px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#10b981', fontWeight: 600 }}>
                <ShieldCheck size={14} /> Zero Hardcoding Guarantee
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                Servers defined here are dynamically discovered and routed. The agent reads capabilities (browser, desktop, dom_interaction, windows_ui) directly at runtime.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'ecosystem' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Connected Computer-Use Ecosystem Runtimes
            </span>

            {[
              {
                id: 'computer_use',
                name: 'Computer Use Driver (CUA Driver)',
                type: 'Primary Desktop & Browser MCP',
                cmd: 'cua-driver mcp',
                status: 'Ready',
                caps: ['browser', 'desktop', 'screenshot', 'window_control']
              },
              {
                id: 'playwright_mcp',
                name: 'Playwright MCP Server',
                type: 'Standard Browser Protocol',
                cmd: 'npx -y @playwright/mcp@latest',
                status: 'Active',
                caps: ['navigation', 'dom_interaction', 'trace_recording']
              },
              {
                id: 'open_browser_use',
                name: 'Open Browser Use / OpenAdapt',
                type: 'Human-like Browsing & Extension',
                cmd: 'pip install openadapt',
                status: 'Standby',
                caps: ['navigate', 'click', 'dom_action', 'recording']
              },
              {
                id: 'windows_mcp',
                name: 'Windows UI Automation MCP',
                type: 'Win32 & Accessibility Bridge',
                cmd: 'python -m windows_mcp',
                status: 'Optional',
                caps: ['windows_ui', 'accessibility', 'window_control']
              }
            ].map(runtime => (
              <div
                key={runtime.id}
                style={{
                  padding: '12px',
                  background: 'var(--input-bg)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Server size={14} color="#818cf8" />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>{runtime.name}</span>
                  </div>
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 600,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: runtime.status === 'Active' || runtime.status === 'Ready' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                      color: runtime.status === 'Active' || runtime.status === 'Ready' ? '#10b981' : 'var(--text-muted)'
                    }}
                  >
                    {runtime.status}
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{runtime.type} &middot; <code style={{ color: 'var(--text-main)' }}>{runtime.cmd}</code></div>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                  {runtime.caps.map(c => (
                    <span
                      key={c}
                      style={{
                        fontSize: '9.5px',
                        background: 'rgba(99, 102, 241, 0.1)',
                        color: '#a5b4fc',
                        border: '1px solid rgba(99, 102, 241, 0.2)',
                        padding: '1px 5px',
                        borderRadius: '3px'
                      }}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'llm' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Header info card */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '8px',
                background:
                  mcpLlmProvider === 'nvidia'
                    ? 'linear-gradient(135deg, rgba(118, 185, 0, 0.15) 0%, rgba(118, 185, 0, 0.04) 100%)'
                    : 'linear-gradient(135deg, rgba(249, 115, 22, 0.12) 0%, rgba(234, 88, 12, 0.04) 100%)',
                border: `1px solid ${mcpLlmProvider === 'nvidia' ? 'rgba(118, 185, 0, 0.35)' : 'rgba(249, 115, 22, 0.3)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Zap size={16} color={mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316'} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316' }}>
                    {mcpLlmProvider === 'nvidia' ? 'NVIDIA NIM & Autonomous AI Recovery' : 'Groq Mode & Autonomous Reasoning'}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: mcpLlmProvider === 'nvidia' ? 'rgba(118, 185, 0, 0.2)' : 'rgba(249, 115, 22, 0.2)',
                    color: mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316',
                    border: `1px solid ${mcpLlmProvider === 'nvidia' ? 'rgba(118, 185, 0, 0.4)' : 'rgba(249, 115, 22, 0.4)'}`
                  }}
                >
                  {mcpLlmProvider === 'nvidia' ? '⚡ NVIDIA NIM (integrate.api.nvidia.com)' : '⚡ ULTRA-FAST LPU'}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-muted, #a1a1aa)', lineHeight: 1.5 }}>
                {mcpLlmProvider === 'nvidia'
                  ? 'Configure your NVIDIA API key and NIM model here. Self-healing, selector recovery, and MCP tool orchestration execute via NVIDIA NIM APIs.'
                  : "Configure your API key and LLM provider here. When self-healing or selector recovery is needed, the Agent calls Groq's high-speed Llama models via the MCP tool layer."}
              </p>
            </div>

            {/* Provider Selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                LLM Provider
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {[
                  { id: 'groq', name: 'Groq (LPUs)', badge: 'Fastest', color: '#f97316' },
                  { id: 'nvidia', name: 'NVIDIA NIM', badge: 'High Power', color: '#76b900' },
                  { id: 'gemini', name: 'Gemini', badge: 'Google', color: '#38bdf8' },
                  { id: 'openai', name: 'OpenAI', badge: 'Standard', color: '#10b981' }
                ].map((p) => {
                  const isSelected = mcpLlmProvider === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setMcpLlmProvider?.(p.id);
                        if (p.id === 'nvidia') {
                          setMcpModel?.('stepfun-ai/step-5-preview');
                        } else if (p.id === 'groq' && (!mcpModel || !mcpModel.includes('llama') && !mcpModel.includes('mixtral'))) {
                          setMcpModel?.('openai/gpt-oss-20b');
                        } else if (p.id === 'gemini') {
                          setMcpModel?.('gemini-2.5-flash');
                        } else if (p.id === 'openai') {
                          setMcpModel?.('gpt-4o-mini');
                        }
                      }}
                      style={{
                        padding: '10px 10px',
                        borderRadius: '6px',
                        background: isSelected ? 'var(--panel-bg)' : 'var(--input-bg)',
                        border: `1.5px solid ${isSelected ? p.color : 'var(--border-color)'}`,
                        color: isSelected ? 'var(--text-main)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '2px',
                        transition: 'all 0.15s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: isSelected ? 'var(--text-main)' : 'inherit' }}>
                          {p.name}
                        </span>
                        {isSelected && (
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: p.color }} />
                        )}
                      </div>
                      <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '3px', background: `${p.color}20`, color: p.color, fontWeight: 600 }}>
                        {p.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* API Key Input Field */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Key size={13} color={mcpLlmProvider === 'nvidia' ? '#76b900' : '#f97316'} />
                  {mcpLlmProvider === 'nvidia'
                    ? 'NVIDIA NIM API Key'
                    : mcpLlmProvider === 'groq'
                    ? 'Groq API Key'
                    : mcpLlmProvider === 'gemini'
                    ? 'Gemini API Key'
                    : 'OpenAI API Key'}
                </label>
                {mcpLlmProvider === 'nvidia' && (
                  <a
                    href="https://build.nvidia.com"
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '11px', color: '#76b900', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                  >
                    Get NVIDIA Key <ExternalLink size={10} />
                  </a>
                )}
                {mcpLlmProvider === 'groq' && (
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '11px', color: '#f97316', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                  >
                    Get Free Groq Key <ExternalLink size={10} />
                  </a>
                )}
              </div>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={mcpApiKey}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMcpApiKey?.(val);
                    setApiKeySavedNotice(true);
                    setTimeout(() => setApiKeySavedNotice(false), 2000);
                  }}
                  placeholder={
                    mcpLlmProvider === 'nvidia'
                      ? 'nvapi-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
                      : mcpLlmProvider === 'groq'
                      ? 'gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
                      : mcpLlmProvider === 'gemini'
                      ? 'AIzaSy...'
                      : 'sk-proj-...'
                  }
                  style={{
                    width: '100%',
                    padding: '9px 40px 9px 12px',
                    borderRadius: '6px',
                    background: 'var(--input-bg)',
                    border: `1px solid ${mcpApiKey ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-color)'}`,
                    color: 'var(--text-main)',
                    fontSize: '12px',
                    fontFamily: 'Consolas, monospace',
                    outline: 'none',
                    transition: 'border-color 0.15s'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  title={showApiKey ? 'Hide API key' : 'Show API key'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '4px'
                  }}
                >
                  {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: mcpApiKey ? '#10b981' : 'var(--text-muted)' }}>
                  {mcpApiKey
                    ? `✓ API Key configured (${mcpApiKey.substring(0, 6)}...${mcpApiKey.slice(-4)})`
                    : '⚠ API key missing. Enter your key to enable auto-healing & LLM execution.'}
                </span>
                {apiKeySavedNotice && (
                  <span style={{ fontSize: '10.5px', color: '#10b981', fontWeight: 600 }}>
                    Saved to browser storage!
                  </span>
                )}
              </div>
            </div>

            {/* Model Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Bot size={13} color="#f97316" />
                Active Model
              </label>

              {mcpLlmProvider === 'nvidia' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '4px' }}>
                  {[
                    { id: 'stepfun-ai/step-5-preview', label: 'StepFun Step-5 Preview', desc: 'Powerful multilingual reasoning' },
                    { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B (NVIDIA)', desc: 'Enterprise general reasoning' },
                    { id: 'deepseek-ai/deepseek-r1', label: 'DeepSeek R1 (NVIDIA)', desc: 'Next-gen reasoning model' },
                    { id: 'nvidia/llama-3.1-nemotron-70b-instruct', label: 'Nemotron 70B', desc: 'NVIDIA fine-tuned alignment' }
                  ].map((m) => {
                    const isSelected = mcpModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMcpModel?.(m.id)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(118, 185, 0, 0.12)' : 'var(--input-bg)',
                          border: `1px solid ${isSelected ? '#76b900' : 'var(--border-color)'}`,
                          color: isSelected ? '#76b900' : 'var(--text-main)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{m.label}</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{m.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {mcpLlmProvider === 'groq' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '4px' }}>
                  {[
                    { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (Groq)', desc: 'Ultra-fast (~1,000 T/s) reasoning' },
                    { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (Groq)', desc: 'High capability open model' },
                    { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', desc: 'Fast coding & instruction model' },
                    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B', desc: '70B Versatile Reasoning' }
                  ].map((m) => {
                    const isSelected = mcpModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMcpModel?.(m.id)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(249, 115, 22, 0.12)' : 'var(--input-bg)',
                          border: `1px solid ${isSelected ? '#f97316' : 'var(--border-color)'}`,
                          color: isSelected ? '#f97316' : 'var(--text-main)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{m.label}</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{m.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {mcpLlmProvider === 'gemini' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '4px' }}>
                  {[
                    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', desc: 'Fast multimodal reasoning' },
                    { id: 'gemini-flash-latest', label: 'Gemini Flash Latest', desc: 'Production stable' }
                  ].map((m) => {
                    const isSelected = mcpModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMcpModel?.(m.id)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'var(--input-bg)',
                          border: `1px solid ${isSelected ? '#38bdf8' : 'var(--border-color)'}`,
                          color: isSelected ? '#38bdf8' : 'var(--text-main)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{m.label}</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{m.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {mcpLlmProvider === 'openai' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '4px' }}>
                  {[
                    { id: 'gpt-4o-mini', label: 'GPT-4o Mini', desc: 'Fast & cost effective' },
                    { id: 'gpt-4o', label: 'GPT-4o', desc: 'Omni reasoning' }
                  ].map((m) => {
                    const isSelected = mcpModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMcpModel?.(m.id)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          background: isSelected ? 'rgba(16, 185, 129, 0.12)' : 'var(--input-bg)',
                          border: `1px solid ${isSelected ? '#10b981' : 'var(--border-color)'}`,
                          color: isSelected ? '#10b981' : 'var(--text-main)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{m.label}</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{m.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Custom Model ID input */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Model ID:</span>
                <input
                  type="text"
                  value={mcpModel}
                  onChange={(e) => setMcpModel?.(e.target.value)}
                  placeholder="e.g. llama-3.3-70b-versatile"
                  style={{
                    flex: 1,
                    padding: '6px 10px',
                    borderRadius: '5px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    fontSize: '11.5px',
                    fontFamily: 'Consolas, monospace',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* Diagnostics & Architecture Note */}
            <div
              style={{
                marginTop: 'auto',
                padding: '12px 14px',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                lineHeight: 1.6
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                How Groq Mode Works in the Workflow Engine:
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px' }}>
                <li>Recorded steps feed directly as context into the Python MCP agent.</li>
                <li>Normal clicks, inputs, and navigations execute instantly with 0ms LLM overhead.</li>
                <li>If any error/modal blocks execution, Groq's LPU is called in ~200ms to recover the selector and continue.</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '12px 20px',
          borderTop: '1px solid var(--border-color, #27272a)',
          background: 'var(--bg-color, #121212)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          {mcpSupport ? 'Changes apply automatically on next run' : 'Toggle MCP Support ON to activate'}
        </span>
        <button
          onClick={onClose}
          style={{
            background: '#10b981',
            color: '#ffffff',
            border: 'none',
            padding: '7px 18px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)'
          }}
        >
          Save & Close
        </button>
      </div>
    </div>
  );
}
