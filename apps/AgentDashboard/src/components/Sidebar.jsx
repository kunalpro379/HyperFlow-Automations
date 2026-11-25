import React, { useState } from 'react';
import { Search, ChevronDown, Plus, X, ArrowUpRight, Play, Clock, Network, UserCheck, Terminal, Globe, Database, Save, MessageSquare, Cpu, MemoryStick, Send, PenTool, Sparkles, FolderSync, Webhook, Link, Code, Settings, Layers, GitBranch, FileText, Scissors, Zap, MousePointer, Type, Camera, Timer, Table, Box, AlignLeft, Repeat, MonitorPlay, RotateCcw, ArrowLeft, ArrowRight, Maximize, Upload, CheckSquare, Target, List, Hash, Eye, Cookie, Wifi, Crosshair, SquareCode, RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter, CheckCircle, Server, FileSpreadsheet, Bot } from 'lucide-react';

const NODE_TYPES = [
  {
    category: 'Triggers',
    items: [
      { type: 'trigger', label: 'On Webhook Received', icon: 'Webhook' },
      { type: 'trigger', label: 'On Schedule',         icon: 'Clock'   },
      { type: 'trigger', label: 'On App Event',        icon: 'Play'    },
    ]
  },
  {
    category: 'LangChain & Models',
    items: [
      { type: 'langchain_model',      label: 'Chat Model (init_chat_model)', icon: 'Sparkles', desc: 'Configure provider, temperature, streaming, batching, reasoning effort' },
      { type: 'langchain_message',    label: 'Messages & Multimodal',        icon: 'MessageSquare', desc: 'System, Human, AI, Tool, Multimodal content blocks' },
      { type: 'langchain_tool',       label: 'Tool Definition (@tool)',       icon: 'PenTool', desc: 'Pydantic args schema, ToolRuntime context & return direct' },
      { type: 'langchain_stream',     label: 'Event Streaming (v3)',         icon: 'Wifi', desc: 'Real-time v3 events, text/reasoning/tool_call stream projections' },
      { type: 'langchain_middleware', label: 'Middleware Catalog',           icon: 'Settings', desc: 'Retry, PII Redaction, Model Call Limits, HITL, Context Editing' },
      { type: 'langchain_mcp',        label: 'MCP Adapter & Fleet',          icon: 'Server', desc: 'Connect FastMCP servers, Stdio, HTTP, ClientGroup and Auth' },
      { type: 'multiagent_subagent',  label: 'Subagent (Supervisor/Worker)', icon: 'Cpu', desc: 'Supervisor pattern, tool-per-agent, 3-tool async job delegation' },
      { type: 'multiagent_handoff',   label: 'Agent Handoff',                icon: 'GitBranch', desc: 'Step-prompt state handoff or subgraph transfer via Command' },
      { type: 'multiagent_skill',     label: 'Agent Skills (Progressive)',   icon: 'Zap', desc: 'Dynamic load_skill tool with progressive disclosure prompts' },
      { type: 'multiagent_router',    label: 'Router & Dispatcher',          icon: 'Network', desc: 'Classify query, fan-out Send to vertical agents, synthesize' },
      { type: 'multiagent_workflow',  label: 'Custom Hybrid Workflow',       icon: 'Layers', desc: 'Deterministic retrieval + agentic answer nodes' },
      { type: 'langchain_acp',        label: 'ACP Server (Agent Client)',    icon: 'Terminal', desc: 'Expose Deep Agent to Zed/Toad editors via Agent Client Protocol' },
      { type: 'openwiki',             label: 'OpenWiki (Code & Personal)',   icon: 'FileText', desc: 'Auto-maintained Markdown wiki with OKF v0.2 & Grounded Claims' },
      { type: 'openwiki_search',      label: 'OpenWiki Search & Read',       icon: 'Search', desc: 'Model-free ranked workspace search & section retrieval' },
      { type: 'openwiki_claims',      label: 'OpenWiki Grounded Claims',     icon: 'CheckSquare', desc: 'Inspect repo://path#Lx-Ly evidence sidecars' },
      { type: 'openwiki_visualize',   label: 'OpenWiki Visualizer',          icon: 'Maximize', desc: 'Interactive node graph & live markdown visualizer export' },
      { type: 'provider_integration', label: 'Provider Gateway (15+ Providers)', icon: 'Sparkles', desc: 'OpenAI, Anthropic, Google, AWS, NVIDIA, Azure, Ollama, Groq, Fireworks' },
      { type: 'provider_swap',        label: 'Provider Swapping (Agnostic)', icon: 'RefreshCw', desc: 'Same prompt executed across multiple LLM providers' },
      { type: 'provider_fallback',    label: 'Model Fallbacks & Router',     icon: 'GitBranch', desc: 'init_chat_model with with_fallbacks and exponential retry' },
      { type: 'provider_vectorstore', label: 'Vector Store Catalog',         icon: 'Database', desc: 'Chroma, Pinecone, Qdrant, PGVector integrations' },
      { type: 'provider_memory',      label: 'Provider Checkpointer & Memory', icon: 'Save', desc: 'AgentCore, Cosmos DB, Sqlite, InMemory LangGraph savers' },
      { type: 'component_rag_pipeline', label: 'End-to-End RAG Pipeline',   icon: 'Network', desc: 'Complete 6-stage RAG: Loader -> Splitter -> Embedder -> VectorStore -> Retriever -> Model' },
      { type: 'component_chat',       label: 'Chat Models (150+ Catalog)',  icon: 'Bot', desc: 'Dynamic factory loading for all hosted, local, router & gateway LLMs' },
      { type: 'component_tool',       label: 'Tools & Toolkits (25+ Categories)', icon: 'PenTool', desc: 'Search, Code Interpreter, Productivity, DB, Finance, Security' },
      { type: 'component_middleware', label: 'Middleware Catalog (60+ Guards)', icon: 'Settings', desc: 'Security, Memory, Compression, Routing, Governance guardrails' },
      { type: 'component_sandbox',    label: 'Sandboxes & Backends (20+)',  icon: 'Box', desc: 'Daytona, E2B, Modal, AgentCore, Azure Blob, Mongo VFS' },
      { type: 'chain',                label: 'LLM Chain',                    icon: 'Sparkles'    },
      { type: 'deep_agent',           label: 'Deep Agent (AI Specialist)',   icon: 'Bot', desc: 'Autonomous AI Agent with tools, MCPs, memory & subagents in one place' },
      { type: 'structured_output',    label: 'Structured Output',            icon: 'AlignLeft'   },
      { type: 'document',             label: 'Document Loader',              icon: 'FileText'    },
      { type: 'text_splitter',        label: 'Text Splitter',                icon: 'Scissors'    },
      { type: 'embeddings',           label: 'Embeddings',                   icon: 'Zap'         },
      { type: 'retriever',            label: 'Vector Retriever',             icon: 'Search'      },
      { type: 'memory',               label: 'Chat Memory',                  icon: 'MemoryStick' },
    ]
  },
  {
    category: 'LangGraph & Agents',
    items: [
      { type: 'functional_api',       label: 'Functional API (@entrypoint/@task)', icon: 'Code', desc: 'Futures, tasks, entrypoint.final, interrupt/resume' },
      { type: 'graph_api_deep',       label: 'Graph API Deep-Dive',   icon: 'GitBranch', desc: 'Multiple schemas, reducers, Overwrite, Command.PARENT, cache' },
      { type: 'observability',        label: 'Observability & Tracing',icon: 'Eye', desc: 'LangSmith tracing, selective context, tags & SSN anonymizer' },
      { type: 'compat',               label: 'Compatibility & Deploy', icon: 'Box', desc: 'Schema evolution (NotRequired), business versioning, langgraph.json' },
      { type: 'langgraph_tool',       label: 'Agent Tool Node',       icon: 'PenTool'   },
      { type: 'langgraph_router',     label: 'Conditional Router',    icon: 'GitBranch' },
      { type: 'prompt_chain',         label: 'Prompt Chaining',       icon: 'Link'      },
      { type: 'parallel_builder',     label: 'Parallelization',       icon: 'Network'   },
      { type: 'orchestrator_worker',  label: 'Orchestrator-Worker',   icon: 'Cpu'       },
      { type: 'evaluator_optimizer',  label: 'Evaluator-Optimizer',   icon: 'RefreshCw' },
      { type: 'langgraph_store',      label: 'LangGraph Store',       icon: 'Database'  },
      { type: 'fault_tolerance',      label: 'Fault Tolerance',       icon: 'Zap'       },
      { type: 'reducer_overwrite',    label: 'Reducers & Overwrite',  icon: 'Layers'    },
      { type: 'command_node',         label: 'Command (Update+Goto)', icon: 'GitPullRequest' },
      { type: 'loop_controller',      label: 'Loop & Recursion Guard',icon: 'Repeat'    },
      { type: 'mermaid_visualizer',   label: 'Mermaid Visualizer',    icon: 'Maximize2' },
      { type: 'state_manager',        label: 'State Manager',         icon: 'Layers'    },
      { type: 'send_map',             label: 'Fan-Out / Map',         icon: 'Network'   },
      { type: 'checkpoint',           label: 'Checkpoint',            icon: 'Save'      },
      { type: 'human',                label: 'Human Approval',        icon: 'UserCheck' },
      { type: 'subagent',             label: 'Worker Subagent',       icon: 'Cpu'       },
      { type: 'mcp_browser',          label: 'MCP Browser Agent',     icon: 'Monitor'   },
    ]
  },
  {
    category: 'Code Execution',
    items: [
      { type: 'script_py',  label: 'Python Script',  icon: 'Terminal' },
      { type: 'script_js',  label: 'JavaScript',     icon: 'Code'     },
      { type: 'script_vbs', label: 'VBScript',       icon: 'Code'     },
      { type: 'run_exe',    label: 'Execute .EXE',   icon: 'Box'      },
      { type: 'execute_code', label: 'Execute Code', icon: 'Code'     },
    ]
  },
  {
    category: 'Tools & Integrations',
    items: [
      { type: 'http',        label: 'HTTP Request',        icon: 'Globe'      },
      { type: 'database',    label: 'SQL Database',        icon: 'Database'   },
      { type: 'readfile',    label: 'File Operations',     icon: 'FolderSync' },
      { type: 'webscraper',  label: 'Web Scraper',         icon: 'Link'       },
      { type: 'integration', label: 'Cloud & API Integration (190+)', icon: 'Layers', integration_name: 'aws', desc: 'Connect AWS, Slack, Stripe, Notion, Discord and 190+ services' },
    ]
  },
  {
    category: 'Model Context Protocol (MCP)',
    items: [
      { type: 'mcp_tool', label: 'Excel MCP Server', icon: 'FileSpreadsheet', mcpServer: 'excel', desc: 'Microsoft Excel automation (sbroenne/mcp-server-excel)' },
      { type: 'mcp_tool', label: 'Universal MCP Node', icon: 'Server', mcpServer: 'excel', desc: 'Select any MCP server to connect to LLM' },
      { type: 'mcp_tool', label: 'Playwright MCP', icon: 'Globe', mcpServer: 'playwright', desc: 'Invisible browser automation via MCP' },
      { type: 'mcp_tool', label: 'Filesystem MCP', icon: 'FolderSync', mcpServer: 'filesystem', desc: 'Read and write local files via MCP' },
      { type: 'mcp_tool', label: 'SQLite MCP', icon: 'Database', mcpServer: 'sqlite', desc: 'Execute database queries via MCP' },
    ]
  },
  {
    category: 'Navigation',
    items: [
      { type: 'browser_navigate',    label: 'Navigate to URL', icon: 'Globe'       },
      { type: 'browser_go_back',     label: 'Go Back',         icon: 'ArrowLeft'   },
      { type: 'browser_go_forward',  label: 'Go Forward',      icon: 'ArrowRight'  },
      { type: 'browser_reload',      label: 'Reload Page',     icon: 'RefreshCw'   },
      { type: 'browser_new_tab',     label: 'Open New Tab',    icon: 'Globe'       },
    ]
  },
  {
    category: 'Click & Input',
    items: [
      { type: 'browser_click',         label: 'Click Element',    icon: 'MousePointer' },
      { type: 'browser_double_click',  label: 'Double Click',     icon: 'MousePointer' },
      { type: 'browser_right_click',   label: 'Right Click',      icon: 'MousePointer' },
      { type: 'browser_fill',          label: 'Fill Input',       icon: 'Type'         },
      { type: 'browser_type_slowly',   label: 'Type Slowly',      icon: 'Type'         },
      { type: 'browser_clear_fill',    label: 'Clear & Fill',     icon: 'Type'         },
      { type: 'browser_press',         label: 'Press Key',        icon: 'Code'         },
      { type: 'browser_key_combination', label: 'Key Combination',icon: 'Code'         },
      { type: 'browser_dropdown',      label: 'Select Dropdown',  icon: 'ChevronDown'  },
      { type: 'browser_check',         label: 'Check / Uncheck',  icon: 'CheckSquare'  },
      { type: 'browser_file_upload',   label: 'Upload File',      icon: 'Upload'       },
      { type: 'browser_focus',         label: 'Focus Element',    icon: 'Target'       },
      { type: 'browser_drag_drop',     label: 'Drag & Drop',      icon: 'Move'         },
    ]
  },
  {
    category: 'Extract Data',
    items: [
      { type: 'browser_extract_text',      label: 'Extract Text',         icon: 'AlignLeft'   },
      { type: 'browser_extract_html',      label: 'Extract HTML',         icon: 'Code'        },
      { type: 'browser_extract_table',     label: 'Extract Table',        icon: 'Table'       },
      { type: 'browser_extract_list',      label: 'Extract List',         icon: 'List'        },
      { type: 'browser_extract_links',     label: 'Extract All Links',    icon: 'Link'        },
      { type: 'browser_get_attribute',     label: 'Get Attribute',        icon: 'Search'      },
      { type: 'browser_get_all_attributes',label: 'Get All Attributes',   icon: 'Search'      },
      { type: 'browser_page_info',         label: 'Get Page Info',        icon: 'FileText'    },
      { type: 'browser_count_elements',    label: 'Count Elements',       icon: 'Hash'        },
      { type: 'browser_element_exists',    label: 'Element Exists?',      icon: 'Eye'         },
    ]
  },
  {
    category: 'Wait & Assert',
    items: [
      { type: 'browser_wait',              label: 'Wait For Element',    icon: 'Timer'  },
      { type: 'browser_wait_for_url',      label: 'Wait For URL',        icon: 'Globe'  },
      { type: 'browser_wait_for_load',     label: 'Wait For Page Load',  icon: 'Timer'  },
      { type: 'browser_wait_for_response', label: 'Wait For Response',   icon: 'Wifi'   },
    ]
  },
  {
    category: 'Scroll & Viewport',
    items: [
      { type: 'browser_scroll',          label: 'Scroll Page',         icon: 'ChevronsDown' },
      { type: 'browser_scroll_to',       label: 'Scroll To Element',   icon: 'ChevronsDown' },
      { type: 'browser_hover',           label: 'Hover',               icon: 'Pointer'      },
      { type: 'browser_set_viewport',    label: 'Set Viewport Size',   icon: 'Maximize'     },
      { type: 'browser_emulate_device',  label: 'Emulate Device',      icon: 'Maximize'     },
    ]
  },
  {
    category: 'Page & Session',
    items: [
      { type: 'browser_screenshot',      label: 'Screenshot',          icon: 'Camera'   },
      { type: 'browser_execute_js',      label: 'Execute JavaScript',  icon: 'Code'     },
      { type: 'browser_submit_form',     label: 'Submit Form',         icon: 'Send'     },
      { type: 'browser_handle_dialog',   label: 'Handle Dialog',       icon: 'MessageSquare' },
      { type: 'browser_highlight',       label: 'Highlight Element',   icon: 'Crosshair'},
      { type: 'browser_intercept_request', label: 'Intercept Request', icon: 'Wifi'     },
      { type: 'browser_get_cookies',     label: 'Get Cookies',         icon: 'Cookie'   },
      { type: 'browser_set_cookie',      label: 'Set Cookie',          icon: 'Cookie'   },
      { type: 'browser_clear_cookies',   label: 'Clear Cookies',       icon: 'Cookie'   },
      { type: 'browser_record',          label: 'Record Actions',      icon: 'Camera'   },
      { type: 'custom_workflow',         label: 'Custom Workflow',     icon: 'Layers'   },
    ]
  },
  {
    category: 'Windows Automation',
    items: [
      { type: 'win_start_app',        label: 'Start Application',   icon: 'Box' },
      { type: 'win_connect_app',      label: 'Connect Application', icon: 'Link' },
      { type: 'win_close_app',        label: 'Close Application',   icon: 'RotateCcw' },
      { type: 'win_find_window',      label: 'Find Window',         icon: 'Search' },
      { type: 'win_focus_window',     label: 'Focus Window',        icon: 'Target' },
      { type: 'win_resize_window',    label: 'Resize Window',       icon: 'Maximize' },
      { type: 'win_click',            label: 'Click Element',       icon: 'MousePointer' },
      { type: 'win_double_click',     label: 'Double Click',        icon: 'MousePointer' },
      { type: 'win_right_click',      label: 'Right Click',         icon: 'MousePointer' },
      { type: 'win_type_text',        label: 'Type Text',           icon: 'Type' },
      { type: 'win_send_keys',        label: 'Send Keys',           icon: 'Code' },
      { type: 'win_get_text',         label: 'Get Text',            icon: 'AlignLeft' },
      { type: 'win_get_element_info', label: 'Get Element Info',    icon: 'Search' },
      { type: 'win_wait_element',     label: 'Wait For Element',    icon: 'Timer' },
      { type: 'win_dropdown_select',  label: 'Select Dropdown',     icon: 'ChevronDown' },
      { type: 'win_check',            label: 'Check/Uncheck',       icon: 'CheckSquare' },
      { type: 'win_mouse_move',       label: 'Mouse Move',          icon: 'Pointer' },
      { type: 'win_mouse_click',      label: 'Mouse Click (Coords)',icon: 'Pointer' },
      { type: 'win_mouse_drag',       label: 'Mouse Drag',          icon: 'Move' },
      { type: 'win_screenshot',       label: 'Screenshot',          icon: 'Camera' },
      { type: 'win_run_cmd',          label: 'Run CMD Command',     icon: 'Terminal' },
      { type: 'win_os_action',        label: 'OS Action',           icon: 'Settings' },
    ]
  },
  {
    category: 'Interactive & Output',
    items: [
      { type: 'display', label: 'Display Output / Alert', icon: 'MonitorPlay' },
      { type: 'form_input', label: 'Plug & Play Form', icon: 'FileText' },
      { type: 'form_selection', label: 'Selection Form', icon: 'List' },
    ]
  },
  {
    category: 'Utils & Operations',
    items: [
      { type: 'util_get_datetime', label: 'Get Current DateTime', icon: 'Clock' },
      { type: 'util_format_datetime', label: 'Format DateTime', icon: 'Settings' },
      { type: 'util_time_math', label: 'Time Math (+/-)', icon: 'Target' },
      { type: 'util_pdf_to_images', label: 'PDF to Images', icon: 'Camera' },
      { type: 'util_excel_to_csv', label: 'Excel to CSV', icon: 'Table' },
      { type: 'util_csv_to_excel', label: 'CSV to Excel', icon: 'Table' },
      { type: 'util_tsv_to_excel', label: 'TSV to Excel', icon: 'Table' },
      { type: 'util_json_to_csv', label: 'JSON to CSV', icon: 'FileText' },
      { type: 'util_csv_to_json', label: 'CSV to JSON', icon: 'Code' },
      { type: 'util_zip_files', label: 'Zip Files', icon: 'FolderSync' },
      { type: 'util_unzip_file', label: 'Unzip File', icon: 'FolderSync' },
      { type: 'util_base64_encode', label: 'Base64 Encode', icon: 'Code' },
      { type: 'util_base64_decode', label: 'Base64 Decode', icon: 'Code' },
    ]
  },
  {
    category: 'Core Logic & Variables',
    items: [
      { type: 'logic_if', label: 'If / Else', icon: 'GitBranch' },
      { type: 'logic_switch', label: 'Switch Case', icon: 'Network' },
      { type: 'logic_compare', label: 'Compare (==, >, <)', icon: 'Target' },
      { type: 'logic_and', label: 'AND (&&)', icon: 'Link' },
      { type: 'logic_or', label: 'OR (||)', icon: 'Layers' },
      { type: 'logic_not', label: 'NOT (!)', icon: 'Scissors' },
      { type: 'logic_set_var', label: 'Set Variable', icon: 'FileText' },
    ]
  },
  {
    category: 'Loops & Flow Control',
    items: [
      { type: 'logic_for_each', label: 'For Each Loop', icon: 'Repeat' },
      { type: 'logic_while', label: 'While Loop', icon: 'RotateCcw' },
      { type: 'logic_break', label: 'Break', icon: 'XCircle' },
      { type: 'logic_continue', label: 'Continue', icon: 'ArrowRight' },
      { type: 'logic_retry', label: 'Retry Block', icon: 'RefreshCw' },
      { type: 'logic_try_catch', label: 'Try / Catch', icon: 'Zap' },
      { type: 'flow_parallel', label: 'Parallel Branch', icon: 'Network' },
      { type: 'flow_wait', label: 'Wait / Delay', icon: 'Timer' },
      { type: 'flow_subworkflow', label: 'Subworkflow', icon: 'Box' },
      { type: 'end', label: 'End Flow', icon: 'CheckCircle' },
    ]
  },
  {
    category: 'Data Structures & Arrays',
    items: [
      { type: 'ds_list', label: 'List / Array', icon: 'List' },
      { type: 'ds_dict', label: 'Dictionary / Object', icon: 'Hash' },
      { type: 'ds_string', label: 'String Operations', icon: 'Type' },
      { type: 'ds_set', label: 'Set (Unique)', icon: 'Target' },
      { type: 'ds_stack_queue', label: 'Stack / Queue', icon: 'Layers' },
    ]
  },
  {
    category: 'Advanced Array Methods',
    items: [
      { type: 'ds_filter', label: 'Filter', icon: 'Filter' },
      { type: 'ds_map', label: 'Map', icon: 'Layers' },
      { type: 'ds_sort', label: 'Sort', icon: 'List' },
      { type: 'ds_unique', label: 'Unique', icon: 'Target' },
      { type: 'ds_find', label: 'Find', icon: 'Search' },
      { type: 'ds_count', label: 'Count', icon: 'Hash' },
      { type: 'ds_group_by', label: 'Group By', icon: 'FolderSync' },
      { type: 'ds_merge', label: 'Merge', icon: 'Link' },
      { type: 'ds_split', label: 'Split', icon: 'Scissors' },
    ]
  }
];

const ICONS = {
  Play, Clock, Network, UserCheck, Terminal, Globe, Database, Save,
  MessageSquare, Cpu, MemoryStick, Send, Search, PenTool, Sparkles,
  FolderSync, Webhook, Link, Code, Settings, Layers, GitBranch,
  FileText, Scissors, Zap, MousePointer, Type, Camera, Timer,
  ChevronDown, Table, Box, AlignLeft, Repeat, MonitorPlay,
  RotateCcw, ArrowLeft, ArrowRight, Maximize, Upload, CheckSquare, CheckCircle,
  Target, List, Hash, Eye, Cookie, Wifi, Crosshair, SquareCode,
  RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter, Server, FileSpreadsheet, Bot
};

const getCategoryColor = (category) => {
    if (category.includes('MCP') || category.includes('Model Context')) return { bg: 'rgba(16, 124, 65, 0.15)', color: '#107c41' };
    if (category.includes('Triggers') || category.includes('Agent')) return { bg: 'var(--rose-soft)', color: 'var(--rose)' };
    if (category.includes('Browser') || category.includes('Windows') || category.includes('Extract') || category.includes('Code')) return { bg: 'var(--success-soft)', color: 'var(--success)' };
    return { bg: 'var(--input-bg)', color: 'var(--text-main)' };
};

export default function Sidebar({ width, onAddNode }) {
  const [search, setSearch] = useState('');

  const onDragStart = (event, action) => {
    event.dataTransfer.effectAllowed = 'copy';
    if (action) {
      const payload = JSON.stringify({
        ...action,
        label: action.label,
        type: action.type,
        icon: action.icon,
        desc: action.desc || 'Configure this action',
        action: action.type,
      });
      try {
        event.dataTransfer.setData('application/reactflow', payload);
        event.dataTransfer.setData('text/plain', payload);
      } catch (err) {}
      window.__draggedAction = {
        ...action,
        label: action.label,
        type: action.type,
        icon: action.icon,
        desc: action.desc || 'Configure this action',
        action: action.type,
      };
    }
  };

  return (
    <div className="library" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--panel-bg)' }}>
      <div className="panel-heading">
        <h2>Node library</h2>
        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'grid', placeItems: 'center', width: '32px', height: '32px', borderRadius: '6px' }}><X size={16} /></button>
      </div>
      
      <div className="library-content">
        <label className="search-box">
          <Search size={14} className="text-muted-foreground" />
          <input 
            placeholder="Search nodes..." 
            aria-label="Search nodes" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </label>
        
        {NODE_TYPES.map(g => { 
          const actions = g.items.filter(a => a.label.toLowerCase().includes(search.toLowerCase())); 
          if (!actions.length) return null; 
          return (
            <section key={g.category}>
              <div className="category-label">
                {g.category}
                <ChevronDown size={11} />
              </div>
              {actions.map(a => {
                const IconComp = ICONS[a.icon] || Globe;
                const colors = getCategoryColor(g.category);
                return (
                <div 
                  role="button"
                  tabIndex={0}
                  className="node-choice" 
                  key={a.label}
                  draggable={true}
                  onDragStart={(e) => onDragStart(e, a)}
                  onClick={() => {
                    if (onAddNode) {
                      onAddNode({ 
                        ...a,
                        label: a.label, 
                        type: a.type, 
                        icon: a.icon, 
                        desc: a.desc || 'Configure this action', 
                        action: a.type 
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (onAddNode) {
                        onAddNode({ 
                          ...a,
                          label: a.label, 
                          type: a.type, 
                          icon: a.icon, 
                          desc: a.desc || 'Configure this action', 
                          action: a.type 
                        });
                      }
                    }
                  }}
                >
                  <span className={`choice-symbol ${a.type}`}>
                    <IconComp size={14} />
                  </span>
                  {a.label}
                  <Plus className="add-symbol" />
                </div>
              )})}
            </section>
          ); 
        })}
      </div>
      
      <div className="library-footer">
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', color: 'var(--text-muted)' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--rose)' }}></span>
          Personal workspace
        </span>
        <ArrowUpRight size={13} color="var(--text-muted)" />
      </div>
    </div>
  );
}
