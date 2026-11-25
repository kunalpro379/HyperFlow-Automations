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
    timeout_seconds: 30
    retry_attempts: 3
    capabilities:
      - browser
      - navigation
    health_check:
      enabled: true
      interval_seconds: 60

  # Excel MCP Server
  excel_mcp:
    enabled: true
    name: "Excel MCP Server"
    transport: "stdio"
    command: "uvx"
    args:
      - "mcp-server-excel"
    timeout_seconds: 30
    capabilities:
      - excel_read
      - excel_write
      - formula_eval
`;

export const DEFAULT_MCP_PROMPT = `You are the Hyperflow Orchestration Engine with native Model Context Protocol (MCP) tool support.
Your goal is to execute the user's automated workflow with high precision, zero hallucination, and autonomous self-healing.

Operational Directives:
1. Deterministic Planning: Follow the sequence of steps faithfully without unnecessary steps.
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
  mcpModel = 'openai/gpt-oss-20b',
  setMcpModel,
  theme = 'light'
}) {
  const [activeTab, setActiveTab] = useState('llm'); // 'prompt' | 'servers' | 'ecosystem' | 'llm'
  const [isCopied, setIsCopied] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeySavedNotice, setApiKeySavedNotice] = useState(false);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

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
    <>
      {/* Backdrop overlay (click to close, blur behind) */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          top: '42px',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.25)',
          backdropFilter: 'blur(3px)',
          WebkitBackdropFilter: 'blur(3px)',
          zIndex: 100,
          animation: 'fadeIn 0.2s ease'
        }}
      />

      {/* Main Sidebar Drawer - Premium White Theme */}
      <aside
        style={{
          position: 'fixed',
          top: '42px',
          right: 0,
          bottom: 0,
          width: '560px',
          maxWidth: '92vw',
          backgroundColor: '#ffffff',
          color: '#0f172a',
          borderLeft: '1px solid #e2e8f0',
          zIndex: 101,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 35px -10px rgba(0, 0, 0, 0.12)',
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          overflow: 'hidden'
        }}
      >
        <style>{`
          @keyframes slideInRight {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        `}</style>

        {/* ── 1. Header (Clean White with icon & close button) ── */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#ffffff',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Sparkles size={18} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#0f172a', letterSpacing: '-0.01em' }}>
                  Agent & MCP Configuration
                </h2>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: mcpSupport ? '#ecfdf5' : '#f1f5f9',
                    color: mcpSupport ? '#059669' : '#64748b',
                    border: `1px solid ${mcpSupport ? '#a7f3d0' : '#e2e8f0'}`
                  }}
                >
                  {mcpSupport ? 'Active' : 'Standby'}
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                MCP Tool Layer & AI Autonomous Recovery
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s, color 0.15s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#0f172a'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
            title="Close Drawer (Esc)"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── 2. MCP Status Row (Clean Slate Background) ── */}
        <div
          style={{
            padding: '10px 22px',
            backgroundColor: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: mcpSupport ? '#059669' : '#94a3b8'
              }}
            />
            <span style={{ fontSize: '12px', fontWeight: 500, color: '#334155' }}>
              MCP Orchestrator: <strong style={{ color: mcpSupport ? '#059669' : '#64748b' }}>{mcpSupport ? 'Enabled (Auto Self-Healing)' : 'Disabled'}</strong>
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
              background: mcpSupport ? '#ffffff' : '#0284c7',
              color: mcpSupport ? '#dc2626' : '#ffffff',
              border: `1px solid ${mcpSupport ? '#fecaca' : 'transparent'}`,
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {mcpSupport ? 'Turn Off' : 'Enable MCP'}
          </button>
        </div>

        {/* ── 3. Unified Pill Tabs (Consistent Blue Theme, No Random Colors) ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '8px 22px',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            gap: '6px',
            flexShrink: 0
          }}
        >
          {[
            { id: 'llm', label: 'LLM & Provider', icon: Zap },
            { id: 'prompt', label: 'System Prompt', icon: Sparkles },
            { id: 'servers', label: 'MCP Servers', icon: Server },
            { id: 'ecosystem', label: 'Runtime Catalog', icon: Cpu }
          ].map(tab => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  border: isSelected ? '1px solid #bae6fd' : '1px solid transparent',
                  background: isSelected ? '#f0f9ff' : 'transparent',
                  color: isSelected ? '#0284c7' : '#64748b',
                  fontSize: '12px',
                  fontWeight: isSelected ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
                onMouseEnter={e => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.color = '#0f172a';
                  }
                }}
                onMouseLeave={e => {
                  if (!isSelected) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = '#64748b';
                  }
                }}
              >
                <Icon size={13} strokeWidth={isSelected ? 2.2 : 1.8} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── 4. Body Content Area (Clean White & Slate) ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '18px 22px', overflowY: 'auto', backgroundColor: '#ffffff' }}>
          
          {/* TAB 1: LLM & PROVIDER */}
          {activeTab === 'llm' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Clean Sub-header banner (Single consistent theme) */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>
                    <Zap size={15} color="#0284c7" />
                    <span>Autonomous Self-Healing Reasoning</span>
                  </div>
                  <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#0284c7', background: '#eff6ff', padding: '2px 8px', borderRadius: '12px' }}>
                    {mcpLlmProvider.toUpperCase()}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b', lineHeight: 1.5 }}>
                  Configure your LLM provider for selector repair, modal clearing, and cognitive planning when UI elements change.
                </p>
              </div>

              {/* Provider Selector Cards (Uniform Clean Design) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}>
                  LLM PROVIDER
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {[
                    { id: 'groq', name: 'Groq', badge: 'Ultra-Fast' },
                    { id: 'nvidia', name: 'NVIDIA NIM', badge: 'Reasoning' },
                    { id: 'gemini', name: 'Gemini', badge: 'Multimodal' },
                    { id: 'openai', name: 'OpenAI', badge: 'Standard' }
                  ].map((p) => {
                    const isSelected = mcpLlmProvider === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setMcpLlmProvider?.(p.id);
                          if (p.id === 'nvidia') {
                            setMcpModel?.('stepfun-ai/step-5-preview');
                          } else if (p.id === 'groq') {
                            setMcpModel?.('openai/gpt-oss-20b');
                          } else if (p.id === 'gemini') {
                            setMcpModel?.('gemini-2.5-flash');
                          } else if (p.id === 'openai') {
                            setMcpModel?.('gpt-4o-mini');
                          }
                        }}
                        style={{
                          padding: '10px 8px',
                          borderRadius: '8px',
                          backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                          border: `1.5px solid ${isSelected ? '#0284c7' : '#e2e8f0'}`,
                          color: isSelected ? '#0284c7' : '#475569',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = '#cbd5e1';
                            e.currentTarget.style.backgroundColor = '#f8fafc';
                          }
                        }}
                        onMouseLeave={e => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.backgroundColor = '#ffffff';
                          }
                        }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: isSelected ? 700 : 600 }}>
                          {p.name}
                        </span>
                        <span style={{ fontSize: '9.5px', color: isSelected ? '#0284c7' : '#94a3b8', fontWeight: 500 }}>
                          {p.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* API Key Input Field */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={13} color="#64748b" />
                    <span>API KEY</span>
                  </label>
                  {mcpLlmProvider === 'groq' && (
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '11px', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none', fontWeight: 500 }}
                    >
                      Get API Key <ExternalLink size={10} />
                    </a>
                  )}
                  {mcpLlmProvider === 'nvidia' && (
                    <a
                      href="https://build.nvidia.com"
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '11px', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none', fontWeight: 500 }}
                    >
                      Get API Key <ExternalLink size={10} />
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
                    placeholder={`Enter ${mcpLlmProvider.toUpperCase()} API key...`}
                    style={{
                      width: '100%',
                      padding: '8px 36px 8px 12px',
                      borderRadius: '8px',
                      background: '#ffffff',
                      border: `1px solid ${mcpApiKey ? '#cbd5e1' : '#e2e8f0'}`,
                      color: '#0f172a',
                      fontSize: '12.5px',
                      fontFamily: 'Consolas, monospace',
                      outline: 'none',
                      transition: 'border-color 0.15s'
                    }}
                    onFocus={e => e.currentTarget.style.borderColor = '#0284c7'}
                    onBlur={e => e.currentTarget.style.borderColor = '#cbd5e1'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    title={showApiKey ? 'Hide API key' : 'Show API key'}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      background: 'transparent',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px'
                    }}
                  >
                    {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: mcpApiKey ? '#059669' : '#64748b' }}>
                    {mcpApiKey ? '✓ API key configured' : 'Enter API key to enable autonomous self-healing.'}
                  </span>
                  {apiKeySavedNotice && (
                    <span style={{ fontSize: '10.5px', color: '#059669', fontWeight: 600 }}>
                      Saved!
                    </span>
                  )}
                </div>
              </div>

              {/* Model Selector Cards (Uniform Clean Design) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Bot size={13} color="#64748b" />
                  <span>ACTIVE MODEL</span>
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  {(mcpLlmProvider === 'groq'
                    ? [
                        { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (Groq)', desc: 'Ultra-fast (~1,000 T/s)' },
                        { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (Groq)', desc: 'High capability reasoning' },
                        { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', desc: 'Fast coding & instruction' },
                        { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B', desc: 'Versatile Reasoning' }
                      ]
                    : mcpLlmProvider === 'nvidia'
                    ? [
                        { id: 'stepfun-ai/step-5-preview', label: 'StepFun Step-5', desc: 'Multilingual reasoning' },
                        { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B (NVIDIA)', desc: 'Enterprise reasoning' },
                        { id: 'deepseek-ai/deepseek-r1', label: 'DeepSeek R1', desc: 'Next-gen reasoning' },
                        { id: 'nvidia/llama-3.1-nemotron-70b-instruct', label: 'Nemotron 70B', desc: 'Fine-tuned alignment' }
                      ]
                    : mcpLlmProvider === 'gemini'
                    ? [
                        { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', desc: 'Fast multimodal' },
                        { id: 'gemini-flash-latest', label: 'Gemini Flash Latest', desc: 'Production stable' }
                      ]
                    : [
                        { id: 'gpt-4o-mini', label: 'GPT-4o Mini', desc: 'Fast & cost-effective' },
                        { id: 'gpt-4o', label: 'GPT-4o', desc: 'Omni reasoning' }
                      ]
                  ).map((m) => {
                    const isSelected = mcpModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMcpModel?.(m.id)}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                          border: `1.5px solid ${isSelected ? '#0284c7' : '#e2e8f0'}`,
                          color: '#0f172a',
                          cursor: 'pointer',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = '#cbd5e1';
                            e.currentTarget.style.backgroundColor = '#f8fafc';
                          }
                        }}
                        onMouseLeave={e => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = '#e2e8f0';
                            e.currentTarget.style.backgroundColor = '#ffffff';
                          }
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: isSelected ? 700 : 600, color: isSelected ? '#0284c7' : '#0f172a' }}>
                          {m.label}
                        </span>
                        <span style={{ fontSize: '10px', color: '#64748b' }}>{m.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Model ID preview */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>Model ID:</span>
                  <input
                    type="text"
                    value={mcpModel}
                    onChange={(e) => setMcpModel?.(e.target.value)}
                    placeholder="Enter custom model identifier"
                    style={{
                      flex: 1,
                      padding: '5px 10px',
                      borderRadius: '6px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#0f172a',
                      fontSize: '11.5px',
                      fontFamily: 'Consolas, monospace',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Informative Note */}
              <div
                style={{
                  marginTop: 'auto',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '11.5px',
                  color: '#64748b',
                  lineHeight: 1.5
                }}
              >
                <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '2px' }}>
                  Execution Pipeline:
                </div>
                Deterministic steps execute immediately via native Playwright & Python drivers. If any selector changes or an unexpected modal interrupts, the engine invokes the model to repair and continue.
              </div>
            </div>
          )}

          {/* TAB 2: SYSTEM PROMPT */}
          {activeTab === 'prompt' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}>
                  SYSTEM INSTRUCTION PROMPT
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={handleResetPrompt}
                    title="Reset to default prompt"
                    style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      padding: '3px 8px',
                      borderRadius: '6px',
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
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {isCopied ? <Check size={11} color="#059669" /> : <Copy size={11} />}
                    {isCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <textarea
                value={mcpPrompt}
                onChange={e => setMcpPrompt(e.target.value)}
                placeholder="Enter instructions for the Agent layer..."
                style={{
                  flex: 1,
                  minHeight: '380px',
                  width: '100%',
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '12px',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '12px',
                  lineHeight: '1.6',
                  resize: 'none',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          )}

          {/* TAB 3: MCP SERVERS */}
          {activeTab === 'servers' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}>
                  DYNAMIC YAML SERVERS CONFIGURATION
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={handleResetPrompt}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      padding: '3px 8px',
                      borderRadius: '6px',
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
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      color: '#475569',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {isCopied ? <Check size={11} color="#059669" /> : <Copy size={11} />}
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
                  minHeight: '380px',
                  width: '100%',
                  background: '#f8fafc',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '12px',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '12px',
                  lineHeight: '1.5',
                  resize: 'none',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          )}

          {/* TAB 4: RUNTIME CATALOG */}
          {activeTab === 'ecosystem' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}>
                CONNECTED RUNTIMES & SERVERS
              </span>

              {[
                {
                  id: 'computer_use',
                  name: 'Computer Use Driver (CUA Driver)',
                  type: 'Desktop & Browser MCP',
                  cmd: 'cua-driver mcp',
                  status: 'Ready',
                  caps: ['browser', 'desktop', 'screenshot']
                },
                {
                  id: 'playwright_mcp',
                  name: 'Playwright MCP Server',
                  type: 'Browser Protocol',
                  cmd: 'npx -y @playwright/mcp@latest',
                  status: 'Active',
                  caps: ['navigation', 'dom_interaction']
                },
                {
                  id: 'excel_mcp',
                  name: 'Excel MCP Server',
                  type: 'Spreadsheet Engine',
                  cmd: 'uvx mcp-server-excel',
                  status: 'Ready',
                  caps: ['excel_read', 'excel_write']
                },
                {
                  id: 'windows_mcp',
                  name: 'Windows UI Automation MCP',
                  type: 'Win32 & Accessibility Bridge',
                  cmd: 'python -m windows_mcp',
                  status: 'Optional',
                  caps: ['windows_ui', 'accessibility']
                }
              ].map(runtime => (
                <div
                  key={runtime.id}
                  style={{
                    padding: '12px 14px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Server size={14} color="#0284c7" />
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#0f172a' }}>{runtime.name}</span>
                    </div>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: runtime.status === 'Active' || runtime.status === 'Ready' ? '#ecfdf5' : '#f1f5f9',
                        color: runtime.status === 'Active' || runtime.status === 'Ready' ? '#059669' : '#64748b'
                      }}
                    >
                      {runtime.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    {runtime.type} &middot; <code style={{ color: '#0f172a', background: '#f1f5f9', padding: '1px 4px', borderRadius: '4px' }}>{runtime.cmd}</code>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                    {runtime.caps.map(c => (
                      <span
                        key={c}
                        style={{
                          fontSize: '9.5px',
                          background: '#f8fafc',
                          color: '#475569',
                          border: '1px solid #e2e8f0',
                          padding: '1px 6px',
                          borderRadius: '10px'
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
        </div>

        {/* ── 5. Footer (Clean White with Rounded Button) ── */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}
        >
          <span style={{ fontSize: '11.5px', color: '#64748b' }}>
            Changes apply automatically
          </span>
          <button
            onClick={onClose}
            style={{
              background: '#0284c7',
              color: '#ffffff',
              border: 'none',
              padding: '7px 20px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = '#0369a1'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = '#0284c7'}
          >
            Save & Close
          </button>
        </div>
      </aside>
    </>
  );
}
