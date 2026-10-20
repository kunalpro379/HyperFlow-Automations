import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useParams } from 'react-router-dom';
import {
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  reconnectEdge,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  BackgroundVariant,
  MarkerType,
  ConnectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Loader2,
  MoreHorizontal,
  Undo2,
  Redo2,
  Maximize,
  Search,
  Blocks,
  Settings,
  Sun,
  Moon,
  Globe,
  CheckCircle,
  Monitor,
  Network,
  ListOrdered,
  Trash2,
  Zap
} from 'lucide-react';

import TitleBar from './components/TitleBar';
import Topbar from './components/Topbar';
import ActivityBar from './components/ActivityBar';
import LeftPanel from './components/LeftPanel';
import PropertiesPanel from './components/PropertiesPanel';
import CustomNode from './components/nodes/CustomNode';
import FormModal from './components/FormModal';
import CodeEditorModal from './components/CodeEditorModal';
import { INTEGRATIONS_LIST } from './integrationsList';
import SearchReplaceWidget from './components/SearchReplaceWidget';
import AgentPanel from './components/AgentPanel';
import ReasoningTerminal from './components/ReasoningTerminal';
import Dashboard from './components/Dashboard';
import CodeEditorTab from './components/CodeEditorTab';
import CustomWorkflowPanel from './components/CustomWorkflowPanel';
import SequenceFlowView from './components/SequenceFlowView';
import McpPromptDrawer, { DEFAULT_MCP_PROMPT, DEFAULT_MCP_SERVERS_CONFIG } from './components/McpPromptDrawer';
import { CHATGPT_TEMPLATE } from './templates/chatgpt_flow';
import { MCP_PLAYWRIGHT_TEMPLATE } from './templates/mcp_playwright_flow';
import { MCP_EXCEL_TEMPLATE } from './templates/mcp_excel_flow';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthModal from './components/AuthModal';
import LandingPortal from './components/LandingPortal';
import VSCodeWelcomeView from './components/VSCodeWelcomeView';
import LLMResponseSidebar from './components/LLMResponseSidebar';
import './index.css';

// Edge normalizer helper: ensures clean solid edges without idle dots,
// with proper unidirectional (single arrow) and bidirectional (both ends arrow) configurations.
const normalizeEdges = (rawEdges) => {
  if (!Array.isArray(rawEdges)) return [];
  const processed = [];

  for (const edge of rawEdges) {
    const isYes = edge.sourceHandle === 'yes';
    const isNo = edge.sourceHandle === 'no';
    const branchColor = isYes ? '#10b981' : isNo ? '#ef4444' : '#64748b';
    const edgeClass = isYes ? 'edge-yes' : isNo ? 'edge-no' : '';

    // If it's a legacy two_way edge from past patches, convert partner and skip duplicate
    if (edge.id && (edge.id.startsWith('two_way_') || edge.data?.isFeedback)) {
      const partner = processed.find(p => 
        (p.source === edge.target && p.target === edge.source) ||
        (p.source === edge.source && p.target === edge.target)
      );
      if (partner) {
        partner.data = { ...partner.data, bidirectional: true };
        partner.markerStart = {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: branchColor,
        };
        partner.markerEnd = {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: branchColor,
        };
        partner.animated = false;
        partner.style = { stroke: branchColor, strokeWidth: 2 };
        continue;
      }
    }

    const reverseIndex = processed.findIndex(p => p.source === edge.target && p.target === edge.source);
    if (reverseIndex !== -1) {
      processed[reverseIndex] = {
        ...processed[reverseIndex],
        data: { ...processed[reverseIndex].data, bidirectional: true },
        markerStart: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: branchColor,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: branchColor,
        },
        animated: false,
        style: { stroke: branchColor, strokeWidth: 2 },
      };
      continue;
    }

    const isBidirectional = edge.data?.bidirectional === true;
    processed.push({
      ...edge,
      type: edge.type || 'smoothstep',
      pathOptions: { borderRadius: 16, ...(edge.pathOptions || {}) },
      className: `${edge.className || ''} ${edgeClass}`.trim(),
      animated: false,
      style: { stroke: branchColor, strokeWidth: 2, ...edge.style },
      label: edge.label || (isYes ? 'Yes' : isNo ? 'No' : undefined),
      labelStyle: (isYes || isNo) ? {
        fill: isYes ? '#10b981' : '#ef4444',
        fontWeight: 700,
        fontSize: 11
      } : edge.labelStyle,
      labelBgStyle: (isYes || isNo) ? {
        fill: 'var(--panel-bg, #1e293b)',
        fillOpacity: 0.9,
        rx: 4,
        ry: 4
      } : edge.labelBgStyle,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 16,
        height: 16,
        color: branchColor,
      },
      markerStart: isBidirectional ? {
        type: MarkerType.ArrowClosed,
        width: 16,
        height: 16,
        color: branchColor,
      } : undefined,
      data: {
        ...edge.data,
        bidirectional: isBidirectional,
      },
    });
  }

  return processed;
};

const nodeTypes = {
  customNode: CustomNode,
};

const initialNodes = [
  {
    id: '1',
    type: 'customNode',
    position: { x: 250, y: 150 },
    data: {
      label: 'On Webhook Received',
      type: 'trigger',
      icon: 'Webhook',
      color: '#10b981',
      desc: 'Triggers when a webhook is received'
    }
  }
];

// App screen enum
const SCREEN = {
  LANDING: 'landing',
  HOME: 'home',
  WORKFLOW: 'workflow',
  CODE: 'code'
};

function MainApp() {
  const [screen, setScreen] = useState(SCREEN.LANDING);
  const [currentProject, setCurrentProject] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [isLoading, setIsLoading] = useState(false);
  const [workflowTitle, setWorkflowTitle] = useState('Research & automate');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [canvasViewMode, setCanvasViewMode] = useState('canvas'); // 'canvas' (Graph) or 'sequence' (Power Automate Line-by-Line)
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [recordUrl, setRecordUrl] = useState('https://google.com');
  const [recordSessionName, setRecordSessionName] = useState('global_session');
  const navigate = useNavigate();

  // Access Control & 7-Day Trial Auth Hook
  const { user, license, showAuthModal, setShowAuthModal, token } = useAuth();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [captureNodeId, setCaptureNodeId] = useState(null);

  // MCP Support & Agent Layer States
  const [mcpSupport, setMcpSupport] = useState(true);
  const [aiRecovery, setAiRecovery] = useState(() => localStorage.getItem('ai_recovery_enabled') !== 'false');
  const [mcpPrompt, setMcpPrompt] = useState(DEFAULT_MCP_PROMPT);
  const [mcpConfigYaml, setMcpConfigYaml] = useState(DEFAULT_MCP_SERVERS_CONFIG);
  const [isMcpPromptOpen, setIsMcpPromptOpen] = useState(false);
  const [mcpLlmProvider, setMcpLlmProvider] = useState(() => localStorage.getItem('mcp_llm_provider') || 'groq');
  const [mcpApiKey, setMcpApiKey] = useState(() => localStorage.getItem('mcp_api_key') || '');
  const [mcpModel, setMcpModel] = useState(() => localStorage.getItem('mcp_model') || 'openai/gpt-oss-20b');

  const updateAiRecovery = (val) => {
    setAiRecovery(val);
    localStorage.setItem('ai_recovery_enabled', String(val));
  };
  const updateMcpLlmProvider = (val) => {
    setMcpLlmProvider(val);
    localStorage.setItem('mcp_llm_provider', val);
  };
  const updateMcpApiKey = (val) => {
    setMcpApiKey(val);
    localStorage.setItem('mcp_api_key', val);
  };
  const updateMcpModel = (val) => {
    setMcpModel(val);
    localStorage.setItem('mcp_model', val);
  };

  const saveHistory = (newNodes, newEdges) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: newNodes, edges: newEdges });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setNodes(prev.nodes);
      setEdges(prev.edges);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setNodes(next.nodes);
      setEdges(next.edges);
      setHistoryIndex(historyIndex + 1);
    }
  };

  const handleFitView = () => {
    if (reactFlowInstance) {
      reactFlowInstance.fitView({ padding: 0.2, duration: 800 });
    }
  };

  const handleSearchNode = () => {
    const term = window.prompt("Enter node name to find:");
    if (term && reactFlowInstance) {
      const found = nodes.find(n => n.data?.label?.toLowerCase().includes(term.toLowerCase()));
      if (found) {
        reactFlowInstance.setCenter(found.position.x + 100, found.position.y + 50, { zoom: 1.5, duration: 800 });
      } else {
        showToast("Node not found!");
      }
    }
  };


  const { id: routeProjectId } = useParams();

  // STRICT ACCESS GATEKEEPER:
  // If user is not logged in, they CANNOT view projects or the dashboard "What will you automate" screen.
  // Immediately lock the screen to SCREEN.LANDING and clear any project context.
  useEffect(() => {
    if (!user) {
      setScreen(SCREEN.LANDING);
      setCurrentProject(null);
    } else {
      // If user logs in and we are on landing screen, navigate to dashboard home
      if (screen === SCREEN.LANDING) {
        setScreen(SCREEN.HOME);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) return; // Disallow route-based project load if unauthenticated

    if (routeProjectId && !currentProject) {
      const userId = user?.keycloakId || user?.email || 'default';
      setIsLoading(true);
      fetch(`http://localhost:3000/api/projects?userId=${encodeURIComponent(userId)}`, {
        headers: { 'x-user-id': userId }
      })
        .then(r => r.json())
        .then(d => {
          if (d.projects) {
            const proj = d.projects.find(p => p.id === routeProjectId);
            if (proj) {
              setCurrentProject(proj);
              setWorkflowTitle(proj.name || 'Untitled Workflow');
              if (proj.workflowData) {
                setNodes(proj.workflowData.nodes || initialNodes);
                setEdges(normalizeEdges(proj.workflowData.edges || []));
              } else {
                setNodes(initialNodes);
                setEdges([]);
              }
              setScreen(SCREEN.WORKFLOW);
            } else {
              navigate('/');
            }
          }
          setIsLoading(false);
        })
        .catch(err => {
          console.error(err);
          setIsLoading(false);
          navigate('/');
        });
    }
  }, [routeProjectId, user]);

  const [currentWorkflowFile, setCurrentWorkflowFile] = useState('workflow.json');

  useEffect(() => {
    if (currentProject && currentWorkflowFile) {
      const timer = setTimeout(() => {
        fetch('http://localhost:3000/api/projects/workflows/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: currentProject.id, filename: currentWorkflowFile, nodes, edges })
        }).catch(err => console.error('Failed to auto-save workflow', err));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [nodes, edges, currentProject, currentWorkflowFile]);

  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((current) => current === message ? null : current);
    }, 4000);
  };

    const [codeEditorNode, setCodeEditorNode] = useState(null);
  const [formRequest, setFormRequest] = useState(null);
  const [agentLogs, setAgentLogs] = useState([]);
  const [showReasoning, setShowReasoning] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [useCodegen, setUseCodegen] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [activeTab, setActiveTab] = useState('files');
  const [activeCodeFile, setActiveCodeFile] = useState('main.py');
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  const [isLLMFeedOpen, setIsLLMFeedOpen] = useState(false);
  const [llmMessages, setLlmMessages] = useState([]);
  const [leftWidth, setLeftWidth] = useState(320);
  const [rightWidth, setRightWidth] = useState(340);
  const [isCustomWorkflowOpen, setIsCustomWorkflowOpen] = useState(false);
  const [customWorkflowActions, setCustomWorkflowActions] = useState([]);
  const [clipboardNodes, setClipboardNodes] = useState([]);
  const [selectedCanvasNodes, setSelectedCanvasNodes] = useState([]);

  const toggleTheme = () => setTheme(t => {
    if (t === 'light') return 'dark';
    return 'light';
  });

  const handleSetActiveTab = (tab) => {
    if (tab === 'agent') {
      setIsAgentOpen(prev => !prev);
      return;
    }
    if (tab === 'llm_feed') {
      setIsLLMFeedOpen(prev => !prev);
      return;
    }
    if (tab === 'code' || tab === 'extensions' || tab === 'settings' || tab === 'integrations') {
      setActiveTab(tab);
      setIsLeftPanelOpen(false);
      return;
    }
    if (tab === activeTab) {
      setIsLeftPanelOpen(prev => !prev);
    } else {
      setActiveTab(tab);
      setIsLeftPanelOpen(true);
    }
  };

  // Open project -> simulate loading -> go to workflow route
  const handleOpenProject = (project) => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setCurrentProject(project);
      setScreen(SCREEN.WORKFLOW);
      navigate(`/project/${project.id}`);
    }, 800);
  };

  const startDragLeft = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;
    const onMouseMove = (ev) => {
      setLeftWidth(Math.max(150, Math.min(600, startWidth + (ev.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const startDragRight = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = rightWidth;
    const onMouseMove = (ev) => {
      setRightWidth(Math.max(280, Math.min(400, startWidth - (ev.clientX - startX))));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleDeploy = async () => {
    setIsDeploying(true);
    try {
      await fetch('http://localhost:3000/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          nodes, 
          edges,
          mcpSupport,
          aiRecovery,
          mcpPrompt,
          mcpConfigYaml,
          mcpLlmProvider,
          mcpApiKey,
          mcpModel
        })
      });
      showToast('Workflow deployed! Trigger: POST http://localhost:3000/webhook/trigger');
    } catch {
      showToast('Deploy failed. Make sure the Node.js server is running on port 3000.');
    } finally {
      setIsDeploying(false);
    }
  };

  const handleRun = async () => {
    // Check if user has active trial or license token
    if (!token || (license && !license.allowed)) {
      setShowAuthModal(true);
      showToast('Authentication & active 7-Day trial required to run workflows.');
      return;
    }

    setIsRunning(true);
    setIsPaused(false);
    try {
      const authHeaders = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      };

      // Auto-deploy current canvas so latest nodes, parameters, and edges are executed
      const deployRes = await fetch('http://localhost:3000/api/deploy', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ 
          nodes, 
          edges,
          mcpSupport,
          aiRecovery,
          mcpPrompt,
          mcpConfigYaml,
          mcpLlmProvider,
          mcpApiKey,
          mcpModel
        })
      });

      if (deployRes.status === 401 || deployRes.status === 403) {
        setShowAuthModal(true);
        const errData = await deployRes.json().catch(() => ({}));
        showToast(errData.message || 'Trial expired or authentication invalid. Please sign in.');
        return;
      }

      await fetch('http://localhost:3000/webhook/trigger', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ 
          source: 'dashboard_run_button', 
          message: 'Manual Run from Dashboard',
          mcpSupport,
          aiRecovery,
          mcpPrompt,
          mcpLlmProvider,
          mcpApiKey,
          mcpModel
        })
      });
    } catch {
      showToast('Run failed. Make sure the server is running on port 3000 and the workflow is deployed.');
    } finally {
      setIsRunning(false);
      setIsPaused(false);
    }
  };

  const handlePause = async () => {
    try {
      await fetch('http://localhost:3000/api/pause', { method: 'POST' });
      setIsPaused(true);
      showToast('Workflow execution paused');
    } catch {
      showToast('Failed to pause workflow');
    }
  };

  const handleResume = async () => {
    try {
      await fetch('http://localhost:3000/api/resume', { method: 'POST' });
      setIsPaused(false);
      showToast('Workflow execution resumed');
    } catch {
      showToast('Failed to resume workflow');
    }
  };

  const handleStop = async () => {
    try {
      await fetch('http://localhost:3000/api/stop', { method: 'POST' });
      setIsRunning(false);
      setIsPaused(false);
      // Reset flow to original clean state
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, runStatus: null } })));
      setEdges(eds => eds.map(e => ({
        ...e,
        className: '',
        animated: false,
        style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 },
        markerEnd: e.markerEnd ? { ...e.markerEnd, color: 'var(--text-main, #64748b)' } : undefined,
        markerStart: e.markerStart ? { ...e.markerStart, color: 'var(--text-main, #64748b)' } : undefined,
      })));
      showToast('Workflow execution stopped. Reset to original state.');
    } catch {
      showToast('Failed to stop workflow');
    }
  };

  const handleRecord = () => {
    setShowRecordModal(true);
  };

  const startRecording = async (url, sessionId) => {
    if (!url) {
      setIsRecording(false);
      return;
    }
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }
    setIsRecording(true);
    showToast(`Starting Playwright Live Recorder for: ${formattedUrl}`);
    try {
      await fetch('http://localhost:8000/action/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'browser_record', url: formattedUrl, live: true, codegen: false, sessionId: sessionId })
      });
      // The nodes will be added live via SSE!
    } catch (err) {
      showToast('Recording failed. Make sure Python backend is running on port 8000.');
    } finally {
      setIsRecording(false);
    }
  };


  const loadTemplate = (template) => {
    setNodes(template.nodes);
    setEdges(normalizeEdges(template.edges));
    setSelectedNode(null);
  };

  const handleCutNodes = () => {
    const selectedNodes = nodes.filter(n => n.selected);
    if (selectedNodes.length > 0) {
      setClipboardNodes(selectedNodes);
      // Remove selected nodes from canvas
      setNodes(nds => nds.filter(n => !n.selected));
      setEdges(eds => eds.filter(edge => 
        !selectedNodes.find(n => n.id === edge.source || n.id === edge.target)
      ));
    }
  };

  const handlePasteToWorkflow = () => {
    if (clipboardNodes.length > 0) {
      const workflowActions = clipboardNodes.map(node => ({
        id: `workflow_${Date.now()}_${Math.random()}`,
        type: node.data.type,
        label: node.data.label,
        desc: node.data.desc,
        ...node.data
      }));
      setCustomWorkflowActions(prev => [...prev, ...workflowActions]);
      setClipboardNodes([]); // Clear clipboard after pasting
    }
  };

  const handleUpdateWorkflowActions = (actions) => {
    setCustomWorkflowActions(actions);
  };

  useEffect(() => {
    const eventSource = new EventSource('http://localhost:3000/api/stream');
    eventSource.addEventListener('agent_log', (e) => { const data = JSON.parse(e.data); setAgentLogs((logs) => [...logs, data.message]); setShowReasoning(true); });
    eventSource.addEventListener('llm_message', (e) => {
      try {
        const data = JSON.parse(e.data);
        setLlmMessages(prev => {
          // Check if message with identical id already exists
          if (data.id && prev.some(m => m.id === data.id)) return prev;
          return [...prev, {
            id: data.id || `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            nodeId: data.nodeId,
            nodeLabel: data.nodeLabel || 'AI Model',
            provider: data.provider || 'LLM',
            model: data.model || '',
            prompt: data.prompt || '',
            response: data.response || data.content || '',
            type: data.type || 'response',
            timestamp: data.timestamp || new Date().toLocaleTimeString()
          }];
        });
      } catch (err) {
        console.error('Failed to parse llm_message:', err);
      }
    });
    eventSource.addEventListener('workflow_start', () => {
      setIsRunning(true);
      setIsPaused(false);
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, runStatus: null } })));
      setEdges(eds => eds.map(e => ({
        ...e,
        className: '',
        animated: false,
        style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 },
        markerEnd: e.markerEnd ? { ...e.markerEnd, color: 'var(--text-main, #64748b)' } : undefined,
        markerStart: e.markerStart ? { ...e.markerStart, color: 'var(--text-main, #64748b)' } : undefined,
      })));
    });

    eventSource.addEventListener('workflow_paused', () => {
      setIsPaused(true);
    });

    eventSource.addEventListener('workflow_resumed', () => {
      setIsPaused(false);
    });

    eventSource.addEventListener('workflow_stopped', () => {
      setIsRunning(false);
      setIsPaused(false);
      // Revert completely to clean original appearance
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, runStatus: null } })));
      setEdges(eds => eds.map(e => ({
        ...e,
        className: '',
        animated: false,
        style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 },
        markerEnd: e.markerEnd ? { ...e.markerEnd, color: 'var(--text-main, #64748b)' } : undefined,
        markerStart: e.markerStart ? { ...e.markerStart, color: 'var(--text-main, #64748b)' } : undefined,
      })));
    });
    
    eventSource.addEventListener('workflow_end', (e) => {
      setIsRunning(false);
      setIsPaused(false);
      const data = JSON.parse(e.data);
      if (data.success) {
        showToast('Workflow execution completed successfully!');
      } else {
        showToast('Workflow execution halted due to error!');
      }
      // Completed edges maintain solid traversed green, without running animation
      setEdges(eds => eds.map(edge => {
        if (edge.className?.includes('edge-running') || edge.className?.includes('edge-traversed')) {
          return {
            ...edge,
            className: 'edge-traversed',
            animated: false,
            style: { ...edge.style, stroke: '#10b981', strokeWidth: 2.5 },
            markerEnd: edge.markerEnd ? { ...edge.markerEnd, color: '#10b981' } : undefined,
            markerStart: edge.markerStart ? { ...edge.markerStart, color: '#10b981' } : undefined,
          };
        }
        return edge;
      }));
    });
    
    // Helper function to calculate scattered, visible grid positions across multiple rows (serpentine layout)
    const computeNextNodePosition = (nds) => {
      const BASE_X = 120;
      const BASE_Y = 100;
      const X_SPACING = 300;   // Comfortable horizontal gap between nodes (node width ~212px)
      const Y_SPACING = 220;   // Comfortable vertical gap between rows
      const COLS_PER_ROW = 4;  // 4 nodes per row before snake-wrapping to next row

      const count = nds.length;
      if (count === 0) {
        return { position: { x: BASE_X, y: BASE_Y }, capturedLastId: null };
      }

      // Sort existing nodes by their creation/order
      const capturedLastId = nds[nds.length - 1].id;

      const rowIndex = Math.floor(count / COLS_PER_ROW);
      const colInRow = count % COLS_PER_ROW;

      // Serpentine snake pattern: even rows left-to-right (0, 1, 2, 3), odd rows right-to-left (3, 2, 1, 0)
      const effectiveCol = (rowIndex % 2 === 0) ? colInRow : (COLS_PER_ROW - 1 - colInRow);

      // Add gentle aesthetic organic offset (-15px to +15px) so nodes feel natural and distinct, never overlapping
      const organicOffsetY = ((count * 17) % 31) - 15;

      const posX = BASE_X + effectiveCol * X_SPACING;
      const posY = BASE_Y + rowIndex * Y_SPACING + organicOffsetY;

      return { position: { x: posX, y: posY }, capturedLastId };
    };

    eventSource.addEventListener('live_record_node', (e) => {
      const data = JSON.parse(e.data);
      const newNodeId = `node_auto_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      setNodes(nds => {
        const { position, capturedLastId } = computeNextNodePosition(nds);

        const isNavigate = data.nodeType === 'browser_navigate' || data.nodeType === 'browser_open';
        let nodeLabel = data.label;
        if (!nodeLabel) {
          if (isNavigate) nodeLabel = `Go to ${data.url || ''}`;
          else if (data.nodeType === 'browser_click') nodeLabel = `Click ${data.label || 'element'}`;
          else if (data.nodeType === 'browser_fill') nodeLabel = `Fill "${data.value || ''}"`;
          else if (data.nodeType === 'browser_press') nodeLabel = `Press ${data.key || 'key'}`;
          else nodeLabel = 'Smart Node';
        }

        let nodeDesc = data.desc;
        if (!nodeDesc) {
          if (isNavigate) nodeDesc = `Navigate to ${data.url || ''}`;
          else nodeDesc = `Smart recorded: ${data.nodeType.replace('browser_', '')} on ${data.label || 'element'}`;
        }

        let nodeIcon = 'MousePointerClick';
        if (isNavigate) nodeIcon = 'Globe';
        else if (data.nodeType === 'browser_fill' || data.nodeType === 'browser_type_slowly') nodeIcon = 'Type';
        else if (data.nodeType === 'browser_press') nodeIcon = 'CornerDownLeft';
        else if (data.nodeType === 'browser_check') nodeIcon = 'CheckSquare';
        else if (data.nodeType === 'browser_extract_text') nodeIcon = 'Copy';
        else if (data.nodeType === 'browser_dropdown') nodeIcon = 'List';

        const newNode = {
          id: newNodeId,
          type: 'customNode',
          position: position,
          data: { 
            type: data.nodeType, 
            label: nodeLabel,
            url: data.url,
            selector: data.selector,
            value: data.value,
            key: data.key,
            action: data.action,
            sessionId: data.sessionId,
            icon: nodeIcon,
            desc: nodeDesc
          }
        };

        if (capturedLastId) {
          setEdges(eds => {
            const edgeId = `e${capturedLastId}-${newNodeId}`;
            if (!eds.find(e => e.id === edgeId)) {
              return [...eds, {
                id: edgeId,
                source: capturedLastId,
                target: newNodeId,
                type: 'smoothstep',
                animated: false,
                style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 },
                markerEnd: {
                  type: MarkerType.ArrowClosed,
                  width: 14,
                  height: 14,
                  color: 'var(--text-main, #64748b)',
                },
                data: { bidirectional: false }
              }];
            }
            return eds;
          });
        }
        
        return [...nds, newNode];
      });
      
      showToast(`Live Node Added: ${data.nodeType}`);

      // Smoothly fit view or center on newly added node so all nodes remain clearly visible
      setTimeout(() => {
        if (reactFlowInstance) {
          reactFlowInstance.fitView({ padding: 0.25, duration: 400 });
        }
      }, 50);
    });

    eventSource.addEventListener('picker_status', (e) => {
      const data = JSON.parse(e.data);
      if (data.status === 'idle') {
        setIsPicking(false);
      } else if (data.status === 'error') {
        showToast(data.message || 'Error activating picker');
        setIsPicking(false);
      }
    });

    eventSource.addEventListener('element_picked', (e) => {
      const data = JSON.parse(e.data);
      if (!data.nodeId) {
        const newNodeId = `node_auto_${Date.now()}`;
        setNodes(nds => {
          const { position, capturedLastId } = computeNextNodePosition(nds);

          const newNode = {
            id: newNodeId,
            type: 'customNode',
            position: position,
            data: { 
              type: 'browser_click', 
              label: 'Smart Node',
              selector: data.selector,
              desc: `Picked: ${data.label || 'element'}`
            }
          };

          if (capturedLastId) {
            setEdges(eds => {
              const edgeId = `e${capturedLastId}-${newNodeId}`;
              if (!eds.find(e => e.id === edgeId)) {
                return [...eds, {
                  id: edgeId,
                  source: capturedLastId,
                  target: newNodeId,
                  type: 'smoothstep',
                  animated: false,
                  style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 },
                  markerEnd: {
                    type: MarkerType.ArrowClosed,
                    width: 14,
                    height: 14,
                    color: 'var(--text-main, #64748b)',
                  },
                  data: { bidirectional: false }
                }];
              }
              return eds;
            });
          }
          
          return [...nds, newNode];
        });
        
        showToast('Node created for picked element');

        setTimeout(() => {
          if (reactFlowInstance) {
            reactFlowInstance.fitView({ padding: 0.25, duration: 400 });
          }
        }, 50);
      }
    });

    eventSource.addEventListener('edge_traverse', (e) => {
      const data = JSON.parse(e.data);
      const isBackward = data.direction === 'backward';
      const activeColor = isBackward ? '#f59e0b' : '#10b981';

      setEdges(eds => eds.map(edge => {
        const isMatch = edge.id === data.edgeId ||
          (edge.source === data.source && edge.target === data.target) ||
          (edge.source === data.target && edge.target === data.source && edge.data?.bidirectional);

        if (isMatch) {
          return {
            ...edge,
            animated: false,
            className: isBackward ? 'edge-active edge-backward edge-running' : 'edge-active edge-forward edge-running',
            style: { ...edge.style, stroke: activeColor, strokeWidth: 3.5 },
            markerEnd: edge.markerEnd ? { ...edge.markerEnd, color: activeColor } : undefined,
            markerStart: edge.markerStart ? { ...edge.markerStart, color: activeColor } : undefined,
          };
        }
        return edge;
      }));
    });

    eventSource.addEventListener('node_start', (e) => {
      const data = JSON.parse(e.data);
      setNodes(nds => nds.map(n => n.id === data.nodeId ? { ...n, data: { ...n.data, runStatus: { status: 'running', context: data.context } } } : n));
      
      // Highlight the active incoming flow feeding into this node
      setEdges(eds => eds.map(edge => {
        if (edge.target === data.nodeId || (edge.data?.bidirectional && edge.source === data.nodeId && edge.className?.includes('edge-running'))) {
          const isBackward = edge.className?.includes('edge-backward');
          const activeColor = isBackward ? '#f59e0b' : '#10b981';
          return {
            ...edge,
            animated: false,
            className: isBackward ? 'edge-active edge-backward edge-running' : 'edge-active edge-forward edge-running',
            style: { ...edge.style, stroke: activeColor, strokeWidth: 3.5 },
            markerEnd: edge.markerEnd ? { ...edge.markerEnd, color: activeColor } : undefined,
            markerStart: edge.markerStart ? { ...edge.markerStart, color: activeColor } : undefined,
          };
        }
        return edge;
      }));
    });

    eventSource.addEventListener('node_success', (e) => {
      const data = JSON.parse(e.data);
      setNodes(nds => {
        let newNodes = nds.map(n => n.id === data.nodeId ? { ...n, data: { ...n.data, runStatus: { status: 'success', result: data.result, context: data.context } } } : n);
        
        // Auto-append recorded nodes to canvas (for older playwright codegen method, kept for backwards compatibility)
        if (data.result && data.result.auto_generated_nodes && data.result.auto_generated_nodes.length > 0) {
          const recordNode = newNodes.find(n => n.id === data.nodeId);
          let startX = recordNode ? recordNode.position.x + 250 : 300;
          let startY = recordNode ? recordNode.position.y : 100;
          
          const nodesToAdd = data.result.auto_generated_nodes.map((nData, idx) => ({
            id: `node_auto_${Date.now()}_${idx}`,
            type: 'customNode',
            position: { x: startX + (idx * 220), y: startY },
            data: { ...nData, desc: 'Auto-generated' }
          }));
          newNodes = [...newNodes, ...nodesToAdd];
        }
        return newNodes;
      });

      // Transition running edges entering this node to solid traversed status
      setEdges(eds => eds.map(edge => {
        if (edge.className?.includes('edge-running') && (edge.target === data.nodeId || (edge.data?.bidirectional && edge.source === data.nodeId))) {
          return {
            ...edge,
            className: 'edge-traversed',
            animated: false,
            style: { ...edge.style, stroke: '#10b981', strokeWidth: 2.5 },
            markerEnd: edge.markerEnd ? { ...edge.markerEnd, color: '#10b981' } : undefined,
            markerStart: edge.markerStart ? { ...edge.markerStart, color: '#10b981' } : undefined,
          };
        }
        return edge;
      }));
    });

    eventSource.addEventListener('node_error', (e) => {
      const data = JSON.parse(e.data);
      setNodes(nds => nds.map(n => n.id === data.nodeId ? { ...n, data: { ...n.data, runStatus: { status: 'error', error: data.error, context: data.context } } } : n));
    });

    eventSource.addEventListener('form_request', (e) => {
      const data = JSON.parse(e.data);
      setFormRequest(data);
    });

    return () => eventSource.close();
  }, []);

  const onConnect = useCallback(
    (params) => {
      setEdges((eds) => {
        // Prevent connecting node to itself
        if (params.source === params.target) return eds;

        const revIndex = eds.findIndex(e => e.source === params.target && e.target === params.source);
        const fwdIndex = eds.findIndex(e => e.source === params.source && e.target === params.target);

        // Case 1: Drawn in reverse direction (target -> source) = CONVERT TO BIDIRECTIONAL!
        if (revIndex !== -1) {
          const revEdge = eds[revIndex];
          if (revEdge.data?.bidirectional) {
            return eds; // Already bidirectional
          }
          const isYes = revEdge.sourceHandle === 'yes';
          const isNo = revEdge.sourceHandle === 'no';
          const branchColor = isYes ? '#10b981' : isNo ? '#ef4444' : '#64748b';

          const updatedEdge = {
            ...revEdge,
            type: 'smoothstep',
            pathOptions: { borderRadius: 16 },
            animated: false,
            style: { stroke: branchColor, strokeWidth: 2 },
            markerStart: {
              type: MarkerType.ArrowClosed,
              width: 16,
              height: 16,
              color: branchColor,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 16,
              height: 16,
              color: branchColor,
            },
            data: {
              ...revEdge.data,
              bidirectional: true,
            }
          };
          const nextEds = [...eds];
          nextEds[revIndex] = updatedEdge;
          saveHistory(nodes, nextEds);
          showToast('⇌ Connection is now bidirectional (arrows on both ends)');
          return nextEds;
        }

        // Case 2: Forward edge already exists in the same direction (ignore duplicate)
        if (fwdIndex !== -1) {
          return eds;
        }

        // Case 3: Fresh unidirectional edge with arrow pointing to target
        const isYes = params.sourceHandle === 'yes';
        const isNo = params.sourceHandle === 'no';
        const branchColor = isYes ? '#10b981' : isNo ? '#ef4444' : '#64748b';
        const edgeClass = isYes ? 'edge-yes' : isNo ? 'edge-no' : '';

        const newEdge = {
          ...params,
          id: `e_${params.source}_${params.target}_${Date.now()}`,
          type: 'smoothstep',
          pathOptions: { borderRadius: 16 },
          className: edgeClass,
          animated: false,
          style: { stroke: branchColor, strokeWidth: 2 },
          label: isYes ? 'Yes' : isNo ? 'No' : undefined,
          labelStyle: (isYes || isNo) ? {
            fill: isYes ? '#10b981' : '#ef4444',
            fontWeight: 700,
            fontSize: 11
          } : undefined,
          labelBgStyle: (isYes || isNo) ? {
            fill: 'var(--panel-bg, #1e293b)',
            fillOpacity: 0.9,
            rx: 4,
            ry: 4
          } : undefined,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color: branchColor,
          },
          data: {
            bidirectional: false,
          }
        };

        const updated = addEdge(newEdge, eds);
        saveHistory(nodes, updated);
        return updated;
      });
    },
    [nodes, saveHistory]
  );

  const onReconnect = useCallback((oldEdge, newConnection) => {
    setEdges((els) => {
      const updated = reconnectEdge(oldEdge, newConnection, els);
      saveHistory(nodes, updated);
      showToast('Edge reconnected');
      return updated;
    });
  }, [nodes, saveHistory]);

  const onEdgeDoubleClick = useCallback((event, edge) => {
    event.stopPropagation();
    setEdges(eds => eds.map(e => {
      if (e.id === edge.id) {
        const isBidi = !e.data?.bidirectional;
        showToast(isBidi ? '⇌ Converted to bidirectional edge' : '→ Converted to unidirectional edge');
        return {
          ...e,
          type: 'smoothstep',
          pathOptions: { borderRadius: 16 },
          animated: false,
          style: { stroke: '#64748b', strokeWidth: 2 },
          markerStart: isBidi ? {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color: '#64748b',
          } : undefined,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color: '#64748b',
          },
          data: {
            ...e.data,
            bidirectional: isBidi,
          }
        };
      }
      return e;
    }));
  }, []);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      let nodeData = null;
      const typeStr = event.dataTransfer.getData('application/reactflow') || event.dataTransfer.getData('text/plain');
      
      if (typeStr) {
        try {
          nodeData = JSON.parse(typeStr);
        } catch (err) {
          nodeData = null;
        }
      }

      if (!nodeData && window.__draggedAction) {
        nodeData = window.__draggedAction;
      }

      if (!nodeData) return;

      if (captureNodeId) {
        const newAction = { id: `act-${Date.now()}`, type: nodeData.type, label: nodeData.label || nodeData.type };
        setNodes(nds => nds.map(n => {
          if (n.id === captureNodeId) {
             return { ...n, data: { ...n.data, children: [...(n.data.children || []), newAction] } };
          }
          return n;
        }));
        return;
      }

      let position = { x: 250, y: 150 };
      if (reactFlowInstance?.screenToFlowPosition) {
        try {
          position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
        } catch (e) {
          console.warn('screenToFlowPosition fallback', e);
        }
      } else {
        const bounds = event.currentTarget.getBoundingClientRect();
        position = {
          x: event.clientX - bounds.left,
          y: event.clientY - bounds.top
        };
      }

      const newNode = {
        id: `node_${Date.now()}`,
        type: 'customNode',
        position,
        data: { 
          ...nodeData,
          label: nodeData.label || nodeData.type,
          desc: nodeData.desc || 'Configure this action'
        },
      };
      setNodes((nds) => { const n = nds.concat(newNode); saveHistory(n, edges); return n; });
    },
    [reactFlowInstance, setNodes, captureNodeId, saveHistory, edges],
  );

  const onNodeClick = (_, node) => {
    setSelectedNode(node);
    setEdges(eds => eds.map(e => e.selected ? { ...e, selected: false } : e));
  };

  const onNodeDoubleClick = (_, node) => {
    const type = node.data?.type;
    if (type?.startsWith('script_') || type === 'run_exe') {
      setCodeEditorNode(node);
    }
  };

  const onEdgeClick = useCallback((event, edge) => {
    event.stopPropagation();
    setNodes(nds => nds.map(n => n.selected ? { ...n, selected: false } : n));
    setSelectedNode(null);
    setEdges(eds => eds.map(e => ({
      ...e,
      selected: e.id === edge.id
    })));
  }, [setNodes, setEdges]);

  const handleCodeEditorSave = (nodeId, { workspace, mainCommand }) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, workspace, mainCommand } } : n
    ));
  };

  const onPaneClick = () => {
    setSelectedNode(null);
    setEdges(eds => eds.map(e => e.selected ? { ...e, selected: false } : e));
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.closest?.('.monaco-editor')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selectedNodes = nodes.filter(n => n.selected);
        const selectedEdges = edges.filter(e => e.selected);
        
        if (selectedNodes.length > 0 || selectedEdges.length > 0) {
          if (selectedNodes.length > 0) {
            setNodes(nds => nds.filter(n => !n.selected));
            setEdges(eds => eds.filter(edge => !selectedNodes.find(n => n.id === edge.source || n.id === edge.target)));
          }
          if (selectedEdges.length > 0) {
            setEdges(eds => eds.filter(e => !e.selected));
            showToast('Deleted selected connection');
          }
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selectedNodes = nodes.filter(n => n.selected);
        if (selectedNodes.length > 0) {
          window.__clipboard_nodes = JSON.stringify(selectedNodes);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        if (window.__clipboard_nodes) {
          try {
            const clipNodes = JSON.parse(window.__clipboard_nodes);
            const newNodes = clipNodes.map(n => ({
              ...n,
              id: `${n.id}-copy-${Date.now()}-${Math.floor(Math.random()*100)}`,
              selected: true,
              position: { x: n.position.x + 30, y: n.position.y + 30 }
            }));
            setNodes(nds => [...nds.map(n => ({ ...n, selected: false })), ...newNodes]);
          } catch(err) {}
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nodes, edges]);

  const clearFlow = () => {
    if (window.confirm('Are you sure you want to clear the entire workflow?')) {
      setNodes([]);
      setEdges([]);
      setSelectedNode(null);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const content = JSON.parse(e.target.result);
          if (content.nodes && content.edges) {
            setNodes(content.nodes);
            setEdges(normalizeEdges(content.edges));
            setSelectedNode(null);
            setNodeStatuses({});
          } else {
            showToast('Invalid workflow JSON format.');
          }
        } catch {
          showToast('Error parsing JSON file.');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const onPickElement = async () => {
    if (isPicking) {
      try {
        await fetch('http://localhost:3000/api/deactivate-picker', { method: 'POST' });
        setIsPicking(false);
        showToast('Element picking cancelled.');
      } catch (err) {
        showToast('Error deactivating picker.');
      }
      return;
    }
    
    setIsPicking(true);
    showToast('Activating element picker... Switch to your website tab!');
    try {
      await fetch('http://localhost:3000/api/activate-picker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: null })
      });
    } catch (err) {
      showToast('Error activating picker. Is Node server running?');
      setIsPicking(false);
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-screen w-full ${theme === 'dark' ? 'bg-[#000000] text-white' : 'bg-white text-black'}`}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin text-primary" size={40} />
          <p className="font-medium text-sm">Opening project...</p>
        </div>
      </div>
    );
  }

  // ── VS Code / Cursor Style Welcome Screen (White Theme)
  if (!user || screen === SCREEN.LANDING) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', backgroundColor: '#ffffff', color: '#1e293b' }}>
        <TitleBar theme="light" currentProject={currentProject} user={user} license={license} onOpenAuth={() => setShowAuthModal(true)} />
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <VSCodeWelcomeView
            user={user}
            license={license}
            onOpenAuth={() => setShowAuthModal(true)}
            onNewWorkflow={() => {
              if (!user) {
                setShowAuthModal(true);
                return;
              }
              const newProj = {
                id: `flow_${Date.now()}`,
                name: 'Untitled Automation',
                description: 'Created from Desktop Welcome Screen',
                directory: 'Default',
                count: 1,
                updated: 'Just now'
              };
              setCurrentProject(newProj);
              setWorkflowTitle(newProj.name);
              setNodes(initialNodes);
              setEdges([]);
              setScreen(SCREEN.WORKFLOW);
            }}
            onOpenProject={(proj) => {
              if (!user) {
                setShowAuthModal(true);
                return;
              }
              if (proj) {
                handleOpenProject(proj);
              } else {
                setScreen(SCREEN.HOME);
              }
            }}
          />
        </div>
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    );
  }

  // ── Project Home Screen (Dashboard)
  if (screen === SCREEN.HOME) {
    return (
      <div className={`theme-${theme}`} style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
        <TitleBar theme={theme} currentProject={currentProject} user={user} license={license} onOpenAuth={() => setShowAuthModal(true)} />
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <Dashboard
            theme={theme}
            onOpenProject={handleOpenProject}
            onToggleTheme={toggleTheme}
            user={user}
            license={license}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        </div>
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    );
  }

  // ── Main Workflow Screen
  return (
    <div className={`theme-${theme}`} style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-color)', color: 'var(--text-main)', overflow: 'hidden' }}>
      <TitleBar currentProject={currentProject} user={user} license={license} onOpenAuth={() => setShowAuthModal(true)} />
      {showRecordModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', width: '400px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 600 }}>Start Live Recording</h3>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', color: 'var(--text-muted)' }}>Enter URL to record:</label>
              <input 
                type="text" 
                value={recordUrl} 
                onChange={(e) => setRecordUrl(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', fontSize: '14px', boxSizing: 'border-box' }}
                autoFocus
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '8px', color: 'var(--text-muted)' }}>Session Name:</label>
              <input 
                type="text" 
                value={recordSessionName} 
                onChange={(e) => setRecordSessionName(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', fontSize: '14px', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                onClick={() => setShowRecordModal(false)}
                style={{ padding: '8px 16px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-main)', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setShowRecordModal(false);
                  startRecording(recordUrl, recordSessionName || 'global_session');
                }}
                style={{ padding: '8px 16px', background: 'var(--text-main)', border: 'none', borderRadius: '6px', color: 'var(--bg-color)', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
              >
                Start Recording
              </button>
            </div>
          </div>
        </div>
      )}
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onDeploy={handleDeploy}
        isDeploying={isDeploying}
        onClear={clearFlow}
        onRun={handleRun}
        isRunning={isRunning}
        isPaused={isPaused}
        onPause={handlePause}
        onResume={handleResume}
        onStop={handleStop}
        onRecord={handleRecord}
        isRecording={isRecording}
        onPickElement={onPickElement}
        isPicking={isPicking}
        useCodegen={useCodegen}
        setUseCodegen={setUseCodegen}
        onImport={handleImport}
        onOpenCodeEditor={() => setScreen(SCREEN.CODE)}
        currentProject={currentProject}
        canvasViewMode={canvasViewMode}
        setCanvasViewMode={setCanvasViewMode}
        user={user}
        license={license}
        onOpenAuth={() => setShowAuthModal(true)}
        onToggleLLMFeed={() => setIsLLMFeedOpen(prev => !prev)}
        isLLMFeedOpen={isLLMFeedOpen}
        llmMessageCount={llmMessages.length}
      />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <ActivityBar activeTab={activeTab} setActiveTab={handleSetActiveTab} agentActive={isAgentOpen} />
        <ReactFlowProvider>
          {isLeftPanelOpen && (
            <LeftPanel
              width={leftWidth}
              activeTab={activeTab}
              setActiveTab={handleSetActiveTab}
              showToast={showToast}
              nodes={nodes}
              edges={edges}
              setNodes={setNodes}
              setEdges={setEdges}
              currentProject={currentProject}
              setCurrentWorkflowFile={setCurrentWorkflowFile}
              currentWorkflowFile={currentWorkflowFile}
              onLoadTemplate={loadTemplate}
              activeCodeFile={activeCodeFile}
              onOpenCodeFile={(file) => {
                setActiveCodeFile(file);
                setActiveTab('code');
              }}
              onOpenCodeModal={(file) => {
                const content = currentProject?.code?.find(f => f.name === file)?.content || '# Python Script\nprint("Hello World")\n';
                setCodeEditorNode({
                  id: `code_${file}`,
                  data: {
                    label: file,
                    workspace: { [file]: content },
                    mainCommand: file.endsWith('.py') ? `python ${file}` : `node ${file}`
                  }
                });
              }}
              templates={[
                { label: 'ChatGPT Automation', template: CHATGPT_TEMPLATE },
                { label: 'Playwright MCP Agent', template: MCP_PLAYWRIGHT_TEMPLATE },
                { label: 'Excel MCP Automation', template: MCP_EXCEL_TEMPLATE }
              ]}
              onAddNode={(nodeData) => {
                const position = { x: 250, y: 150 };
                const newNode = {
                  id: `node_${Date.now()}`,
                  type: 'customNode',
                  position,
                  data: { ...nodeData },
                };
                setNodes((nds) => { const n = nds.concat(newNode); saveHistory(n, edges); return n; });
              }}
            />
          )}

          {/* Left Resizer / Toggle */}
          <div
            onMouseDown={startDragLeft}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--panel-bg)', width: '10px', cursor: 'col-resize',
              borderRight: '1px solid var(--border-color)', position: 'relative', zIndex: 10
            }}
          >
            <div
              onClick={(e) => { e.stopPropagation(); setIsLeftPanelOpen(!isLeftPanelOpen); }}
              className="circle-toggle"
              style={{
                position: 'fixed', right: '-12px', width: '22px', height: '22px',
                borderRadius: '50%', background: 'var(--panel-bg)',
                border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 20,
                boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
              }}
            >
              <span style={{ color: 'var(--text-muted)', fontSize: '9px', userSelect: 'none' }}>{isLeftPanelOpen ? '◀' : '▶'}</span>
            </div>
          </div>

          {/* Canvas or Code Editor */}
          {activeTab === 'code' ? (
            <div style={{ flex: 1, position: 'relative', background: 'var(--canvas-bg)' }}>
              <CodeEditorTab
                project={currentProject}
                theme={theme}
                initialActiveFile={activeCodeFile}
                onBack={() => handleSetActiveTab('files')}
              />
            </div>
          ) : activeTab === 'settings' ? (
            <div style={{ flex: 1, position: 'relative', background: 'var(--bg-color)', color: 'var(--text-main)', padding: '60px 120px', overflowY: 'auto' }}>
              <div style={{ maxWidth: '700px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, marginBottom: '8px' }}>
                  <Settings size={14} /> Workspace
                </div>
                <h1 style={{ fontSize: '28px', fontWeight: 600, margin: '0 0 8px 0' }}>Settings</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 32px 0' }}>A workspace that feels like yours.</p>
                <hr style={{ borderColor: 'var(--border-color)', margin: '0 0 32px 0' }} />
                
                <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '24px' }}>General</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>Workflow name</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Your current workflow</div>
                  </div>
                  <input value="Research & automate" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px 12px', color: 'var(--text-main)', fontSize: '13px', width: '250px' }} />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>Appearance</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Black & white, with soft accents</div>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '4px' }}>
                    <button style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: theme === 'light' ? 'var(--bg-color)' : 'transparent', border: 'none', borderRadius: '4px', color: 'var(--text-main)', fontSize: '12px', cursor: 'pointer' }}><Sun size={14} /> Light</button>
                    <button style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: theme === 'dark' ? 'var(--bg-color)' : 'transparent', border: 'none', borderRadius: '4px', color: 'var(--text-main)', fontSize: '12px', cursor: 'pointer' }}><Moon size={14} /> Dark</button>
                  </div>
                </div>
                
                <hr style={{ borderColor: 'var(--border-color)', margin: '0 0 32px 0' }} />
                <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '24px' }}>Canvas</h3>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>Dot grid</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Show the canvas background</div>
                  </div>
                  <div style={{ width: '36px', height: '20px', background: 'var(--text-main)', borderRadius: '10px', position: 'relative' }}>
                    <div style={{ width: '16px', height: '16px', background: 'var(--bg-color)', borderRadius: '50%', position: 'fixed', top: '2px', right: '2px' }} />
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'extensions' ? (
            <div style={{ flex: 1, position: 'relative', background: 'var(--bg-color)', color: 'var(--text-main)', padding: '60px 120px', overflowY: 'auto' }}>
              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, marginBottom: '8px' }}>
                  <Blocks size={14} /> Node Packs
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h1 style={{ fontSize: '28px', fontWeight: 600, margin: 0 }}>Plugins</h1>
                  <span style={{ fontSize: '11px', color: 'var(--success)', background: 'var(--success-soft)', padding: '4px 10px', borderRadius: '12px', fontWeight: 600 }}>4 enabled</span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 32px 0' }}>The right tools for your next workflow.</p>
                
                <div style={{ position: 'relative', marginBottom: '32px' }}>
                  <Search size={16} style={{ position: 'fixed', left: '12px', top: '10px', color: 'var(--text-muted)' }} />
                  <input placeholder="Search plugins..." style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 12px 10px 36px', color: 'var(--text-main)', fontSize: '13px', width: '350px' }} />
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  {/* Card 1 */}
                  <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--success-soft)', color: 'var(--success)', display: 'grid', placeItems: 'center' }}><Globe size={20} /></div>
                      <div style={{ width: '36px', height: '20px', background: 'var(--text-main)', borderRadius: '10px', position: 'relative' }}>
                        <div style={{ width: '16px', height: '16px', background: 'var(--bg-color)', borderRadius: '50%', position: 'fixed', top: '2px', right: '2px' }} />
                      </div>
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Browser</div>
                    <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Browser automation</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '32px', flex: 1 }}>Navigation and element actions for your workflow.</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>v1.2.0</span>
                      <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> Enabled</span>
                    </div>
                  </div>
                  {/* Card 2 */}
                  <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)', display: 'grid', placeItems: 'center' }}><Monitor size={20} /></div>
                      <div style={{ width: '36px', height: '20px', background: 'var(--text-main)', borderRadius: '10px', position: 'relative' }}>
                        <div style={{ width: '16px', height: '16px', background: 'var(--bg-color)', borderRadius: '50%', position: 'fixed', top: '2px', right: '2px' }} />
                      </div>
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Desktop</div>
                    <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Windows tools</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '32px', flex: 1 }}>Application and desktop automation nodes.</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>v1.0.4</span>
                      <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> Enabled</span>
                    </div>
                  </div>
                  {/* Card 3 */}
                  <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)', display: 'grid', placeItems: 'center' }}><Blocks size={20} /></div>
                      <div style={{ width: '36px', height: '20px', background: 'var(--text-main)', borderRadius: '10px', position: 'relative' }}>
                        <div style={{ width: '16px', height: '16px', background: 'var(--bg-color)', borderRadius: '50%', position: 'fixed', top: '2px', right: '2px' }} />
                      </div>
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>MCP</div>
                    <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Playwright MCP</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '32px', flex: 1 }}>Accessibility snapshots and coordinate-based automation using Playwright MCP capabilities.</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>v1.0.0</span>
                      <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={12} /> Enabled</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'integrations' ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--canvas-bg)', color: 'var(--text-main)', overflow: 'hidden' }}>
              <div style={{ padding: '40px 60px 0 60px', flexShrink: 0 }}>
                <h1 style={{ fontSize: '32px', fontWeight: 600, margin: '0 0 24px 0', fontFamily: 'var(--font-display)' }}>Connect anything to everything</h1>
                
                {/* Search & Filters */}
                <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', alignItems: 'center' }}>
                  <div style={{ position: 'relative', flex: 1, maxWidth: '600px' }}>
                    <Search size={18} style={{ position: 'fixed', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      placeholder="Search for workflows, nodes, tasks..." 
                      style={{ 
                        width: '100%', background: 'var(--panel-bg)', border: '1px solid var(--border-color)', 
                        borderRadius: '8px', padding: '12px 16px 12px 48px', color: 'var(--text-main)', fontSize: '14px', outline: 'none'
                      }} 
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flex: 1, borderTop: '1px solid var(--border-color)', minHeight: 0 }}>
                {/* Left Sidebar */}
                <div style={{ width: '260px', flexShrink: 0, borderRight: '1px solid var(--border-color)', padding: '24px 24px 24px 60px', overflowY: 'auto' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>Categories</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                     {[
                       { id: 'all', label: 'All categories', active: true },
                       { id: 'ai', label: 'AI' },
                       { id: 'analytics', label: 'Analytics' },
                       { id: 'communication', label: 'Communication' },
                       { id: 'cyber', label: 'Cybersecurity' },
                       { id: 'data', label: 'Data & Storage' },
                       { id: 'dev-tools', label: 'Developer Tools' },
                       { id: 'dev', label: 'Development' },
                       { id: 'finance', label: 'Finance & Accounting' },
                       { id: 'hitl', label: 'HITL' },
                     ].map(cat => (
                       <div key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
                         <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: cat.active ? '5px solid var(--rose)' : '1px solid var(--border-color)', background: 'transparent' }} />
                         <span style={{ fontSize: '13px', color: cat.active ? 'var(--text-main)' : 'var(--text-muted)' }}>{cat.label}</span>
                       </div>
                     ))}
                  </div>
                </div>

                {/* Right Content */}
                <div style={{ flex: 1, padding: '24px 60px 40px 40px', overflowY: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <span style={{ fontSize: '16px', fontWeight: 600 }}>{INTEGRATIONS_LIST.length} Integrations</span>
                    <select style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', outline: 'none' }}>
                      <option>Sort: Popularity</option>
                      <option>A-Z</option>
                      <option>Newest</option>
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                    {INTEGRATIONS_LIST.map(integration => {
                      const capitalized = integration.charAt(0).toUpperCase() + integration.slice(1);
                      return (
                        <div key={integration} className="integration-card" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }}>
                          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', border: '1px solid var(--border-color)', fontSize: '24px', overflow: 'hidden' }}>
                            <img 
                              src={`https://cdn.simpleicons.org/${integration.toLowerCase()}`} 
                              alt={capitalized}
                              style={{ width: '32px', height: '32px', objectFit: 'contain' }}
                              onError={(e) => { 
                                e.target.onerror = (e2) => {
                                  e2.target.onerror = (e3) => {
                                    e3.target.onerror = null;
                                    e3.target.src = `https://ui-avatars.com/api/?name=${capitalized}&background=random&color=fff&rounded=true&bold=true`;
                                  };
                                  e2.target.src = `https://www.google.com/s2/favicons?domain=${integration.toLowerCase()}.com&sz=128`;
                                };
                                e.target.src = `https://logo.clearbit.com/${integration.toLowerCase()}.com`; 
                              }} 
                            />
                          </div>
                          <h4 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 8px 0', color: 'var(--text-main)' }}>{capitalized}</h4>
                          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            Connect your {capitalized} account to automate tasks and streamline your workflows.
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div 
              className="canvas-area reactflow-wrapper" 
              onDrop={onDrop}
              onDragOver={onDragOver}
              style={{ flex: 1, position: 'relative', background: 'var(--canvas-bg)', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}
            >
              {canvasViewMode === 'canvas' && (
                <>
                  <div className="canvas-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {isEditingTitle ? (
                        <input 
                          autoFocus
                          value={workflowTitle}
                          onChange={e => setWorkflowTitle(e.target.value)}
                          onBlur={() => setIsEditingTitle(false)}
                          onKeyDown={e => { if (e.key === 'Enter') setIsEditingTitle(false); }}
                          style={{ 
                            fontSize: '24px', fontWeight: 'bold', background: 'transparent', 
                            color: 'var(--text-main)', border: '1px solid var(--border-color)', 
                            borderRadius: '4px', padding: '0 4px', outline: 'none' 
                          }}
                        />
                      ) : (
                        <h1 onClick={() => setIsEditingTitle(true)} style={{ cursor: 'text', border: '1px solid transparent', padding: '0 4px' }}>
                          {workflowTitle}
                        </h1>
                      )}
                      <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 0 }}><MoreHorizontal size={14} /></button>
                    </div>
                    <p>Personal workspace <span style={{ margin: '0 4px' }}>/</span> workflow</p>
                  </div>

                  <div className="canvas-tools">
                    {/* MCP Support Toggle + Add Prompt Button */}
                    <div 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px',
                        background: 'var(--panel-bg)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        padding: '0 8px',
                        height: '32px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
                      }}
                    >
                      {/* Pill Toggle Switch */}
                      <div 
                        onClick={async () => {
                          const next = !mcpSupport;
                          setMcpSupport(next);
                          showToast(next ? 'MCP Support ON: All 18+ MCP Servers Activated' : 'MCP Support OFF: Standard flow');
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
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          userSelect: 'none'
                        }}
                        title={mcpSupport ? 'MCP Support Active: Recorded flow flows as context into Agent layer with automatic self-recovery' : 'Click to enable MCP Support'}
                      >
                        <div
                          style={{
                            width: '28px',
                            height: '16px',
                            borderRadius: '10px',
                            background: mcpSupport ? '#10b981' : (theme === 'dark' ? '#3f3f46' : '#d1d5db'),
                            position: 'relative',
                            transition: 'background 0.2s',
                            boxShadow: mcpSupport ? '0 0 8px rgba(16, 185, 129, 0.4)' : 'none'
                          }}
                        >
                          <div
                            style={{
                              width: '12px',
                              height: '12px',
                              borderRadius: '50%',
                              background: '#ffffff',
                              position: 'absolute',
                              top: '2px',
                              left: mcpSupport ? '14px' : '2px',
                              transition: 'left 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                            }}
                          />
                        </div>
                        <span 
                          style={{ 
                            fontSize: '12px', 
                            fontWeight: 600, 
                            color: mcpSupport ? '#10b981' : 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          MCP support
                        </span>
                      </div>

                      {/* Small Add Prompt button right next to toggle */}
                      <button
                        onClick={() => setIsMcpPromptOpen(true)}
                        title="Add or edit custom MCP agent prompt & dynamic servers"
                        style={{
                          background: mcpPrompt ? (mcpSupport ? 'rgba(16, 185, 129, 0.12)' : 'var(--input-bg)') : 'var(--input-bg)',
                          border: `1px solid ${mcpSupport ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-color)'}`,
                          color: mcpSupport ? '#10b981' : 'var(--text-main)',
                          borderRadius: '4px',
                          padding: '0 7px',
                          height: '24px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          marginLeft: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <span style={{ fontSize: '12px', lineHeight: 1 }}>+</span> Prompt
                      </button>
                    </div>

                    {/* AI Self-Recovery Toggle (Fallback on Error) */}
                    <div 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px',
                        background: 'var(--panel-bg)',
                        border: `1px solid ${aiRecovery ? 'rgba(249, 115, 22, 0.35)' : 'var(--border-color)'}`,
                        borderRadius: '6px',
                        padding: '0 8px',
                        height: '32px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
                      }}
                    >
                      <div 
                        onClick={() => {
                          const next = !aiRecovery;
                          updateAiRecovery(next);
                          showToast(next ? 'AI Auto-Recovery ON: Errors will trigger LLM fallback automatically' : 'AI Auto-Recovery OFF: Errors will halt immediately');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          userSelect: 'none'
                        }}
                        title={aiRecovery ? 'AI Auto-Recovery Active: If any action fails, LLM automatically takes over and recovers the step' : 'Click to enable AI Auto-Recovery'}
                      >
                        <div
                          style={{
                            width: '28px',
                            height: '16px',
                            borderRadius: '10px',
                            background: aiRecovery ? '#f97316' : (theme === 'dark' ? '#3f3f46' : '#d1d5db'),
                            position: 'relative',
                            transition: 'background 0.2s',
                            boxShadow: aiRecovery ? '0 0 8px rgba(249, 115, 22, 0.4)' : 'none'
                          }}
                        >
                          <div
                            style={{
                              width: '12px',
                              height: '12px',
                              borderRadius: '50%',
                              background: '#ffffff',
                              position: 'absolute',
                              top: '2px',
                              left: aiRecovery ? '14px' : '2px',
                              transition: 'left 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                            }}
                          />
                        </div>
                        <span 
                          style={{ 
                            fontSize: '12px', 
                            fontWeight: 600, 
                            color: aiRecovery ? '#f97316' : 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Zap size={12} color={aiRecovery ? '#f97316' : 'currentColor'} />
                          AI Recovery
                        </span>
                      </div>

                      {/* Config button directly opening the LLM API & Model Drawer */}
                      <button
                        onClick={() => setIsMcpPromptOpen(true)}
                        title="Configure LLM Provider, API Key, Model & Prompt for AI Recovery"
                        style={{
                          background: mcpApiKey ? 'rgba(249, 115, 22, 0.12)' : 'var(--input-bg)',
                          border: `1px solid ${mcpApiKey ? 'rgba(249, 115, 22, 0.35)' : 'var(--border-color)'}`,
                          color: mcpApiKey ? '#f97316' : 'var(--text-muted)',
                          borderRadius: '4px',
                          padding: '0 6px',
                          height: '24px',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          marginLeft: '2px',
                          transition: 'all 0.15s'
                        }}
                      >
                        <Settings size={11} />
                        <span>LLM</span>
                      </button>
                    </div>

                    {/* Find & Replace Widget Button integrated in toolbar */}
                    <SearchReplaceWidget nodes={nodes} setNodes={setNodes} onNodeClick={(e, n) => setSelectedNode(n)} isToolbarButton={true} />

                    <span className="divider" />
                    <button title="Undo" onClick={handleUndo} disabled={historyIndex <= 0} style={{ opacity: historyIndex <= 0 ? 0.5 : 1 }}><Undo2 size={14} /></button>
                    <button title="Redo" onClick={handleRedo} disabled={historyIndex >= history.length - 1} style={{ opacity: historyIndex >= history.length - 1 ? 0.5 : 1 }}><Redo2 size={14} /></button>
                    <span className="divider" />
                    <button title="Fit workflow" onClick={handleFitView}><Maximize size={14} /></button>

                    {edges.some(e => e.selected) && (
                      <>
                        <span className="divider" />
                        <button 
                          title="Delete selected connection (Delete / Backspace key)" 
                          onClick={() => {
                            setEdges(eds => eds.filter(e => !e.selected));
                            showToast('Deleted selected connection');
                          }}
                          style={{ 
                            background: '#ef4444', 
                            color: '#fff', 
                            border: 'none', 
                            borderRadius: '4px', 
                            padding: '0 8px', 
                            height: '32px', 
                            fontSize: '11px', 
                            fontWeight: 600, 
                            cursor: 'pointer', 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '4px',
                            boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)' 
                          }}
                        >
                          <Trash2 size={12} /> Delete Edge
                        </button>
                      </>
                    )}
                  </div>

                  <div className="canvas-status">
                    <span>{nodes.length} nodes</span>
                    <span>·</span>
                    <span>{edges.length} connections</span>
                    <span className="badge">Workflow Canvas</span>
                  </div>
                </>
              )}

              {canvasViewMode === 'sequence' ? (
                <SequenceFlowView
                  nodes={nodes}
                  edges={edges}
                  setNodes={setNodes}
                  setEdges={setEdges}
                  selectedNode={selectedNode}
                  setSelectedNode={setSelectedNode}
                  isRunning={isRunning}
                  isPaused={isPaused}
                  theme={theme}
                  onDeploy={handleDeploy}
                  onRun={handleRun}
                  showToast={showToast}
                />
              ) : (
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onEdgeClick={onEdgeClick}
                  onConnect={onConnect}
                  onReconnect={onReconnect}
                  reconnectRadius={25}
                  connectionLineType="smoothstep"
                  connectionLineStyle={{ stroke: '#3b82f6', strokeWidth: 2 }}
                  onInit={setReactFlowInstance}
                  onDrop={onDrop}
                  onDragOver={onDragOver}
                  onNodeClick={onNodeClick}
                  onNodeDoubleClick={onNodeDoubleClick}
                  onEdgeDoubleClick={onEdgeDoubleClick}
                  onPaneClick={onPaneClick}
                  nodeTypes={nodeTypes}
                  connectionMode={ConnectionMode.Loose}
                  deleteKeyCode={['Backspace', 'Delete']}
                  edgesFocusable={true}
                  defaultEdgeOptions={{
                    type: 'smoothstep',
                    pathOptions: { borderRadius: 16 },
                    animated: false,
                    style: { stroke: '#64748b', strokeWidth: 2 },
                    markerEnd: {
                      type: MarkerType.ArrowClosed,
                      width: 16,
                      height: 16,
                      color: '#64748b',
                    }
                  }}
                  selectionOnDrag={true}
                  panOnDrag={[1, 2]}
                  selectionMode="partial"
                  fitView
                  fitViewOptions={{ maxZoom: 1 }}
                  colorMode={theme}
                >
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={22}
                    size={1.4}
                    color={theme === 'dark' ? '#52525b' : '#000000'}
                  />
                  <Controls showInteractive={false} />
                </ReactFlow>
              )}
            </div>
          )}

          {/* Right Resizer / Toggle */}
          <div
            onMouseDown={startDragRight}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--panel-bg)', width: '10px', cursor: 'col-resize',
              borderLeft: '1px solid var(--border-color)', position: 'relative', zIndex: 10
            }}
          >
            <div
              onClick={(e) => { e.stopPropagation(); setIsRightPanelOpen(!isRightPanelOpen); }}
              className="circle-toggle"
              style={{
                position: 'fixed', left: '-12px', width: '22px', height: '22px',
                borderRadius: '50%', background: 'var(--panel-bg)',
                border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 20,
                boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
              }}
            >
              <span style={{ color: 'var(--text-muted)', fontSize: '9px', userSelect: 'none' }}>{isRightPanelOpen ? '▶' : '◀'}</span>
            </div>
          </div>

          {isRightPanelOpen && (
            <PropertiesPanel width={rightWidth} setRightWidth={setRightWidth} selectedNodeId={selectedNode?.id} nodes={nodes} setNodes={setNodes} captureNodeId={captureNodeId} setCaptureNodeId={setCaptureNodeId} />
          )}
        </ReactFlowProvider>

        {/* Gemini Agent Panel — slides in from far right */}
        
        {showReasoning && agentLogs.length > 0 && (
          <ReasoningTerminal logs={agentLogs} onClose={() => setShowReasoning(false)} />
        )}

        {isAgentOpen && (
          <AgentPanel onClose={() => setIsAgentOpen(false)} agentLogs={agentLogs} />
        )}

        {/* Dedicated LLM Responses & Thinking Stream Sidebar */}
        <LLMResponseSidebar
          isOpen={isLLMFeedOpen}
          onClose={() => setIsLLMFeedOpen(false)}
          messages={llmMessages}
          onClear={() => setLlmMessages([])}
          theme={theme}
        />

        {/* MCP Support Agent Prompt & Dynamic Server Drawer */}
        <McpPromptDrawer
          isOpen={isMcpPromptOpen}
          onClose={() => setIsMcpPromptOpen(false)}
          mcpPrompt={mcpPrompt}
          setMcpPrompt={setMcpPrompt}
          mcpConfigYaml={mcpConfigYaml}
          setMcpConfigYaml={setMcpConfigYaml}
          mcpSupport={mcpSupport}
          setMcpSupport={setMcpSupport}
          mcpLlmProvider={mcpLlmProvider}
          setMcpLlmProvider={updateMcpLlmProvider}
          mcpApiKey={mcpApiKey}
          setMcpApiKey={updateMcpApiKey}
          mcpModel={mcpModel}
          setMcpModel={updateMcpModel}
          theme={theme}
        />
      </div>
      <FormModal formRequest={formRequest} onClose={() => setFormRequest(null)} />
      <CodeEditorModal
        isOpen={!!codeEditorNode}
        node={codeEditorNode}
        onClose={() => setCodeEditorNode(null)}
        onSave={handleCodeEditorSave}
      />
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainApp />} />
          <Route path="/project/:id" element={<MainApp />} />
          <Route path="*" element={<MainApp />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
