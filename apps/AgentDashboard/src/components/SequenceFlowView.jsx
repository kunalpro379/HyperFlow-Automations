import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Settings2,
  Globe,
  Bot,
  Code2,
  GitBranch,
  Search,
  Sliders,
  Terminal,
  FileCode,
  Folder,
  FolderOpen,
  Layers,
  Sparkles,
  ExternalLink,
  Zap,
  CornerDownRight,
  RotateCcw,
  Check,
  ClipboardCheck,
  Maximize2,
  Download,
  FileSpreadsheet,
  ListOrdered,
  Hash,
  Target,
  MessageSquare,
  FileText,
  GripVertical,
  ArrowDownToLine,
  Network,
  Box,
  ExternalLink as SubflowLink
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { generateAutomationCodebase } from '../lib/automationCodebaseGenerator';

// Category color palettes and icons mapping
const CATEGORY_MAP = {
  mcp: {
    name: 'MCP Automation Server',
    color: '#107c41',
    softBg: 'rgba(16, 124, 65, 0.12)',
    border: 'rgba(16, 124, 65, 0.35)',
    icon: 'FileSpreadsheet',
    badge: 'MCP SERVER'
  },
  llm: {
    name: 'AI & LLM',
    color: '#8b5cf6',
    softBg: 'rgba(139, 92, 246, 0.12)',
    border: 'rgba(139, 92, 246, 0.35)',
    icon: 'Bot',
    badge: 'AI MODEL'
  },
  browser: {
    name: 'Browser Automation',
    color: '#3b82f6',
    softBg: 'rgba(59, 130, 246, 0.12)',
    border: 'rgba(59, 130, 246, 0.35)',
    icon: 'Globe',
    badge: 'BROWSER'
  },
  scrape: {
    name: 'Web Scraping',
    color: '#10b981',
    softBg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.35)',
    icon: 'Search',
    badge: 'SCRAPER'
  },
  code: {
    name: 'Code & Script',
    color: '#f59e0b',
    softBg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
    icon: 'Code2',
    badge: 'PYTHON'
  },
  logic: {
    name: 'Logic & Flow',
    color: '#ec4899',
    softBg: 'rgba(236, 72, 153, 0.12)',
    border: 'rgba(236, 72, 153, 0.35)',
    icon: 'GitBranch',
    badge: 'LOGIC'
  },
  windows: {
    name: 'Windows Automation',
    color: '#06b6d4',
    softBg: 'rgba(6, 182, 212, 0.12)',
    border: 'rgba(6, 182, 212, 0.35)',
    icon: 'Terminal',
    badge: 'WINDOWS'
  },
  display: {
    name: 'Display / Output',
    color: '#6366f1',
    softBg: 'rgba(99, 102, 241, 0.12)',
    border: 'rgba(99, 102, 241, 0.35)',
    icon: 'Layers',
    badge: 'OUTPUT'
  },
  tools: {
    name: 'Tool / Utility',
    color: '#14b8a6',
    softBg: 'rgba(20, 184, 166, 0.12)',
    border: 'rgba(20, 184, 166, 0.35)',
    icon: 'Sliders',
    badge: 'TOOL'
  }
};

const getCategoryMeta = (type = '') => {
  const t = type.toLowerCase();
  if (t.startsWith('mcp_') || t.includes('mcp') || t.includes('excel')) return CATEGORY_MAP.mcp;
  if (t.startsWith('llm_') || t.includes('chain') || t.includes('agent') || t.includes('prompt')) return CATEGORY_MAP.llm;
  if (t.startsWith('browser_') || t.includes('playwright')) return CATEGORY_MAP.browser;
  if (t.startsWith('scrape_') || t.includes('crawl') || t.includes('extract')) return CATEGORY_MAP.scrape;
  if (t.startsWith('code_') || t === 'python' || t.includes('exec')) return CATEGORY_MAP.code;
  if (t.startsWith('logic_') || t === 'condition' || t.includes('router') || t.includes('branch')) return CATEGORY_MAP.logic;
  if (t.startsWith('win_') || t.includes('desktop')) return CATEGORY_MAP.windows;
  if (t === 'display' || t.includes('output')) return CATEGORY_MAP.display;
  return CATEGORY_MAP.tools;
};

// Available quick action templates for "+ Insert Step"
const QUICK_INSERT_TEMPLATES = [
  { type: 'mcp_tool', label: 'Excel MCP Server', category: 'mcp', icon: 'FileSpreadsheet', desc: 'Read/write Excel spreadsheets, formulas & tables (sbroenne/mcp-server-excel)' },
  { type: 'llm_chain', label: 'LLM Agent / Chain', category: 'llm', icon: 'Bot', desc: 'Run LLM query with autonomous tool reasoning (OpenAI, Gemini)' },
  { type: 'browser_record', label: 'Browser Live Record', category: 'browser', icon: 'Globe', desc: 'Record browser actions interactively' },
  { type: 'browser_navigate', label: 'Browser: Navigate URL', category: 'browser', icon: 'Globe', desc: 'Go to a webpage' },
  { type: 'browser_click', label: 'Browser: Click Element', category: 'browser', icon: 'Globe', desc: 'Click button, link, or element' },
  { type: 'browser_fill', label: 'Browser: Fill Input', category: 'browser', icon: 'Globe', desc: 'Type text into an input field' },
  { type: 'code_python', label: 'Custom Python Code', category: 'code', icon: 'Code2', desc: 'Execute arbitrary Python snippet' },
  { type: 'condition', label: 'Condition / Branch', category: 'logic', icon: 'GitBranch', desc: 'If/Else decision based on previous outputs' },
  { type: 'web_scrape', label: 'Web Scraper', category: 'scrape', icon: 'Search', desc: 'Extract HTML, tables, or clean text' },
  { type: 'display', label: 'Display Output', category: 'display', icon: 'Layers', desc: 'Format and preview final result' }
];

// ── Python Syntax Tokenizer & Line Formatter ───────────────────────────────
function renderPythonLine(line, isDark) {
  if (!line || !line.trim()) {
    return <span>&nbsp;</span>;
  }

  // Header separator line
  if (line.trim().startsWith('# ===') || line.trim().startsWith('# ---')) {
    return (
      <span style={{ color: isDark ? '#475569' : '#94a3b8', fontStyle: 'italic', letterSpacing: '0.5px' }}>
        {line}
      </span>
    );
  }

  // Step marker line
  if (line.trim().startsWith('# Step ') || line.trim().startsWith('# Line ') || line.trim().startsWith('# [Step ')) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          color: isDark ? '#38bdf8' : '#0284c7',
          background: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
          padding: '2px 8px',
          borderRadius: '4px',
          fontWeight: 600,
          fontSize: '11.5px',
          border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(2, 132, 199, 0.2)'
        }}
      >
        <Zap size={11} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} /> {line.trim()}
      </span>
    );
  }

  // Docstrings
  if (line.trim().startsWith('"""') || line.trim().startsWith("'''") || line.trim().endsWith('"""') || line.trim().endsWith("'''")) {
    return (
      <span style={{ color: isDark ? '#6ee7b7' : '#059669', fontStyle: 'italic' }}>
        {line}
      </span>
    );
  }

  // General comment
  if (line.trim().startsWith('#')) {
    return (
      <span style={{ color: isDark ? '#64748b' : '#64748b', fontStyle: 'italic' }}>
        {line}
      </span>
    );
  }

  // Regex tokenizer for Python
  const tokenRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*|\b(?:async|def|await|import|from|return|if|else|elif|for|in|while|try|except|finally|with|as|pass|break|continue|print|True|False|None)\b|\b(?:context|payload|step_\d+_res|ENGINE_API_URL|TOTAL_STEPS)\b|\b[a-zA-Z_][a-zA-Z0-9_]*(?=\()|\b\d+(?:\.\d+)?\b)/g;

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.substring(lastIndex, match.index), type: 'plain' });
    }
    const token = match[0];
    let type = 'plain';

    if (token.startsWith('"') || token.startsWith("'")) {
      type = 'string';
    } else if (token.startsWith('#')) {
      type = 'comment';
    } else if (/^(async|def|await|import|from|return|if|else|elif|for|in|while|try|except|finally|with|as|pass|break|continue|print)$/.test(token)) {
      type = 'keyword';
    } else if (/^(True|False|None)$/.test(token)) {
      type = 'boolean';
    } else if (/^(context|payload|step_\d+_res|ENGINE_API_URL|TOTAL_STEPS)$/.test(token)) {
      type = 'variable';
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      type = 'number';
    } else {
      type = 'function';
    }

    parts.push({ text: token, type });
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push({ text: line.substring(lastIndex), type: 'plain' });
  }

  const colors = isDark
    ? {
        keyword: '#c084fc',  // purple
        string: '#4ade80',   // emerald
        comment: '#64748b',  // slate
        boolean: '#fb923c',  // coral
        variable: '#fde047', // gold
        function: '#38bdf8', // sky
        number: '#f87171',   // red
        plain: '#e2e8f0'     // light slate
      }
    : {
        keyword: '#7c3aed',
        string: '#16a34a',
        comment: '#64748b',
        boolean: '#ea580c',
        variable: '#b45309',
        function: '#0284c7',
        number: '#dc2626',
        plain: '#1e293b'
      };

  return (
    <span>
      {parts.map((p, i) => (
        <span
          key={i}
          style={{
            color: colors[p.type] || colors.plain,
            fontWeight: p.type === 'keyword' || p.type === 'function' ? 600 : 400
          }}
        >
          {p.text}
        </span>
      ))}
    </span>
  );
}

export default function SequenceFlowView({
  nodes = [],
  edges = [],
  setNodes,
  setEdges,
  selectedNode,
  setSelectedNode,
  isRunning,
  isPaused,
  theme = 'dark',
  onDeploy,
  onRun,
  showToast = () => {},
  currentProject,
  setCurrentProject
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all', 'mcp', 'llm', 'browser', 'scrape', 'code', 'logic'
  const [viewSubMode, setViewSubMode] = useState('cards'); // 'cards' (Power Automate) or 'code' (Line-by-line script)
  const [codeFormat, setCodeFormat] = useState('python'); // 'python' or 'json'
  const [selectedCodeFile, setSelectedCodeFile] = useState('automation/browser/playwright_steps.py');
  const [showFileExplorer, setShowFileExplorer] = useState(true);
  const [isSyncingCode, setIsSyncingCode] = useState(false);
  const [codeSearchQuery, setCodeSearchQuery] = useState('');
  const [isCodeSearchOpen, setIsCodeSearchOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [hoveredLine, setHoveredLine] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  // Drag-from-sidebar state
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);
  const [dragOverInsertIndex, setDragOverInsertIndex] = useState(null);
  const [insertModalIndex, setInsertModalIndex] = useState(null);
  const sequenceContainerRef = useRef(null);
  // Subflow navigation state
  const [subflowTarget, setSubflowTarget] = useState(null); // node id of subflow to highlight

  // 1. Order nodes into execution sequence
  const orderedSteps = useMemo(() => {
    if (!nodes || nodes.length === 0) return [];

    // Build directed adjacency maps
    const outgoing = {};
    const incoming = {};
    nodes.forEach(n => {
      outgoing[n.id] = [];
      incoming[n.id] = [];
    });

    edges.forEach(e => {
      if (outgoing[e.source]) outgoing[e.source].push(e);
      if (incoming[e.target]) incoming[e.target].push(e);
    });

    // Find root nodes (in-degree == 0, or smallest x)
    const roots = nodes.filter(n => incoming[n.id].length === 0);
    const startNodes = roots.length > 0 ? roots : [...nodes].sort((a, b) => a.position.x - b.position.x);

    const ordered = [];
    const visited = new Set();

    // Helper to traverse depth/breadth
    const traverse = (node, incomingEdge = null, branchLabel = null) => {
      if (visited.has(node.id)) {
        // Detected loop/back-reference
        return;
      }
      visited.add(node.id);

      const nextEdges = outgoing[node.id] || [];
      ordered.push({
        node,
        stepIndex: ordered.length + 1,
        incomingEdge,
        branchLabel,
        outgoingEdges: nextEdges
      });

      nextEdges.forEach(edge => {
        const targetNode = nodes.find(n => n.id === edge.target);
        if (targetNode && !visited.has(targetNode.id)) {
          let bLabel = null;
          if (edge.sourceHandle === 'yes') bLabel = 'When True (Yes)';
          else if (edge.sourceHandle === 'no') bLabel = 'When False (No)';
          else if (nextEdges.length > 1) bLabel = `Branch ${targetNode.data?.label || ''}`;
          traverse(targetNode, edge, bLabel);
        }
      });
    };

    // Run traversal for each start node
    startNodes.forEach(root => {
      if (!visited.has(root.id)) {
        traverse(root);
      }
    });

    // Append any unconnected orphan nodes at the end
    nodes.forEach(n => {
      if (!visited.has(n.id)) {
        ordered.push({
          node: n,
          stepIndex: ordered.length + 1,
          incomingEdge: null,
          branchLabel: 'Independent Step',
          outgoingEdges: outgoing[n.id] || []
        });
        visited.add(n.id);
      }
    });

    return ordered;
  }, [nodes, edges]);

  // Dynamic category counts for filter bar
  const categoryCounts = useMemo(() => {
    const counts = { all: orderedSteps.length, mcp: 0, llm: 0, browser: 0, scrape: 0, code: 0, logic: 0 };
    orderedSteps.forEach(s => {
      const type = (s.node.data?.type || '').toLowerCase();
      if (type.startsWith('mcp_') || type.includes('mcp') || type.includes('excel')) counts.mcp++;
      else if (type.startsWith('llm_') || type.includes('chain') || type.includes('agent') || type.includes('prompt')) counts.llm++;
      else if (type.startsWith('browser_') || type.includes('playwright')) counts.browser++;
      else if (type.startsWith('scrape_') || type.includes('crawl')) counts.scrape++;
      else if (type.startsWith('code_') || type === 'python') counts.code++;
      else if (type.startsWith('logic_') || type === 'condition') counts.logic++;
    });
    return counts;
  }, [orderedSteps]);

  // Filtered steps by search and category
  const filteredSteps = useMemo(() => {
    let result = orderedSteps;
    if (categoryFilter !== 'all') {
      result = result.filter(s => {
        const type = (s.node.data?.type || '').toLowerCase();
        if (categoryFilter === 'mcp') return type.startsWith('mcp_') || type.includes('mcp') || type.includes('excel');
        if (categoryFilter === 'llm') return type.startsWith('llm_') || type.includes('chain') || type.includes('agent') || type.includes('prompt');
        if (categoryFilter === 'browser') return type.startsWith('browser_') || type.includes('playwright');
        if (categoryFilter === 'scrape') return type.startsWith('scrape_') || type.includes('crawl');
        if (categoryFilter === 'code') return type.startsWith('code_') || type === 'python';
        if (categoryFilter === 'logic') return type.startsWith('logic_') || type === 'condition';
        return true;
      });
    }
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(s => {
      const label = s.node.data?.label || '';
      const type = s.node.data?.type || '';
      const desc = s.node.data?.desc || '';
      return label.toLowerCase().includes(q) || type.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
    });
  }, [orderedSteps, searchQuery, categoryFilter]);

  // Node actions
  const handleDeleteStep = (nodeId) => {
    setNodes(nds => nds.filter(n => n.id !== nodeId));
    setEdges(eds => eds.filter(e => e.source !== nodeId && e.target !== nodeId));
    if (selectedNode?.id === nodeId) setSelectedNode(null);
    showToast('Deleted step from workflow');
  };

  const handleDuplicateStep = (sourceNode) => {
    const newNodeId = `node_${Date.now()}`;
    const newNode = {
      ...sourceNode,
      id: newNodeId,
      position: { x: sourceNode.position.x + 40, y: sourceNode.position.y + 40 },
      data: {
        ...sourceNode.data,
        label: `${sourceNode.data?.label || 'Step'} (Copy)`
      }
    };
    setNodes(nds => [...nds, newNode]);
    showToast('Duplicated step');
  };

  // Reorder steps via drag-and-drop
  const handleReorderSteps = (sourceIdx, targetIdx) => {
    if (sourceIdx === targetIdx || sourceIdx < 0 || targetIdx < 0 || sourceIdx >= orderedSteps.length || targetIdx >= orderedSteps.length) return;
    const newOrdered = [...orderedSteps];
    const [moved] = newOrdered.splice(sourceIdx, 1);
    newOrdered.splice(targetIdx, 0, moved);

    // Reconstruct sequential edges so DAG execution sequence reflects new user order
    const newEdges = [];
    for (let i = 0; i < newOrdered.length - 1; i++) {
      newEdges.push({
        id: `e${newOrdered[i].node.id}-${newOrdered[i + 1].node.id}`,
        source: newOrdered[i].node.id,
        target: newOrdered[i + 1].node.id,
        type: 'smoothstep',
        animated: false,
        style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 }
      });
    }

    // Reposition nodes horizontally in canvas
    const updatedNodes = newOrdered.map((step, idx) => ({
      ...step.node,
      position: { x: 100 + idx * 240, y: 150 }
    }));

    setNodes(updatedNodes);
    setEdges(newEdges);
    showToast(`Step moved to position ${targetIdx + 1}`);
  };

  const handleMoveStep = (index, direction) => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === orderedSteps.length - 1)) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    handleReorderSteps(index, targetIndex);
  };

  // Insert a new node at a given position in the sequence
  const handleInsertNode = (template, insertAfterIndex) => {
    const newNodeId = `node_${Date.now()}`;
    const prevStep = insertAfterIndex !== null && insertAfterIndex >= 0 ? orderedSteps[insertAfterIndex] : null;
    const nextStep = prevStep && insertAfterIndex + 1 < orderedSteps.length ? orderedSteps[insertAfterIndex + 1] : null;

    const posX = prevStep ? prevStep.node.position.x + 200 : 250;
    const posY = prevStep ? prevStep.node.position.y : 150;

    const newNode = {
      id: newNodeId,
      type: 'customNode',
      position: { x: posX, y: posY },
      data: {
        type: template.type,
        label: template.label,
        desc: template.desc,
        icon: template.icon
      }
    };

    setNodes(nds => [...nds, newNode]);

    // If inserted between two steps, connect prev -> new -> next
    if (prevStep) {
      const newEdgeToNew = {
        id: `e${prevStep.node.id}-${newNodeId}`,
        source: prevStep.node.id,
        target: newNodeId,
        type: 'smoothstep',
        animated: false,
        style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 }
      };

      setEdges(eds => {
        let updated = [...eds, newEdgeToNew];
        if (nextStep) {
          // Rewire existing edge or add connection to nextStep
          const newEdgeToNext = {
            id: `e${newNodeId}-${nextStep.node.id}`,
            source: newNodeId,
            target: nextStep.node.id,
            type: 'smoothstep',
            animated: false,
            style: { stroke: 'var(--text-main, #64748b)', strokeWidth: 2 }
          };
          updated.push(newEdgeToNext);
        }
        return updated;
      });
    }

    setSelectedNode(newNode);
    showToast(`Added Step: ${template.label}`);
  };

  // Handle drag from actions sidebar (application/reactflow format) into sequence view
  const handleSequenceCanvasDragOver = useCallback((e) => {
    e.preventDefault();
    const rfData = e.dataTransfer.types.includes('application/reactflow');
    if (rfData) {
      e.dataTransfer.dropEffect = 'copy';
      setIsDragOverCanvas(true);
    }
  }, []);

  const handleSequenceCanvasDragLeave = useCallback((e) => {
    // Only clear if leaving the container entirely
    if (!sequenceContainerRef.current?.contains(e.relatedTarget)) {
      setIsDragOverCanvas(false);
      setDragOverInsertIndex(null);
    }
  }, []);

  const handleSequenceCanvasDrop = useCallback((e, insertAfterIdx = null) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    setDragOverInsertIndex(null);
    const rawData = e.dataTransfer.getData('application/reactflow');
    if (!rawData) return;
    try {
      const template = JSON.parse(rawData);
      // insertAfterIdx: null means append to end
      const idx = insertAfterIdx !== null ? insertAfterIdx : orderedSteps.length - 1;
      handleInsertNode(template, idx);
    } catch (err) {
      console.warn('Failed to parse drag data', err);
    }
  }, [orderedSteps, handleInsertNode]);

  // Generate clean, 100% standalone runnable Python 3.10+ execution script
  const generatedCode = useMemo(() => {
    const total = orderedSteps.length;
    if (total === 0) {
      return [
        '"""',
        '================================================================================',
        '  WORKFLOW ENGINE - AUTOMATION RUNTIME SCRIPT',
        '  Pipeline Execution Sequence: 0 Steps',
        '================================================================================',
        'No steps in workflow pipeline yet.',
        'Add steps from the visual sequence canvas to generate executable Python code.',
        '"""'
      ].join('\n');
    }

    const lines = [
      '"""',
      '================================================================================',
      '  WORKFLOW ENGINE - AUTOMATION RUNTIME SCRIPT',
      `  Pipeline Execution Sequence: ${total} Steps`,
      '  Engine API Endpoint: http://127.0.0.1:8000/action/execute',
      '================================================================================',
      'Requirements: Python 3.10+ (Uses Standard Library - zero pip packages required)',
      'To run this workflow script directly:',
      '    $ python workflow_execution.py',
      '"""',
      '',
      'import os',
      'import sys',
      'import json',
      'import time',
      'import asyncio',
      'import urllib.request',
      'import urllib.error',
      'from datetime import datetime',
      'from typing import Any, Dict, Optional',
      '',
      '# Ensure UTF-8 console output encoding on Windows terminals',
      'if sys.platform == "win32":',
      '    try:',
      '        if hasattr(sys.stdout, "reconfigure"):',
      '            sys.stdout.reconfigure(encoding="utf-8", errors="replace")',
      '        if hasattr(sys.stderr, "reconfigure"):',
      '            sys.stderr.reconfigure(encoding="utf-8", errors="replace")',
      '    except Exception:',
      '        pass',
      '',
      '# Target URL of the active WorkflowEngine backend service',
      'ENGINE_API_URL = os.environ.get("WORKFLOW_ENGINE_URL", "http://127.0.0.1:8000/action/execute")',
      `TOTAL_STEPS = ${total}`,
      '',
      '',
      'def call_backend_action(node_payload: Dict[str, Any], timeout: int = 120) -> Dict[str, Any]:',
      '    """',
      '    Dispatches a single node payload to the WorkflowEngine Backend API.',
      '    Uses standard library urllib.request for zero-dependency execution.',
      '    """',
      '    req_body = json.dumps(node_payload).encode("utf-8")',
      '    req = urllib.request.Request(',
      '        url=ENGINE_API_URL,',
      '        data=req_body,',
      '        headers={"Content-Type": "application/json", "Accept": "application/json"}',
      '    )',
      '    try:',
      '        with urllib.request.urlopen(req, timeout=timeout) as response:',
      '            raw = response.read().decode("utf-8")',
      '            return json.loads(raw)',
      '    except urllib.error.URLError as e:',
      '        return {"success": False, "error": f"Failed to reach engine at {ENGINE_API_URL}: {e}"}',
      '    except Exception as e:',
      '        return {"success": False, "error": f"Unexpected execution exception: {str(e)}"}',
      '',
      '',
      'async def execute_step(step_idx: int, label: str, node_type: str, payload: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:',
      '    """',
      '    Executes a workflow step asynchronously, tracking timing, inputContext, and status.',
      '    """',
      '    timestamp = datetime.now().strftime("%H:%M:%S")',
      '    print(f"\\n[{timestamp}] > [Step {step_idx}/{TOTAL_STEPS}] Executing: {label} ({node_type})")',
      '    ',
      '    # Inject shared execution context into payload',
      '    payload_copy = dict(payload)',
      '    payload_copy["inputContext"] = context',
      '    ',
      '    start_time = time.time()',
      '    loop = asyncio.get_running_loop()',
      '    result = await loop.run_in_executor(None, call_backend_action, payload_copy)',
      '    duration = time.time() - start_time',
      '    ',
      '    if result.get("success", False):',
      '        print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [OK] Step {step_idx} Completed in {duration:.2f}s")',
      '        if "output" in result:',
      '            preview = str(result["output"]).strip()',
      '            if len(preview) > 120:',
      '                preview = preview[:117] + "..."',
      '            print(f"    Output: {preview}")',
      '    else:',
      '        err_msg = result.get("error", "Unknown execution error")',
      '        print(f"[{datetime.now().strftime(\'%H:%M:%S\')}] [FAIL] Step {step_idx} Failed ({duration:.2f}s): {err_msg}")',
      '    ',
      '    return result',
      '',
      '',
      'async def run_workflow() -> Dict[str, Any]:',
      '    """',
      `    Executes the ${total}-step pipeline sequence in order.`,
      '    Returns the accumulated execution context dictionary.',
      '    """',
      '    context: Dict[str, Any] = {}',
      '    print(f"Starting pipeline execution with {TOTAL_STEPS} steps...")',
      ''
    ];

    orderedSteps.forEach((s, idx) => {
      const n = s.node;
      const d = n.data || {};
      const type = d.type || 'action';
      const label = d.label || `Step ${idx + 1}`;
      const varName = `step_${idx + 1}_res`;

      lines.push(`    # ------------------------------------------------------------`);
      lines.push(`    # Step ${idx + 1}: ${label}`);
      if (s.branchLabel) {
        lines.push(`    # Branch Condition: ${s.branchLabel}`);
      }
      lines.push(`    # ------------------------------------------------------------`);

      // Construct clean payload object
      const payloadObj = {
        id: n.id,
        type: type,
        label: label
      };

      if (type.startsWith('mcp_') || type.includes('mcp')) {
        payloadObj.mcpServer = d.mcpServer || 'excel';
        payloadObj.toolName = d.toolName || 'get_values';
        if (d.toolArguments) payloadObj.toolArguments = d.toolArguments;
        if (d.description) payloadObj.description = d.description;
      } else if (type.startsWith('browser_')) {
        payloadObj.action = type.replace('browser_', '');
        if (d.url) payloadObj.url = d.url;
        if (d.selector) payloadObj.selector = d.selector;
        if (d.value) payloadObj.value = d.value;
        payloadObj.sessionId = d.sessionId || 'global';
      } else if (type.startsWith('llm_') || type === 'chain' || type === 'langgraph') {
        payloadObj.model = d.model || 'gemini-1.5-pro';
        if (d.prompt) payloadObj.prompt = d.prompt;
        if (d.systemPrompt) payloadObj.systemPrompt = d.systemPrompt;
        if (d.temperature !== undefined) payloadObj.temperature = d.temperature;
        if (d.useCustomCode) payloadObj.useCustomCode = true;
      } else if (type === 'condition') {
        if (d.conditionExpression) payloadObj.conditionExpression = d.conditionExpression;
        if (d.operator) payloadObj.operator = d.operator;
        if (d.leftOperand) payloadObj.leftOperand = d.leftOperand;
        if (d.rightOperand) payloadObj.rightOperand = d.rightOperand;
      } else if (type.startsWith('excel_')) {
        payloadObj.action = type;
        if (d.filePath) payloadObj.filePath = d.filePath;
        if (d.sheetName) payloadObj.sheetName = d.sheetName;
        if (d.range) payloadObj.range = d.range;
      } else if (type === 'script_py' || type === 'code_python' || type === 'execute_code') {
        if (d.code) payloadObj.code = d.code;
      } else if (type === 'http' || type === 'fetch') {
        if (d.url) payloadObj.url = d.url;
        payloadObj.method = d.method || 'GET';
        if (d.headers) payloadObj.headers = d.headers;
        if (d.body) payloadObj.body = d.body;
      } else {
        Object.entries(d).forEach(([k, v]) => {
          if (!['runStatus', '_highlight', 'icon', 'label', 'type'].includes(k)) {
            payloadObj[k] = v;
          }
        });
      }

      // Format payload indentation nicely for Python
      const jsonStr = JSON.stringify(payloadObj, null, 4);
      const jsonLines = jsonStr.split('\n').map((l, i) => (i === 0 ? l : '    ' + l)).join('\n');

      lines.push(`    step_${idx + 1}_payload = ${jsonLines}`);
      lines.push(`    ${varName} = await execute_step(`);
      lines.push(`        step_idx=${idx + 1},`);
      lines.push(`        label=${JSON.stringify(label)},`);
      lines.push(`        node_type=${JSON.stringify(type)},`);
      lines.push(`        payload=step_${idx + 1}_payload,`);
      lines.push(`        context=context`);
      lines.push(`    )`);
      lines.push(`    context["${varName}"] = ${varName}`);
      lines.push(`    if "output" in ${varName}:`);
      lines.push(`        context["last_output"] = ${varName}["output"]`);

      if (type === 'condition') {
        lines.push(`    condition_met = bool(${varName}.get("output", ${varName}.get("success", False)))`);
        lines.push(`    print(f"    ↳ Condition evaluation: {condition_met}")`);
      }

      lines.push('');
    });

    lines.push('    return context');
    lines.push('');
    lines.push('');
    lines.push('if __name__ == "__main__":');
    lines.push('    print("=" * 65)');
    lines.push('    print("  WORKFLOW AUTOMATION PIPELINE (Standalone Python Runner)")');
    lines.push('    print(f"  Target Engine: {ENGINE_API_URL}")');
    lines.push(`    print(f"  Total Steps:   {TOTAL_STEPS}")`);
    lines.push('    print("=" * 65)');
    lines.push('    ');
    lines.push('    try:');
    lines.push('        final_context = asyncio.run(run_workflow())');
    lines.push('        print("\\n" + "=" * 65)');
    lines.push('        print("  [DONE] WORKFLOW EXECUTION COMPLETED SUCCESSFULLY")');
    lines.push('        print(f"  Final Context Keys: {list(final_context.keys())}")');
    lines.push('        print("=" * 65)');
    lines.push('    except KeyboardInterrupt:');
    lines.push('        print("\\n[ABORTED] Execution cancelled by user.")');
    lines.push('    except Exception as exc:');
    lines.push('        print(f"\\n[ERROR] Fatal workflow execution error: {exc}")');
    lines.push('        sys.exit(1)');

    return lines.join('\n');
  }, [orderedSteps]);

  // Generate clean JSON Workflow Graph spec
  const generatedJson = useMemo(() => {
    const cleanNodes = orderedSteps.map(s => ({
      step: s.stepIndex,
      id: s.node.id,
      label: s.node.data?.label || 'Action',
      type: s.node.data?.type || 'action',
      category: getCategoryMeta(s.node.data?.type).name,
      branch: s.branchLabel || null,
      parameters: Object.fromEntries(
        Object.entries(s.node.data || {}).filter(([k]) => k !== 'runStatus' && k !== '_highlight' && k !== 'icon')
      ),
      executionStatus: s.node.data?.runStatus || { status: 'idle' }
    }));
    return JSON.stringify({ workflow: 'Personal workspace / workflow', totalSteps: cleanNodes.length, steps: cleanNodes }, null, 2);
  }, [orderedSteps]);

  // Generate full modular automation codebase (automation/ directory)
  const automationCodebase = useMemo(() => {
    return generateAutomationCodebase(nodes, edges);
  }, [nodes, edges]);

  const activeFilePath = automationCodebase[selectedCodeFile] !== undefined
    ? selectedCodeFile
    : (Object.keys(automationCodebase)[0] || 'automation/workflow_execution.py');

  const activeCodeContent = automationCodebase[activeFilePath] || (codeFormat === 'json' ? generatedJson : generatedCode);

  const getFileBadgeMeta = (filePath) => {
    if (filePath.includes('playwright_steps')) return { label: 'PLAYWRIGHT', color: '#38bdf8', icon: Globe };
    if (filePath.includes('main.py')) return { label: 'RUNNABLE', color: '#10b981', icon: Bot };
    if (filePath.includes('config.py')) return { label: 'CONFIG', color: '#f59e0b', icon: Sliders };
    if (filePath.includes('workflow_execution')) return { label: 'HTTP RUNNER', color: '#a855f7', icon: Code2 };
    if (filePath.includes('workflow_graph.json')) return { label: 'DAG', color: '#ec4899', icon: Layers };
    if (filePath.includes('excel')) return { label: 'EXCEL', color: '#107c41', icon: FileSpreadsheet };
    return { label: 'SCRIPT', color: '#64748b', icon: FileCode };
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeCodeContent);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    const fname = activeFilePath.split('/').pop();
    showToast(`Copied ${fname} to clipboard`);
  };

  const handleDownloadCode = () => {
    try {
      const filename = activeFilePath.split('/').pop() || 'automation_script.py';
      const isJson = filename.endsWith('.json');
      const mime = isJson ? 'application/json;charset=utf-8' : 'text/x-python;charset=utf-8';
      const blob = new Blob([activeCodeContent], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`);
    } catch {
      showToast('Failed to download file');
    }
  };

  const handleSyncToCodeStudio = async () => {
    setIsSyncingCode(true);
    try {
      const filesToSync = automationCodebase;
      const projectId = currentProject?.id || 'default';
      if (setCurrentProject && currentProject) {
        const existing = currentProject.code || [];
        const map = {};
        existing.forEach(f => { map[f.name] = f.content; });
        Object.entries(filesToSync).forEach(([name, content]) => {
          map[name] = content;
        });
        const updated = Object.entries(map).map(([name, content]) => ({ name, content }));
        setCurrentProject({ ...currentProject, code: updated });
      }
      const res = await fetch('http://localhost:3000/api/projects/code/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, files: filesToSync })
      });
      if (res.ok) {
        showToast('✓ Synced modular automation/ to Code Studio!');
      } else {
        showToast('✓ Synced to Code Studio locally (backend save returned ' + res.status + ')');
      }
    } catch {
      showToast('✓ Synced to Code Studio locally (Node backend on port 3000 offline)');
    } finally {
      setIsSyncingCode(false);
    }
  };

  return (
    <div
      className="sequence-view-container"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--canvas-bg)',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      {/* ── Sub-header / Sequence Controls Toolbar (Shown only in Cards Mode) ── */}
      {viewSubMode === 'cards' && (
        <div
          style={{
            borderBottom: '1px solid var(--border-color)',
            background: 'var(--panel-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 20px',
            gap: '14px',
            flexWrap: 'nowrap',
            minHeight: '48px',
            zIndex: 10
          }}
        >
          {/* Left: Search filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '220px', maxWidth: '380px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--input-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '20px',
                padding: '0 12px',
                width: '100%',
                height: '32px'
              }}
            >
              <Search size={13} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search steps by name, type, or parameter..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  color: 'var(--text-main)',
                  fontSize: '11.5px',
                  width: '100%'
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px' }}
                >
                  ✕
                </button>
              )}
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-muted)',
                background: 'var(--input-bg)',
                padding: '0 10px',
                borderRadius: '20px',
                border: '1px solid var(--border-color)',
                whiteSpace: 'nowrap',
                height: '32px',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {orderedSteps.length} {orderedSteps.length === 1 ? 'Step' : 'Steps'}
            </span>
          </div>

          {/* Right: View Sub-mode Switcher (Visual Steps & Code Flow at the end of the row) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: theme === 'dark' ? 'rgba(0, 0, 0, 0.25)' : '#f1f5f9',
              border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
              borderRadius: '20px',
              padding: '2px',
              gap: '2px',
              flexShrink: 0
            }}
          >
            <button
              onClick={() => setViewSubMode('cards')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 14px',
                borderRadius: '20px',
                border: 'none',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                background: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#ffffff',
                color: 'var(--text-main)',
                boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            >
              <Layers size={13} color="currentColor" />
              <span>Visual Steps</span>
            </button>
            <button
              onClick={() => setViewSubMode('code')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 14px',
                borderRadius: '20px',
                border: 'none',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer',
                background: 'transparent',
                color: 'var(--text-muted)',
                transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            >
              <FileCode size={13} color="currentColor" />
              <span>Code Flow</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Main Content Area ──────────────────────────────────────────────── */}
      {viewSubMode === 'code' ? (
        /* ── Direct Full-Bleed IDE Workspace directly on background ─────────── */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            background: theme === 'dark' ? '#080c14' : '#ffffff'
          }}
        >
          {/* IDE Window Titlebar - Edge to Edge Single Row with File Tabs on Left & Switcher at the End */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 14px',
              background: theme === 'dark' ? '#06090f' : '#f8fafc',
              borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
              gap: '10px',
              flexWrap: 'nowrap',
              overflowX: 'auto',
              flexShrink: 0,
              scrollbarWidth: 'none'
            }}
          >
            {/* Left: Explorer toggle & Modular File Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none' }}>
              <button
                onClick={() => setShowFileExplorer(prev => !prev)}
                title={showFileExplorer ? "Hide Codebase Explorer" : "Show Codebase Explorer"}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '16px',
                  border: `1px solid ${showFileExplorer ? (theme === 'dark' ? 'rgba(56,189,248,0.4)' : '#38bdf8') : (theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)')}`,
                  background: showFileExplorer ? (theme === 'dark' ? 'rgba(56,189,248,0.12)' : '#f0f9ff') : 'transparent',
                  color: showFileExplorer ? '#0284c7' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                  flexShrink: 0
                }}
              >
                <FolderOpen size={12} />
                <span>Tree</span>
              </button>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: theme === 'dark' ? 'rgba(0, 0, 0, 0.25)' : '#f1f5f9',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
                  borderRadius: '20px',
                  padding: '2px',
                  gap: '2px',
                  flexShrink: 0
                }}
              >
                {Object.keys(automationCodebase).map(filePath => {
                  const meta = getFileBadgeMeta(filePath);
                  const IconComponent = meta.icon;
                  const basename = filePath.split('/').pop();
                  const isSelected = activeFilePath === filePath;

                  return (
                    <button
                      key={filePath}
                      onClick={() => {
                        setSelectedCodeFile(filePath);
                        setCodeFormat(filePath.endsWith('.json') ? 'json' : 'python');
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        background: isSelected
                          ? (theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#ffffff')
                          : 'transparent',
                        border: 'none',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: isSelected ? 'var(--text-main)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        boxShadow: isSelected ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        transition: 'all 0.15s ease',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <IconComponent size={12} color={isSelected ? meta.color : 'currentColor'} />
                      <span>{basename}</span>
                      <span
                        style={{
                          fontSize: '8.5px',
                          background: isSelected ? 'rgba(56,189,248,0.15)' : 'var(--input-bg)',
                          color: isSelected ? meta.color : 'var(--text-muted)',
                          border: `1px solid ${isSelected ? meta.color + '40' : 'var(--border-color)'}`,
                          padding: '0 5px',
                          borderRadius: '10px',
                          fontWeight: 700
                        }}
                      >
                        {meta.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Sync to Code Studio + Copy + Download + Search + Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <button
                onClick={handleSyncToCodeStudio}
                disabled={isSyncingCode}
                title="Sync automation/ files directly into Code Studio"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: '1px solid rgba(16,185,129,0.4)',
                  background: 'rgba(16,185,129,0.12)',
                  color: '#10b981',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: isSyncingCode ? 'wait' : 'pointer'
                }}
              >
                {isSyncingCode ? <Loader2 size={12} style={{ animation: 'spin 1s infinite' }} /> : <CheckCircle2 size={12} />}
                <span>Sync to Code Studio</span>
              </button>

              <button
                onClick={handleCopyCode}
                title="Copy current file content"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                  borderRadius: '16px',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                {copiedCode ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
                <span>Copy</span>
              </button>

              <button
                onClick={handleDownloadCode}
                title="Download file"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '4px 8px',
                  borderRadius: '16px',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                <Download size={12} />
              </button>

              {/* Search within script - Sleek Icon Toggle */}
              {isCodeSearchOpen ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'var(--panel-bg)',
                    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'var(--border-color)'}`,
                    borderRadius: '20px',
                    padding: '3px 10px',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                >
                  <Search size={12} color="var(--text-muted)" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Find in code..."
                    value={codeSearchQuery}
                    onChange={e => setCodeSearchQuery(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Escape') {
                        setIsCodeSearchOpen(false);
                        setCodeSearchQuery('');
                      }
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      color: 'var(--text-main)',
                      fontSize: '11.5px',
                      width: '120px'
                    }}
                  />
                  {codeSearchQuery ? (
                    <button
                      onClick={() => setCodeSearchQuery('')}
                      style={{ border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: 0 }}
                    >
                      ✕
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsCodeSearchOpen(false)}
                      style={{ border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: 0 }}
                      title="Close search (Esc)"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setIsCodeSearchOpen(true)}
                  title="Search in code"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: 'none',
                    background: codeSearchQuery ? (theme === 'dark' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)') : 'transparent',
                    color: codeSearchQuery ? '#10b981' : 'var(--text-muted)',
                    cursor: 'pointer',
                    transition: 'all 0.16s ease'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
                    e.currentTarget.style.color = 'var(--text-main)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = codeSearchQuery ? (theme === 'dark' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)') : 'transparent';
                    e.currentTarget.style.color = codeSearchQuery ? '#10b981' : 'var(--text-muted)';
                  }}
                >
                  <Search size={13} />
                </button>
              )}

              {/* Visual Steps & Code Flow Tabbar at the END of the row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: theme === 'dark' ? 'rgba(0, 0, 0, 0.25)' : '#f1f5f9',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`,
                  borderRadius: '20px',
                  padding: '2px',
                  gap: '2px',
                  flexShrink: 0
                }}
              >
                <button
                  onClick={() => setViewSubMode('cards')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  <Layers size={13} color="currentColor" />
                  <span>Visual Steps</span>
                </button>
                <button
                  onClick={() => setViewSubMode('code')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#ffffff',
                    color: 'var(--text-main)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                    transition: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  <FileCode size={13} color="currentColor" />
                  <span>Code Flow</span>
                </button>
              </div>
            </div>
          </div>

          {/* IDE Main Code Body with Tree Navigator on Left & Editor on Right */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              background: theme === 'dark' ? '#080c14' : '#fafafa'
            }}
          >
            {/* Left File Tree Explorer Sidebar */}
            {showFileExplorer && (
              <div
                style={{
                  width: '210px',
                  flexShrink: 0,
                  borderRight: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'var(--border-color)'}`,
                  background: theme === 'dark' ? '#070b12' : '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  fontSize: '11.5px',
                  userSelect: 'none'
                }}
              >
                <div
                  style={{
                    padding: '8px 12px',
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    color: 'var(--text-muted)',
                    borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Folder size={12} color="#f59e0b" />
                    <span>automation/</span>
                  </span>
                  <span style={{ fontSize: '9px', background: 'rgba(56,189,248,0.1)', color: '#0284c7', padding: '1px 5px', borderRadius: '4px' }}>
                    {Object.keys(automationCodebase).length} files
                  </span>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '6px 4px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {/* browser subfolder */}
                    <div style={{ padding: '3px 8px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                      <Folder size={11} color="#38bdf8" />
                      <span>browser/</span>
                    </div>
                    {automationCodebase['automation/browser/playwright_steps.py'] && (
                      <div
                        onClick={() => { setSelectedCodeFile('automation/browser/playwright_steps.py'); setCodeFormat('python'); }}
                        style={{
                          padding: '4px 10px 4px 22px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: activeFilePath === 'automation/browser/playwright_steps.py' ? (theme === 'dark' ? 'rgba(56,189,248,0.15)' : '#e0f2fe') : 'transparent',
                          color: activeFilePath === 'automation/browser/playwright_steps.py' ? '#0284c7' : 'var(--text-main)',
                          fontWeight: activeFilePath === 'automation/browser/playwright_steps.py' ? 600 : 400
                        }}
                      >
                        <Globe size={11} color="#38bdf8" />
                        <span style={{ fontFamily: 'monospace' }}>playwright_steps.py</span>
                      </div>
                    )}

                    {/* excel subfolder if exists */}
                    {automationCodebase['automation/excel/excel_steps.py'] && (
                      <>
                        <div style={{ padding: '3px 8px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600, marginTop: '2px' }}>
                          <Folder size={11} color="#107c41" />
                          <span>excel/</span>
                        </div>
                        <div
                          onClick={() => { setSelectedCodeFile('automation/excel/excel_steps.py'); setCodeFormat('python'); }}
                          style={{
                            padding: '4px 10px 4px 22px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: activeFilePath === 'automation/excel/excel_steps.py' ? (theme === 'dark' ? 'rgba(16,124,65,0.15)' : '#dcfce7') : 'transparent',
                            color: activeFilePath === 'automation/excel/excel_steps.py' ? '#107c41' : 'var(--text-main)',
                            fontWeight: activeFilePath === 'automation/excel/excel_steps.py' ? 600 : 400
                          }}
                        >
                          <FileSpreadsheet size={11} color="#107c41" />
                          <span style={{ fontFamily: 'monospace' }}>excel_steps.py</span>
                        </div>
                      </>
                    )}

                    {/* root automation files */}
                    {['automation/main.py', 'automation/config.py', 'automation/workflow_execution.py', 'automation/workflow_graph.json'].map(fp => {
                      if (!automationCodebase[fp]) return null;
                      const basename = fp.split('/').pop();
                      const meta = getFileBadgeMeta(fp);
                      const Icon = meta.icon;
                      const isSelected = activeFilePath === fp;
                      return (
                        <div
                          key={fp}
                          onClick={() => { setSelectedCodeFile(fp); setCodeFormat(fp.endsWith('.json') ? 'json' : 'python'); }}
                          style={{
                            padding: '4px 10px 4px 12px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: isSelected ? (theme === 'dark' ? 'rgba(56,189,248,0.15)' : '#e0f2fe') : 'transparent',
                            color: isSelected ? '#0284c7' : 'var(--text-main)',
                            fontWeight: isSelected ? 600 : 400
                          }}
                        >
                          <Icon size={11} color={meta.color} />
                          <span style={{ fontFamily: 'monospace' }}>{basename}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explorer bottom note */}
                <div
                  style={{
                    padding: '8px 10px',
                    borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`,
                    fontSize: '10px',
                    color: 'var(--text-muted)'
                  }}
                >
                  <button
                    onClick={handleSyncToCodeStudio}
                    style={{
                      width: '100%',
                      padding: '5px',
                      background: 'rgba(16,185,129,0.1)',
                      border: '1px solid rgba(16,185,129,0.3)',
                      borderRadius: '5px',
                      color: '#10b981',
                      fontSize: '10.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px'
                    }}
                  >
                    <CheckCircle2 size={11} />
                    <span>Sync Codebase</span>
                  </button>
                </div>
              </div>
            )}

            {/* Editor Container with Gutter + Code Area */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace",
                fontSize: '12.5px',
                lineHeight: 1.7,
                overflowY: 'auto',
                position: 'relative'
              }}
            >
            {/* Line Numbers Gutter */}
            {showLineNumbers && (
              <div
                style={{
                  padding: '16px 12px',
                  background: theme === 'dark' ? '#06090f' : '#f1f5f9',
                  borderRight: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'var(--border-color)'}`,
                  color: theme === 'dark' ? '#475569' : '#94a3b8',
                  textAlign: 'right',
                  userSelect: 'none',
                  minWidth: '50px',
                  fontSize: '12px',
                  fontWeight: 500
                }}
              >
                {activeCodeContent.split('\n').map((_, i) => (
                  <div
                    key={i}
                    style={{
                      color: hoveredLine === i ? '#38bdf8' : undefined,
                      fontWeight: hoveredLine === i ? 700 : 400
                    }}
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            )}

            {/* Highlighted Code Lines */}
            <div
              style={{
                flex: 1,
                padding: '16px 22px',
                overflowX: wrapLines ? 'hidden' : 'auto',
                whiteSpace: wrapLines ? 'pre-wrap' : 'pre',
                wordBreak: wrapLines ? 'break-word' : 'normal',
                color: theme === 'dark' ? '#e2e8f0' : '#1e293b'
              }}
            >
              {activeCodeContent.split('\n').map((line, i) => {
                const isMatch = codeSearchQuery.trim() && line.toLowerCase().includes(codeSearchQuery.toLowerCase());
                return (
                  <div
                    key={i}
                    onMouseEnter={() => setHoveredLine(i)}
                    onMouseLeave={() => setHoveredLine(null)}
                    style={{
                      borderRadius: '3px',
                      background: isMatch
                        ? 'rgba(234, 179, 8, 0.2)'
                        : hoveredLine === i
                        ? (theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)')
                        : 'transparent',
                      borderLeft: isMatch ? '2px solid #eab308' : 'none',
                      padding: '0 4px',
                      margin: '0 -4px'
                    }}
                  >
                    {codeFormat === 'python' ? renderPythonLine(line, theme === 'dark') : <span>{line}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

          {/* IDE Bottom Status Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 18px',
              background: theme === 'dark' ? '#06090f' : '#f1f5f9',
              borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'var(--border-color)'}`,
              fontSize: '11px',
              color: 'var(--text-muted)',
              flexShrink: 0
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px rgba(16, 185, 129, 0.6)' }} />
              <span>
                {codeFormat === 'python' ? 'Python 3.10+' : 'JSON DAG'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span>{activeCodeContent.split('\n').length} lines</span>
              <span>·</span>
              <span>{orderedSteps.length} {orderedSteps.length === 1 ? 'step' : 'steps'}</span>
              <span>·</span>
              <span>UTF-8</span>
            </div>
          </div>
        </div>
      ) : (
        /* ── Power Automate Visual Step Cards ────────────────────────────── */
        <div
          ref={sequenceContainerRef}
          onDragOver={handleSequenceCanvasDragOver}
          onDragLeave={handleSequenceCanvasDragLeave}
          onDrop={(e) => handleSequenceCanvasDrop(e, orderedSteps.length - 1)}
          style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', position: 'relative', transition: 'background 0.2s', background: isDragOverCanvas ? 'rgba(99,102,241,0.03)' : 'transparent' }}
        >
          {isDragOverCanvas && (
            <div style={{ position: 'absolute', inset: 12, border: '2px dashed rgba(99,102,241,0.5)', borderRadius: '10px', pointerEvents: 'none', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <ArrowDownToLine size={28} style={{ color: 'rgba(99,102,241,0.6)' }} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(99,102,241,0.7)' }}>Drop to add action step</span>
              </div>
            </div>
          )}
          <div style={{ maxWidth: '600px', margin: '0 auto', position: 'relative' }}>
            {filteredSteps.length === 0 ? (
              <div
                onDragOver={handleSequenceCanvasDragOver}
                onDrop={(e) => handleSequenceCanvasDrop(e, -1)}
                style={{
                  textAlign: 'center',
                  padding: '60px 20px',
                  color: 'var(--text-muted)',
                  border: '2px dashed var(--border-color)',
                  borderRadius: '12px',
                  marginTop: '20px',
                  transition: 'all 0.2s'
                }}
              >
                <ArrowDownToLine size={36} style={{ margin: '0 auto 12px auto', opacity: 0.3 }} />
                <h3 style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '6px', fontWeight: 600 }}>
                  {searchQuery ? 'No steps match your search filter' : 'Drag actions here to build your flow'}
                </h3>
                <p style={{ fontSize: '12px', lineHeight: 1.5 }}>
                  {searchQuery ? 'Try clearing the search query.' : 'Open the Actions tab on the left and drag any action into this canvas to begin.'}
                </p>
              </div>
            ) : (
              filteredSteps.map((step, index) => {
                const node = step.node;
                const data = node.data || {};
                const meta = getCategoryMeta(data.type);
                const isSelected = selectedNode?.id === node.id;
                const runStatus = data.runStatus?.status;
                const isStepRunning = runStatus === 'running';
                const isStepSuccess = runStatus === 'success';
                const isStepError = runStatus === 'error';
                const isConditionNode = data.type === 'condition' || data.type === 'logic_if' || data.type?.includes('branch');
                const isSubflowNode = data.type === 'flow_subworkflow' || data.type === 'subagent' || data.type?.includes('subflow');
                const hasOutgoingBranches = step.outgoingEdges?.length > 1;
                const nextStep = index < filteredSteps.length - 1 ? filteredSteps[index + 1] : null;
                const branchColor = step.branchLabel?.includes('True') ? '#10b981' : step.branchLabel?.includes('False') ? '#ef4444' : meta.color;

                // Resolve Icon
                const IconComponent = LucideIcons[data.icon] || LucideIcons[meta.icon] || Zap;

                return (
                  <div key={node.id}>
                    {/* ── Per-step drag-over insert zone ────────────── */}
                    {dragOverInsertIndex === index && (
                      <div style={{ height: '3px', background: 'rgba(99,102,241,0.6)', borderRadius: '3px', margin: '2px 0', transition: 'all 0.15s' }} />
                    )}

                    <div
                      draggable={true}
                      onDragStart={(e) => {
                        // This drag is a card reorder, not a sidebar drop
                        setDraggedIndex(index);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(index));
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        // Check if from sidebar
                        if (e.dataTransfer.types.includes('application/reactflow')) {
                          e.dataTransfer.dropEffect = 'copy';
                          setDragOverInsertIndex(index);
                        } else {
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverIndex !== index) setDragOverIndex(index);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverIndex === index) setDragOverIndex(null);
                        if (dragOverInsertIndex === index) setDragOverInsertIndex(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const rfRaw = e.dataTransfer.getData('application/reactflow');
                        if (rfRaw) {
                          // Drop from sidebar — insert AFTER this card
                          try {
                            const template = JSON.parse(rfRaw);
                            handleInsertNode(template, index);
                          } catch {}
                        } else if (draggedIndex !== null && draggedIndex !== index) {
                          handleReorderSteps(draggedIndex, index);
                        }
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                        setDragOverInsertIndex(null);
                      }}
                      onDragEnd={() => {
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                        setDragOverInsertIndex(null);
                      }}
                      style={{
                        position: 'relative',
                        marginBottom: '0px',
                        opacity: draggedIndex === index ? 0.35 : 1,
                        borderTop: dragOverIndex === index ? '2px solid var(--text-main)' : '2px solid transparent',
                        transition: 'opacity 0.15s, border-color 0.15s'
                      }}
                    >
                      {/* Branch Condition Annotation */}
                      {step.branchLabel && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingBottom: '4px' }}>
                          <div style={{
                            width: '2px',
                            height: '20px',
                            background: `linear-gradient(to bottom, ${branchColor}60, ${branchColor})`,
                            borderRadius: '2px',
                            marginLeft: '28px',
                            flexShrink: 0
                          }} />
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 8px',
                            background: `${branchColor}15`,
                            border: `1px solid ${branchColor}40`,
                            color: branchColor,
                            borderRadius: '5px',
                            fontSize: '10px',
                            fontWeight: 700,
                            letterSpacing: '0.3px'
                          }}>
                            <CornerDownRight size={10} />
                            {step.branchLabel}
                          </div>
                        </div>
                      )}

                      {/* Subflow Region Box */}
                      {isSubflowNode && (
                        <div style={{
                          position: 'absolute',
                          left: '-8px',
                          top: step.branchLabel ? '28px' : '0px',
                          bottom: '8px',
                          width: '3px',
                          borderRadius: '3px',
                          background: `linear-gradient(to bottom, #8b5cf6, #7c3aed60)`,
                        }} />
                      )}

                      {/* ── Main Step Card ────────────────────── */}
                      <div
                        onClick={() => setSelectedNode(node)}
                        style={{
                          background: isSubflowNode
                            ? (theme === 'dark' ? 'rgba(139,92,246,0.06)' : 'rgba(139,92,246,0.04)')
                            : isConditionNode
                            ? (theme === 'dark' ? 'rgba(236,72,153,0.06)' : 'rgba(236,72,153,0.04)')
                            : 'var(--panel-bg)',
                          border: isSelected
                            ? `1.5px solid var(--text-main)`
                            : isStepRunning
                            ? '1.5px solid #10b981'
                            : isStepError
                            ? '1.5px solid #ef4444'
                            : isSubflowNode
                            ? '1px solid rgba(139,92,246,0.35)'
                            : isConditionNode
                            ? '1px solid rgba(236,72,153,0.35)'
                            : '1px solid var(--border-color)',
                          borderRadius: '7px',
                          boxShadow: isSelected
                            ? '0 2px 8px rgba(0,0,0,0.1)'
                            : isSubflowNode
                            ? '0 1px 4px rgba(139,92,246,0.1)'
                            : '0 1px 2px rgba(0,0,0,0.03)',
                          overflow: 'hidden',
                          transition: 'all 0.15s ease',
                          cursor: 'pointer'
                        }}
                      >
                        {/* Color accent top bar based on category */}
                        <div style={{ height: '2px', background: meta.color, borderRadius: '7px 7px 0 0', opacity: isSelected ? 1 : 0.5 }} />

                        {/* Card Header */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '7px 10px',
                            background: isSelected ? (theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)') : 'transparent',
                            gap: '8px'
                          }}
                        >
                          {/* Left: Drag Handle, Step Index, Icon, Title, Category Badge */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                            {/* Drag Handle */}
                            <div
                              title="Drag to reorder"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-muted)',
                                cursor: 'grab',
                                padding: '0 2px',
                                flexShrink: 0
                              }}
                            >
                              <GripVertical size={13} />
                            </div>

                            {/* Number Gutter Badge */}
                            <div
                              style={{
                                width: '22px',
                                height: '22px',
                                borderRadius: '4px',
                                background: isStepRunning ? '#10b981' : isStepSuccess ? '#10b981' : meta.softBg,
                                color: isStepRunning || isStepSuccess ? '#ffffff' : meta.color,
                                border: `1px solid ${isStepRunning || isStepSuccess ? '#10b981' : meta.border}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                flexShrink: 0
                              }}
                            >
                              {isStepRunning ? (
                                <Loader2 size={12} className="spin-anim" />
                              ) : isStepSuccess ? (
                                <CheckCircle2 size={12} />
                              ) : (
                                String(step.stepIndex).padStart(2, '0')
                              )}
                            </div>

                            {/* Action Icon with category color */}
                            <div
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '5px',
                                background: meta.softBg,
                                border: `1px solid ${meta.border}`,
                                color: meta.color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              <IconComponent size={12} />
                            </div>

                            {/* Step Title & Type */}
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span
                                  style={{
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    color: 'var(--text-main)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {data.label || 'Action Step'}
                                </span>
                                <span
                                  style={{
                                    fontSize: '9px',
                                    fontWeight: 700,
                                    padding: '1px 5px',
                                    borderRadius: '3px',
                                    background: meta.softBg,
                                    color: meta.color,
                                    border: `1px solid ${meta.border}`,
                                    letterSpacing: '0.3px',
                                    textTransform: 'uppercase',
                                    flexShrink: 0
                                  }}
                                >
                                  {meta.badge}
                                </span>
                                {/* Subflow link indicator */}
                                {isSubflowNode && (
                                  <span style={{
                                    fontSize: '9px',
                                    fontWeight: 700,
                                    padding: '1px 5px',
                                    borderRadius: '3px',
                                    background: 'rgba(139,92,246,0.15)',
                                    color: '#8b5cf6',
                                    border: '1px solid rgba(139,92,246,0.3)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    letterSpacing: '0.3px',
                                    cursor: 'pointer'
                                  }}
                                  onClick={e => { e.stopPropagation(); setSubflowTarget(node.id === subflowTarget ? null : node.id); }}
                                  title="Show subflow details"
                                  >
                                    <Box size={9} /> SUBFLOW
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right: Status Badge & Card Actions */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                            {isStepRunning && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 6px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '4px', fontSize: '10px', fontWeight: 600 }}>
                                <Loader2 size={11} className="spin-anim" /> Executing
                              </span>
                            )}
                            {isStepSuccess && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 6px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)', borderRadius: '4px', fontSize: '10px', fontWeight: 600 }}>
                                <CheckCircle2 size={11} /> Succeeded
                              </span>
                            )}
                            {isStepError && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 6px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '4px', fontSize: '10px', fontWeight: 600 }}>
                                <XCircle size={11} /> Failed
                              </span>
                            )}

                            {/* Quick Card Actions */}
                            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '1px', gap: '1px' }}>
                              <button
                                title="Duplicate Step"
                                onClick={e => { e.stopPropagation(); handleDuplicateStep(node); }}
                                style={{ background: 'transparent', border: 'none', borderRadius: '3px', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex' }}
                              >
                                <Copy size={12} />
                              </button>
                              <button
                                title="Delete Step"
                                onClick={e => { e.stopPropagation(); handleDeleteStep(node.id); }}
                                style={{ background: 'transparent', border: 'none', borderRadius: '3px', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex' }}
                                onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                              >
                                <Trash2 size={12} />
                              </button>
                              <button
                                title="Configure in Properties Panel"
                                onClick={e => { e.stopPropagation(); setSelectedNode(node); }}
                                style={{ background: isSelected ? 'var(--text-main)' : 'transparent', border: 'none', borderRadius: '3px', color: isSelected ? 'var(--bg-color)' : 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex' }}
                              >
                                <Settings2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Subflow code navigation panel */}
                        {isSubflowNode && subflowTarget === node.id && (
                          <div style={{
                            padding: '8px 12px 10px 12px',
                            borderTop: '1px solid rgba(139,92,246,0.2)',
                            background: theme === 'dark' ? 'rgba(139,92,246,0.08)' : 'rgba(139,92,246,0.04)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <Network size={12} /> Subflow Context
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {/* Show connected inputs/outputs as mini-steps */}
                              {step.incomingEdge && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 8px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '10.5px', color: 'var(--text-muted)' }}>
                                  <ArrowUp size={10} style={{ color: '#10b981', flexShrink: 0 }} />
                                  <span>Receives context from: <strong style={{ color: 'var(--text-main)' }}>{nodes.find(n => n.id === step.incomingEdge.source)?.data?.label || step.incomingEdge.source}</strong></span>
                                </div>
                              )}
                              {step.outgoingEdges?.map((oe, oei) => (
                                <div key={oei} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 8px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '10.5px', color: 'var(--text-muted)' }}>
                                  <ArrowDown size={10} style={{ color: '#6366f1', flexShrink: 0 }} />
                                  <span>Sends output to: <strong style={{ color: 'var(--text-main)' }}>{nodes.find(n => n.id === oe.target)?.data?.label || oe.target}</strong></span>
                                  {oe.sourceHandle && <span style={{ padding: '0 4px', background: oe.sourceHandle === 'yes' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: oe.sourceHandle === 'yes' ? '#10b981' : '#ef4444', borderRadius: '3px', fontSize: '9px', fontWeight: 700 }}>{oe.sourceHandle.toUpperCase()}</span>}
                                </div>
                              ))}
                              <button
                                onClick={e => { e.stopPropagation(); setViewSubMode('code'); }}
                                style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '5px', color: '#8b5cf6', fontSize: '10.5px', fontWeight: 600, cursor: 'pointer' }}
                              >
                                <SubflowLink size={11} /> View in Code Flow
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Condition Branch Visual */}
                        {isConditionNode && hasOutgoingBranches && (
                          <div style={{
                            padding: '0 10px 8px 10px',
                            borderTop: '1px solid rgba(236,72,153,0.15)',
                            background: theme === 'dark' ? 'rgba(236,72,153,0.04)' : 'rgba(236,72,153,0.02)'
                          }}>
                            <div style={{ display: 'flex', gap: '8px', paddingTop: '8px' }}>
                              <div style={{ flex: 1, padding: '5px 8px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '5px', textAlign: 'center' }}>
                                <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#10b981', marginBottom: '2px' }}>✓ TRUE BRANCH</div>
                                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                                  {nodes.find(n => step.outgoingEdges?.find(e => e.target === n.id && e.sourceHandle === 'yes'))?.data?.label || 'Next step'}
                                </div>
                              </div>
                              <div style={{ flex: 1, padding: '5px 8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '5px', textAlign: 'center' }}>
                                <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#ef4444', marginBottom: '2px' }}>✕ FALSE BRANCH</div>
                                <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                                  {nodes.find(n => step.outgoingEdges?.find(e => e.target === n.id && e.sourceHandle === 'no'))?.data?.label || 'Skip'}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Card Summary Chips */}
                        {(data.selector || data.url || data.model || data.prompt || data.filePath || data.mcpServer || data.useCustomCode) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', padding: '0 10px 7px 38px', fontSize: '10.5px', color: 'var(--text-muted)' }}>
                            {(data.mcpServer || data.type?.startsWith('mcp_') || data.type?.includes('excel')) && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(16,124,65,0.1)', color: '#107c41', border: '1px solid rgba(16,124,65,0.25)', padding: '1px 6px', borderRadius: '3px', fontWeight: 500 }}>
                                <FileSpreadsheet size={10} /> MCP: {data.mcpServer || 'Excel'} {data.toolName ? `(${data.toolName})` : ''}
                              </span>
                            )}
                            {data.url && (
                              <span 
                                title={data.url}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '3px', maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                              >
                                <Globe size={10} style={{ flexShrink: 0 }} /> 
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {data.url.length > 25 ? `${data.url.substring(0, 22)}...` : data.url}
                                </span>
                              </span>
                            )}
                            {data.model && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '3px' }}>
                                <Bot size={10} /> {data.model}
                              </span>
                            )}
                            {data.useCustomCode && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.25)', padding: '1px 6px', borderRadius: '3px', fontWeight: 500 }}>
                                <Code2 size={10} /> Custom Python
                              </span>
                            )}
                            {data.selector && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '3px', fontFamily: 'monospace', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                <Target size={10} /> {data.selector}
                              </span>
                            )}
                            {data.prompt && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '3px', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                <MessageSquare size={10} /> "{data.prompt}"
                              </span>
                            )}
                            {data.filePath && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', padding: '1px 6px', borderRadius: '3px', fontFamily: 'monospace', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                <FileText size={10} /> {data.filePath}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ── Flow Connector between steps ──────────────────── */}
                    {nextStep && (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2px 0', position: 'relative' }}>
                        {/* Connector vertical line */}
                        <div style={{
                          width: '2px',
                          height: isConditionNode && hasOutgoingBranches ? '12px' : '12px',
                          background: isStepRunning
                            ? '#10b981'
                            : isConditionNode
                            ? 'linear-gradient(to bottom, rgba(236,72,153,0.6), rgba(236,72,153,0.2))'
                            : `linear-gradient(to bottom, ${meta.color}60, ${meta.color}20)`,
                          borderRadius: '2px',
                        }} />
                        {/* Arrow tip */}
                        <div style={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `5px solid ${isConditionNode ? 'rgba(236,72,153,0.5)' : meta.color + '60'}` }} />
                        {/* Drop zone between cards */}
                        <div
                          onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes('application/reactflow')) { e.dataTransfer.dropEffect = 'copy'; setDragOverInsertIndex(index + 0.5); } }}
                          onDragLeave={() => setDragOverInsertIndex(null)}
                          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const rfRaw = e.dataTransfer.getData('application/reactflow'); if (rfRaw) { try { const template = JSON.parse(rfRaw); handleInsertNode(template, index); } catch {} } setDragOverInsertIndex(null); }}
                          style={{
                            width: '180px',
                            height: '6px',
                            borderRadius: '3px',
                            background: dragOverInsertIndex === index + 0.5 ? 'rgba(99,102,241,0.4)' : 'transparent',
                            border: dragOverInsertIndex === index + 0.5 ? '1px dashed rgba(99,102,241,0.6)' : '1px dashed transparent',
                            transition: 'all 0.15s',
                            cursor: 'default',
                            marginTop: '2px'
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* steps end */}
          </div>
        </div>
      )}

      {/* ── Quick Insert Step Modal / Dialog ───────────────────────────────── */}
      {insertModalIndex !== null && (
        <div
          onClick={() => setInsertModalIndex(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: '540px',
              maxWidth: '90vw',
              background: 'var(--panel-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-color)'
              }}
            >
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', margin: 0 }}>
                  Insert Action Step
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                  {insertModalIndex >= 0
                    ? `Inserting after Step ${insertModalIndex + 1}`
                    : 'Adding new initial action step'}
                </p>
              </div>
              <button
                onClick={() => setInsertModalIndex(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '14px' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Action Grid */}
            <div style={{ padding: '16px', maxHeight: '420px', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {QUICK_INSERT_TEMPLATES.map(tpl => {
                  const meta = CATEGORY_MAP[tpl.category] || CATEGORY_MAP.tools;
                  const Icon = LucideIcons[tpl.icon] || Zap;
                  return (
                    <div
                      key={tpl.type}
                      onClick={() => handleInsertNode(tpl, insertModalIndex)}
                      style={{
                        padding: '12px',
                        background: 'var(--input-bg)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = meta.color;
                        e.currentTarget.style.background = meta.softBg;
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border-color)';
                        e.currentTarget.style.background = 'var(--input-bg)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            background: meta.softBg,
                            color: meta.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Icon size={14} />
                        </div>
                        <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main)' }}>
                          {tpl.label}
                        </span>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                        {tpl.desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
