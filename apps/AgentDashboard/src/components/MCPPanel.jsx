import React, { useState, useEffect } from 'react';
import {
  Server,
  Globe,
  Database,
  Folder,
  Settings,
  Plug,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Code2,
  Terminal,
  HelpCircle,
  Search,
  Check,
  ChevronDown,
  ChevronRight,
  Sliders,
  Sparkles,
  Zap,
  ToggleLeft,
  ToggleRight,
  FileSpreadsheet
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';

const INITIAL_SERVERS = [
  {
    id: 'browser-mcp',
    name: 'Browser MCP',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@browsermcp/mcp@latest'],
    icon: 'Globe',
    color: '#3b82f6',
    description: 'Direct browser execution engine allowing AI agents to navigate, click, fill forms, and control real browser sessions.',
    docs: 'https://github.com/browsermcp/mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'brave-search',
    name: 'Brave Search MCP',
    category: 'Search & Intelligence',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-brave-search'],
    icon: 'Search',
    color: '#ff5500',
    description: 'Privacy-first web and local search with zero tracking and real-time SERP indexing.',
    docs: 'https://github.com/brave/brave-search-mcp-server',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'browser-buddy',
    name: 'Browser Buddy (Chrome MV3)',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', 'browser-buddy-mcp'],
    icon: 'Terminal',
    color: '#06b6d4',
    description: 'Connect coding agent to user real logged-in Chrome session via MV3 native messaging bridge.',
    docs: 'https://github.com/hahahahahahahah6/browser-buddy',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'browserbase',
    name: 'Browserbase & Stagehand',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@browserbasehq/mcp-server-browserbase'],
    icon: 'Zap',
    color: '#e11d48',
    description: 'Cloud browser infrastructure with Stagehand AI automation, anti-fingerprinting, and CAPTCHA handling.',
    docs: 'https://github.com/browserbase/mcp-server-browserbase',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'chrome-devtools',
    name: 'Chrome DevTools MCP',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', 'chrome-devtools-mcp'],
    icon: 'Code2',
    color: '#10b981',
    description: 'Full Chrome DevTools Protocol access for network inspection, console logs, DOM inspection, and debugging.',
    docs: 'https://github.com/ChromeDevTools/chrome-devtools-mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'hyperresearch-mcp',
    name: 'Hyperresearch Server',
    category: 'Research & Science',
    command: 'npx',
    args: ['-y', 'hyperresearch-mcp'],
    icon: 'Sparkles',
    color: '#8b5cf6',
    description: 'Deep academic citation graphs, arXiv paper extraction, multi-source literature review synthesis, and scientific hypothesis generation.',
    docs: 'https://hyperresearch.ai/docs/mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'playwright',
    name: 'Playwright MCP Server',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@playwright/mcp@latest'],
    icon: 'Globe',
    color: '#22c55e',
    description: 'Official Microsoft Playwright automation server for headful and headless web automation and testing.',
    docs: 'https://github.com/microsoft/playwright-mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'rea-captcha',
    name: 'Rea-Captcha Solver MCP',
    category: 'Security & Solvers',
    command: 'npx',
    args: ['-y', 'rea-captcha-mcp'],
    icon: 'Sliders',
    color: '#f59e0b',
    description: 'Automated CAPTCHA detection and solving server (reCAPTCHA, Turnstile, hCaptcha) to keep agents unblocked.',
    docs: 'https://rea-captcha.vercel.app/',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'tavily-search',
    name: 'Tavily Search & Crawl',
    category: 'Search & Intelligence',
    command: 'npx',
    args: ['-y', 'tavily-mcp'],
    icon: 'Search',
    color: '#3b82f6',
    description: 'Real-time AI search, deep web crawl, page mapping, and content extraction optimized for LLMs.',
    docs: 'https://github.com/tavily-ai/tavily-mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'surface-ops',
    name: 'Surface MCP (Preflight)',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@surface-ops/mcp-server'],
    icon: 'Terminal',
    color: '#6366f1',
    description: 'Preflight URL security, status evaluation, and site health verification before autonomous agent navigation.',
    docs: 'https://github.com/Surface-ops/surface',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'pdf-mcp',
    name: 'PDF RAG & OCR MCP',
    category: 'Documents & RAG',
    command: 'npx',
    args: ['-y', 'pdf-mcp-server'],
    icon: 'Folder',
    color: '#ef4444',
    description: 'Agentic RAG for large PDFs with hybrid semantic and keyword search, tables, OCR, and multi-column parsing.',
    docs: 'https://github.com/jztan/pdf-mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'teams-server',
    name: 'Microsoft Teams MCP',
    category: 'Collaboration & Chat',
    command: 'npx',
    args: ['-y', '@inditextech/mcp-teams-server'],
    icon: 'Server',
    color: '#4f46e5',
    description: 'Enterprise Microsoft Teams integration to read channels, send messages, reply to threads, and mention users.',
    docs: 'https://github.com/InditexTech/mcp-teams-server',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'human-endpoint',
    name: 'HumanEndpoint (HITL)',
    category: 'Human-in-the-Loop',
    command: 'npx',
    args: ['-y', 'humanendpoint-mcp'],
    icon: 'HelpCircle',
    color: '#ec4899',
    description: 'Human-in-the-loop verification, real-world ground truth, and human fallback when automated workflows require approval.',
    docs: 'https://humanendpoint.au/',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'langsmith-server',
    name: 'LangSmith Server MCP',
    category: 'Frameworks & Observability',
    command: 'python',
    args: ['-m', 'langchain.agents.mcp_server'],
    icon: 'Zap',
    color: '#14b8a6',
    description: 'LangChain and LangSmith agent execution environment with tracing, observability, and tool pipelines.',
    docs: 'https://docs.langchain.com/langsmith/server-mcp',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'llamaindex-agent-mcp',
    name: 'LlamaIndex Agent Server',
    category: 'Frameworks & Observability',
    command: 'python',
    args: ['-m', 'llama_index.core.agent'],
    icon: 'Cpu',
    color: '#a855f7',
    description: 'LlamaIndex agent workflows and data query engine integration with multi-index routing.',
    docs: 'https://developers.llamaindex.ai/for-agents/',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'mcp-ads-server',
    name: 'Google Ads & Meta Ads MCP',
    category: 'Marketing & Ads',
    command: 'npx',
    args: ['-y', '@mcp-ads/server'],
    icon: 'Sparkles',
    color: '#f97316',
    description: 'Cross-platform campaign management, ad creative optimization, audience targeting, and real-time ROAS analytics.',
    docs: 'https://mcp-ads.com/',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'pandastock-mcp',
    name: 'PandaStockSDK',
    category: 'Finance & Markets',
    command: 'python',
    args: ['-m', 'pandastocksdk.server'],
    icon: 'Code2',
    color: '#06b6d4',
    description: 'Real-time stock ticker streaming, level-2 depth market data, historical ticks, and technical analysis indicators.',
    docs: 'https://github.com/D-Asce/pandastocksdk',
    enabled: true,
    status: 'connected'
  },
  {
    id: 'excel',
    name: 'Excel Automation MCP',
    category: 'Spreadsheets & Office',
    command: 'npx',
    args: ['-y', '@sbroenne/mcp-server-excel@latest'],
    icon: 'FileSpreadsheet',
    color: '#107c41',
    description: 'Enterprise Microsoft Excel automation (haris-musa & sbroenne) for ranges, tables, formulas, and worksheets.',
    docs: 'https://github.com/sbroenne/mcp-server-excel',
    enabled: true,
    status: 'connected'
  }
];

export default function MCPPanel({ showToast = () => {}, onAddNode }) {
  const [servers, setServers] = useState(INITIAL_SERVERS);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedServer, setSelectedServer] = useState(null); // for Settings Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTools, setExpandedTools] = useState({});

  // New Server Form State
  const [newServerName, setNewServerName] = useState('');
  const [newServerCommand, setNewServerCommand] = useState('uvx');
  const [newServerArgs, setNewServerArgs] = useState('');
  const [newServerCategory, setNewServerCategory] = useState('Custom');
  const [newServerIcon, setNewServerIcon] = useState('Server');
  const [newServerDesc, setNewServerDesc] = useState('');

  // Settings Edit Form State
  const [editName, setEditName] = useState('');
  const [editCommand, setEditCommand] = useState('');
  const [editArgs, setEditArgs] = useState('');
  const [editApiKey, setEditApiKey] = useState('');
  const [editEnv, setEditEnv] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [isLoadingTools, setIsLoadingTools] = useState(false);

  // Fetch all registered MCP servers
  const fetchServers = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('http://localhost:3000/api/mcp/servers');
      const data = await res.json();
      if (data.success && Array.isArray(data.servers)) {
        setServers(data.servers);
      }
    } catch (err) {
      console.error('Failed to load MCP servers:', err);
      // Fallback directly to port 8000 if 3000 has issue
      try {
        const res2 = await fetch('http://localhost:8000/mcp/servers');
        const data2 = await res2.json();
        if (data2.success && Array.isArray(data2.servers)) {
          setServers(data2.servers);
        }
      } catch (err2) {
        console.error('Direct backend fetch failed:', err2);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServers();
  }, []);

  // Fetch dynamic tools at runtime for a specific server
  const fetchServerTools = async (serverId) => {
    setIsLoadingTools(true);
    try {
      const res = await fetch('http://localhost:3000/api/mcp/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.tools)) {
        setServers(prev => prev.map(s => s.id === serverId ? { ...s, tools: data.tools } : s));
        if (selectedServer && selectedServer.id === serverId) {
          setSelectedServer(prev => ({ ...prev, tools: data.tools }));
        }
        showToast(`Discovered ${data.tools.length} dynamic tools`);
      }
    } catch (e) {
      console.error('Failed to fetch tools:', e);
    } finally {
      setIsLoadingTools(false);
    }
  };

  // Toggle MCP Server enabled / connected state
  const handleToggle = async (serverId, currentEnabled, e) => {
    if (e) e.stopPropagation();
    const nextState = !currentEnabled;

    // Optimistic UI update
    setServers(prev =>
      prev.map(s =>
        s.id === serverId
          ? { ...s, enabled: nextState, status: nextState ? 'connected' : 'disconnected' }
          : s
      )
    );

    try {
      const res = await fetch('http://localhost:3000/api/mcp/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId, enabled: nextState })
      });
      const data = await res.json();
      if (data.success && data.server) {
        setServers(prev => prev.map(s => (s.id === serverId ? data.server : s)));
        showToast(nextState ? `Connected ${data.server.name}` : `Disconnected ${data.server.name}`);
      }
    } catch (err) {
      console.error('Toggle error:', err);
      showToast('Failed to toggle server state');
      fetchServers(); // Revert to actual state
    }
  };

  // Open settings modal
  const handleOpenSettings = (server, e) => {
    if (e) e.stopPropagation();
    setSelectedServer(server);
    setEditName(server.name || '');
    setEditCommand(server.command || 'uvx');
    setEditArgs(Array.isArray(server.args) ? server.args.join(' ') : (server.args || ''));
    
    // Extract existing API key or token if defined
    let existingKey = '';
    if (server.env && typeof server.env === 'object') {
      for (const [k, v] of Object.entries(server.env)) {
        if (/KEY|TOKEN|SECRET/i.test(k) && typeof v === 'string') {
          existingKey = v;
          break;
        }
      }
    }
    setEditApiKey(existingKey);
    setEditEnv(server.env ? JSON.stringify(server.env, null, 2) : '{}');
    setEditDesc(server.description || '');

    // Trigger dynamic discovery probe
    fetchServerTools(server.id);
  };

  // Save server settings
  const handleSaveSettings = async () => {
    if (!selectedServer) return;
    try {
      let parsedEnv = {};
      try {
        parsedEnv = JSON.parse(editEnv);
      } catch {
        // Parse KEY=VALUE lines if not JSON
        editEnv.split('\n').forEach(line => {
          const parts = line.split('=');
          if (parts.length >= 2) {
            parsedEnv[parts[0].trim()] = parts.slice(1).join('=').trim();
          }
        });
      }

      // If user provided direct API key in frontend, insert into env
      if (editApiKey.trim()) {
        const guessedKey = Object.keys(parsedEnv).find(k => /KEY|TOKEN|SECRET/i.test(k)) || 
          `${selectedServer.id.toUpperCase().replace(/-/g, '_')}_API_KEY`;
        parsedEnv[guessedKey] = editApiKey.trim();
      }

      const argsList = editArgs.trim() ? editArgs.trim().split(/\s+/) : [];

      const payload = {
        id: selectedServer.id,
        settings: {
          name: editName,
          command: editCommand,
          args: argsList,
          apiKey: editApiKey.trim(),
          env: parsedEnv,
          description: editDesc
        }
      };

      const res = await fetch('http://localhost:3000/api/mcp/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast('MCP server settings & API key saved');
        setSelectedServer(null);
        fetchServers();
      }
    } catch (err) {
      console.error('Failed to save MCP settings:', err);
      showToast('Error saving MCP settings');
    }
  };

  // Add new custom MCP server
  const handleAddServer = async () => {
    if (!newServerName.trim()) {
      showToast('Please provide a server name');
      return;
    }

    const argsList = newServerArgs.trim() ? newServerArgs.trim().split(/\s+/) : [];

    const payload = {
      name: newServerName.trim(),
      command: newServerCommand.trim() || 'uvx',
      args: argsList,
      category: newServerCategory,
      icon: newServerIcon,
      description: newServerDesc.trim() || 'Custom MCP Server',
      enabled: true
    };

    try {
      const res = await fetch('http://localhost:3000/api/mcp/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Added ${newServerName}`);
        setIsAddModalOpen(false);
        setNewServerName('');
        setNewServerArgs('');
        setNewServerDesc('');
        fetchServers();
      }
    } catch (err) {
      console.error('Failed to add MCP server:', err);
      showToast('Error adding MCP server');
    }
  };

  // Delete server
  const handleDeleteServer = async (serverId) => {
    try {
      const res = await fetch('http://localhost:3000/api/mcp/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId })
      });
      const data = await res.json();
      if (data.success) {
        showToast('Deleted MCP server');
        setSelectedServer(null);
        fetchServers();
      }
    } catch (err) {
      console.error('Failed to delete server:', err);
      showToast('Error deleting MCP server');
    }
  };

  // Filtered servers by search
  const filteredServers = servers.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.name && s.name.toLowerCase().includes(q)) ||
      (s.command && s.command.toLowerCase().includes(q)) ||
      (s.description && s.description.toLowerCase().includes(q)) ||
      (Array.isArray(s.args) && s.args.join(' ').toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ padding: '0 4px', position: 'relative' }}>
      {/* ── Header Title & Refresh ────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
          Model Context Protocol
        </div>
        <button
          onClick={fetchServers}
          title="Reload MCP Registry"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            opacity: isRefreshing ? 0.5 : 1
          }}
        >
          <RefreshCw size={12} className={isRefreshing ? 'spin-anim' : ''} />
        </button>
      </div>

      {/* ── Search Filter ─────────────────────────────────────────────────── */}
      {servers.length > 3 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'var(--input-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '4px',
            padding: '4px 8px',
            marginBottom: '12px'
          }}
        >
          <Search size={12} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search MCP servers..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              color: 'var(--text-main)',
              fontSize: '11px',
              width: '100%'
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '10px' }}
            >
              ✕
            </button>
          )}
        </div>
      )}

      {/* ── Servers List ──────────────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px' }}>
          <RefreshCw size={14} className="spin-anim" style={{ margin: '0 auto 6px auto' }} />
          Loading MCP registry...
        </div>
      ) : filteredServers.length === 0 ? (
        <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px' }}>
          No MCP servers found.
        </div>
      ) : (
        filteredServers.map(server => {
          const isConnected = !!server.enabled;
          const IconComp = LucideIcons[server.icon] || Server;
          const cmdStr = `${server.command || 'uvx'} ${(Array.isArray(server.args) ? server.args : []).join(' ')}`.trim();
          const toolsCount = Array.isArray(server.tools) ? server.tools.length : 0;
          const isToolsExpanded = !!expandedTools[server.id];

          return (
            <div
              key={server.id}
              style={{
                padding: '14px 16px',
                border: isConnected ? '1px solid var(--border-color)' : '1px solid var(--border-color)',
                borderRadius: '0px',
                marginBottom: '12px',
                background: 'var(--input-bg)',
                position: 'relative',
                transition: 'all 0.2s',
                opacity: isConnected ? 1 : 0.8
              }}
            >
              {/* Card Top: Icon, Title, Status Dot, Toggle & Settings Button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '8px'
                }}
              >
                <div style={{ color: server.color || 'var(--blue)', display: 'flex', alignItems: 'center' }}>
                  <IconComp size={16} />
                </div>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '140px'
                  }}
                  title={server.name}
                >
                  {server.name}
                </span>

                {/* Right controls: Status Dot + Settings Gear + Toggle */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {/* Status Indicator Dot */}
                  <div
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: isConnected ? 'var(--success)' : 'var(--text-muted)',
                      boxShadow: isConnected ? '0 0 6px rgba(16, 185, 129, 0.6)' : 'none'
                    }}
                  />

                  {/* Settings Gear */}
                  <button
                    onClick={e => handleOpenSettings(server, e)}
                    title="Configure MCP settings"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '3px',
                      display: 'flex',
                      alignItems: 'center',
                      borderRadius: '4px',
                      transition: 'color 0.15s'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-main)'; }}
                    onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
                  >
                    <Settings size={14} />
                  </button>

                  {/* Toggle Icon Button */}
                  <button
                    onClick={e => handleToggle(server.id, isConnected, e)}
                    title={isConnected ? 'Turn MCP Off' : 'Turn MCP On'}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      color: isConnected ? 'var(--success)' : 'var(--text-muted)',
                      transition: 'transform 0.15s'
                    }}
                    onMouseDown={e => { e.currentTarget.style.transform = 'scale(0.92)'; }}
                    onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                  >
                    {isConnected ? (
                      <ToggleRight size={22} color="var(--success)" />
                    ) : (
                      <ToggleLeft size={22} color="var(--text-muted)" />
                    )}
                  </button>
                </div>
              </div>

              {/* Command text */}
              <p
                style={{
                  fontSize: '10px',
                  color: 'var(--text-muted)',
                  margin: '0 0 10px 0',
                  fontFamily: 'monospace',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
                title={cmdStr}
              >
                {cmdStr}
              </p>

              {/* Badges / Bottom Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {/* Connected / Disconnected Toggle Button with Icon */}
                  <button
                    onClick={e => handleToggle(server.id, isConnected, e)}
                    title="Click to toggle MCP connection"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      background: isConnected ? 'var(--success-soft)' : 'var(--input-bg)',
                      border: isConnected ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '10px',
                      color: isConnected ? 'var(--success)' : 'var(--text-muted)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      boxShadow: isConnected ? '0 1px 3px rgba(16, 185, 129, 0.15)' : 'none'
                    }}
                  >
                    {isConnected ? (
                      <>
                        <ToggleRight size={14} color="var(--success)" />
                        <span>Connected</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={14} color="var(--text-muted)" />
                        <span>Disconnected</span>
                      </>
                    )}
                  </button>

                  {/* Tools Count Pill */}
                  {toolsCount > 0 && (
                    <button
                      onClick={() => setExpandedTools(p => ({ ...p, [server.id]: !p[server.id] }))}
                      style={{
                        padding: '3px 6px',
                        background: 'transparent',
                        border: '1px solid var(--border-color)',
                        borderRadius: '4px',
                        fontSize: '9px',
                        color: 'var(--text-muted)',
                        fontWeight: 500,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                      title="Inspect available MCP tools"
                    >
                      <Zap size={9} color={server.color} />
                      {toolsCount} tools
                      {isToolsExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
                    </button>
                  )}
                </div>

                {/* + Add Node to Canvas Button */}
                {onAddNode && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddNode({
                        label: server.name || 'MCP Server',
                        type: 'mcp_tool',
                        icon: server.icon || 'Server',
                        color: server.color || '#3b82f6',
                        desc: server.description || `MCP Server: ${server.id}`,
                        mcpServer: server.id,
                        outputVar: `${server.id}_tools`
                      });
                      if (showToast) showToast(`Added ${server.name} node to canvas`);
                    }}
                    title="Add this MCP Server as a node on the canvas"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 8px',
                      background: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      borderRadius: '4px',
                      fontSize: '10px',
                      color: 'var(--brand-primary, #3b82f6)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    <Plus size={11} />
                    <span>Add Node</span>
                  </button>
                )}
              </div>

              {/* Expanded Tools List Drawer */}
              {isToolsExpanded && toolsCount > 0 && (
                <div
                  style={{
                    marginTop: '10px',
                    paddingTop: '8px',
                    borderTop: '1px dashed var(--border-color)',
                    fontSize: '10px'
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.4px', fontSize: '9px' }}>
                    Available Tools:
                  </div>
                  {server.tools.map(t => (
                    <div
                      key={t.name}
                      style={{
                        padding: '3px 6px',
                        background: 'var(--panel-bg)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '3px',
                        marginBottom: '4px',
                        fontFamily: 'monospace'
                      }}
                    >
                      <div style={{ color: 'var(--text-main)', fontWeight: 600 }}>{t.name}</div>
                      {t.description && (
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontFamily: 'sans-serif' }}>
                          {t.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      {/* ── Add MCP Server Button ─────────────────────────────────────────── */}
      <button
        onClick={() => setIsAddModalOpen(true)}
        style={{
          width: '100%',
          padding: '12px',
          background: 'var(--bg-color)',
          border: '1px dashed var(--border-color)',
          borderRadius: '0px',
          color: 'var(--text-main)',
          fontSize: '11px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          transition: 'all 0.15s'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = 'var(--text-main)';
          e.currentTarget.style.background = 'var(--input-bg)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = 'var(--border-color)';
          e.currentTarget.style.background = 'var(--bg-color)';
        }}
      >
        <Plug size={14} /> Add MCP Server
      </button>

      {/* ── Footer Info Box ───────────────────────────────────────────────── */}
      <div
        style={{
          marginTop: '16px',
          padding: '12px',
          background: 'var(--input-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '0px'
        }}
      >
        <p style={{ margin: 0, fontSize: '10px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
          <strong>MCP</strong> enables seamless integration between AI assistants and external data sources and tools.
        </p>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SETTINGS MODAL
         ═══════════════════════════════════════════════════════════════════════ */}
      {selectedServer && (
        <div
          onClick={() => setSelectedServer(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '500px',
              maxWidth: '92vw',
              background: 'var(--panel-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderBottom: '1px solid var(--border-color)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Settings size={15} color={selectedServer.color || 'var(--blue)'} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                  Configure {selectedServer.name}
                </span>
              </div>
              <button
                onClick={() => setSelectedServer(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '16px 18px', maxHeight: '450px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Server Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Command
                  </label>
                  <input
                    type="text"
                    value={editCommand}
                    onChange={e => setEditCommand(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: 'var(--text-main)',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Arguments / Package
                  </label>
                  <input
                    type="text"
                    value={editArgs}
                    onChange={e => setEditArgs(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: 'var(--text-main)',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <label style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    API Key / Access Token
                  </label>
                  <span style={{ fontSize: '9.5px', color: editApiKey ? 'var(--success)' : 'var(--text-muted)' }}>
                    {editApiKey ? 'Configured' : 'Optional / Server specific'}
                  </span>
                </div>
                <input
                  type="password"
                  placeholder="Enter API Key / Token (e.g. TAVILY_API_KEY, BRAVE_API_KEY, etc.)"
                  value={editApiKey}
                  onChange={e => setEditApiKey(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    color: 'var(--text-main)',
                    outline: 'none',
                    fontFamily: 'monospace'
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Environment Variables (JSON)
                </label>
                <textarea
                  rows={3}
                  value={editEnv}
                  onChange={e => setEditEnv(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    color: 'var(--text-main)',
                    outline: 'none',
                    fontFamily: 'monospace'
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={e => setEditDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Tools List Preview */}
              {/* Dynamic Tools Discovery at Runtime */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Runtime Discovered Tools ({Array.isArray(selectedServer.tools) ? selectedServer.tools.length : 0})
                  </label>
                  <button
                    onClick={() => fetchServerTools(selectedServer.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <RefreshCw size={10} className={isLoadingTools ? 'spin-anim' : ''} />
                    {isLoadingTools ? 'Probing Server...' : 'Probe Live Tools'}
                  </button>
                </div>
                <div
                  style={{
                    maxHeight: '140px',
                    overflowY: 'auto',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    padding: '8px'
                  }}
                >
                  {isLoadingTools ? (
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
                      Connecting to MCP server process to inspect available tools...
                    </div>
                  ) : Array.isArray(selectedServer.tools) && selectedServer.tools.length > 0 ? (
                    selectedServer.tools.map(tool => (
                      <div key={tool.name} style={{ marginBottom: '6px', fontSize: '11px' }}>
                        <div style={{ fontWeight: 600, fontFamily: 'monospace', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <Zap size={11} color="var(--text-muted)" />
                          <span>{tool.name}</span>
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', paddingLeft: '14px' }}>
                          {tool.description || 'No description provided'}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
                      No tools returned yet. Tools are discovered dynamically once the server process is connected and authenticated.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                borderTop: '1px solid var(--border-color)',
                background: 'var(--input-bg)'
              }}
            >
              <button
                onClick={() => handleDeleteServer(selectedServer.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ef4444',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Trash2 size={12} /> Remove Server
              </button>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setSelectedServer(null)}
                  style={{
                    padding: '5px 12px',
                    background: 'transparent',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSettings}
                  style={{
                    padding: '5px 14px',
                    background: 'var(--text-main)',
                    color: 'var(--bg-color)',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          ADD MCP SERVER MODAL
         ═══════════════════════════════════════════════════════════════════════ */}
      {isAddModalOpen && (
        <div
          onClick={() => setIsAddModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '480px',
              maxWidth: '92vw',
              background: 'var(--panel-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderBottom: '1px solid var(--border-color)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Plug size={15} color="var(--success)" />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                  Add MCP Server
                </span>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '16px 18px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Server Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. GitHub MCP Server"
                  value={newServerName}
                  onChange={e => setNewServerName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Command
                  </label>
                  <select
                    value={newServerCommand}
                    onChange={e => setNewServerCommand(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: 'var(--text-main)',
                      outline: 'none'
                    }}
                  >
                    <option value="uvx">uvx</option>
                    <option value="npx">npx</option>
                    <option value="python">python</option>
                    <option value="docker">docker</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Package / Arguments
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. @modelcontextprotocol/server-github"
                    value={newServerArgs}
                    onChange={e => setNewServerArgs(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      background: 'var(--input-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: 'var(--text-main)',
                      outline: 'none',
                      fontFamily: 'monospace'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="What capabilities does this MCP provide?"
                  value={newServerDesc}
                  onChange={e => setNewServerDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    background: 'var(--input-bg)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '11px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '8px',
                padding: '12px 18px',
                borderTop: '1px solid var(--border-color)',
                background: 'var(--input-bg)'
              }}
            >
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{
                  padding: '5px 12px',
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  fontSize: '11.5px',
                  color: 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddServer}
                style={{
                  padding: '5px 14px',
                  background: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Register MCP
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
