import React, { useState } from 'react';
import { Search, ChevronDown, Plus, X, ArrowUpRight, Play, Clock, Network, UserCheck, Terminal, Globe, Database, Save, MessageSquare, Cpu, MemoryStick, Send, PenTool, Sparkles, FolderSync, Webhook, Link, Code, Settings, Layers, GitBranch, FileText, Scissors, Zap, MousePointer, Type, Camera, Timer, Table, Box, AlignLeft, Repeat, MonitorPlay, RotateCcw, ArrowLeft, ArrowRight, Maximize, Upload, CheckSquare, Target, List, Hash, Eye, Cookie, Wifi, Crosshair, SquareCode, RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter, CheckCircle, Crown, FilePlus, BarChart3, Trash2, Wrench, Monitor, Server, FileSpreadsheet } from 'lucide-react';

// Complete NODE_TYPES with all actions
const NODE_TYPES = [
  {
    category: 'Triggers',
    premium: true,
    icon: 'Webhook',
    items: [
      { type: 'trigger', label: 'On Webhook', icon: 'Webhook', desc: 'Webhook received' },
      { type: 'trigger', label: 'On Schedule', icon: 'Clock', desc: 'Time scheduled' },
      { type: 'trigger', label: 'On App Event', icon: 'Play', desc: 'App event' },
    ]
  },
  {
    category: 'Agentic AI',
    premium: true,
    icon: 'Cpu',
    items: [
      { type: 'chain', label: 'Autonomous Agent', icon: 'Sparkles', desc: 'Agent with MCP tools' },
      { type: 'chain', label: 'LLM Chain', icon: 'Sparkles', desc: 'AI chains' },
      { type: 'deep_agent', label: 'Deep Agent', icon: 'Bot', desc: 'LangChain Deep Agent' },
      { type: 'managed_deep_agent', label: 'Managed Deep Agent', icon: 'Bot', desc: 'Managed Deep Agent' },
      { type: 'structured_output', label: 'Structured Output', icon: 'AlignLeft', desc: 'Structured data' },
      { type: 'document', label: 'Document Loader', icon: 'FileText', desc: 'Load docs' },
      { type: 'text_splitter', label: 'Text Splitter', icon: 'Scissors', desc: 'Split text' },
      { type: 'embeddings', label: 'Embeddings', icon: 'Zap', desc: 'Text embeddings' },
      { type: 'retriever', label: 'Vector Retriever', icon: 'Search', desc: 'Vector search' },
      { type: 'memory', label: 'Chat Memory', icon: 'MemoryStick', desc: 'Memory mgmt' },
      { type: 'langgraph_tool', label: 'Agent Tool', icon: 'PenTool', desc: 'Tool nodes' },
      { type: 'langgraph_router', label: 'Router', icon: 'GitBranch', desc: 'Conditional' },
      { type: 'prompt_chain', label: 'Prompt Chaining', icon: 'Link', desc: 'Sequential LLM' },
      { type: 'parallel_builder', label: 'Parallelization', icon: 'Network', desc: 'Multi-branch LLM' },
      { type: 'orchestrator_worker', label: 'Orchestrator-Worker', icon: 'Cpu', desc: 'Plan & dispatch' },
      { type: 'evaluator_optimizer', label: 'Evaluator-Optimizer', icon: 'RefreshCw', desc: 'Critique loop' },
      { type: 'langgraph_store', label: 'LangGraph Store', icon: 'Database', desc: 'Cross-thread memory' },
      { type: 'fault_tolerance', label: 'Fault Tolerance', icon: 'Zap', desc: 'Retries & timeouts' },
      { type: 'reducer_overwrite', label: 'Reducers & Overwrite', icon: 'Layers', desc: 'State reducers' },
      { type: 'command_node', label: 'Command (Goto)', icon: 'GitPullRequest', desc: 'State + hop' },
      { type: 'loop_controller', label: 'Loop & Recursion', icon: 'Repeat', desc: 'Loop limit guard' },
      { type: 'mermaid_visualizer', label: 'Mermaid Visualizer', icon: 'Maximize2', desc: 'Export diagram' },
      { type: 'state_manager', label: 'State Manager', icon: 'Layers', desc: 'State mgmt' },
      { type: 'send_map', label: 'Fan-Out', icon: 'Network', desc: 'Parallel' },
      { type: 'checkpoint', label: 'Checkpoint', icon: 'Save', desc: 'Checkpoints' },
      { type: 'human', label: 'Human Approval', icon: 'UserCheck', desc: 'Approval' },
      { type: 'subagent', label: 'Subagent', icon: 'Cpu', desc: 'Sub-agents' },
    ]
  },
  {
    category: 'Code Execution',
    premium: true,
    icon: 'Terminal',
    items: [
      { type: 'script_py', label: 'Python', icon: 'Terminal', desc: 'Python code' },
      { type: 'script_js', label: 'JavaScript', icon: 'Code', desc: 'JS code' },
      { type: 'script_vbs', label: 'VBScript', icon: 'Code', desc: 'VBS code' },
      { type: 'run_exe', label: 'Execute EXE', icon: 'Box', desc: 'Run exe' },
      { type: 'execute_code', label: 'Execute Code', icon: 'Code', desc: 'Code exec' },
    ]
  },
  {
    category: 'Model Context Protocol (MCP)',
    premium: true,
    icon: 'Server',
    items: [
      { type: 'mcp_tool', label: 'Excel MCP Server', icon: 'FileSpreadsheet', mcpServer: 'excel', desc: 'Microsoft Excel automation (sbroenne/mcp-server-excel)' },
      { type: 'mcp_tool', label: 'SQL Server MCP', icon: 'Database', mcpServer: 'mssql', desc: 'Enterprise SQL Server (SSMS) & DB queries via MCP' },
      { type: 'mcp_tool', label: 'Universal MCP Node', icon: 'Server', mcpServer: 'excel', desc: 'Select any MCP server for LLM' },
      { type: 'mcp_tool', label: 'Playwright MCP', icon: 'Globe', mcpServer: 'playwright', desc: 'Invisible browser automation via MCP' },
      { type: 'mcp_tool', label: 'Filesystem MCP', icon: 'FolderSync', mcpServer: 'filesystem', desc: 'Local filesystem access via MCP' },
      { type: 'mcp_tool', label: 'SQLite MCP', icon: 'Database', mcpServer: 'sqlite', desc: 'SQLite DB query engine via MCP' },
    ]
  },
  {
    category: 'Tools & Integrations',
    premium: true,
    icon: 'Wrench',
    items: [
      { type: 'http', label: 'HTTP Request', icon: 'Globe', desc: 'HTTP calls' },
      { type: 'database', label: 'SQL Database', icon: 'Database', desc: 'Database ops' },
      { type: 'readfile', label: 'File Operations', icon: 'FolderSync', desc: 'File ops' },
      { type: 'webscraper', label: 'Web Scraper', icon: 'Link', desc: 'Scraping' },
      { type: 'browser_use', label: 'Agentic Browser', icon: 'Bot', desc: 'Autonomous browser' },
    ]
  },
  {
    category: 'Browser Automation',
    premium: true,
    icon: 'Globe',
    items: [
      // Navigation
      { type: 'browser_navigate', label: 'Navigate', icon: 'Globe', desc: 'Navigate' },
      { type: 'browser_go_back', label: 'Back', icon: 'ArrowLeft', desc: 'Go back' },
      { type: 'browser_go_forward', label: 'Forward', icon: 'ArrowRight', desc: 'Go forward' },
      { type: 'browser_reload', label: 'Reload', icon: 'RefreshCw', desc: 'Reload page' },
      { type: 'browser_new_tab', label: 'New Tab', icon: 'Globe', desc: 'New tab' },
      // Click & Input
      { type: 'browser_click', label: 'Click', icon: 'MousePointer', desc: 'Click' },
      { type: 'browser_double_click', label: 'Double Click', icon: 'MousePointer', desc: 'Double click' },
      { type: 'browser_right_click', label: 'Right Click', icon: 'MousePointer', desc: 'Right click' },
      { type: 'browser_fill', label: 'Fill Input', icon: 'Type', desc: 'Fill input' },
      { type: 'browser_type_slowly', label: 'Type Slowly', icon: 'Type', desc: 'Slow type' },
      { type: 'browser_clear_fill', label: 'Clear & Fill', icon: 'Type', desc: 'Clear & fill' },
      { type: 'browser_press', label: 'Press Key', icon: 'Code', desc: 'Press key' },
      { type: 'browser_key_combination', label: 'Key Combo', icon: 'Code', desc: 'Key combo' },
      { type: 'browser_dropdown', label: 'Select', icon: 'ChevronDown', desc: 'Select' },
      { type: 'browser_check', label: 'Check', icon: 'CheckSquare', desc: 'Toggle' },
      { type: 'browser_file_upload', label: 'Upload', icon: 'Upload', desc: 'Upload file' },
      { type: 'browser_focus', label: 'Focus', icon: 'Target', desc: 'Focus' },
      { type: 'browser_drag_drop', label: 'Drag & Drop', icon: 'Move', desc: 'Drag drop' },
      // Extract
      { type: 'browser_extract_text', label: 'Extract Text', icon: 'AlignLeft', desc: 'Extract text' },
      { type: 'browser_extract_html', label: 'Extract HTML', icon: 'Code', desc: 'Extract HTML' },
      { type: 'browser_extract_table', label: 'Extract Table', icon: 'Table', desc: 'Extract table' },
      { type: 'browser_extract_list', label: 'Extract List', icon: 'List', desc: 'Extract list' },
      { type: 'browser_extract_links', label: 'Extract Links', icon: 'Link', desc: 'Extract links' },
      { type: 'browser_get_attribute', label: 'Get Attr', icon: 'Search', desc: 'Get attribute' },
      { type: 'browser_get_all_attributes', label: 'Get All Attrs', icon: 'Search', desc: 'All attrs' },
      { type: 'browser_page_info', label: 'Page Info', icon: 'FileText', desc: 'Page info' },
      { type: 'browser_count_elements', label: 'Count', icon: 'Hash', desc: 'Count elems' },
      { type: 'browser_element_exists', label: 'Exists?', icon: 'Eye', desc: 'Check exists' },
      // Wait & Assert
      { type: 'browser_wait', label: 'Wait', icon: 'Timer', desc: 'Wait elem' },
      { type: 'browser_wait_for_url', label: 'Wait URL', icon: 'Globe', desc: 'Wait URL' },
      { type: 'browser_wait_for_load', label: 'Wait Load', icon: 'Timer', desc: 'Wait load' },
      { type: 'browser_wait_for_response', label: 'Wait Response', icon: 'Wifi', desc: 'Wait response' },
      // Scroll
      { type: 'browser_scroll', label: 'Scroll', icon: 'ChevronsDown', desc: 'Scroll page' },
      { type: 'browser_scroll_to', label: 'Scroll To', icon: 'ChevronsDown', desc: 'Scroll to' },
      { type: 'browser_hover', label: 'Hover', icon: 'Pointer', desc: 'Hover' },
      { type: 'browser_set_viewport', label: 'Viewport', icon: 'Maximize', desc: 'Set viewport' },
      { type: 'browser_emulate_device', label: 'Emulate', icon: 'Maximize', desc: 'Emulate' },
      // Page
      { type: 'browser_screenshot', label: 'Screenshot', icon: 'Camera', desc: 'Screenshot' },
      { type: 'browser_execute_js', label: 'Exec JS', icon: 'Code', desc: 'Execute JS' },
      { type: 'browser_submit_form', label: 'Submit', icon: 'Send', desc: 'Submit form' },
      { type: 'browser_handle_dialog', label: 'Dialog', icon: 'MessageSquare', desc: 'Handle dialog' },
      { type: 'browser_highlight', label: 'Highlight', icon: 'Crosshair', desc: 'Highlight' },
      { type: 'browser_intercept_request', label: 'Intercept', icon: 'Wifi', desc: 'Intercept' },
      { type: 'browser_get_cookies', label: 'Get Cookies', icon: 'Cookie', desc: 'Get cookies' },
      { type: 'browser_set_cookie', label: 'Set Cookie', icon: 'Cookie', desc: 'Set cookie' },
      { type: 'browser_clear_cookies', label: 'Clear Cookies', icon: 'Cookie', desc: 'Clear' },
      { type: 'browser_record', label: 'Record', icon: 'Camera', desc: 'Record' },
      { type: 'custom_workflow', label: 'Custom WF', icon: 'Layers', desc: 'Custom' },
    ]
  },
  {
    category: 'Windows Automation',
    premium: true,
    icon: 'Monitor',
    items: [
      { type: 'win_start_app', label: 'Start App', icon: 'Box', desc: 'Launch app' },
      { type: 'win_connect_app', label: 'Connect', icon: 'Link', desc: 'Connect' },
      { type: 'win_close_app', label: 'Close', icon: 'RotateCcw', desc: 'Close app' },
      { type: 'win_find_window', label: 'Find Window', icon: 'Search', desc: 'Find' },
      { type: 'win_focus_window', label: 'Focus', icon: 'Target', desc: 'Focus' },
      { type: 'win_resize_window', label: 'Resize', icon: 'Maximize', desc: 'Resize' },
      { type: 'win_click', label: 'Click', icon: 'MousePointer', desc: 'Click' },
      { type: 'win_double_click', label: 'Double', icon: 'MousePointer', desc: 'Double' },
      { type: 'win_right_click', label: 'Right Click', icon: 'MousePointer', desc: 'Right' },
      { type: 'win_type_text', label: 'Type', icon: 'Type', desc: 'Type text' },
      { type: 'win_send_keys', label: 'Keys', icon: 'Code', desc: 'Send keys' },
      { type: 'win_get_text', label: 'Get Text', icon: 'AlignLeft', desc: 'Get text' },
      { type: 'win_get_element_info', label: 'Info', icon: 'Search', desc: 'Get info' },
      { type: 'win_wait_element', label: 'Wait', icon: 'Timer', desc: 'Wait elem' },
      { type: 'win_dropdown_select', label: 'Select', icon: 'ChevronDown', desc: 'Select' },
      { type: 'win_check', label: 'Check', icon: 'CheckSquare', desc: 'Toggle' },
      { type: 'win_mouse_move', label: 'Move', icon: 'Pointer', desc: 'Move' },
      { type: 'win_mouse_click', label: 'Click (XY)', icon: 'Pointer', desc: 'Click XY' },
      { type: 'win_mouse_drag', label: 'Drag', icon: 'Move', desc: 'Drag' },
      { type: 'win_screenshot', label: 'Screenshot', icon: 'Camera', desc: 'Screenshot' },
      { type: 'win_run_cmd', label: 'CMD', icon: 'Terminal', desc: 'Run CMD' },
      { type: 'win_os_action', label: 'OS Action', icon: 'Settings', desc: 'OS action' },
    ]
  },
  {
    category: 'Interaction',
    premium: true,
    icon: 'MonitorPlay',
    items: [
      { type: 'display', label: 'Display', icon: 'MonitorPlay', desc: 'Display' },
      { type: 'form_input', label: 'Form Input', icon: 'FileText', desc: 'Form' },
      { type: 'form_selection', label: 'Selection', icon: 'List', desc: 'Select' },
    ]
  },
  {
    category: 'Utils & Operations',
    premium: true,
    icon: 'Wrench',
    items: [
      { type: 'util_get_datetime', label: 'DateTime', icon: 'Clock', desc: 'Date/time' },
      { type: 'util_format_datetime', label: 'Format DT', icon: 'Settings', desc: 'Format' },
      { type: 'util_time_math', label: 'Time Math', icon: 'Target', desc: 'Math' },
      { type: 'util_pdf_to_images', label: 'PDF->Images', icon: 'Camera', desc: 'PDF' },
      { type: 'util_excel_to_csv', label: 'Excel->CSV', icon: 'Table', desc: 'Export' },
      { type: 'util_csv_to_excel', label: 'CSV->Excel', icon: 'Table', desc: 'Import' },
      { type: 'util_tsv_to_excel', label: 'TSV->Excel', icon: 'Table', desc: 'Import' },
      { type: 'util_json_to_csv', label: 'JSON->CSV', icon: 'FileText', desc: 'Convert' },
      { type: 'util_csv_to_json', label: 'CSV->JSON', icon: 'Code', desc: 'Convert' },
      { type: 'util_zip_files', label: 'Zip', icon: 'FolderSync', desc: 'Zip' },
      { type: 'util_unzip_file', label: 'Unzip', icon: 'FolderSync', desc: 'Unzip' },
      { type: 'util_base64_encode', label: 'B64 Encode', icon: 'Code', desc: 'Encode' },
      { type: 'util_base64_decode', label: 'B64 Decode', icon: 'Code', desc: 'Decode' },
    ]
  },
  {
    category: 'Excel Automation',
    premium: true,
    icon: 'Table',
    items: [
      { type: 'excel_open', label: 'Open', icon: 'Table', desc: 'Open' },
      { type: 'excel_create', label: 'Create', icon: 'FilePlus', desc: 'Create' },
      { type: 'excel_read_cell', label: 'Read Cell', icon: 'Search', desc: 'Read' },
      { type: 'excel_write_cell', label: 'Write Cell', icon: 'Type', desc: 'Write' },
      { type: 'excel_read_range', label: 'Read Range', icon: 'Table', desc: 'Range' },
      { type: 'excel_write_range', label: 'Write Range', icon: 'Table', desc: 'Range' },
      { type: 'excel_insert_row', label: 'Insert', icon: 'Plus', desc: 'Insert' },
      { type: 'excel_delete_row', label: 'Delete', icon: 'Trash2', desc: 'Delete' },
      { type: 'excel_format_cells', label: 'Format', icon: 'Settings', desc: 'Format' },
      { type: 'excel_create_chart', label: 'Chart', icon: 'BarChart3', desc: 'Chart' },
      { type: 'excel_save', label: 'Save', icon: 'Save', desc: 'Save' },
      { type: 'excel_close', label: 'Close', icon: 'X', desc: 'Close' },
    ]
  },
  {
    category: 'Logical Modules',
    premium: true,
    icon: 'GitBranch',
    items: [
      { type: 'logic_if', label: 'If/Else', icon: 'GitBranch', desc: 'If/else' },
      { type: 'logic_switch', label: 'Switch', icon: 'Network', desc: 'Switch' },
      { type: 'logic_compare', label: 'Compare', icon: 'Target', desc: 'Compare' },
      { type: 'logic_and', label: 'AND', icon: 'Link', desc: 'AND' },
      { type: 'logic_or', label: 'OR', icon: 'Layers', desc: 'OR' },
      { type: 'logic_not', label: 'NOT', icon: 'Scissors', desc: 'NOT' },
      { type: 'logic_set_var', label: 'Set Var', icon: 'FileText', desc: 'Set var' },
      { type: 'logic_for_each', label: 'For Each', icon: 'Repeat', desc: 'Loop' },
      { type: 'logic_while', label: 'While', icon: 'RotateCcw', desc: 'While' },
      { type: 'logic_break', label: 'Break', icon: 'XCircle', desc: 'Break' },
      { type: 'logic_continue', label: 'Continue', icon: 'ArrowRight', desc: 'Continue' },
      { type: 'logic_retry', label: 'Retry', icon: 'RefreshCw', desc: 'Retry' },
      { type: 'logic_try_catch', label: 'Try/Catch', icon: 'Zap', desc: 'Try' },
      { type: 'flow_parallel', label: 'Parallel', icon: 'Network', desc: 'Parallel' },
      { type: 'flow_wait', label: 'Wait', icon: 'Timer', desc: 'Wait' },
      { type: 'flow_subworkflow', label: 'Subworkflow', icon: 'Box', desc: 'Sub WF' },
      { type: 'end', label: 'End', icon: 'CheckCircle', desc: 'End' },
      { type: 'ds_list', label: 'Array', icon: 'List', desc: 'Array' },
      { type: 'ds_dict', label: 'Object', icon: 'Hash', desc: 'Object' },
      { type: 'ds_string', label: 'String', icon: 'Type', desc: 'String' },
      { type: 'ds_set', label: 'Set', icon: 'Target', desc: 'Set' },
      { type: 'ds_stack_queue', label: 'Queue', icon: 'Layers', desc: 'Queue' },
      { type: 'ds_filter', label: 'Filter', icon: 'Filter', desc: 'Filter' },
      { type: 'ds_map', label: 'Map', icon: 'Layers', desc: 'Map' },
      { type: 'ds_sort', label: 'Sort', icon: 'List', desc: 'Sort' },
      { type: 'ds_unique', label: 'Unique', icon: 'Target', desc: 'Unique' },
      { type: 'ds_find', label: 'Find', icon: 'Search', desc: 'Find' },
      { type: 'ds_count', label: 'Count', icon: 'Hash', desc: 'Count' },
      { type: 'ds_group_by', label: 'Group', icon: 'FolderSync', desc: 'Group' },
      { type: 'ds_merge', label: 'Merge', icon: 'Link', desc: 'Merge' },
      { type: 'ds_split', label: 'Split', icon: 'Scissors', desc: 'Split' },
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
  RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter, FilePlus, BarChart3, Trash2, Wrench, Monitor, Plus, X, Server, FileSpreadsheet
};

const getCategoryColor = (category) => {
  if (category.includes('MCP') || category.includes('Model Context')) return { bg: 'rgba(16, 124, 65, 0.15)', color: '#107c41' };
  if (category.includes('Triggers')) return { bg: 'var(--rose-soft)', color: 'var(--rose)' };
  if (category.includes('Agentic')) return { bg: '#a78bfa22', color: '#a78bfa' };
  if (category.includes('Code')) return { bg: 'var(--success-soft)', color: 'var(--success)' };
  if (category.includes('Tools')) return { bg: '#fbbf2422', color: '#fbbf24' };
  if (category.includes('Browser')) return { bg: '#22d3ee22', color: '#22d3ee' };
  if (category.includes('Windows')) return { bg: '#f87171' + '22', color: '#f87171' };
  if (category.includes('Interaction')) return { bg: '#fb923c22', color: '#fb923c' };
  if (category.includes('Utils')) return { bg: '#60a5fa22', color: '#60a5fa' };
  if (category.includes('Excel')) return { bg: '#34d39922', color: '#34d399' };
  if (category.includes('Logical')) return { bg: '#c084fc22', color: '#c084fc' };
  return { bg: 'var(--input-bg)', color: 'var(--text-main)' };
};

export default function PremiumSidebar({ width, onAddNode }) {
  const [search, setSearch] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});

  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const onDragStart = (event, action) => {
    event.dataTransfer.effectAllowed = 'copy';
    if (action) {
      const payload = JSON.stringify({
        ...action,
        label: action.label,
        type: action.type,
        icon: action.icon,
        desc: action.desc || 'Configure',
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
        desc: action.desc || 'Configure',
        action: action.type,
      };
    }
  };

  return (
    <div className="library" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--panel-bg)' }}>
      <div className="library-content" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: '10px 8px 0 8px', gap: '0px' }}>
        <div style={{ 
          marginBottom: '0px', 
          position: 'relative', 
          display: 'block',
          padding: '8px',
          background: 'transparent',
          border: 'none',
          borderRadius: '0px',
          borderBottom: '2px solid var(--rose)66',
          paddingBottom: '8px'
        }}>
          <Search size={13} style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', color: 'var(--rose)', pointerEvents: 'none', zIndex: 1 }} />
          <input 
            placeholder="Search actions..." 
            aria-label="Search" 
            value={search} 
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 32px 8px 34px',
              background: 'var(--panel-bg)',
              border: '1px solid var(--rose)44',
              borderRadius: '4px',
              fontSize: '11px',
              color: 'var(--text-main)',
              outline: 'none',
              transition: 'all 0.2s ease',
              boxSizing: 'border-box',
              fontWeight: 500,
              paddingLeft: '34px'
            }}
            onFocus={e => {
              e.currentTarget.style.borderColor = 'var(--rose)88';
              e.currentTarget.style.background = 'var(--bg-color)';
              e.currentTarget.style.boxShadow = '0 0 0 3px var(--rose)15';
            }}
            onBlur={e => {
              e.currentTarget.style.borderColor = 'var(--rose)44';
              e.currentTarget.style.background = 'var(--panel-bg)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute',
                right: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'var(--rose)22',
                border: '1px solid var(--rose)44',
                cursor: 'pointer',
                color: 'var(--rose)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px 6px',
                fontSize: '11px',
                borderRadius: '3px',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--rose)44';
                e.currentTarget.style.borderColor = 'var(--rose)66';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'var(--rose)22';
                e.currentTarget.style.borderColor = 'var(--rose)44';
              }}
            >
              ✕
            </button>
          )}
        </div>
        
        {NODE_TYPES.map(module => { 
          const actions = module.items.filter(a => a.label.toLowerCase().includes(search.toLowerCase())); 
          if (!actions.length) return null;
          const isExpanded = expandedCategories[module.category] !== false;
          const colors = getCategoryColor(module.category);
          const IconComp = ICONS[module.icon] || Zap;
          
          return (
            <section key={module.category} style={{ marginBottom: '2px' }}>
              <div 
                className="category-label premium-category"
                onClick={() => toggleCategory(module.category)}
                style={{ 
                  cursor: 'pointer',
                  background: `linear-gradient(135deg, ${colors.bg}, ${colors.bg}cc)`,
                  border: `1px solid ${colors.color}33`,
                  color: colors.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '4px',
                  fontWeight: 600,
                  fontSize: '10px',
                  transition: 'all 0.2s ease',
                  userSelect: 'none'
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IconComp size={12} />
                  {module.category}
                </span>
                <ChevronDown 
                  size={12} 
                  style={{ 
                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.25s ease'
                  }} 
                />
              </div>
              
              {isExpanded && (
                <div className="category-items" style={{
                  marginTop: '3px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  animation: 'slideDown 0.3s ease'
                }}>
                  {actions.map(a => {
                    const IconComp = ICONS[a.icon] || Globe;
                    return (
                      <button 
                        className="node-choice premium-node" 
                        key={a.label}
                        draggable
                        onDragStart={(e) => onDragStart(e, a)}
                        onClick={() => {
                          if (onAddNode) {
                            onAddNode({ 
                              ...a,
                              label: a.label, 
                              type: a.type, 
                              icon: a.icon, 
                              desc: a.desc || 'Configure', 
                              action: a.type 
                            });
                          }
                        }}
                        style={{
                          background: 'var(--input-bg)',
                          border: `1px solid ${colors.color}22`,
                          borderRadius: '3px',
                          padding: '7px 8px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'left',
                          minHeight: '32px'
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = colors.bg + '22';
                          e.currentTarget.style.borderColor = colors.color + '66';
                          e.currentTarget.style.transform = 'translateX(1px)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'var(--input-bg)';
                          e.currentTarget.style.borderColor = colors.color + '22';
                          e.currentTarget.style.transform = 'translateX(0px)';
                        }}
                      >
                        <span style={{ 
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '26px',
                          height: '26px',
                          background: colors.bg,
                          color: colors.color,
                          borderRadius: '3px',
                          flexShrink: 0
                        }}>
                          <IconComp size={12} />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {a.label}
                          </div>
                          <div style={{ fontSize: '9px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {a.desc}
                          </div>
                        </div>
                        <Plus size={11} style={{ color: 'var(--text-muted)', flexShrink: 0, opacity: 0.5 }} />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ); 
        })}
      </div>
      
      <div className="library-footer" style={{ 
        padding: '8px 10px', 
        borderTop: '1px solid var(--border-color)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        fontSize: '9px'
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
          <Crown size={10} style={{ color: 'var(--rose)' }} />
          Premium
        </span>
        <ArrowUpRight size={10} color="var(--text-muted)" />
      </div>

      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-4px);
            height: 0;
          }
          to {
            opacity: 1;
            transform: translateY(0px);
            height: auto;
          }
        }
      `}</style>
    </div>
  );
}