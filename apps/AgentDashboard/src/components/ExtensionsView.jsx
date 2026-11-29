import React, { useState, useEffect, useMemo } from 'react';
import {
  Blocks,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  Folder,
  Globe,
  HelpCircle,
  KeyRound,
  Layers,
  Monitor,
  Plug,
  Plus,
  Puzzle,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';

const DEFAULT_EXTENSIONS = [
  {
    id: 'ext-chrome-inspector',
    name: 'Hyperflow Chrome Inspector',
    category: 'Browser Extension',
    version: '2.4.0',
    icon: 'Globe',
    author: 'Hyperflow MV3',
    path: 'apps/ElementPickerExtension',
    description:
      'Live Chrome MV3 extension for semantic element picking, intent recording, CDP accessibility tree inspection, and resilient selector highlighting.',
    capabilities: ['Live Pick Element', 'Intent Recorder', 'CDP Highlighting'],
    enabled: true,
    isLiveBridge: true,
  },
  {
    id: 'ext-sidepanel-copilot',
    name: 'Hyperflow Side Panel Copilot',
    category: 'Browser Extension',
    version: '2.4.0',
    icon: 'Layers',
    author: 'Hyperflow MV3',
    path: 'apps/ElementPickerExtension/src/ui/popup.html',
    description:
      'Docked Chrome Side Panel inspector synced with your active tab for live selector testing, Python/TS Playwright codegen, and pick history.',
    capabilities: ['Side Panel Dock', 'Playwright CodeGen', 'Selector Tester'],
    enabled: true,
    isLiveBridge: true,
  },
  {
    id: 'ext-sse-bridge',
    name: 'SSE & Native Action Bridge',
    category: 'Runtime Bridge',
    version: '1.8.0',
    icon: 'Zap',
    author: 'Hyperflow Engine',
    description:
      'Real-time bidirectional Server-Sent Events tunnel between Chrome tabs, Node orchestrator (:3000), and Python selector optimizer (:8000).',
    capabilities: ['SSE Stream', 'Snapshot Sync', 'DOM Highlighter'],
    enabled: true,
    isLiveBridge: true,
  },
];

const DEFAULT_PLUGINS = [
  {
    id: 'plugin-browser-automation',
    name: 'Browser Automation Engine',
    category: 'Browser',
    version: '1.2.0',
    icon: 'Globe',
    author: 'Hyperflow Core',
    description:
      'Navigation, semantic element picking, Playwright/Selenium selector resolution, and Python background optimization.',
    capabilities: ['Pick Element', 'Selector Optimizer', 'Live & Finetune'],
    enabled: true,
  },
  {
    id: 'plugin-openai-llm',
    name: 'LLM & Reasoning Nodes',
    category: 'AI & Agents',
    version: '1.2.0',
    icon: 'Bot',
    author: 'Hyperflow Core',
    description:
      'Execute agent steps using multi-provider LLM chains with structured tool calling, routing, and persistent memory.',
    capabilities: ['Tool Calling', 'Multi-Provider', 'Prompt Chains'],
    enabled: true,
  },
  {
    id: 'plugin-windows-desktop',
    name: 'Windows Desktop Tools',
    category: 'Desktop',
    version: '1.0.4',
    icon: 'Monitor',
    author: 'Hyperflow Core',
    description:
      'OS-level window control, keyboard macros, UI tree inspection, and native desktop application automation nodes.',
    capabilities: ['UI Automation', 'Input Control', 'App Launch'],
    enabled: true,
  },
  {
    id: 'plugin-playwright-driver',
    name: 'Playwright Driver Pack',
    category: 'Browser',
    version: '0.9.1',
    icon: 'Blocks',
    author: 'Hyperflow Core',
    description:
      'Cross-browser headless and headful Chrome, Firefox, and WebKit execution with persistent session storage.',
    capabilities: ['Session Reuse', 'Network Capture', 'Auto-Wait'],
    enabled: true,
  },
  {
    id: 'plugin-code-runner',
    name: 'Python & JS Code Runner',
    category: 'Runtime',
    version: '1.1.0',
    icon: 'FileCode2',
    author: 'Hyperflow Core',
    description:
      'Run custom Python scripts and Node utilities inside workflows with automatic variable passing and stdout capture.',
    capabilities: ['Python 3.x', 'Variable I/O', 'Custom Modules'],
    enabled: true,
  },
  {
    id: 'plugin-hitl-guard',
    name: 'Human-in-the-Loop Gates',
    category: 'Governance',
    version: '1.0.0',
    icon: 'ShieldCheck',
    author: 'Hyperflow Core',
    description:
      'Interactive human sign-off modals, form approvals, and execution checkpoints for sensitive automated actions.',
    capabilities: ['Approval Gates', 'Form Modals', 'Audit Trail'],
    enabled: true,
  },
];

const INITIAL_SERVERS = [
  {
    id: 'browser-mcp',
    name: 'Browser MCP',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@browsermcp/mcp@latest'],
    icon: 'Globe',
    description:
      'Direct browser execution engine allowing AI agents to navigate, click, fill forms, and control real browser sessions.',
    docs: 'https://github.com/browsermcp/mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'playwright',
    name: 'Playwright MCP Server',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@playwright/mcp@latest'],
    icon: 'Globe',
    description:
      'Official Microsoft Playwright automation server for headful and headless web automation and testing.',
    docs: 'https://github.com/microsoft/playwright-mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'chrome-devtools',
    name: 'Chrome DevTools MCP',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', 'chrome-devtools-mcp'],
    icon: 'Code2',
    description:
      'Full Chrome DevTools Protocol access for network inspection, console logs, DOM inspection, and debugging.',
    docs: 'https://github.com/ChromeDevTools/chrome-devtools-mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'browser-buddy',
    name: 'Browser Buddy (Chrome MV3)',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', 'browser-buddy-mcp'],
    icon: 'Terminal',
    description:
      'Connect coding agent to your real logged-in Chrome session via MV3 native messaging bridge.',
    docs: 'https://github.com/hahahahahahahah6/browser-buddy',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'browserbase',
    name: 'Browserbase & Stagehand',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@browserbasehq/mcp-server-browserbase'],
    icon: 'Zap',
    description:
      'Cloud browser infrastructure with Stagehand AI automation, anti-fingerprinting, and CAPTCHA handling.',
    docs: 'https://github.com/browserbase/mcp-server-browserbase',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'surface-ops',
    name: 'Surface MCP (Preflight)',
    category: 'Browser Automation',
    command: 'npx',
    args: ['-y', '@surface-ops/mcp-server'],
    icon: 'Terminal',
    description:
      'Preflight URL security, status evaluation, and site health verification before autonomous agent navigation.',
    docs: 'https://github.com/Surface-ops/surface',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'brave-search',
    name: 'Brave Search MCP',
    category: 'Search & Intelligence',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-brave-search'],
    icon: 'Search',
    description:
      'Privacy-first web and local search with zero tracking and real-time SERP indexing.',
    docs: 'https://github.com/brave/brave-search-mcp-server',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'tavily-search',
    name: 'Tavily Search & Crawl',
    category: 'Search & Intelligence',
    command: 'npx',
    args: ['-y', 'tavily-mcp'],
    icon: 'Search',
    description:
      'Real-time AI search, deep web crawl, page mapping, and content extraction optimized for LLMs.',
    docs: 'https://github.com/tavily-ai/tavily-mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'hyperresearch-mcp',
    name: 'Hyperresearch Server',
    category: 'Research & Science',
    command: 'npx',
    args: ['-y', 'hyperresearch-mcp'],
    icon: 'Sparkles',
    description:
      'Deep academic citation graphs, arXiv paper extraction, multi-source literature review synthesis, and hypothesis generation.',
    docs: 'https://hyperresearch.ai/docs/mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'rea-captcha',
    name: 'Rea-Captcha Solver MCP',
    category: 'Security & Solvers',
    command: 'npx',
    args: ['-y', 'rea-captcha-mcp'],
    icon: 'Sliders',
    description:
      'Automated CAPTCHA detection and verification assistance (reCAPTCHA, Turnstile, hCaptcha).',
    docs: 'https://rea-captcha.vercel.app/',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'pdf-mcp',
    name: 'PDF RAG & OCR MCP',
    category: 'Documents & RAG',
    command: 'npx',
    args: ['-y', 'pdf-mcp-server'],
    icon: 'Folder',
    description:
      'Agentic RAG for large PDFs with hybrid semantic and keyword search, tables, OCR, and multi-column parsing.',
    docs: 'https://github.com/jztan/pdf-mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'excel',
    name: 'Excel Automation MCP',
    category: 'Spreadsheets & Office',
    command: 'npx',
    args: ['-y', '@sbroenne/mcp-server-excel@latest'],
    icon: 'FileSpreadsheet',
    description:
      'Enterprise Microsoft Excel automation for ranges, tables, formulas, and worksheets.',
    docs: 'https://github.com/sbroenne/mcp-server-excel',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'teams-server',
    name: 'Microsoft Teams MCP',
    category: 'Collaboration & Chat',
    command: 'npx',
    args: ['-y', '@inditextech/mcp-teams-server'],
    icon: 'Server',
    description:
      'Enterprise Microsoft Teams integration to read channels, send messages, reply to threads, and mention users.',
    docs: 'https://github.com/InditexTech/mcp-teams-server',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'human-endpoint',
    name: 'HumanEndpoint (HITL)',
    category: 'Human-in-the-Loop',
    command: 'npx',
    args: ['-y', 'humanendpoint-mcp'],
    icon: 'HelpCircle',
    description:
      'Human-in-the-loop verification, ground truth checks, and human fallback when automated workflows require approval.',
    docs: 'https://humanendpoint.au/',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'langsmith-server',
    name: 'LangSmith Server MCP',
    category: 'Frameworks & Observability',
    command: 'python',
    args: ['-m', 'langchain.agents.mcp_server'],
    icon: 'Zap',
    description:
      'LangChain and LangSmith agent execution environment with tracing, observability, and tool pipelines.',
    docs: 'https://docs.langchain.com/langsmith/server-mcp',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'llamaindex-agent-mcp',
    name: 'LlamaIndex Agent Server',
    category: 'Frameworks & Observability',
    command: 'python',
    args: ['-m', 'llama_index.core.agent'],
    icon: 'Cpu',
    description:
      'LlamaIndex agent workflows and data query engine integration with multi-index routing.',
    docs: 'https://developers.llamaindex.ai/for-agents/',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'mcp-ads-server',
    name: 'Google Ads & Meta Ads MCP',
    category: 'Marketing & Ads',
    command: 'npx',
    args: ['-y', '@mcp-ads/server'],
    icon: 'Sparkles',
    description:
      'Cross-platform campaign management, ad creative optimization, audience targeting, and real-time ROAS analytics.',
    docs: 'https://mcp-ads.com/',
    enabled: true,
    status: 'connected',
  },
  {
    id: 'pandastock-mcp',
    name: 'PandaStockSDK',
    category: 'Finance & Markets',
    command: 'python',
    args: ['-m', 'pandastocksdk.server'],
    icon: 'Code2',
    description:
      'Real-time stock ticker streaming, level-2 depth market data, historical ticks, and technical analysis indicators.',
    docs: 'https://github.com/D-Asce/pandastocksdk',
    enabled: true,
    status: 'connected',
  },
];

function Switch({ checked, onChange, title }) {
  return (
    <button
      type="button"
      onClick={onChange}
      title={title}
      style={{
        width: '38px',
        height: '20px',
        borderRadius: '999px',
        border: `1px solid ${checked ? '#059669' : '#d4d4d8'}`,
        padding: '2px',
        cursor: 'pointer',
        background: checked ? '#10b981' : '#ffffff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background 0.16s ease, border-color 0.16s ease',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          background: checked ? '#ffffff' : '#09090b',
          transition: 'all 0.16s ease',
        }}
      />
    </button>
  );
}

export default function ExtensionsView({
  theme = 'light',
  showToast = () => {},
  onAddNode,
  onNavigateCanvas,
}) {
  const isDark = theme === 'dark';

  // View Filter State — Three separate tabs inside a single Extensions/Plugins/MCPs hub
  const [sectionTab, setSectionTab] = useState('extensions'); // 'extensions' | 'plugins' | 'mcp'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Extensions State + live Chrome bridge health
  const [extensions, setExtensions] = useState(() => {
    try {
      const saved = localStorage.getItem('hf_extensions_registry');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_EXTENSIONS;
  });
  const [extBridgeConnected, setExtBridgeConnected] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('hf_extensions_registry', JSON.stringify(extensions));
    } catch (_) {}
  }, [extensions]);

  const checkExtensionBridge = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/browser/status');
      const data = await res.json();
      setExtBridgeConnected(Boolean(data?.connected || data?.extensionConnected || data?.ok));
    } catch (_) {
      setExtBridgeConnected(false);
    }
  };

  useEffect(() => {
    checkExtensionBridge();
  }, []);

  const toggleExtension = (id) => {
    setExtensions((prev) =>
      prev.map((ext) => {
        if (ext.id !== id) return ext;
        const next = !ext.enabled;
        showToast(next ? `Enabled ${ext.name}` : `Disabled ${ext.name}`);
        return { ...ext, enabled: next };
      })
    );
  };

  const triggerExtensionPick = async () => {
    try {
      await fetch('http://localhost:3000/api/browser/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: 'START_PICKER', params: {} }),
      });
      showToast('Activated Element Picker in Chrome tab');
    } catch (_) {
      showToast('Backend (:3000) unreachable — start local orchestrator first');
    }
  };

  // Plugins State (persisted locally)
  const [plugins, setPlugins] = useState(() => {
    try {
      const saved = localStorage.getItem('hf_plugins_registry');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_PLUGINS;
  });
  const [isAddPluginOpen, setIsAddPluginOpen] = useState(false);
  const [newPluginName, setNewPluginName] = useState('');
  const [newPluginCategory, setNewPluginCategory] = useState('Custom');
  const [newPluginVersion, setNewPluginVersion] = useState('1.0.0');
  const [newPluginDesc, setNewPluginDesc] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('hf_plugins_registry', JSON.stringify(plugins));
    } catch (_) {}
  }, [plugins]);

  const togglePlugin = (id) => {
    setPlugins((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = !p.enabled;
        showToast(next ? `Enabled ${p.name}` : `Disabled ${p.name}`);
        return { ...p, enabled: next };
      })
    );
  };

  const handleInstallPlugin = () => {
    if (!newPluginName.trim()) {
      showToast('Please enter a plugin name');
      return;
    }
    const created = {
      id: `plugin-custom-${Date.now()}`,
      name: newPluginName.trim(),
      category: newPluginCategory.trim() || 'Custom',
      version: newPluginVersion.trim() || '1.0.0',
      icon: 'Puzzle',
      author: 'Workspace',
      description:
        newPluginDesc.trim() || 'Custom workflow extension pack installed in local workspace.',
      capabilities: ['Custom Pack'],
      enabled: true,
    };
    setPlugins((prev) => [created, ...prev]);
    setIsAddPluginOpen(false);
    setNewPluginName('');
    setNewPluginDesc('');
    showToast(`Installed ${created.name}`);
  };

  // MCP Registry State (backed by live backend API)
  const [servers, setServers] = useState(INITIAL_SERVERS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedServer, setSelectedServer] = useState(null);
  const [isAddServerOpen, setIsAddServerOpen] = useState(false);
  const [expandedTools, setExpandedTools] = useState({});
  const [isLoadingTools, setIsLoadingTools] = useState(false);

  // Add MCP Form State
  const [newServerName, setNewServerName] = useState('');
  const [newServerCommand, setNewServerCommand] = useState('uvx');
  const [newServerArgs, setNewServerArgs] = useState('');
  const [newServerCategory, setNewServerCategory] = useState('Custom');
  const [newServerIcon, setNewServerIcon] = useState('Server');
  const [newServerDesc, setNewServerDesc] = useState('');

  // Edit MCP Form State
  const [editName, setEditName] = useState('');
  const [editCommand, setEditCommand] = useState('');
  const [editArgs, setEditArgs] = useState('');
  const [editApiKey, setEditApiKey] = useState('');
  const [editEnv, setEditEnv] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const fetchServers = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('http://localhost:3000/api/mcp/servers');
      const data = await res.json();
      if (data.success && Array.isArray(data.servers)) {
        setServers(data.servers);
      }
    } catch {
      try {
        const res2 = await fetch('http://localhost:8000/mcp/servers');
        const data2 = await res2.json();
        if (data2.success && Array.isArray(data2.servers)) {
          setServers(data2.servers);
        }
      } catch (_) {}
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServerTools = async (serverId) => {
    setIsLoadingTools(true);
    try {
      const res = await fetch('http://localhost:3000/api/mcp/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.tools)) {
        setServers((prev) =>
          prev.map((s) => (s.id === serverId ? { ...s, tools: data.tools } : s))
        );
        if (selectedServer && selectedServer.id === serverId) {
          setSelectedServer((prev) => ({ ...prev, tools: data.tools }));
        }
        showToast(`Discovered ${data.tools.length} dynamic tools`);
      }
    } catch (e) {
      console.error('Failed to fetch MCP tools:', e);
    } finally {
      setIsLoadingTools(false);
    }
  };

  const handleToggleServer = async (serverId, currentEnabled, e) => {
    if (e) e.stopPropagation();
    const nextState = !currentEnabled;
    setServers((prev) =>
      prev.map((s) =>
        s.id === serverId
          ? { ...s, enabled: nextState, status: nextState ? 'connected' : 'disconnected' }
          : s
      )
    );
    try {
      const res = await fetch('http://localhost:3000/api/mcp/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId, enabled: nextState }),
      });
      const data = await res.json();
      if (data.success && data.server) {
        setServers((prev) => prev.map((s) => (s.id === serverId ? data.server : s)));
        showToast(nextState ? `Connected ${data.server.name}` : `Disconnected ${data.server.name}`);
      }
    } catch {
      showToast('Failed to toggle server state');
      fetchServers();
    }
  };

  const handleOpenSettings = (server, e) => {
    if (e) e.stopPropagation();
    setSelectedServer(server);
    setEditName(server.name || '');
    setEditCommand(server.command || 'uvx');
    setEditArgs(Array.isArray(server.args) ? server.args.join(' ') : server.args || '');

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
    fetchServerTools(server.id);
  };

  const handleSaveSettings = async () => {
    if (!selectedServer) return;
    try {
      let parsedEnv = {};
      try {
        parsedEnv = JSON.parse(editEnv);
      } catch {
        editEnv.split('\n').forEach((line) => {
          const parts = line.split('=');
          if (parts.length >= 2) {
            parsedEnv[parts[0].trim()] = parts.slice(1).join('=').trim();
          }
        });
      }
      if (editApiKey.trim()) {
        const guessedKey =
          Object.keys(parsedEnv).find((k) => /KEY|TOKEN|SECRET/i.test(k)) ||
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
          description: editDesc,
        },
      };
      const res = await fetch('http://localhost:3000/api/mcp/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        showToast('MCP server settings & API key saved');
        setSelectedServer(null);
        fetchServers();
      }
    } catch {
      showToast('Error saving MCP settings');
    }
  };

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
      enabled: true,
    };
    try {
      const res = await fetch('http://localhost:3000/api/mcp/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Added ${newServerName}`);
        setIsAddServerOpen(false);
        setNewServerName('');
        setNewServerArgs('');
        setNewServerDesc('');
        fetchServers();
      }
    } catch {
      showToast('Error adding MCP server');
    }
  };

  const handleDeleteServer = async (serverId) => {
    try {
      const res = await fetch('http://localhost:3000/api/mcp/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Deleted MCP server');
        setSelectedServer(null);
        fetchServers();
      }
    } catch {
      showToast('Error deleting MCP server');
    }
  };

  // Derive categories across active tab
  const categories = useMemo(() => {
    const set = new Set(['All']);
    if (sectionTab === 'extensions') {
      extensions.forEach((ext) => ext.category && set.add(ext.category));
    } else if (sectionTab === 'plugins') {
      plugins.forEach((p) => p.category && set.add(p.category));
    } else if (sectionTab === 'mcp') {
      servers.forEach((s) => s.category && set.add(s.category));
    }
    return Array.from(set);
  }, [extensions, servers, plugins, sectionTab]);

  const q = searchQuery.trim().toLowerCase();

  const filteredExtensions = useMemo(() => {
    return extensions.filter((ext) => {
      const catOk = selectedCategory === 'All' || ext.category === selectedCategory;
      const searchOk =
        !q ||
        ext.name.toLowerCase().includes(q) ||
        ext.category.toLowerCase().includes(q) ||
        ext.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [extensions, selectedCategory, q]);

  const filteredPlugins = useMemo(() => {
    return plugins.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [plugins, selectedCategory, q]);

  const filteredServers = useMemo(() => {
    return servers.filter((s) => {
      const catOk = selectedCategory === 'All' || s.category === selectedCategory;
      const cmdJoined = Array.isArray(s.args) ? s.args.join(' ') : s.args || '';
      const searchOk =
        !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q)) ||
        (s.command && s.command.toLowerCase().includes(q)) ||
        (s.description && s.description.toLowerCase().includes(q)) ||
        cmdJoined.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [servers, selectedCategory, q]);

  const activeExtensionsCount = extensions.filter((e) => e.enabled).length;
  const enabledPluginsCount = plugins.filter((p) => p.enabled).length;
  const connectedMcpsCount = servers.filter((s) => s.enabled).length;

  // Strict Blue, Green, White, Black Palette
  const blue = '#2563eb';
  const blueSoft = isDark ? 'rgba(37, 99, 235, 0.14)' : '#eff6ff';
  const blueBorder = isDark ? 'rgba(37, 99, 235, 0.35)' : '#bfdbfe';
  const green = '#059669';
  const greenDot = '#10b981';
  const greenSoft = isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5';
  const greenBorder = isDark ? 'rgba(16, 185, 129, 0.35)' : '#a7f3d0';
  const black = '#09090b';
  const white = '#ffffff';
  const surfaceBg = isDark ? '#09090b' : white;
  const cardBg = isDark ? '#111114' : white;
  const subtleBg = isDark ? '#18181b' : '#f8fafc';
  const borderCol = isDark ? '#27272a' : '#e4e4e7';

  const inputBaseStyle = {
    width: '100%',
    padding: '8px 12px',
    background: subtleBg,
    border: `1px solid ${borderCol}`,
    borderRadius: '6px',
    fontSize: '12.5px',
    color: 'var(--text-main)',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        background: surfaceBg,
        color: 'var(--text-main)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: 'clamp(20px, 3vw, 36px) clamp(16px, 3.2vw, 40px) 64px' }}>
        {/* ── Header Banner ───────────────────────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '20px',
            paddingBottom: '24px',
            borderBottom: `1px solid ${borderCol}`,
            marginBottom: '24px',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: blue,
                marginBottom: '8px',
              }}
            >
              <Puzzle size={13} color={blue} />
              <span>Unified Runtime Hub</span>
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.025em',
                color: isDark ? white : black,
              }}
            >
              Extensions, Plugins &amp; MCPs
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '13.5px',
                color: 'var(--text-muted)',
                maxWidth: '640px',
                lineHeight: 1.5,
              }}
            >
              Manage Chrome browser extensions, workflow node plugins, and Model Context Protocol servers
              across separate dedicated tabs in one hub.
            </p>
          </div>

          {/* Right stats & primary CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                background: greenSoft,
                border: `1px solid ${greenBorder}`,
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                color: isDark ? white : black,
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  background: greenDot,
                }}
              />
              <span>{activeExtensionsCount} Extensions</span>
              <span style={{ color: greenBorder }}>·</span>
              <span>{enabledPluginsCount} Plugins</span>
              <span style={{ color: greenBorder }}>·</span>
              <span>{connectedMcpsCount} MCPs</span>
            </div>

            <button
              onClick={() => {
                fetchServers();
                checkExtensionBridge();
              }}
              title="Refresh Extensions & MCP Registry"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 12px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                borderRadius: '8px',
                color: isDark ? white : black,
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} className={isRefreshing ? 'spin-anim' : ''} color={blue} />
              <span>Refresh</span>
            </button>

            <button
              onClick={() => setIsAddPluginOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 14px',
                background: blueSoft,
                border: `1px solid ${blueBorder}`,
                borderRadius: '8px',
                color: blue,
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plus size={14} />
              <span>Add Plugin</span>
            </button>

            <button
              onClick={() => setIsAddServerOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 16px',
                background: isDark ? blue : black,
                border: `1px solid ${isDark ? blue : black}`,
                borderRadius: '8px',
                color: white,
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Plug size={14} />
              <span>Add MCP Server</span>
            </button>
          </div>
        </div>

        {/* ── Filter Bar (3 Separate Tabs + Search) ───────────────────────── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            marginBottom: '18px',
          }}
        >
          {/* Separate Tabs for Extensions, Plugins & MCPs inside single page */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '8px',
              padding: '3px',
              gap: '4px',
            }}
          >
            {[
              { id: 'extensions', label: `Extensions (${extensions.length})` },
              { id: 'plugins', label: `Plugins (${plugins.length})` },
              { id: 'mcp', label: `MCP Servers (${servers.length})` },
            ].map((tab) => {
              const active = sectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSectionTab(tab.id);
                    setSelectedCategory('All');
                  }}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    background: active ? blue : 'transparent',
                    color: active ? white : isDark ? white : black,
                    transition: 'all 0.14s ease',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: subtleBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '8px',
              padding: '0 12px',
              height: '36px',
              minWidth: '290px',
              flex: '0 1 380px',
            }}
          >
            <Search size={14} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search extensions, plugins, MCP servers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                color: 'var(--text-main)',
                fontSize: '13px',
                width: '100%',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '28px',
          }}
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? blue : borderCol}`,
                  background: active ? blue : cardBg,
                  color: active ? white : isDark ? white : black,
                  fontSize: '11.5px',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.14s ease',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* ── EXTENSIONS SECTION ─────────────────────────────────────────── */}
        {sectionTab === 'extensions' && (
          <section style={{ marginBottom: '24px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Globe size={15} color={blue} />
                <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: isDark ? white : black }}>
                  Browser &amp; Studio Extensions
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    color: blue,
                    background: blueSoft,
                    border: `1px solid ${blueBorder}`,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  {filteredExtensions.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 600,
                    background: extBridgeConnected ? greenSoft : cardBg,
                    border: `1px solid ${extBridgeConnected ? greenBorder : borderCol}`,
                    color: extBridgeConnected ? green : isDark ? white : black,
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: extBridgeConnected ? greenDot : black,
                    }}
                  />
                  {extBridgeConnected ? 'Chrome Extension Online' : 'Chrome Bridge Ready'}
                </span>

                <button
                  onClick={triggerExtensionPick}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    background: blue,
                    border: `1px solid ${blue}`,
                    borderRadius: '6px',
                    color: white,
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Zap size={12} />
                  <span>Pick Element in Chrome</span>
                </button>
              </div>
            </div>

            {filteredExtensions.length === 0 ? (
              <div
                style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  border: `1px dashed ${borderCol}`,
                  borderRadius: '10px',
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                }}
              >
                No extensions match your current search or category filter.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '16px',
                }}
              >
                {filteredExtensions.map((ext) => {
                  const IconComp = LucideIcons[ext.icon] || Puzzle;
                  return (
                    <div
                      key={ext.id}
                      style={{
                        background: cardBg,
                        border: `1px solid ${ext.enabled ? blueBorder : borderCol}`,
                        borderRadius: '10px',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: ext.enabled ? 1 : 0.72,
                        transition: 'border-color 0.16s ease',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '12px',
                          marginBottom: '14px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '8px',
                              background: blueSoft,
                              border: `1px solid ${blueBorder}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: blue,
                              flexShrink: 0,
                            }}
                          >
                            <IconComp size={18} />
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.06em',
                                color: blue,
                              }}
                            >
                              {ext.category}
                            </div>
                            <div style={{ fontSize: '14.5px', fontWeight: 700, marginTop: '2px', color: isDark ? white : black }}>
                              {ext.name}
                            </div>
                          </div>
                        </div>

                        <Switch
                          checked={ext.enabled}
                          onChange={() => toggleExtension(ext.id)}
                          title={ext.enabled ? 'Disable extension' : 'Enable extension'}
                        />
                      </div>

                      <p
                        style={{
                          margin: '0 0 14px',
                          fontSize: '12.5px',
                          color: 'var(--text-muted)',
                          lineHeight: 1.5,
                          flex: 1,
                        }}
                      >
                        {ext.description}
                      </p>

                      {ext.path && (
                        <div
                          style={{
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontSize: '11px',
                            color: isDark ? white : black,
                            background: subtleBg,
                            border: `1px solid ${borderCol}`,
                            borderRadius: '6px',
                            padding: '6px 9px',
                            marginBottom: '12px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={ext.path}
                        >
                          {ext.path}
                        </div>
                      )}

                      {Array.isArray(ext.capabilities) && ext.capabilities.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '6px',
                            marginBottom: '14px',
                          }}
                        >
                          {ext.capabilities.map((cap) => (
                            <span
                              key={cap}
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 600,
                                padding: '2px 8px',
                                borderRadius: '4px',
                                background: blueSoft,
                                border: `1px solid ${blueBorder}`,
                                color: blue,
                              }}
                            >
                              {cap}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingTop: '12px',
                          borderTop: `1px solid ${borderCol}`,
                          fontSize: '11.5px',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <span>
                          v{ext.version} · {ext.author || 'Hyperflow'}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: ext.enabled ? green : isDark ? white : black,
                            fontWeight: 600,
                          }}
                        >
                          <CheckCircle2 size={12} />
                          {ext.enabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ── PLUGINS SECTION ─────────────────────────────────────────────── */}
        {sectionTab === 'plugins' && (
          <section style={{ marginBottom: '24px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Puzzle size={15} color={blue} />
                <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: isDark ? white : black }}>
                  Plugins &amp; Node Packs
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    color: blue,
                    background: blueSoft,
                    border: `1px solid ${blueBorder}`,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  {filteredPlugins.length}
                </span>
              </div>
            </div>

            {filteredPlugins.length === 0 ? (
              <div
                style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  border: `1px dashed ${borderCol}`,
                  borderRadius: '10px',
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                }}
              >
                No plugins match your current search or category filter.
              </div>
            ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '16px',
              }}
            >
              {filteredPlugins.map((plugin) => {
                const IconComp = LucideIcons[plugin.icon] || Puzzle;
                return (
                  <div
                    key={plugin.id}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '10px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      opacity: plugin.enabled ? 1 : 0.72,
                      transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginBottom: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '8px',
                            background: blueSoft,
                            border: `1px solid ${blueBorder}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: blue,
                            flexShrink: 0,
                          }}
                        >
                          <IconComp size={18} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                              color: blue,
                            }}
                          >
                            {plugin.category}
                          </div>
                          <div style={{ fontSize: '14.5px', fontWeight: 700, marginTop: '2px', color: isDark ? white : black }}>
                            {plugin.name}
                          </div>
                        </div>
                      </div>

                      <Switch
                        checked={plugin.enabled}
                        onChange={() => togglePlugin(plugin.id)}
                        title={plugin.enabled ? 'Disable plugin' : 'Enable plugin'}
                      />
                    </div>

                    <p
                      style={{
                        margin: '0 0 14px',
                        fontSize: '12.5px',
                        color: 'var(--text-muted)',
                        lineHeight: 1.5,
                        flex: 1,
                      }}
                    >
                      {plugin.description}
                    </p>

                    {Array.isArray(plugin.capabilities) && plugin.capabilities.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                          marginBottom: '14px',
                        }}
                      >
                        {plugin.capabilities.map((cap) => (
                          <span
                            key={cap}
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 500,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: subtleBg,
                              border: `1px solid ${borderCol}`,
                              color: 'var(--text-muted)',
                            }}
                          >
                            {cap}
                          </span>
                        ))}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '12px',
                        borderTop: `1px solid ${borderCol}`,
                        fontSize: '11.5px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>
                        v{plugin.version} · {plugin.author || 'Hyperflow'}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: plugin.enabled ? '#059669' : 'var(--text-muted)',
                          fontWeight: 600,
                        }}
                      >
                        <CheckCircle2 size={12} />
                        {plugin.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </section>
        )}

        {/* ── MCP SERVERS SECTION ─────────────────────────────────────────── */}
        {sectionTab === 'mcp' && (
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Plug size={15} color={blue} />
                <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: isDark ? white : black }}>
                  Model Context Protocol (MCP) Servers
                </h2>
                <span
                  style={{
                    fontSize: '11px',
                    color: blue,
                    background: blueSoft,
                    border: `1px solid ${blueBorder}`,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  {filteredServers.length}
                </span>
              </div>
            </div>

            {filteredServers.length === 0 ? (
              <div
                style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  border: `1px dashed ${borderCol}`,
                  borderRadius: '10px',
                  color: 'var(--text-muted)',
                  fontSize: '13px',
                }}
              >
                No MCP servers match your current search or category filter.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                  gap: '16px',
                }}
              >
                {filteredServers.map((server) => {
                  const isConnected = !!server.enabled;
                  const IconComp = LucideIcons[server.icon] || Server;
                  const cmdStr = `${server.command || 'uvx'} ${(Array.isArray(server.args)
                    ? server.args
                    : []
                  ).join(' ')}`.trim();
                  const toolsCount = Array.isArray(server.tools) ? server.tools.length : 0;
                  const isToolsExpanded = !!expandedTools[server.id];

                  return (
                    <div
                      key={server.id}
                      style={{
                        background: cardBg,
                        border: `1px solid ${borderCol}`,
                        borderRadius: '10px',
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        opacity: isConnected ? 1 : 0.78,
                        transition: 'border-color 0.16s ease',
                      }}
                    >
                      {/* Top header */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '10px',
                          marginBottom: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <div
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '8px',
                                background: blueSoft,
                                border: `1px solid ${blueBorder}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: blue,
                                flexShrink: 0,
                              }}
                            >
                              <IconComp size={16} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.06em',
                                  color: blue,
                                }}
                              >
                                {server.category || 'MCP Server'}
                              </div>
                            <div
                              style={{
                                fontSize: '14px',
                                fontWeight: 700,
                                color: 'var(--text-main)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={server.name}
                            >
                              {server.name}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                          <button
                            onClick={(e) => handleOpenSettings(server, e)}
                            title="Configure server & API keys"
                            style={{
                              background: subtleBg,
                              border: `1px solid ${borderCol}`,
                              borderRadius: '6px',
                              width: '28px',
                              height: '28px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                            }}
                          >
                            <Settings size={13} />
                          </button>

                          <Switch
                            checked={isConnected}
                            onChange={(e) => handleToggleServer(server.id, isConnected, e)}
                            title={isConnected ? 'Disconnect MCP server' : 'Connect MCP server'}
                          />
                        </div>
                      </div>

                      {/* Description */}
                      <p
                        style={{
                          margin: '0 0 12px',
                          fontSize: '12.5px',
                          color: 'var(--text-muted)',
                          lineHeight: 1.48,
                          flex: 1,
                        }}
                      >
                        {server.description}
                      </p>

                      {/* Command chip */}
                      <div
                        style={{
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          background: subtleBg,
                          border: `1px solid ${borderCol}`,
                          borderRadius: '6px',
                          padding: '6px 9px',
                          marginBottom: '12px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={cmdStr}
                      >
                        $ {cmdStr}
                      </div>

                      {/* Footer row */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          paddingTop: '10px',
                          borderTop: `1px solid ${borderCol}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: isConnected ? '#059669' : 'var(--text-muted)',
                            }}
                          >
                            <span
                              style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: isConnected ? '#10b981' : 'var(--text-muted)',
                              }}
                            />
                            {isConnected ? 'Connected' : 'Disconnected'}
                          </span>

                          {toolsCount > 0 && (
                            <button
                              onClick={() =>
                                setExpandedTools((p) => ({ ...p, [server.id]: !p[server.id] }))
                              }
                              style={{
                                padding: '2px 7px',
                                background: subtleBg,
                                border: `1px solid ${borderCol}`,
                                borderRadius: '4px',
                                fontSize: '10.5px',
                                color: 'var(--text-muted)',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              {toolsCount} tools
                              {isToolsExpanded ? (
                                <ChevronDown size={11} />
                              ) : (
                                <ChevronRight size={11} />
                              )}
                            </button>
                          )}
                        </div>

                        {onAddNode && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddNode({
                                label: server.name || 'MCP Server',
                                type: 'mcp_tool',
                                icon: server.icon || 'Server',
                                color: server.color || '#18181b',
                                desc: server.description || `MCP Server: ${server.id}`,
                                mcpServer: server.id,
                                outputVar: `${server.id}_tools`,
                              });
                              if (onNavigateCanvas) onNavigateCanvas();
                              showToast(`Added ${server.name} node to canvas`);
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '5px 10px',
                              background: 'var(--text-main)',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '11px',
                              color: 'var(--bg-color)',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <Plus size={12} />
                            <span>Add Node</span>
                          </button>
                        )}
                      </div>

                      {isToolsExpanded && toolsCount > 0 && (
                        <div
                          style={{
                            marginTop: '12px',
                            paddingTop: '10px',
                            borderTop: `1px dashed ${borderCol}`,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            maxHeight: '150px',
                            overflowY: 'auto',
                          }}
                        >
                          {server.tools.map((t) => (
                            <div
                              key={t.name}
                              style={{
                                padding: '5px 8px',
                                background: subtleBg,
                                border: `1px solid ${borderCol}`,
                                borderRadius: '5px',
                                fontSize: '11px',
                              }}
                            >
                              <div
                                style={{
                                  fontFamily: 'monospace',
                                  fontWeight: 600,
                                  color: 'var(--text-main)',
                                }}
                              >
                                {t.name}
                              </div>
                              {t.description && (
                                <div style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
                                  {t.description}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* ── MODAL: CONFIGURE MCP SERVER ───────────────────────────────────── */}
      {selectedServer && (
        <div
          onClick={() => setSelectedServer(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.48)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '520px',
              maxWidth: '92vw',
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '10px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '15px 20px',
                borderBottom: `1px solid ${borderCol}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Settings size={15} />
                <span style={{ fontSize: '14px', fontWeight: 700 }}>
                  Configure {selectedServer.name}
                </span>
              </div>
              <button
                onClick={() => setSelectedServer(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                padding: '18px 20px',
                maxHeight: '65vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Server Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  style={inputBaseStyle}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '10px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Command
                  </label>
                  <input
                    type="text"
                    value={editCommand}
                    onChange={(e) => setEditCommand(e.target.value)}
                    style={{ ...inputBaseStyle, fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Arguments / Package
                  </label>
                  <input
                    type="text"
                    value={editArgs}
                    onChange={(e) => setEditArgs(e.target.value)}
                    style={{ ...inputBaseStyle, fontFamily: 'monospace' }}
                  />
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '5px',
                    fontSize: '11px',
                  }}
                >
                  <label style={{ fontWeight: 600, color: 'var(--text-muted)' }}>
                    API Key / Access Token
                  </label>
                  <span style={{ color: editApiKey ? '#059669' : 'var(--text-muted)' }}>
                    {editApiKey ? 'Configured' : 'Optional'}
                  </span>
                </div>
                <input
                  type="password"
                  placeholder="Enter API Key or Token"
                  value={editApiKey}
                  onChange={(e) => setEditApiKey(e.target.value)}
                  style={{ ...inputBaseStyle, fontFamily: 'monospace' }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Environment Variables (JSON)
                </label>
                <textarea
                  rows={3}
                  value={editEnv}
                  onChange={(e) => setEditEnv(e.target.value)}
                  style={{ ...inputBaseStyle, fontFamily: 'monospace', resize: 'vertical' }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  style={{ ...inputBaseStyle, resize: 'vertical' }}
                />
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '6px',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Runtime Discovered Tools (
                    {Array.isArray(selectedServer.tools) ? selectedServer.tools.length : 0})
                  </span>
                  <button
                    onClick={() => fetchServerTools(selectedServer.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-main)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <RefreshCw size={11} className={isLoadingTools ? 'spin-anim' : ''} />
                    {isLoadingTools ? 'Probing...' : 'Probe Tools'}
                  </button>
                </div>
                <div
                  style={{
                    maxHeight: '120px',
                    overflowY: 'auto',
                    background: subtleBg,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '6px',
                    padding: '8px',
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                  }}
                >
                  {Array.isArray(selectedServer.tools) && selectedServer.tools.length > 0
                    ? selectedServer.tools.map((t) => (
                        <div key={t.name} style={{ padding: '2px 0', fontFamily: 'monospace' }}>
                          {t.name}
                        </div>
                      ))
                    : 'No runtime tools cached yet. Click "Probe Tools" to inspect.'}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 20px',
                borderTop: `1px solid ${borderCol}`,
                background: subtleBg,
              }}
            >
              <button
                onClick={() => handleDeleteServer(selectedServer.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 12px',
                  background: 'transparent',
                  border: `1px solid ${borderCol}`,
                  borderRadius: '6px',
                  color: isDark ? white : black,
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setSelectedServer(null)}
                  style={{
                    padding: '7px 14px',
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '6px',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveSettings}
                  style={{
                    padding: '7px 16px',
                    background: 'var(--text-main)',
                    border: 'none',
                    borderRadius: '6px',
                    color: 'var(--bg-color)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD MCP SERVER ─────────────────────────────────────────── */}
      {isAddServerOpen && (
        <div
          onClick={() => setIsAddServerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.48)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '460px',
              maxWidth: '92vw',
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '10px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '15px 20px',
                borderBottom: `1px solid ${borderCol}`,
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Add Custom MCP Server</span>
              <button
                onClick={() => setIsAddServerOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Server Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. GitHub MCP"
                  value={newServerName}
                  onChange={(e) => setNewServerName(e.target.value)}
                  style={inputBaseStyle}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '10px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Command
                  </label>
                  <input
                    type="text"
                    value={newServerCommand}
                    onChange={(e) => setNewServerCommand(e.target.value)}
                    style={{ ...inputBaseStyle, fontFamily: 'monospace' }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Arguments
                  </label>
                  <input
                    type="text"
                    placeholder="-y @modelcontextprotocol/server-github"
                    value={newServerArgs}
                    onChange={(e) => setNewServerArgs(e.target.value)}
                    style={{ ...inputBaseStyle, fontFamily: 'monospace' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={newServerCategory}
                    onChange={(e) => setNewServerCategory(e.target.value)}
                    style={inputBaseStyle}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Icon
                  </label>
                  <select
                    value={newServerIcon}
                    onChange={(e) => setNewServerIcon(e.target.value)}
                    style={inputBaseStyle}
                  >
                    <option value="Server">Server</option>
                    <option value="Globe">Globe</option>
                    <option value="Database">Database</option>
                    <option value="Folder">Folder</option>
                    <option value="Code2">Code</option>
                    <option value="Terminal">Terminal</option>
                    <option value="Search">Search</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe what tools this MCP server provides..."
                  value={newServerDesc}
                  onChange={(e) => setNewServerDesc(e.target.value)}
                  style={{ ...inputBaseStyle, resize: 'vertical' }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '8px',
                padding: '14px 20px',
                borderTop: `1px solid ${borderCol}`,
                background: subtleBg,
              }}
            >
              <button
                onClick={() => setIsAddServerOpen(false)}
                style={{
                  padding: '7px 14px',
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '6px',
                  color: 'var(--text-main)',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddServer}
                style={{
                  padding: '7px 16px',
                  background: 'var(--text-main)',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'var(--bg-color)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Add Server
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD CUSTOM PLUGIN ──────────────────────────────────────── */}
      {isAddPluginOpen && (
        <div
          onClick={() => setIsAddPluginOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.48)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '440px',
              maxWidth: '92vw',
              background: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '10px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '15px 20px',
                borderBottom: `1px solid ${borderCol}`,
              }}
            >
              <span style={{ fontSize: '14px', fontWeight: 700 }}>Install Custom Plugin</span>
              <button
                onClick={() => setIsAddPluginOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Plugin Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Custom ERP Connector"
                  value={newPluginName}
                  onChange={(e) => setNewPluginName(e.target.value)}
                  style={inputBaseStyle}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: '10px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={newPluginCategory}
                    onChange={(e) => setNewPluginCategory(e.target.value)}
                    style={inputBaseStyle}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '5px',
                    }}
                  >
                    Version
                  </label>
                  <input
                    type="text"
                    value={newPluginVersion}
                    onChange={(e) => setNewPluginVersion(e.target.value)}
                    style={inputBaseStyle}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    marginBottom: '5px',
                  }}
                >
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe the nodes or hooks provided..."
                  value={newPluginDesc}
                  onChange={(e) => setNewPluginDesc(e.target.value)}
                  style={{ ...inputBaseStyle, resize: 'vertical' }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '8px',
                padding: '14px 20px',
                borderTop: `1px solid ${borderCol}`,
                background: subtleBg,
              }}
            >
              <button
                onClick={() => setIsAddPluginOpen(false)}
                style={{
                  padding: '7px 14px',
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '6px',
                  color: 'var(--text-main)',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleInstallPlugin}
                style={{
                  padding: '7px 16px',
                  background: 'var(--text-main)',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'var(--bg-color)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Install Plugin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
