import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Play, Clock, Network, UserCheck, Terminal, Globe, Database, Save,
  MessageSquare, Cpu, MemoryStick, Send, Search, PenTool, Sparkles,
  FolderSync, Webhook, Link, Code, Settings, Layers, GitBranch,
  FileText, Scissors, Zap, MousePointer, Type, Camera, Timer,
  ChevronDown, Table, Box, AlignLeft, Repeat, MonitorPlay,
  RotateCcw, ArrowLeft, ArrowRight, Maximize, Upload, CheckSquare,
  Target, List, Hash, Eye, Cookie, Wifi, Crosshair, SquareCode,
  RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter
} from 'lucide-react';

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
      { type: 'chain',             label: 'LLM Chain',          icon: 'Sparkles'    },
      { type: 'structured_output', label: 'Structured Output',  icon: 'AlignLeft'   },
      { type: 'document',          label: 'Document Loader',    icon: 'FileText'    },
      { type: 'text_splitter',     label: 'Text Splitter',      icon: 'Scissors'    },
      { type: 'embeddings',        label: 'Embeddings',         icon: 'Zap'         },
      { type: 'retriever',         label: 'Vector Retriever',   icon: 'Search'      },
      { type: 'memory',            label: 'Chat Memory',        icon: 'MemoryStick' },
    ]
  },
  {
    category: 'LangGraph & Agents',
    items: [
      { type: 'langgraph_tool',   label: 'Agent Tool Node',    icon: 'PenTool'   },
      { type: 'langgraph_router', label: 'Conditional Router', icon: 'GitBranch' },
      { type: 'state_manager',    label: 'State Manager',      icon: 'Layers'    },
      { type: 'send_map',         label: 'Fan-Out / Map',      icon: 'Network'   },
      { type: 'checkpoint',       label: 'Checkpoint',         icon: 'Save'      },
      { type: 'human',            label: 'Human Approval',     icon: 'UserCheck' },
      { type: 'subagent',         label: 'Worker Subagent',    icon: 'Cpu'       },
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
      { type: 'http',       label: 'HTTP Request',   icon: 'Globe'     },
      { type: 'database',   label: 'SQL Database',   icon: 'Database'  },
      { type: 'readfile',   label: 'File Operations',icon: 'FolderSync'},
      { type: 'webscraper', label: 'Web Scraper',    icon: 'Link'      },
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
      { type: 'browser_close',           label: 'Close Browser',       icon: 'RotateCcw'},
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
  RotateCcw, ArrowLeft, ArrowRight, Maximize, Upload, CheckSquare,
  Target, List, Hash, Eye, Cookie, Wifi, Crosshair, SquareCode,
  RefreshCw, Pointer, ChevronsDown, Move, XCircle, Filter
};

function DraggableNode({ item }) {
  const [hovered, setHovered] = useState(false);
  const Icon = ICONS[item.icon] || Globe;

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/reactflow', JSON.stringify({
          ...item,
          color: 'var(--text-main)',
          desc: 'Configure this action in the properties panel.'
        }));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: '9px',
        padding: '6px 10px', borderRadius: '6px', cursor: 'grab',
        fontSize: '12px', fontWeight: 500, color: 'var(--text-main)',
        border: hovered ? '1px solid var(--border-color)' : '1px solid transparent',
        background: hovered ? 'var(--input-bg)' : 'transparent',
        transition: 'all 0.1s', userSelect: 'none', marginBottom: '2px',
      }}
    >
      <Icon size={12} strokeWidth={1.8} color="#000000" style={{ flexShrink: 0 }} />
      <span style={{ lineHeight: 1 }}>{item.label}</span>
    </div>
  );
}

export default function Sidebar({ nodes = [], edges = [], onLoadTemplate, templates = [], workflows = [] }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedCat, setExpandedCat] = useState(null);
  const [hoveredCat, setHoveredCat] = useState(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const categoryRefs = useRef({});

  const handleMouseEnterCat = (i) => {
    setHoveredCat(i);
    if (categoryRefs.current[i]) {
      const rect = categoryRefs.current[i].getBoundingClientRect();
      setFlyoutPos({ top: rect.top, left: rect.right });
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', height: '100%', zIndex: 20 }}>

      {/* Narrow category list */}
      <div style={{
        width: isExpanded ? '200px' : '100%', borderRight: '1px solid var(--border-color)',
        backgroundColor: 'var(--panel-bg)', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{
          padding: '10px 14px', borderBottom: '1px solid var(--border-color)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Actions
          </span>
          <span
            onClick={() => { setIsExpanded(!isExpanded); }}
            style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '5px' }}
          >
            {isExpanded ? 'X' : 'All'}
          </span>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
          {[...NODE_TYPES, ...(workflows && workflows.length > 0 ? [{
            category: 'Run Subflow',
            items: workflows.map(wf => ({ type: 'run_subflow', label: wf.name, icon: 'Zap', desc: 'Runs ' + wf.name, subflowId: wf.id }))
          }] : [])].map((group, i) => {
            const isOpen = expandedCat === i;
            const isHov = hoveredCat === i;
            return (
                <div key={i} ref={el => categoryRefs.current[i] = el}>
                  <div
                    onClick={() => setExpandedCat(isOpen ? null : i)}
                    onMouseEnter={() => handleMouseEnterCat(i)}
                    onMouseLeave={() => setHoveredCat(null)}
                    style={{
                      padding: '8px 14px', display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', cursor: 'pointer',
                      background: isOpen || isHov ? 'var(--input-bg)' : 'transparent', position: 'relative',
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main)' }}>
                      {group.category}
                    </span>
                    <span style={{
                      fontSize: '10px', color: 'var(--text-muted)',
                      transform: isOpen ? 'rotate(90deg)' : 'none',
                      transition: 'transform 0.15s', display: 'inline-block'
                    }}>&#9654;</span>

                    {/* Hover flyout with Portal to escape overflow */}
                    {isHov && !isOpen && !isExpanded && createPortal(
                      <div style={{
                        position: 'fixed', top: flyoutPos.top, left: flyoutPos.left + 6,
                        width: '230px', background: 'var(--panel-bg)', border: '1px solid var(--border-color)',
                        borderRadius: '8px', boxShadow: 'var(--shadow-md)',
                        padding: '8px', zIndex: 99999,
                      }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: '6px', padding: '0 2px' }}>
                          {group.category}
                        </div>
                        {group.items.map((item, j) => <DraggableNode item={item} key={j} />)}
                      </div>,
                      document.body
                    )}
                  </div>

                  {/* Inline accordion */}
                  {isOpen && !isExpanded && (
                    <div style={{ padding: '2px 8px 6px 18px', borderBottom: '1px solid var(--border-color)' }}>
                      {group.items.map((item, j) => <DraggableNode item={item} key={j} />)}
                    </div>
                  )}
                </div>
            );
          })}
        </div>

      </div>

      {/* Expanded "All Actions" panel */}
      {isExpanded && (
        <div style={{
          position: 'absolute', left: '100%', top: 0, zIndex: 100,
          width: '240px', height: '100%', background: 'var(--panel-bg)', color: 'var(--text-main)',
          borderRight: '1px solid var(--border-color)', overflowY: 'auto',
          padding: '12px', animation: 'slideIn 0.2s ease',
          boxShadow: '4px 0 16px rgba(0,0,0,0.05)'
        }}>

          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '12px' }}>
            All Actions
          </div>
          {[...NODE_TYPES, ...(workflows && workflows.length > 0 ? [{
            category: 'Run Subflow',
            items: workflows.map(wf => ({ type: 'run_subflow', label: wf.name, icon: 'Zap', desc: 'Runs ' + wf.name, subflowId: wf.id }))
          }] : [])].map((group, i) => (
            <div key={i} style={{ marginBottom: '16px' }}>
              <div style={{
                fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: '0.6px',
                marginBottom: '4px', paddingBottom: '4px', borderBottom: '1px solid var(--border-color)'
              }}>
                {group.category}
              </div>
              {group.items.map((item, j) => <DraggableNode item={item} key={j} />)}
            </div>
          ))}
        </div>
      )}


      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
      `}</style>
    </div>
  );
}
