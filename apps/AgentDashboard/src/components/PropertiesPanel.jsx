import React, { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Settings, Globe, Sparkles, MessageSquare, Key, Activity,
  MousePointer, Type, Camera, Timer, ChevronDown, Code, Send,
  Search, CheckCircle, Loader, AlertCircle, Info, Eye, EyeOff,
  Copy, Crosshair, Upload, Hash, Cookie, Wifi, Move, Maximize,
  ArrowLeft, ArrowRight, RefreshCw, Target, CheckSquare, List,
  Trash2, Maximize2, Minimize2, Server, Zap, Monitor, Bot, Cpu, Scissors,
  FileSpreadsheet, Play, CheckCircle2, ExternalLink, Database, Folder, Table, FileText
} from 'lucide-react';

const DEFAULT_LLM_PYTHON_CODE = `# Custom Python LLM Caller
# You have direct access to:
#   prompt    - Processed user prompt string (with [variables] resolved)
#   context   - Dictionary containing all upstream outputs & workflow context
#   api_key   - API Key entered in LLM Settings
#   model     - Model name entered in LLM Settings

def execute(prompt, context=None):
    """
    Write any function here to call an LLM:
    - OpenAI, Anthropic, LiteLLM, Ollama, Groq, Bedrock, HuggingFace, etc.
    Return string or dict.
    """
    import os
    
    # Example using OpenAI (or replace with requests / litellm / ollama):
    # from openai import OpenAI
    # client = OpenAI(api_key=api_key or os.getenv("OPENAI_API_KEY"))
    # resp = client.chat.completions.create(
    #     model=model or "gpt-4o",
    #     messages=[{"role": "user", "content": prompt}]
    # )
    # return resp.choices[0].message.content
    
    return f"Custom LLM executed successfully on prompt: {prompt}"

# Assign return value to output
output = execute(prompt, context)
`;

// ── Base styles ───────────────────────────────────────────────────────────────

const S = {
  inp: {
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 12px', borderRadius: '6px', fontSize: '13px',
    outline: 'none', width: '100%', fontFamily: 'inherit',
    transition: 'border-color 0.15s, box-shadow 0.15s', boxSizing: 'border-box'
  },
  lbl: {
    fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.5px',
    display: 'flex', alignItems: 'center', gap: '5px'
  },
  fld: { display: 'flex', flexDirection: 'column', gap: '6px' },
  hint: { fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.5 },
  divider: { border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' },
  sectionHead: {
    fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.6px',
    padding: '10px 0 6px',
  },
  mono: {
    fontFamily: 'SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '12px', resize: 'vertical',
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 12px', borderRadius: '6px', outline: 'none', width: '100%', boxSizing: 'border-box', lineHeight: 1.5
  },
  codeBlk: {
    fontFamily: 'SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '12px', resize: 'vertical',
    background: '#111827', color: '#f3f4f6', border: '1px solid var(--border-color)',
    padding: '10px 12px', borderRadius: '6px', outline: 'none', width: '100%', boxSizing: 'border-box', lineHeight: 1.5
  },
  spin: { animation: 'sp 1s linear infinite' }
};

// Global keyframes (injected once)
if (typeof document !== 'undefined' && !document.getElementById('ep-spin')) {
  const s = document.createElement('style'); s.id = 'ep-spin';
  s.textContent = '@keyframes sp{to{transform:rotate(360deg)}}';
  document.head?.appendChild(s);
}

// ── Picker Button — Dashboard controls the extension remotely ─────────────────


function PickerButton({ onPicked, nodeId }) {
  const [st, setSt] = useState('idle'); // idle | pending | active | done | error
  const [msg, setMsg] = useState('');
  const sseRef = useRef(null);

  const start = async () => {
    setSt('pending');
    setMsg('');

    // 1. Open SSE stream to listen for element_picked + picker_status
    const es = new EventSource('http://localhost:3000/api/stream');
    sseRef.current = es;

    es.addEventListener('picker_status', (e) => {
      const d = JSON.parse(e.data);
      if (d.status === 'active') {
        setSt('active');
        setMsg(d.tabUrl ? `Picking on: ${new URL(d.tabUrl).hostname}` : 'Picking on website...');
      }
      if (d.status === 'idle' && st !== 'done') {
        setSt('idle');
      }
      if (d.status === 'error') {
        setSt('error');
        setMsg(d.message || 'No website tab found.');
        setTimeout(() => { setSt('idle'); setMsg(''); }, 4000);
      }
    });

    es.addEventListener('element_picked', (e) => {
      const d = JSON.parse(e.data);
      if (!nodeId || d.nodeId === nodeId || !d.nodeId) {
        onPicked(d.selector, d.label);
        setSt('done');
        setMsg('');
        es.close(); sseRef.current = null;
        setTimeout(() => setSt('idle'), 3000);
      }
    });

    // 2. Tell server to fire activate_picker SSE to extension
    try {
      await fetch('http://localhost:3000/api/activate-picker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: nodeId || null })
      });
    } catch (err) {
      setSt('error');
      setMsg('Server not running at localhost:3000');
      es.close(); sseRef.current = null;
      setTimeout(() => { setSt('idle'); setMsg(''); }, 4000);
    }

    // Auto-cancel after 90s
    setTimeout(() => {
      if (sseRef.current) { sseRef.current.close(); sseRef.current = null; setSt('idle'); }
    }, 90000);
  };

  const cancel = async () => {
    if (sseRef.current) { sseRef.current.close(); sseRef.current = null; }
    setSt('idle'); setMsg('');
    await fetch('http://localhost:3000/api/deactivate-picker', { method: 'POST' }).catch(() => {});
  };

  if (st === 'error') return (
    <span style={{ fontSize: '10.5px', color: '#6b7280', fontWeight: 500, flexShrink: 0 }}>{msg}</span>
  );

  if (st === 'pending') return (
    <button onClick={cancel} style={{
      padding: '2px 6px', background: '#3b82f6', border: 'none',
      borderRadius: 0, fontSize: '10px', fontWeight: 600, color: '#fff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
    }}>
      <Loader size={10} style={{ animation: 'sp 1s linear infinite' }} />
      Activating...
    </button>
  );

  if (st === 'active') return (
    <button onClick={cancel} style={{
      padding: '2px 6px', background: '#3b82f6', border: 'none',
      borderRadius: 0, fontSize: '10px', fontWeight: 600, color: '#fff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
    }}>
      <Loader size={10} style={{ animation: 'sp 1s linear infinite' }} />
      {msg || 'Picking...'} (cancel)
    </button>
  );

  if (st === 'done') return (
    <span style={{ fontSize: '11px', fontWeight: 600, color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
      <CheckCircle size={11} /> Captured
    </span>
  );

  return (
    <button onClick={start} style={{
      padding: '2px 6px', background: 'var(--border-color)', border: 'none',
      borderRadius: 0, fontSize: '10px', fontWeight: 600, color: 'var(--text-main)',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
      flexShrink: 0, whiteSpace: 'nowrap'
    }}>
      <Crosshair size={10} /> Pick
    </button>
  );
}

// ── Selector Field ────────────────────────────────────────────────────────────

function SelField({ label, name, value, onChange, ph = '#my-btn, .submit, input[name="q"]', nodeId }) {
  const [lbl2, setLbl2] = useState('');
  return (
    <div style={S.fld}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
        <label style={S.lbl}><MousePointer size={10} /> {label}</label>
        <PickerButton nodeId={nodeId} onPicked={(sel, el) => { setLbl2(el || ''); onChange({ target: { name, value: sel } }); }} />
      </div>
      <input type="text" name={name} value={value} onChange={onChange} placeholder={ph} style={S.inp} />
      {lbl2 && <span style={{ fontSize: '10.5px', color: '#374151', fontWeight: 500 }}>Picked: "{lbl2}"</span>}
    </div>
  );
}

// ── Password Field ────────────────────────────────────────────────────────────

function PwdField({ label, name, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div style={S.fld}>
      <label style={S.lbl}><Key size={10} /> {label}</label>
      <div style={{ position: 'relative' }}>
        <input type={show ? 'text' : 'password'} name={name} value={value || ''} onChange={onChange}
          placeholder="••••••••" style={{ ...S.inp, paddingRight: '32px' }} />
        <button onClick={() => setShow(!show)} style={{
          position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
          background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', display: 'flex', padding: 0
        }}>
          {show ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
      </div>
    </div>
  );
}

// ── Row helper (two fields side by side) ─────────────────────────────────────

function Row({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>{children}</div>;
}

// ── Section divider with title ────────────────────────────────────────────────

function Sec({ title }) {
  return (
    <>
      <hr style={S.divider} />
      <div style={S.sectionHead}>{title}</div>
    </>
  );
}

// ── Field block (padding wrapper) ─────────────────────────────────────────────

function Fields({ children }) {
  return <div style={{ padding: '0 0 14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>{children}</div>;
}

// ── Label + input shorthand ───────────────────────────────────────────────────

function F({ label, icon: Icon, children }) {
  return (
    <div style={S.fld}>
      {label && <label style={S.lbl}>{Icon && <Icon size={10} />} {label}</label>}
      {children}
    </div>
  );
}

// ── MCP Node Configuration Section ───────────────────────────────────────────

function McpConfigSection({ d, ch, set, showToast }) {
  const [testStatus, setTestStatus] = useState('idle'); // idle | running | done | error
  const [testOutput, setTestOutput] = useState(null);

  const serverId = d.mcpServer || 'excel';
  const mode = d.mcpMode || (d.mcpTool && d.mcpTool !== 'all' ? 'direct' : 'provider');

  const runTest = async () => {
    setTestStatus('running');
    setTestOutput(null);
    try {
      const toolToRun = d.mcpTool || (serverId === 'excel' ? 'list_sheets' : 'read_file');
      let args = {};
      if (d.mcpArguments) {
        try { args = JSON.parse(d.mcpArguments); } catch (e) { args = {}; }
      }
      if (d.workbookPath) args.workbookPath = d.workbookPath;
      if (d.filePath) args.filePath = d.filePath;
      if (d.sheet) args.sheet = d.sheet;
      if (d.range) args.range = d.range;
      if (d.cell) args.cell = d.cell;
      if (d.value !== undefined && d.value !== '') args.value = d.value;
      if (d.formula) args.formula = d.formula;
      if (d.tableName) args.tableName = d.tableName;
      if (d.macroName) args.macroName = d.macroName;
      if (d.sheetName) args.sheetName = d.sheetName;

      const res = await fetch('http://localhost:8000/mcp/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          server_id: serverId,
          tool: toolToRun,
          arguments: args
        })
      });
      const data = await res.json();
      setTestStatus(data.success ? 'done' : 'error');
      setTestOutput(data);
    } catch (err) {
      setTestStatus('error');
      setTestOutput({ success: false, error: err.message });
    }
  };

  return (
    <>
      <Sec title="Model Context Protocol (MCP) Configuration" />
      <Fields>
        {/* Server Selection */}
        <F label="MCP Server Selection" icon={Server}>
          <select 
            name="mcpServer" 
            value={serverId} 
            onChange={(e) => {
              ch(e);
              const sid = e.target.value;
              if (sid === 'excel') {
                set('label', 'Excel MCP');
                set('icon', 'FileSpreadsheet');
                set('mcpTool', 'get_values');
                set('outputVar', 'excel_data');
              } else if (sid === 'playwright') {
                set('label', 'Playwright MCP');
                set('icon', 'Globe');
                set('mcpTool', 'navigate');
                set('outputVar', 'browser_data');
              } else if (sid === 'mssql') {
                set('label', 'SQL Server MCP');
                set('icon', 'Database');
                set('mcpTool', 'execute_query');
                set('outputVar', 'sql_records');
              } else if (sid === 'sqlite') {
                set('label', 'SQLite MCP');
                set('icon', 'Database');
                set('mcpTool', 'read_query');
                set('outputVar', 'sql_data');
              } else if (sid === 'filesystem') {
                set('label', 'Filesystem MCP');
                set('icon', 'Folder');
                set('mcpTool', 'read_file');
                set('outputVar', 'file_data');
              }
            }} 
            style={{ ...S.inp, fontWeight: 600 }}
          >
            <option value="excel">Excel Automation MCP (sbroenne/mcp-server-excel)</option>
            <option value="mssql">SQL Server & Database MCP (SSMS Kunal_DB)</option>
            <option value="playwright">Invisible Playwright MCP (Browser)</option>
            <option value="filesystem">Local Filesystem MCP</option>
            <option value="sqlite">SQLite Database MCP</option>
            <option value="aws-documentation">AWS Documentation Server</option>
            <option value="fetch">Web Fetch & Markdown Search MCP</option>
            <option value="github">GitHub MCP Server</option>
          </select>
        </F>

        {/* Server Info Card */}
        <div style={{
          background: 'var(--input-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '6px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: serverId === 'excel' ? '#107c41' : 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '5px' }}>
              {serverId === 'excel' && <FileSpreadsheet size={13} color="#107c41" />}
              {serverId === 'mssql' && <Database size={13} color="#ea580c" />}
              {serverId === 'playwright' && <Globe size={13} color="#ec4899" />}
              {serverId === 'sqlite' && <Database size={13} color="#8b5cf6" />}
              {serverId === 'filesystem' && <Folder size={13} color="#10b981" />}
              {serverId === 'excel' ? 'Excel MCP Server (sbroenne)' : serverId === 'mssql' ? 'SQL Server & Database MCP' : serverId.toUpperCase()}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#10b981', fontWeight: 600 }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span> Connected
            </span>
          </div>

          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            {serverId === 'excel' && 'Native Microsoft Excel automation server (sbroenne/mcp-server-excel). Controls spreadsheets, ranges, tables, formulas, Power Query, and macros.'}
            {serverId === 'mssql' && 'Enterprise SQL Server (SSMS), Kunal_DB, PostgreSQL, MySQL database connection for queries, tables, and schemas.'}
            {serverId === 'playwright' && 'Invisible browser automation server with accessibility-tree snapshots and stealth navigation.'}
            {serverId === 'sqlite' && 'SQLite database query protocol for fast local database reads and writes.'}
            {serverId === 'filesystem' && 'Direct filesystem access protocol for reading and modifying files securely.'}
            {!['excel', 'mssql', 'playwright', 'sqlite', 'filesystem'].includes(serverId) && 'Model Context Protocol server integrated into workflow engine.'}
          </span>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
            <span style={{ fontFamily: 'monospace' }}>
              {serverId === 'excel' ? 'npx @sbroenne/mcp-server-excel' : 'uvx mcp-server'}
            </span>
            {serverId === 'excel' && (
              <a 
                href="https://github.com/sbroenne/mcp-server-excel" 
                target="_blank" 
                rel="noreferrer" 
                style={{ color: '#107c41', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}
              >
                GitHub <ExternalLink size={10} />
              </a>
            )}
          </div>
        </div>

        {/* Operating Mode Selector */}
        <div style={S.fld}>
          <label style={S.lbl}><Activity size={10} /> Node Mode</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', background: 'var(--input-bg)', padding: '4px', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
            <button
              type="button"
              onClick={() => { set('mcpMode', 'provider'); set('mcpTool', 'all'); }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px',
                padding: '8px 6px', fontSize: '10.5px', fontWeight: 600, border: 'none', cursor: 'pointer',
                background: mode === 'provider' ? 'var(--rose)' : 'transparent',
                color: mode === 'provider' ? '#ffffff' : 'var(--text-muted)',
                borderRadius: '3px', transition: 'all 0.15s ease'
              }}
            >
              <span>LLM Tool Provider</span>
              <span style={{ fontSize: '8.5px', opacity: 0.85 }}>All Tools for Agent</span>
            </button>
            <button
              type="button"
              onClick={() => { set('mcpMode', 'direct'); if (d.mcpTool === 'all' || !d.mcpTool) set('mcpTool', serverId === 'excel' ? 'get_values' : 'read_file'); }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px',
                padding: '8px 6px', fontSize: '10.5px', fontWeight: 600, border: 'none', cursor: 'pointer',
                background: mode === 'direct' ? '#10b981' : 'transparent',
                color: mode === 'direct' ? '#ffffff' : 'var(--text-muted)',
                borderRadius: '3px', transition: 'all 0.15s ease'
              }}
            >
              <span>Direct Execution</span>
              <span style={{ fontSize: '8.5px', opacity: 0.85 }}>Run Single Action</span>
            </button>
          </div>
        </div>

        {mode === 'provider' && (
          <div style={{ padding: '10px', background: 'var(--input-bg)', borderRadius: '4px', border: '1px solid var(--border-color)', fontSize: '10.5px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <strong style={{ color: 'var(--text-main)', display: 'block', marginBottom: '4px' }}>Connect to LLM / Agent:</strong>
            Connect this node to an LLM node (<code style={{ background: 'var(--bg-color)', padding: '1px 4px' }}>Chain</code>) or Agent node (<code style={{ background: 'var(--bg-color)', padding: '1px 4px' }}>DeepAgent</code>).
            The AI model will autonomously discover and invoke all tools from this MCP server!
          </div>
        )}

        {mode === 'direct' && (
          <>
            {/* Tool Selection */}
            <F label="Select MCP Tool" icon={Code}>
              <select name="mcpTool" value={d.mcpTool || (serverId === 'excel' ? 'get_values' : 'read_file')} onChange={ch} style={S.inp}>
                {serverId === 'excel' && (
                  <>
                    <optgroup label="Range & Cells">
                      <option value="get_values">get_values — Read Range (2D Array)</option>
                      <option value="set_values">set_values — Write Values / 2D Array to Range</option>
                      <option value="read_cell">read_cell — Read Single Cell Value</option>
                      <option value="write_cell">write_cell — Write to Single Cell</option>
                      <option value="get_formulas">get_formulas — Read Formulas in Range</option>
                      <option value="set_formulas">set_formulas — Set Range Formula (=SUM...)</option>
                    </optgroup>
                    <optgroup label="Excel Tables">
                      <option value="create_table">create_table — Convert Range to Excel Table</option>
                      <option value="read_table">read_table — Read Table Rows as JSON Records</option>
                    </optgroup>
                    <optgroup label="Worksheets & Workbook">
                      <option value="list_sheets">list_sheets — List Worksheet Names</option>
                      <option value="add_sheet">add_sheet — Create New Worksheet</option>
                      <option value="open_workbook">open_workbook — Open Excel (.xlsx) File</option>
                      <option value="save_workbook">save_workbook — Save Active Workbook</option>
                    </optgroup>
                    <optgroup label="Advanced Automation">
                      <option value="run_macro">run_macro — Run VBA Macro</option>
                      <option value="refresh_power_query">refresh_power_query — Refresh Power Query</option>
                    </optgroup>
                  </>
                )}
                {serverId === 'playwright' && (
                  <>
                    <option value="navigate">navigate — Go to Webpage URL</option>
                    <option value="click">click — Click Element Locator</option>
                    <option value="fill">fill — Type Text into Input</option>
                    <option value="screenshot">screenshot — Capture Page Screenshot</option>
                    <option value="get_accessibility_snapshot">get_accessibility_snapshot — Inspect Accessibility Tree</option>
                  </>
                )}
                {serverId === 'filesystem' && (
                  <>
                    <option value="read_file">read_file — Read File Contents</option>
                    <option value="write_file">write_file — Write File</option>
                    <option value="list_directory">list_directory — List Directory Items</option>
                  </>
                )}
                {serverId === 'mssql' && (
                  <>
                    <option value="execute_query">execute_query — Execute SQL Query (SELECT, UPDATE)</option>
                    <option value="list_tables">list_tables — List All Database Tables</option>
                    <option value="describe_table">describe_table — Get Table Schema Columns</option>
                  </>
                )}
                {serverId === 'sqlite' && (
                  <>
                    <option value="read_query">read_query — Execute SQL SELECT</option>
                    <option value="write_query">write_query — Execute SQL Write</option>
                  </>
                )}
                {serverId === 'aws-documentation' && (
                  <>
                    <option value="search_aws_documentation">search_aws_documentation — Search AWS Docs</option>
                    <option value="get_aws_service_guide">get_aws_service_guide — Get Service Guide</option>
                  </>
                )}
                {serverId === 'fetch' && (
                  <>
                    <option value="fetch">fetch — Fetch URL to Clean Markdown</option>
                  </>
                )}
              </select>
            </F>

            {/* Dynamic Parameter Inputs */}
            {serverId === 'excel' && (
              <>
                <F label="Workbook File Path" icon={FileText}>
                  <input type="text" name="workbookPath" placeholder="C:/data/report.xlsx or [file_variable] (optional)" value={d.workbookPath || ''} onChange={ch} style={S.inp} />
                </F>

                <Row>
                  <F label="Sheet Name">
                    <input type="text" name="sheet" placeholder="Sheet1 (defaults to active)" value={d.sheet || ''} onChange={ch} style={S.inp} />
                  </F>
                  {['read_cell', 'write_cell'].includes(d.mcpTool) ? (
                    <F label="Cell Coordinate">
                      <input type="text" name="cell" placeholder="A1 or B5" value={d.cell || ''} onChange={ch} style={S.inp} />
                    </F>
                  ) : (
                    <F label="Range">
                      <input type="text" name="range" placeholder="A1:D20" value={d.range || ''} onChange={ch} style={S.inp} />
                    </F>
                  )}
                </Row>

                {['write_cell', 'set_values'].includes(d.mcpTool) && (
                  <F label="Value / 2D Array" icon={Code}>
                    <textarea 
                      name="value" 
                      placeholder={'Simple text value, number, or JSON 2D array e.g. [["Name","Score"],["Alice",95]]'} 
                      value={d.value || ''} 
                      onChange={ch} 
                      rows={3} 
                      style={S.mono} 
                    />
                  </F>
                )}

                {d.mcpTool === 'set_formulas' && (
                  <F label="Formula Expression" icon={Code}>
                    <input type="text" name="formula" placeholder="=SUM(A1:A10)" value={d.formula || ''} onChange={ch} style={S.inp} />
                  </F>
                )}

                {['create_table', 'read_table'].includes(d.mcpTool) && (
                  <F label="Excel Table Name" icon={Table}>
                    <input type="text" name="tableName" placeholder="SalesTable" value={d.tableName || ''} onChange={ch} style={S.inp} />
                  </F>
                )}

                {d.mcpTool === 'run_macro' && (
                  <F label="Macro Name" icon={Zap}>
                    <input type="text" name="macroName" placeholder="Module1.ProcessData" value={d.macroName || ''} onChange={ch} style={S.inp} />
                  </F>
                )}

                {d.mcpTool === 'add_sheet' && (
                  <F label="New Sheet Name" icon={FileSpreadsheet}>
                    <input type="text" name="sheetName" placeholder="QuarterlyReport" value={d.sheetName || ''} onChange={ch} style={S.inp} />
                  </F>
                )}
              </>
            )}

            {serverId === 'playwright' && (
              <>
                <F label="URL" icon={Globe}>
                  <input type="text" name="url" placeholder="https://example.com" value={d.url || ''} onChange={ch} style={S.inp} />
                </F>
                {['click', 'fill'].includes(d.mcpTool) && (
                  <F label="Selector / Ref" icon={Target}>
                    <input type="text" name="selector" placeholder="button[type=submit] or [ref=e42]" value={d.selector || ''} onChange={ch} style={S.inp} />
                  </F>
                )}
              </>
            )}

            {serverId === 'filesystem' && (
              <>
                <F label="Path" icon={Folder}>
                  <input type="text" name="path" placeholder="C:/workspace/data.txt or ." value={d.path || ''} onChange={ch} style={S.inp} />
                </F>
                {d.mcpTool === 'write_file' && (
                  <F label="Content" icon={Code}>
                    <textarea name="content" placeholder="Content to write..." value={d.content || ''} onChange={ch} rows={3} style={S.mono} />
                  </F>
                )}
              </>
            )}

            {/* Custom JSON Arguments */}
            <F label="Custom JSON Arguments (Advanced)" icon={Code}>
              <textarea
                name="mcpArguments"
                placeholder='{"key": "value"}'
                value={d.mcpArguments || ''}
                onChange={ch}
                rows={2}
                style={S.mono}
              />
              <span style={S.hint}>Optional: Override or add raw parameters directly as JSON.</span>
            </F>
          </>
        )}

        {/* Output Variable */}
        <F label="Output Variable Name" icon={Hash}>
          <input
            type="text"
            name="outputVar"
            placeholder={serverId === 'excel' ? 'excel_data' : 'mcp_result'}
            value={d.outputVar || ''}
            onChange={ch}
            style={S.inp}
          />
          <span style={S.hint}>Stored in context as <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', padding: '1px 4px' }}>[{d.outputVar || (serverId === 'excel' ? 'excel_data' : 'mcp_result')}]</code> for downstream LLM prompts.</span>
        </F>

        {/* Test Tool Call Button */}
        <div style={{ marginTop: '4px' }}>
          <button
            type="button"
            onClick={runTest}
            disabled={testStatus === 'running'}
            style={{
              width: '100%',
              padding: '9px 12px',
              background: serverId === 'excel' ? '#107c41' : 'var(--rose)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              cursor: testStatus === 'running' ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              opacity: testStatus === 'running' ? 0.7 : 1
            }}
          >
            {testStatus === 'running' ? <Loader size={13} className="spin-anim" /> : <Play size={12} fill="#ffffff" />}
            {testStatus === 'running' ? 'Executing MCP Tool...' : `Test Execute ${d.mcpTool || 'Tool'}`}
          </button>
        </div>

        {/* Test Result Display */}
        {testOutput && (
          <div style={{
            marginTop: '8px',
            padding: '10px',
            background: 'var(--input-bg)',
            border: `1px solid ${testStatus === 'done' ? '#10b981' : '#ef4444'}`,
            borderRadius: '4px',
            fontSize: '10.5px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontWeight: 700, color: testStatus === 'done' ? '#10b981' : '#ef4444' }}>
                {testStatus === 'done' ? '✓ Execution Success' : '✗ Execution Failed'}
              </span>
              <button 
                type="button" 
                onClick={() => setTestOutput(null)} 
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px' }}
              >
                ✕
              </button>
            </div>
            <pre style={{ margin: 0, maxHeight: '140px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '10px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {JSON.stringify(testOutput.output || testOutput.result || testOutput, null, 2)}
            </pre>
          </div>
        )}
      </Fields>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Panel
// ─────────────────────────────────────────────────────────────────────────────

export default function PropertiesPanel(props) { 
  const { selectedNodeId, nodes, setNodes, width } = props;
  const [tab, setTab] = useState('Parameters');
  const [openWindows, setOpenWindows] = useState([]);
  const [loadingWindows, setLoadingWindows] = useState(false);
  const [showMoreDesc, setShowMoreDesc] = useState(false);

  const fetchWindows = async () => {
    setLoadingWindows(true);
    try {
      const res = await fetch('http://localhost:8000/windows');
      const data = await res.json();
      if (data.success) setOpenWindows(data.windows);
    } catch(e) {
      console.error(e);
    }
    setLoadingWindows(false);
  };

  const node = nodes?.find(n => n.id === selectedNodeId);

  if (!node) return (
    <aside className="inspector">
      <div className="panel-heading">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Settings size={14} /> Node details</h2>
        <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><span style={{ fontSize: '14px' }}>✕</span></button>
      </div>
      <div className="empty-inspector">
        <MousePointer size={24} />
        <p style={{ fontSize: '12px' }}>No node selected</p>
      </div>
    </aside>
  );

  const set = (name, val) => setNodes(nds => nds.map(n => {
    if (n.id !== node.id) return n;
    const updatedData = { ...n.data, [name]: val };
    if (name === 'apiKey' && typeof val === 'string' && val.trim().startsWith('gsk_')) {
      if (updatedData.provider !== 'groq') {
        updatedData.provider = 'groq';
        if (!updatedData.model || updatedData.model.startsWith('gpt-')) {
          updatedData.model = 'llama-3.3-70b-versatile';
        }
      }
    }
    return { ...n, data: updatedData };
  }));
  const ch = e => set(e.target.name, e.target.value);

  const t = node.data.type || '';
  const d = node.data;
  const isBr = t?.startsWith('browser_');
  
  let kind = 'code';
  if (t.startsWith('logic_') || t.startsWith('flow_') || t === 'condition') kind = 'logic';
  else if (['subagent', 'langgraph_tool', 'human', 'chain', 'structured_output', 'deep_agent'].includes(t)) kind = 'agent';
  else if (['mcp_tool', 'mcp_server', 'mcp_node', 'mcp'].includes(t)) kind = 'mcp';
  else if (t.startsWith('browser_') || t.startsWith('win_') || t.includes('automation')) kind = 'automation';
  else if (t === 'trigger') kind = 'trigger';

  const NEEDS_SEL = [
    'browser_click','browser_double_click','browser_right_click',
    'browser_fill','browser_type_slowly','browser_clear_fill','browser_focus',
    'browser_hover','browser_wait','browser_extract_text','browser_extract_html',
    'browser_extract_list','browser_extract_table','browser_get_attribute',
    'browser_get_all_attributes','browser_dropdown','browser_check',
    'browser_scroll_to','browser_highlight','browser_count_elements',
    'browser_element_exists','browser_file_upload',
  ];

  if (t === 'custom_workflow') {
    const isCaptured = props.captureNodeId === d.id;
    return (
      <aside className="inspector">
        <div className="panel-heading" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Settings size={16} style={{ color: 'var(--text-main)' }} />
          <input 
            type="text" 
            name="label" 
            value={d.label || 'Custom Workflow'} 
            onChange={ch} 
            style={{ 
              fontSize: '16px', fontWeight: 600, background: 'transparent', 
              border: 'none', width: '100%', outline: 'none', color: 'var(--text-main)', 
              fontFamily: 'var(--font-display)', padding: 0
            }} 
            placeholder="Workflow Name" 
          />
          <button onClick={() => props.setSelectedNodeId?.(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}>
            <span style={{ fontSize: '14px' }}>✕</span>
          </button>
        </div>
        
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1, gap: '20px' }}>
          
          <div style={{ 
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', 
            background: 'var(--panel-bg)', 
            borderRadius: '12px', border: '1px solid var(--border-color)',
            transition: 'all 0.2s'
          }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>Capture Mode</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Auto-add dropped actions to this workflow</div>
            </div>
            
            <div 
              onClick={() => props.setCaptureNodeId(!isCaptured ? d.id : null)}
              style={{ 
                width: '40px', height: '24px', background: isCaptured ? 'var(--success)' : 'var(--border-color)',
                borderRadius: '99px', position: 'relative', cursor: 'pointer', transition: 'background 0.3s'
              }}
            >
               <div style={{ 
                 position: 'absolute', top: '3px', left: isCaptured ? '19px' : '3px', 
                 width: '18px', height: '18px', background: '#fff', borderRadius: '50%',
                 transition: 'left 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
               }}></div>
            </div>
          </div>
          
          <div 
            style={{ 
              flex: 1, border: 'none', borderRadius: '0', 
              display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px 0', 
              background: 'transparent', overflowY: 'auto'
            }}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
            onDrop={(e) => {
              e.preventDefault();
              const typeStr = e.dataTransfer.getData('application/reactflow');
              if (!typeStr) return;
              try {
                const nodeData = JSON.parse(typeStr);
                const newAction = { id: `act-${Date.now()}`, type: nodeData.type, label: nodeData.label || nodeData.type };
                const currentChildren = d.children || [];
                set('children', [...currentChildren, newAction]);
              } catch(err) {}
            }}
          >
            {(!d.children || d.children.length === 0) && (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: '11px', lineHeight: 1.6, padding: '20px' }}>
                <div style={{ marginBottom: '12px', opacity: 0.5 }}><MousePointer size={24} /></div>
                No actions yet.<br/>Drag and drop actions here from the sidebar.
              </div>
            )}
            {(d.children || []).map((act, i) => (
              <div key={act.id} style={{ 
                display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', 
                background: 'var(--panel-bg)', borderRadius: '6px', border: '1px solid var(--border-color)', 
                fontSize: '12px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' 
              }}>
                <span style={{ fontWeight: 600, color: 'var(--text-muted)', width: '18px' }}>{i + 1}.</span>
                <span style={{ flex: 1, fontWeight: 500, color: 'var(--text-main)' }}>{act.label || act.type}</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button title="Cut" onClick={() => { window.__clipboard_action = JSON.stringify(act); set('children', d.children.filter(x => x.id !== act.id)); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '4px', borderRadius: '4px' }} className="hover-bg"><Scissors size={13} /></button>
                  <button title="Copy" onClick={() => { window.__clipboard_action = JSON.stringify(act); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '4px', borderRadius: '4px' }} className="hover-bg"><Copy size={13}/></button>
                  <button title="Delete" onClick={() => set('children', d.children.filter(x => x.id !== act.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--rose)', display: 'flex', padding: '4px', borderRadius: '4px' }} className="hover-bg-rose"><Trash2 size={13}/></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="inspector" style={{ width: width ? `${Math.min(width, 380)}px` : '340px', minWidth: '320px', maxWidth: '380px', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="panel-heading" style={{ height: '46px', padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ 
            borderRadius: '4px', 
            background: kind === 'mcp' && d.mcpServer === 'excel' ? 'rgba(16, 124, 65, 0.15)' : 'var(--rose-soft)', 
            padding: '3px 8px', 
            fontSize: '9px', 
            fontWeight: 700, 
            textTransform: 'uppercase', 
            color: kind === 'mcp' && d.mcpServer === 'excel' ? '#107c41' : 'var(--rose)', 
            letterSpacing: '0.5px' 
          }}>
            {kind === 'agent' ? 'AI & AGENTS' : kind === 'mcp' ? (d.mcpServer ? `MCP • ${d.mcpServer.toUpperCase()}` : 'MCP SERVER') : kind === 'automation' ? (t.startsWith('win_') ? 'WINDOWS' : 'BROWSER') : kind}
          </span>
          <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.4px' }}>
            NODE {d.number || '00'}
          </span>
        </div>
        <button 
          onClick={() => props.setSelectedNodeId?.(null)} 
          title="Close details"
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px', borderRadius: '4px' }}
        >
          <span style={{ fontSize: '14px', lineHeight: 1 }}>✕</span>
        </button>
      </div>

      <div style={{ padding: '12px 16px 10px', borderBottom: '1px solid var(--border-color)', background: 'var(--panel-bg)' }}>
        <input
          type="text"
          name="label"
          value={d.label || ''}
          onChange={ch}
          placeholder="Node name"
          title="Click to rename node"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '15px',
            fontWeight: 700,
            color: 'var(--text-main)',
            background: 'transparent',
            border: '1px solid transparent',
            borderRadius: '4px',
            padding: '2px 4px',
            margin: '0 -4px',
            width: '100%',
            outline: 'none',
            transition: 'all 0.15s ease',
          }}
          onFocus={(e) => { e.target.style.borderColor = 'var(--border-color)'; e.target.style.background = 'var(--input-bg)'; }}
          onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
        />
        {d.desc ? (
          <div style={{ margin: '4px 0 0 0' }}>
            <p 
              style={{ 
                margin: 0, 
                fontSize: '11px', 
                color: 'var(--text-muted)', 
                lineHeight: 1.45,
                wordBreak: 'break-word',
                ...(showMoreDesc ? {} : {
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                })
              }}
            >
              {d.desc}
            </p>
            {d.desc.length > 70 && (
              <button
                type="button"
                onClick={() => setShowMoreDesc(!showMoreDesc)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  marginTop: '3px',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  color: 'var(--rose, #ec4899)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  outline: 'none'
                }}
              >
                {showMoreDesc ? 'Show less ▲' : 'Show more ▼'}
              </button>
            )}
          </div>
        ) : (
          <p style={{ margin: '3px 0 0 0', fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            Configure node properties
          </p>
        )}
      </div>

      {(() => {
        const isLLMNode = (t === 'chain' || t === 'langgraph');
        const availableTabs = isLLMNode ? ['Parameters', 'Code', 'Output'] : ['Parameters', 'Output'];
        return (
          <div className="tab-bar" style={{ padding: '0 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '4px' }}>
            {availableTabs.map(tb => (
              <button 
                key={tb} 
                className={`tab ${tab === tb ? 'active' : ''}`} 
                onClick={() => setTab(tb)}
                style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                {tb === 'Code' && <Code size={12} />}
                {tb}
                {tb === 'Code' && d.useCustomCode && (
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                )}
              </button>
            ))}
          </div>
        );
      })()}

      <div className="inspector-content" style={{ padding: '16px' }}>
        {tab === 'Parameters' && (
          <>
            <div style={{ marginBottom: '14px' }}>
              <label style={S.lbl}>Output Variable Name</label>
              <input type="text" name="outputVar" placeholder="e.g. page_text, click_result" value={d.outputVar || ''} onChange={ch} style={{ ...S.inp, marginTop: '5px' }} />
            </div>

          {/* ══════════ LLM ══════════ */}
          {(t === 'chain' || t === 'langgraph') && <>
            <Sec title="LLM Settings" />
            
            {/* Custom Code Quick Switch Banner */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 12px',
              background: d.useCustomCode ? 'rgba(16, 185, 129, 0.08)' : 'var(--input-bg)',
              border: `1px solid ${d.useCustomCode ? 'var(--success, #10b981)' : 'var(--border-color)'}`,
              borderRadius: '6px',
              marginBottom: '12px'
            }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Code size={13} color={d.useCustomCode ? '#10b981' : 'var(--text-muted)'} />
                  Custom Python Code: {d.useCustomCode ? <span style={{ color: '#10b981', fontWeight: 700 }}>ACTIVE</span> : <span style={{ color: 'var(--text-muted)' }}>DISABLED</span>}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {d.useCustomCode ? 'Node calls your custom Python function from Code tab' : 'Standard API provider mode'}
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setTab('Code')}
                style={{
                  background: d.useCustomCode ? '#10b981' : 'var(--panel-bg)',
                  color: d.useCustomCode ? '#fff' : 'var(--text-main)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                {d.useCustomCode ? 'Edit Code ➔' : 'Code Tab ➔'}
              </button>
            </div>
            <Fields>
              <F label="Provider" icon={Sparkles}>
                <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                  <option value="openai">OpenAI (GPT-4o)</option>
                  <option value="nvidia">NVIDIA NIM (integrate.api.nvidia.com)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="claude">Anthropic Claude</option>
                  <option value="groq">Groq (fast)</option>
                  <option value="azure">Azure OpenAI</option>
                  <option value="bedrock">AWS Bedrock</option>
                </select>
              </F>
              {d.provider === 'bedrock' ? <>
                <PwdField label="AWS Access Key ID" name="awsAccessKeyId" value={d.awsAccessKeyId} onChange={ch} />
                <PwdField label="AWS Secret Key" name="awsSecretAccessKey" value={d.awsSecretAccessKey} onChange={ch} />
                <F label="AWS Region" icon={Globe}><input type="text" name="awsRegion" placeholder="us-east-1" value={d.awsRegion || ''} onChange={ch} style={S.inp} /></F>
              </> : <PwdField label={d.provider === 'nvidia' ? "NVIDIA API Key (nvapi-...)" : "API Key"} name="apiKey" value={d.apiKey} onChange={ch} />}
              {d.provider === 'azure' && <F label="Azure Endpoint" icon={Globe}><input type="text" name="azureEndpoint" placeholder="https://resource.openai.azure.com/" value={d.azureEndpoint || ''} onChange={ch} style={S.inp} /></F>}
              <F label="Model" icon={Sparkles}>
                <input type="text" name="model" placeholder={d.provider === 'nvidia' ? 'stepfun-ai/step-5-preview' : d.provider === 'gemini' ? 'gemini-1.5-pro' : d.provider === 'claude' ? 'claude-3-5-sonnet-20240620' : d.provider === 'groq' ? 'openai/gpt-oss-20b' : 'gpt-4o'} value={d.model || ''} onChange={ch} style={S.inp} />
                {d.provider === 'nvidia' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '5px' }}>
                    {[
                      { id: 'stepfun-ai/step-5-preview', label: 'StepFun Step-5' },
                      { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B' },
                      { id: 'deepseek-ai/deepseek-r1', label: 'DeepSeek R1' },
                      { id: 'nvidia/llama-3.1-nemotron-70b-instruct', label: 'Nemotron 70B' }
                    ].map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => set('model', m.id)}
                        style={{
                          fontSize: '10px',
                          padding: '2px 6px',
                          background: d.model === m.id ? 'rgba(118, 185, 0, 0.2)' : 'var(--input-bg)',
                          border: `1px solid ${d.model === m.id ? '#76b900' : 'var(--border-color)'}`,
                          color: d.model === m.id ? '#76b900' : 'var(--text-muted)',
                          borderRadius: '3px',
                          cursor: 'pointer'
                        }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </F>
              <F label="System Prompt" icon={MessageSquare}><textarea name="systemPrompt" value={d.systemPrompt || ''} onChange={ch} rows={2} placeholder="You are a helpful assistant..." style={S.mono} /></F>
              <F label="User Prompt" icon={MessageSquare}>
                <textarea name="prompt" value={d.prompt || ''} onChange={ch} rows={4} placeholder="Enter prompt. Use [variable] to pass data from previous nodes." style={S.mono} />
                <span style={S.hint}>Use <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable_name]</code> to pipe data from other nodes.</span>
              </F>
              
              {/* MCP Tool Calling for LLM */}
              <div style={{ marginTop: '10px', padding: '12px', background: 'var(--input-bg)', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Server size={13} color="var(--rose)" />
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main)' }}>Enable MCP Server Tools</span>
                  </div>
                  <input
                    type="checkbox"
                    name="useMCP"
                    checked={!!d.useMCP}
                    onChange={(e) => ch({ target: { name: 'useMCP', type: 'checkbox', checked: e.target.checked, value: e.target.checked } })}
                    style={{ accentColor: 'var(--rose)', width: '16px', height: '16px', cursor: 'pointer' }}
                  />
                </div>
                
                {d.useMCP && (
                  <>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      Connect an MCP Server so this LLM can discover and invoke external tools autonomously (e.g. read/write Excel, scrape web, query SQL).
                    </div>
                    <label style={{ ...S.lbl, marginTop: '4px' }}>Target MCP Server</label>
                    <select
                      name="mcpServer"
                      value={d.mcpServer || 'excel'}
                      onChange={ch}
                      style={{ ...S.inp, fontWeight: 600 }}
                    >
                      <option value="excel">Excel Automation MCP (sbroenne/mcp-server-excel)</option>
                      <option value="mssql">SQL Server & Database MCP (SSMS Kunal_DB)</option>
                      <option value="playwright">Invisible Playwright MCP</option>
                      <option value="filesystem">Local Filesystem MCP</option>
                      <option value="sqlite">SQLite Database MCP</option>
                      <option value="aws-documentation">AWS Documentation Server</option>
                      <option value="fetch">Web Fetch & Search MCP</option>
                      <option value="github">GitHub MCP</option>
                    </select>
                    
                    {d.mcpServer === 'playwright' && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                        <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Headless Browser</span>
                        <input type="checkbox" name="headless" checked={d.headless !== false} onChange={(e) => ch({ target: { name: 'headless', type: 'checkbox', checked: e.target.checked, value: e.target.checked } })} style={{ accentColor: 'var(--rose)' }} />
                      </div>
                    )}
                  </>
                )}
              </div>
            </Fields>
          </>}

          {/* ══════════ Deep Agent / Managed Deep Agent ══════════ */}
          {(t === 'deep_agent' || t === 'managed_deep_agent') && <>
            <Sec title={t === 'managed_deep_agent' ? "Managed Deep Agent" : "Deep Agent"} />
            <Fields>
              <F label="Model" icon={Sparkles}>
                <input type="text" name="model" placeholder="google_genai:gemini-3.6-flash" value={d.model || ''} onChange={ch} style={S.inp} />
              </F>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
              {t === 'deep_agent' && (
                <F label="System Prompt" icon={MessageSquare}>
                  <textarea name="systemPrompt" value={d.systemPrompt || ''} onChange={ch} rows={3} placeholder="You are an expert researcher..." style={S.mono} />
                </F>
              )}
              <F label="Task" icon={Settings}>
                <textarea name="task" rows={5} placeholder="What is LangGraph? Use {{var}} to pass data." value={d.task || ''} onChange={ch} style={{...S.inp, resize: 'vertical'}} />
              </F>
            </Fields>
            {t === 'managed_deep_agent' && (
              <>
                <Sec title="Managed Agent Capabilities" />
                <Fields>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'var(--input-bg)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-main)' }}>
                      <input type="checkbox" checked={d.mdaMemory || false} onChange={e => ch({ target: { name: 'mdaMemory', value: e.target.checked } })} />
                      Enable Memory Layers (Agent & User)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-main)' }}>
                      <input type="checkbox" checked={d.mdaSandbox || false} onChange={e => ch({ target: { name: 'mdaSandbox', value: e.target.checked } })} />
                      Enable Sandbox
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-main)' }}>
                      <input type="checkbox" checked={d.mdaIdentity || false} onChange={e => ch({ target: { name: 'mdaIdentity', value: e.target.checked } })} />
                      Require Authentication (Identity)
                    </label>
                  </div>
                  <F label="Channels (comma separated)" icon={Globe}>
                    <input type="text" name="mdaChannels" placeholder="slack, orders" value={d.mdaChannels || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Schedules (comma separated)" icon={Timer}>
                    <input type="text" name="mdaSchedules" placeholder="daily_digest" value={d.mdaSchedules || ''} onChange={ch} style={S.inp} />
                  </F>
                </Fields>
              </>
            )}
          </>}

          {/* ══════════ Managed Deep Agent Extensions ══════════ */}
          {t.startsWith('mda_') && <>
            <Sec title="MDA Configuration" />
            <Fields>
              <F label="Configuration Detail" icon={Settings}>
                <textarea name="mdaConfig" rows={4} placeholder="Specific JSON or text configuration for this MDA component." value={d.mdaConfig || ''} onChange={ch} style={{...S.inp, resize: 'vertical'}} />
              </F>
            </Fields>
          </>}

          {(t === 'browser_use' || t === 'mcp_browser') && <>
            <Sec title={t === 'mcp_browser' ? "MCP Browser Agent" : "Browser Use Agent"} />
            <Fields>
              {/* Display Mode: Headless vs Headed Toggle */}
              <div style={S.fld}>
                <label style={S.lbl}><Monitor size={10} /> Browser Window Mode</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', background: 'var(--input-bg)', padding: '4px', border: '1px solid var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => set('headless', false)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      padding: '8px 10px', fontSize: '11px', fontWeight: 600, border: 'none', cursor: 'pointer',
                      background: (d.headless === false || d.headless === 'false' || (d.headless !== true && d.headless !== 'true')) ? '#10b981' : 'transparent',
                      color: (d.headless === false || d.headless === 'false' || (d.headless !== true && d.headless !== 'true')) ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Eye size={13} /> Visible (Headed)
                  </button>
                  <button
                    type="button"
                    onClick={() => set('headless', true)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      padding: '8px 10px', fontSize: '11px', fontWeight: 600, border: 'none', cursor: 'pointer',
                      background: (d.headless === true || d.headless === 'true') ? '#3b82f6' : 'transparent',
                      color: (d.headless === true || d.headless === 'true') ? '#ffffff' : 'var(--text-muted)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <EyeOff size={13} /> Headless (Silent)
                  </button>
                </div>
                <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  {(d.headless === true || d.headless === 'true')
                    ? 'Headless Mode: Runs silently in background process.'
                    : 'Visible Mode: Launches live browser window with live interaction.'}
                </span>
              </div>

              {/* Agent Goal / Task */}
              <F label="Agent Task / Goal" icon={Target}>
                <textarea
                  name="task"
                  rows={4}
                  placeholder="E.g., Go to amazon.com, search for 'running shoes', and extract the top 3 items with prices..."
                  value={d.task || ''}
                  onChange={ch}
                  style={{ ...S.inp, resize: 'vertical', lineHeight: 1.4 }}
                />
              </F>

              {/* LLM Provider & Model Selection - only for standalone browser_use */}
              {t === 'browser_use' && (
                <>
                  <Row>
                    <F label="Provider" icon={Sparkles}>
                      <select
                        name="provider"
                        value={d.provider || (d.apiKey?.startsWith('nvapi-') ? 'nvidia' : (d.apiKey?.startsWith('AIza') ? 'gemini' : 'openai'))}
                        onChange={(e) => {
                          ch(e);
                          if (e.target.value === 'nvidia') {
                            set('model', 'stepfun-ai/step-5-preview');
                          } else if (e.target.value === 'gemini' && !d.model?.includes('gemini')) {
                            set('model', 'gemini-1.5-flash');
                          } else if (e.target.value === 'openai' && !d.model?.includes('gpt')) {
                            set('model', 'gpt-4o');
                          }
                        }}
                        style={S.inp}
                      >
                        <option value="openai">OpenAI</option>
                        <option value="nvidia">NVIDIA NIM</option>
                        <option value="gemini">Google Gemini</option>
                      </select>
                    </F>
                    <F label="Model" icon={Cpu}>
                      {d.provider === 'nvidia' ? (
                        <input
                          type="text"
                          name="model"
                          placeholder="stepfun-ai/step-5-preview"
                          value={d.model || ''}
                          onChange={ch}
                          style={S.inp}
                        />
                      ) : (
                        <select name="model" value={d.model || (d.provider === 'gemini' || d.apiKey?.startsWith('AIza') ? 'gemini-1.5-flash' : 'gpt-4o')} onChange={ch} style={S.inp}>
                          {(d.provider === 'gemini' || d.apiKey?.startsWith('AIza')) ? (
                            <>
                              <option value="gemini-1.5-flash">gemini-1.5-flash (Fast)</option>
                              <option value="gemini-1.5-pro">gemini-1.5-pro (Reasoning)</option>
                              <option value="gemini-2.0-flash">gemini-2.0-flash (Next-Gen)</option>
                            </>
                          ) : (
                            <>
                              <option value="gpt-4o">gpt-4o (Vision / Default)</option>
                              <option value="gpt-4o-mini">gpt-4o-mini (Fast & Cheap)</option>
                              <option value="o3-mini">o3-mini (High Reasoning)</option>
                            </>
                          )}
                        </select>
                      )}
                    </F>
                  </Row>
                  <PwdField label="API Key (OpenAI / NVIDIA / Gemini)" name="apiKey" value={d.apiKey} onChange={ch} />
                </>
              )}

              {t === 'mcp_browser' && (
                <div style={{ padding: '8px 10px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', fontSize: '11px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={14} />
                  <span><strong>AI Connection:</strong> Powered dynamically by connected Context AI. No API key or model needed!</span>
                </div>
              )}

              {/* Execution Settings */}
              <Row>
                <F label="Max Steps" icon={Hash}>
                  <input
                    type="number"
                    name="maxSteps"
                    min={1}
                    max={100}
                    placeholder="25"
                    value={d.maxSteps || '25'}
                    onChange={ch}
                    style={S.inp}
                  />
                </F>
                <F label="Vision Mode" icon={Camera}>
                  <select
                    name="useVision"
                    value={d.useVision !== undefined ? String(d.useVision) : 'true'}
                    onChange={(e) => set('useVision', e.target.value === 'true')}
                    style={S.inp}
                  >
                    <option value="true">Enabled (Screenshots)</option>
                    <option value="false">Disabled (DOM only)</option>
                  </select>
                </F>
              </Row>

              {/* Custom Instructions / System Prompt */}
              <F label="Custom Instructions (Optional)" icon={MessageSquare}>
                <textarea
                  name="systemPrompt"
                  rows={2}
                  placeholder="E.g., Always verify elements before clicking. Never submit checkout forms..."
                  value={d.systemPrompt || ''}
                  onChange={ch}
                  style={S.mono}
                />
              </F>
            </Fields>
          </>}

          {/* ══════════ Web Scraper ══════════ */}
          {t === 'webscraper' && <>
            <Sec title="Web Scraper" />
            <Fields>
              <F label="Engine" icon={Globe}>
                <select name="provider" value={d.provider || 'playwright'} onChange={ch} style={S.inp}>
                  <option value="playwright">Playwright</option>
                  <option value="scrapling">Scrapling</option>
                  <option value="firecrawl">Firecrawl</option>
                  <option value="crawl4ai">Crawl4AI</option>
                  <option value="crawlee">Crawlee</option>
                </select>
              </F>
              <F label="Target URL" icon={Globe}><input type="text" name="url" placeholder="https://example.com" value={d.url || ''} onChange={ch} style={S.inp} /></F>
              {d.provider === 'firecrawl' && <PwdField label="Firecrawl API Key" name="apiKey" value={d.apiKey} onChange={ch} />}
            </Fields>
          </>}

          {/* ══════════ MCP Tool / Server ══════════ */}
          {(t === 'mcp_tool' || t === 'mcp_server' || t === 'mcp_node' || t === 'mcp') && (
            <McpConfigSection d={d} ch={ch} set={set} showToast={props.showToast} />
          )}

          {/* ══════════ Browser Session (all browser nodes) ══════════ */}
          {isBr && <>
            <Sec title="Browser Session" />
            <Fields>
              {(t === 'browser_navigate' || t === 'browser_new_tab' || t === 'browser_record') && (
                <F label="URL" icon={Globe}>
                  <input type="text" name="url" placeholder="https://example.com or [url_variable]" value={d.url || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              <Row>
                <F label="Session ID">
                  <input type="text" name="sessionId" placeholder="main" value={d.sessionId || ''} onChange={ch} style={S.inp} />
                </F>
                <F label="Browser">
                  <select name="channel" value={d.channel || 'chrome'} onChange={ch} style={S.inp}>
                    <option value="chrome">Google Chrome</option>
                    <option value="msedge">Edge</option>
                    <option value="">Chromium</option>
                  </select>
                </F>
              </Row>
              <span style={S.hint}>Same Session ID = shared browser window across nodes. Keep it the same to stay logged in between steps.</span>
            </Fields>
          </>}

          {/* ══════════ CSS Selector ══════════ */}
          {NEEDS_SEL.includes(t) && <>
            <Sec title="Target Element" />
            <Fields>
              <SelField label="CSS Selector" name="selector" value={d.selector || ''} onChange={ch} />
            </Fields>
          </>}

          {/* ══════════ Fill / Type ══════════ */}
          {['browser_fill','browser_type_slowly','browser_clear_fill'].includes(t) && <>
            <Sec title="Value to Type" />
            <Fields>
              <F label="Text" icon={Type}>
                <input type="text" name="value" placeholder="hello@example.com or [email_var]" value={d.value || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Use <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable]</code> to type data from a previous step.</span>
              </F>
              {t === 'browser_type_slowly' && <F label="Delay (ms per char)"><input type="number" name="delay" placeholder="80" value={d.delay || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {/* ══════════ Press Key ══════════ */}
          {(t === 'browser_press' || t === 'browser_key_combination') && <>
            <Sec title={t === 'browser_press' ? 'Key to Press' : 'Key Combination'} />
            <Fields>
              <F label={t === 'browser_press' ? 'Key' : 'Keys'} icon={Code}>
                <input type="text" name="key" placeholder={t === 'browser_press' ? 'Enter, Tab, F5, Escape' : 'Control+a, Control+Shift+I'} value={d.key || d.keys || ''} onChange={ch} style={S.inp} />
              </F>
              {t === 'browser_press' && <SelField label="On Element (optional)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave empty to press globally" />}
            </Fields>
          </>}

          {/* ══════════ Dropdown ══════════ */}
          {t === 'browser_dropdown' && <>
            <Sec title="Select Option" />
            <Fields>
              <F label="By Value"><input type="text" name="value" placeholder="option_value or [var]" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              <F label="By Label (visible text)"><input type="text" name="label" placeholder="January, Option A..." value={d.label || ''} onChange={ch} style={S.inp} /></F>
              <F label="By Index (0-based)"><input type="number" name="index" placeholder="0" value={d.index ?? ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Check ══════════ */}
          {t === 'browser_check' && <>
            <Sec title="Checkbox" />
            <Fields>
              <F label="Action" icon={CheckSquare}>
                <select name="action" value={d.action || 'check'} onChange={ch} style={S.inp}>
                  <option value="check">Check (tick)</option>
                  <option value="uncheck">Uncheck (untick)</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Wait ══════════ */}
          {t === 'browser_wait' && <>
            <Sec title="Wait Options" />
            <Fields>
              <Row>
                <F label="State">
                  <select name="state" value={d.state || 'visible'} onChange={ch} style={S.inp}>
                    <option value="visible">Visible</option>
                    <option value="hidden">Hidden</option>
                    <option value="attached">Attached</option>
                    <option value="detached">Detached</option>
                  </select>
                </F>
                <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="10000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Wait for URL ══════════ */}
          {t === 'browser_wait_for_url' && <>
            <Sec title="Wait for URL" />
            <Fields>
              <F label="URL Pattern" icon={Globe}><input type="text" name="urlPattern" placeholder="**/dashboard** or exact URL" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="15000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Wait for Load ══════════ */}
          {t === 'browser_wait_for_load' && <>
            <Sec title="Wait for Page Load" />
            <Fields>
              <F label="State">
                <select name="state" value={d.state || 'networkidle'} onChange={ch} style={S.inp}>
                  <option value="load">Load</option>
                  <option value="domcontentloaded">DOM Content Loaded</option>
                  <option value="networkidle">Network Idle (full)</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Wait for Response ══════════ */}
          {t === 'browser_wait_for_response' && <>
            <Sec title="Wait for Network Response" />
            <Fields>
              <F label="URL Pattern" icon={Wifi}><input type="text" name="urlPattern" placeholder="**/api/data**" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <F label="Timeout (ms)"><input type="number" name="timeout" placeholder="15000" value={d.timeout || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Get Attribute ══════════ */}
          {(t === 'browser_get_attribute' || t === 'browser_get_all_attributes') && <>
            <Sec title="Attribute" />
            <Fields>
              <F label="Attribute Name" icon={Search}><input type="text" name="attribute" placeholder="href, src, value, data-id" value={d.attribute || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Extract List ══════════ */}
          {t === 'browser_extract_list' && <>
            <Sec title="Extract List" />
            <Fields>
              <F label="Attribute (blank = inner text)" icon={List}><input type="text" name="attribute" placeholder="href, src — or leave blank" value={d.attribute || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Navigate extra ══════════ */}
          {t === 'browser_navigate' && <>
            <Sec title="Navigate Options" />
            <Fields>
              <F label="Wait Until">
                <select name="waitUntil" value={d.waitUntil || 'domcontentloaded'} onChange={ch} style={S.inp}>
                  <option value="domcontentloaded">DOM Content Loaded</option>
                  <option value="load">Page Load</option>
                  <option value="networkidle">Network Idle</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Screenshot ══════════ */}
          {t === 'browser_screenshot' && <>
            <Sec title="Screenshot" />
            <Fields>
              <F label="Save Path" icon={Camera}><input type="text" name="savePath" placeholder="C:\screenshots\page.png" value={d.savePath || ''} onChange={ch} style={S.inp} /></F>
              <SelField label="Element only (optional)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave blank for full page" />
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#374151', cursor: 'pointer', fontWeight: 500 }}>
                <input type="checkbox" checked={d.fullPage !== false} onChange={e => set('fullPage', e.target.checked)} />
                Full page (scroll down)
              </label>
            </Fields>
          </>}

          {/* ══════════ Scroll ══════════ */}
          {t === 'browser_scroll' && <>
            <Sec title="Scroll" />
            <Fields>
              <SelField label="Container (blank = window)" name="selector" value={d.selector || ''} onChange={ch} ph="Leave blank to scroll the whole page" />
              <Row>
                <F label="Scroll X (px)"><input type="number" name="scrollX" placeholder="0" value={d.scrollX || ''} onChange={ch} style={S.inp} /></F>
                <F label="Scroll Y (px)"><input type="number" name="scrollY" placeholder="800" value={d.scrollY || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Drag & Drop ══════════ */}
          {t === 'browser_drag_drop' && <>
            <Sec title="Drag and Drop" />
            <Fields>
              <SelField label="Source Element" name="sourceSelector" value={d.sourceSelector || ''} onChange={ch} ph=".drag-item, #card-1" />
              <SelField label="Target / Drop Zone" name="targetSelector" value={d.targetSelector || ''} onChange={ch} ph=".drop-zone, #column-2" />
            </Fields>
          </>}

          {/* ══════════ File Upload ══════════ */}
          {t === 'browser_file_upload' && <>
            <Sec title="File Upload" />
            <Fields>
              <F label="File Path" icon={Upload}><input type="text" name="filePath" placeholder="C:\Users\me\file.pdf" value={d.filePath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Viewport ══════════ */}
          {t === 'browser_set_viewport' && <>
            <Sec title="Viewport Size" />
            <Fields>
              <Row>
                <F label="Width (px)"><input type="number" name="width" placeholder="1280" value={d.width || ''} onChange={ch} style={S.inp} /></F>
                <F label="Height (px)"><input type="number" name="height" placeholder="720" value={d.height || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Emulate Device ══════════ */}
          {t === 'browser_emulate_device' && <>
            <Sec title="Device Emulation" />
            <Fields>
              <F label="Device" icon={Maximize}>
                <select name="device" value={d.device || 'iPhone 12'} onChange={ch} style={S.inp}>
                  {['iPhone 12','iPhone SE','Pixel 5','Galaxy S8','iPad','iPad Pro','Desktop Chrome'].map(v => <option key={v}>{v}</option>)}
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Set Cookie ══════════ */}
          {t === 'browser_set_cookie' && <>
            <Sec title="Set Cookie" />
            <Fields>
              <Row>
                <F label="Name" icon={Cookie}><input type="text" name="name" placeholder="session_id" value={d.name || ''} onChange={ch} style={S.inp} /></F>
                <F label="Value"><input type="text" name="value" placeholder="abc123" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              </Row>
              <F label="Domain (optional)"><input type="text" name="domain" placeholder=".example.com" value={d.domain || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Handle Dialog ══════════ */}
          {t === 'browser_handle_dialog' && <>
            <Sec title="Handle Alert / Prompt" />
            <Fields>
              <Row>
                <F label="Action">
                  <select name="action" value={d.action || 'accept'} onChange={ch} style={S.inp}>
                    <option value="accept">Accept / OK</option>
                    <option value="dismiss">Dismiss / Cancel</option>
                  </select>
                </F>
                <F label="Prompt Text"><input type="text" name="promptText" placeholder="(if prompt dialog)" value={d.promptText || ''} onChange={ch} style={S.inp} /></F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ Intercept Request ══════════ */}
          {t === 'browser_intercept_request' && <>
            <Sec title="Intercept Network Request" />
            <Fields>
              <F label="URL Pattern" icon={Wifi}><input type="text" name="urlPattern" placeholder="**/*.png or **/api/track**" value={d.urlPattern || ''} onChange={ch} style={S.inp} /></F>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#374151', cursor: 'pointer' }}>
                <input type="checkbox" checked={d.block === 'true' || d.block === true} onChange={e => set('block', e.target.checked ? 'true' : 'false')} />
                Block matching requests
              </label>
            </Fields>
          </>}

          {/* ══════════ Highlight ══════════ */}
          {t === 'browser_highlight' && <>
            <Sec title="Highlight Duration" />
            <Fields>
              <F label="Duration (ms)" icon={Timer}><input type="number" name="duration" placeholder="1500" value={d.duration || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Execute JS ══════════ */}
          {t === 'browser_execute_js' && <>
            <Sec title="JavaScript Code" />
            <Fields>
              <textarea name="jsCode" rows={8} placeholder={"// Runs inside the browser\nreturn document.title;"} value={d.jsCode || ''} onChange={ch} style={S.codeBlk} />
              <span style={S.hint}>Use <code style={{ fontSize: '10.5px' }}>return</code> to pass a result to the output variable.</span>
            </Fields>
          </>}

          {/* ══════════ Submit Form ══════════ */}
          {t === 'browser_submit_form' && <>
            <Sec title="Submit Form" />
            <Fields>
              <F label="Fields (JSON — selector to value)">
                <textarea name="fields" rows={4} placeholder={'{\n  "#email": "user@example.com",\n  "#pw": "[password_var]"\n}'} value={d.fields || ''} onChange={ch} style={S.mono} />
                <span style={S.hint}>CSS Selector mapped to value. Supports [variable] interpolation.</span>
              </F>
              <SelField label="Submit Button" name="submitSelector" value={d.submitSelector || ''} onChange={ch} ph="[type=submit], #login-btn" />
            </Fields>
          </>}

          {/* ══════════ Code Scripts ══════════ */}
          {['script_py','script_js','script_vbs'].includes(t) && <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', marginTop: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#ccc', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {t === 'script_py' ? 'Python Code' : t === 'script_js' ? 'JavaScript (Node.js)' : 'VBScript'}
              </span>
            </div>
            <Fields>
              <div style={{ height: '240px', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                <Editor 
                  height="100%" 
                  defaultLanguage={t === 'script_py' ? 'python' : t === 'script_js' ? 'javascript' : 'vb'} 
                  theme="vs-dark" 
                  value={d.code || ''}
                  onChange={(val) => onChange({ target: { name: 'code', value: val } })}
                  options={{ minimap: { enabled: false }, fontSize: 13, roundedSelection: false, scrollBeyondLastLine: false }}
                />
              </div>
              <span style={S.hint}>Stdout is captured as the output variable.</span>
            </Fields>
          </>}

          {/* ══════════ Run EXE ══════════ */}
          {t === 'run_exe' && <>
            <Sec title="Execute Program" />
            <Fields>
              <F label="Executable Path"><input type="text" name="exePath" placeholder="C:\path\to\app.exe" value={d.exePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Arguments (optional)"><input type="text" name="exeArgs" placeholder="--silent --mode=1" value={d.exeArgs || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Execute Code ══════════ */}
          {t === 'execute_code' && <>
            <Sec title="Execute Code Command" />
            <Fields>
              <F label="Working Directory"><input type="text" name="cwd" placeholder="C:\path\to\dir or ./" value={d.cwd || ''} onChange={ch} style={S.inp} /></F>
              <F label="Command"><input type="text" name="command" placeholder="python main.py" value={d.command || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ HTTP ══════════ */}
          {t === 'http' && <>
            <Sec title="HTTP Request" />
            <Fields>
              <Row>
                <F label="Method">
                  <select name="method" value={d.method || 'GET'} onChange={ch} style={S.inp}>
                    {['GET','POST','PUT','PATCH','DELETE'].map(m => <option key={m}>{m}</option>)}
                  </select>
                </F>
                <F label="URL"><input type="text" name="url" placeholder="https://api.example.com" value={d.url || ''} onChange={ch} style={S.inp} /></F>
              </Row>
              <F label="Headers (JSON)"><textarea name="headers" rows={2} placeholder={'{"Authorization": "Bearer [token]"}'} value={d.headers || ''} onChange={ch} style={S.mono} /></F>
              <F label="Body (JSON)"><textarea name="body" rows={3} placeholder={'{"key": "value"}'} value={d.body || ''} onChange={ch} style={S.mono} /></F>
            </Fields>
          </>}

          {/* ══════════ Trigger ══════════ */}
          {t === 'trigger' && <>
            <Sec title="Webhook Trigger" />
            <Fields>
              <F label="Webhook URL">
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input readOnly value="http://localhost:3000/webhook/trigger" style={{ ...S.inp, background: '#f9fafb', color: '#6b7280', fontSize: '11.5px' }} />
                  <button onClick={() => navigator.clipboard.writeText('http://localhost:3000/webhook/trigger')}
                    style={{ padding: '0 10px', background: '#111827', color: '#fff', border: 'none', borderRadius: 0, cursor: 'pointer', flexShrink: 0 }}>
                    <Copy size={12} />
                  </button>
                </div>
                <span style={S.hint}>POST to this URL with any JSON body to start the workflow.</span>
              </F>
            </Fields>
          </>}

          {/* ══════════ Database ══════════ */}
          {t === 'database' && <>
            <Sec title="Database Operations" />
            <Fields>
              <F label="Connection String (ODBC / SQLAlchemy URL)">
                <input type="text" name="connection_string" placeholder="DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;" value={d.connection_string || ''} onChange={ch} style={S.inp} />
                <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                  <button type="button" onClick={() => set('connection_string', 'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;')} style={{ fontSize: '10px', padding: '2px 6px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '3px', cursor: 'pointer' }}>
                    SSMS Kunal_DB
                  </button>
                  <button type="button" onClick={() => set('connection_string', 'sqlite:///workspace.db')} style={{ fontSize: '10px', padding: '2px 6px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '3px', cursor: 'pointer' }}>
                    SQLite
                  </button>
                  <button type="button" onClick={() => set('connection_string', 'postgresql://postgres:postgres@localhost:5432/postgres')} style={{ fontSize: '10px', padding: '2px 6px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: '3px', cursor: 'pointer' }}>
                    PostgreSQL
                  </button>
                </div>
                <span style={S.hint}>Supports ODBC (SSMS / MSSQL), SQLAlchemy URLs &amp; [context_variables]</span>
              </F>
              <F label="Operation">
                <select name="operation" value={d.operation || 'execute_script'} onChange={ch} style={S.inp}>
                  <option value="execute_script">Execute Custom Query</option>
                  <option value="get_table_names">Get All Table Names</option>
                  <option value="get_schema">Get Table Schema</option>
                  <option value="get_databases">Get All Databases</option>
                  <option value="create_table">Create New Table</option>
                  <option value="create_database">Create New Database</option>
                  <option value="insert_data">Insert Data</option>
                </select>
              </F>
              
              {(!d.operation || d.operation === 'execute_script') && (
                <F label="SQL Query">
                  <textarea name="query" rows={4} placeholder="SELECT * FROM users WHERE age > 18" value={d.query || ''} onChange={ch} style={S.mono} />
                </F>
              )}
              
              {['get_schema', 'create_table', 'insert_data'].includes(d.operation) && (
                <F label="Table Name">
                  <input type="text" name="table_name" value={d.table_name || ''} onChange={ch} style={S.inp} />
                </F>
              )}

              {d.operation === 'create_table' && (
                <F label="Schema Definition">
                  <textarea name="schema_def" rows={2} placeholder="id INT PRIMARY KEY, name VARCHAR(50)" value={d.schema_def || ''} onChange={ch} style={S.mono} />
                </F>
              )}

              {d.operation === 'create_database' && (
                <F label="Database Name">
                  <input type="text" name="db_name" value={d.db_name || ''} onChange={ch} style={S.inp} />
                </F>
              )}

              {d.operation === 'insert_data' && (
                <F label="Data (JSON or [variable])">
                  <textarea name="insert_data" rows={4} placeholder={'{"name": "John", "age": 30}'} value={d.insert_data || ''} onChange={ch} style={S.mono} />
                </F>
              )}

              <F label="Output Variable Name">
                <input
                  type="text"
                  name="outputVar"
                  placeholder="invoice_records"
                  value={d.outputVar || ''}
                  onChange={ch}
                  style={S.inp}
                />
                <span style={S.hint}>
                  Stored in workflow context as <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', padding: '1px 4px' }}>[{d.outputVar || 'invoice_records'}]</code> for downstream nodes.
                </span>
              </F>
            </Fields>
          </>}

          {/* ══════════ Windows Automation ══════════ */}
          {t?.startsWith('win_') && <>
            <Sec title="Windows Automation" />
            <Fields>
              {(t === 'win_start_app') && <F label="App Path"><input type="text" name="path" value={d.path || ''} onChange={ch} style={S.inp} /></F>}
              {(t === 'win_start_app' || t === 'run_exe') && <F label="Arguments"><input type="text" name="args" value={d.args || ''} onChange={ch} style={S.inp} /></F>}
              {['win_connect_app', 'win_close_app', 'win_find_window', 'win_focus_window', 'win_resize_window', 'win_click', 'win_double_click', 'win_right_click', 'win_type_text', 'win_send_keys', 'win_get_text', 'win_wait_element', 'win_dropdown_select', 'win_check', 'win_screenshot'].includes(t) && 
                <F label="Window Title (Optional)">
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input type="text" list="window-titles" name="title" value={d.title || ''} onChange={ch} style={S.inp} placeholder="Select or type..." />
                    <button title="Refresh open windows" onClick={fetchWindows} style={{ padding: '0 8px', background: '#f3f4f6', border: '1px solid #e5e7eb', borderRadius: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      {loadingWindows ? <Loader size={12} style={S.spin} /> : <RefreshCw size={12} color="#374151" />}
                    </button>
                  </div>
                  <datalist id="window-titles">
                    {openWindows.map(w => <option key={w} value={w} />)}
                  </datalist>
                </F>
              }
              {['win_click', 'win_double_click', 'win_right_click', 'win_type_text', 'win_get_text', 'win_get_element_info', 'win_wait_element', 'win_dropdown_select', 'win_check'].includes(t) && 
                <SelField label="Selector / Element target" name="selector" value={d.selector || ''} onChange={ch} ph="XPath, Automation ID, or UI path" />
              }
              {t === 'win_type_text' && <F label="Text to type"><input type="text" name="text" value={d.text || ''} onChange={ch} style={S.inp} /></F>}
              {t === 'win_send_keys' && <F label="Keys (e.g. ^a^c, {ENTER})"><input type="text" name="keys" value={d.keys || ''} onChange={ch} style={S.inp} /></F>}
              {t === 'win_dropdown_select' && <F label="Item Text"><input type="text" name="item_text" value={d.item_text || ''} onChange={ch} style={S.inp} /></F>}
              {['win_mouse_move', 'win_mouse_click', 'win_mouse_drag'].includes(t) && <>
                <F label="X Coordinate"><input type="number" name="x" value={d.x || ''} onChange={ch} style={S.inp} /></F>
                <F label="Y Coordinate"><input type="number" name="y" value={d.y || ''} onChange={ch} style={S.inp} /></F>
              </>}
              {t === 'win_run_cmd' && <>
                <F label="Command"><input type="text" name="command" value={d.command || ''} onChange={ch} style={S.inp} /></F>
                <F label="Wait for completion"><select name="wait" value={d.wait !== false} onChange={e=>set('wait', e.target.value==='true')} style={S.inp}><option value="true">Yes</option><option value="false">No</option></select></F>
              </>}
              {t === 'win_os_action' && <>
                <F label="Action"><select name="os_action" value={d.os_action || 'sleep'} onChange={ch} style={S.inp}>
                  <option value="sleep">Sleep</option>
                  <option value="mkdir">Make Directory</option>
                  <option value="shutdown">Shutdown</option>
                  <option value="restart">Restart</option>
                  <option value="logoff">Logoff</option>
                </select></F>
                {d.os_action === 'sleep' && <F label="Seconds"><input type="number" name="params.seconds" value={d.params?.seconds || '1'} onChange={e => set('params', {...(d.params||{}), seconds: e.target.value})} style={S.inp} /></F>}
                {d.os_action === 'mkdir' && <F label="Path"><input type="text" name="params.path" value={d.params?.path || ''} onChange={e => set('params', {...(d.params||{}), path: e.target.value})} style={S.inp} /></F>}
              </>}
            </Fields>
          </>}

          {/* ══════════ Excel Automation ══════════ */}
          {t.startsWith('excel_') && <>
            <Sec title="Excel Configuration" />
            <Fields>
              {(t === 'excel_create_workbook' || t === 'excel_open_workbook' || t === 'excel_save_workbook' || t === 'excel_close_workbook' || t === 'excel_read_cell' || t === 'excel_write_cell' || t === 'excel_read_range' || t === 'excel_write_range' || t === 'excel_add_sheet' || t === 'excel_delete_sheet') && (
                <F label="Session ID" icon={Hash}><input type="text" name="sessionId" placeholder="default" value={d.sessionId || 'default'} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_open_workbook' || t === 'excel_save_workbook') && (
                <F label="File Path" icon={FileText}><input type="text" name="filePath" placeholder="C:\path\to\excel.xlsx" value={d.filePath || ''} onChange={ch} style={S.inp} /></F>
              )}

              {(t === 'excel_read_cell' || t === 'excel_write_cell') && (
                <F label="Cell (e.g. A1)"><input type="text" name="cell" placeholder="A1" value={d.cell || ''} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_read_range') && (
                <F label="Range (e.g. A1:C10)"><input type="text" name="range" placeholder="A1:C10" value={d.range || ''} onChange={ch} style={S.inp} /></F>
              )}

              {(t === 'excel_write_range') && (
                <>
                  <F label="Start Cell (e.g. A1)"><input type="text" name="startCell" placeholder="A1" value={d.startCell || ''} onChange={ch} style={S.inp} /></F>
                  <F label="Data (JSON Array)">
                    <textarea name="data" rows={4} placeholder={'[ ["Name", "Age"], ["John", 30] ]'} value={d.data || ''} onChange={ch} style={S.mono} />
                  </F>
                </>
              )}

              {(t === 'excel_write_cell') && (
                <F label="Value"><input type="text" name="value" placeholder="Hello World" value={d.value || ''} onChange={ch} style={S.inp} /></F>
              )}
              
              {(t === 'excel_read_cell' || t === 'excel_write_cell' || t === 'excel_read_range' || t === 'excel_write_range' || t === 'excel_add_sheet' || t === 'excel_delete_sheet') && (
                <F label="Sheet Name (Optional)"><input type="text" name="sheetName" placeholder="Sheet1" value={d.sheetName || ''} onChange={ch} style={S.inp} /></F>
              )}
            </Fields>
          </>}

          {/* ══════════ Display ══════════ */}
          {t === 'display' && <>
            <Sec title="Display Output" />
            <Fields>
              <F label="Title"><input type="text" name="title" placeholder="e.g. Scraped Results" value={d.title || ''} onChange={ch} style={S.inp} /></F>
              <F label="Variable to Display"><input type="text" name="displayVar" placeholder="[my_variable] or variable_name" value={d.displayVar || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Leave blank to show all context variables.</span>
              </F>
              <F label="Format">
                <select name="formatType" value={d.formatType || 'auto'} onChange={ch} style={S.inp}>
                  <option value="auto">Auto Detect</option>
                  <option value="text">Plain Text</option>
                  <option value="json">JSON</option>
                  <option value="table">Table</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ Interactive Forms ══════════ */}
          {t === 'form_input' && <>
            <Sec title="Plug & Play Form" />
            <Fields>
              <F label="Form Title"><input type="text" name="title" placeholder="Please enter details" value={d.title || ''} onChange={ch} style={S.inp} /></F>
              
              {(() => {
                let schemaList = [];
                try { schemaList = JSON.parse(d.schema || '[]'); } catch(e) {}
                if (!Array.isArray(schemaList)) schemaList = [];
                
                const updateSchema = (newList) => set('schema', JSON.stringify(newList));
                
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={S.lbl}>Fields (Builder)</label>
                    {schemaList.map((f, i) => (
                      <div key={i} style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                        <input type="text" placeholder="ID (e.g. email)" value={f.name || ''} onChange={e => { const l = [...schemaList]; l[i].name = e.target.value; updateSchema(l); }} style={{ ...S.inp, flex: 1, padding: '4px 6px', fontSize: '11px' }} />
                        <input type="text" placeholder="Label (e.g. Email)" value={f.label || ''} onChange={e => { const l = [...schemaList]; l[i].label = e.target.value; updateSchema(l); }} style={{ ...S.inp, flex: 1, padding: '4px 6px', fontSize: '11px' }} />
                        <select value={f.type || 'text'} onChange={e => { const l = [...schemaList]; l[i].type = e.target.value; updateSchema(l); }} style={{ ...S.inp, width: '70px', padding: '4px', fontSize: '11px' }}>
                          <option value="text">text</option>
                          <option value="number">num</option>
                          <option value="password">pass</option>
                        </select>
                        <button onClick={() => { const l = [...schemaList]; l.splice(i, 1); updateSchema(l); }} style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', borderRadius: 0, cursor: 'pointer', padding: '0 6px', fontSize: '12px', fontWeight: 'bold' }}>X</button>
                      </div>
                    ))}
                    <button onClick={() => updateSchema([...schemaList, { name: '', label: '', type: 'text' }])} style={{ width: '100%', background: '#f3f4f6', border: '1px dashed #d1d5db', padding: '6px', borderRadius: 0, cursor: 'pointer', fontSize: '11px', fontWeight: 600, color: '#4b5563', marginTop: '2px' }}>
                      + Add Field
                    </button>
                  </div>
                );
              })()}
            </Fields>
          </>}

          {t === 'form_selection' && <>
            <Sec title="Selection Form" />
            <Fields>
              <F label="Prompt / Question"><input type="text" name="prompt" placeholder="Choose an option:" value={d.prompt || ''} onChange={ch} style={S.inp} /></F>
              <F label="Options (comma separated)"><input type="text" name="options" placeholder="Option A, Option B, Option C" value={d.options || ''} onChange={ch} style={S.inp} /></F>
              <F label="Allow Multiple?"><select name="multiple" value={d.multiple || 'false'} onChange={ch} style={S.inp}><option value="false">No (Radio/Dropdown)</option><option value="true">Yes (Checkboxes)</option></select></F>
            </Fields>
          </>}

          {/* ══════════ Datetime Utils ══════════ */}
          {t === 'util_get_datetime' && <>
            <Sec title="Get Datetime" />
            <Fields>
              <F label="Timezone"><input type="text" name="timezone" placeholder="UTC or local" value={d.timezone || 'UTC'} onChange={ch} style={S.inp} /></F>
              <F label="Return Format"><select name="format" value={d.format || 'iso'} onChange={ch} style={S.inp}><option value="iso">ISO 8601 String</option><option value="timestamp">Unix Timestamp</option><option value="custom">Custom Format</option></select></F>
              {d.format === 'custom' && <F label="Custom Format (strftime)"><input type="text" name="customFormat" placeholder="%Y-%m-%d %H:%M:%S" value={d.customFormat || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}
          
          {t === 'util_format_datetime' && <>
            <Sec title="Format Datetime" />
            <Fields>
              <F label="Input Datetime String"><input type="text" name="input_date" placeholder="[date_var] or 2026-10-04" value={d.input_date || ''} onChange={ch} style={S.inp} /></F>
              <F label="Input Format (Optional)"><input type="text" name="input_format" placeholder="%Y-%m-%d (blank for auto-detect)" value={d.input_format || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Format"><input type="text" name="output_format" placeholder="%B %d, %Y" value={d.output_format || '%Y-%m-%d %H:%M:%S'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_pdf_to_images' && <>
            <Sec title="PDF to Images" />
            <Fields>
              <F label="PDF File Path" icon={FileText}><input type="text" name="pdfPath" placeholder="C:\path\to\document.pdf" value={d.pdfPath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Folder" icon={FolderSync}><input type="text" name="outputFolder" placeholder="C:\path\to\output_folder" value={d.outputFolder || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['util_excel_to_csv', 'util_csv_to_excel', 'util_tsv_to_excel', 'util_json_to_csv', 'util_csv_to_json'].includes(t) && <>
            <Sec title="File Format Conversion" />
            <Fields>
              <F label="Source File Path" icon={FileText}><input type="text" name="sourcePath" placeholder="C:\path\to\source_file" value={d.sourcePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Destination File Path" icon={FileText}><input type="text" name="destPath" placeholder="C:\path\to\destination_file" value={d.destPath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_zip_files' && <>
            <Sec title="Zip Files" />
            <Fields>
              <F label="Source Folder/File" icon={FolderSync}><input type="text" name="sourcePath" placeholder="C:\path\to\folder" value={d.sourcePath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Zip Path" icon={FileText}><input type="text" name="zipPath" placeholder="C:\path\to\archive.zip" value={d.zipPath || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_unzip_file' && <>
            <Sec title="Unzip File" />
            <Fields>
              <F label="Zip File Path" icon={FileText}><input type="text" name="zipPath" placeholder="C:\path\to\archive.zip" value={d.zipPath || ''} onChange={ch} style={S.inp} /></F>
              <F label="Extract To Folder" icon={FolderSync}><input type="text" name="extractTo" placeholder="C:\path\to\extract_folder" value={d.extractTo || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_base64_encode' && <>
            <Sec title="Base64 Encode" />
            <Fields>
              <F label="Text or [Variable]" icon={Type}><input type="text" name="text" placeholder="Hello World" value={d.text || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'util_base64_decode' && <>
            <Sec title="Base64 Decode" />
            <Fields>
              <F label="Base64 String or [Variable]" icon={Code}><input type="text" name="base64Text" placeholder="SGVsbG8gV29ybGQ=" value={d.base64Text || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ Logic & DS ══════════ */}
          {t === 'logic_if' && <>
            <Sec title="If / Else Condition" />
            <Fields>
              <F label="Condition Expression (Python)">
                <input type="text" name="condition" placeholder="contains" value={d.condition || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>e.g., contains, equals, greater_than</span>
              </F>
              <F label="Variable 1"><input type="text" name="variable1" value={d.variable1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Variable 2"><input type="text" name="variable2" value={d.variable2 || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_for_loop' && <>
            <Sec title="For Loop" />
            <Fields>
              <F label="Target List (Iterable)"><input type="text" name="targetList" placeholder="[list_var]" value={d.targetList || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Item Var"><input type="text" name="outputItemVar" placeholder="item" value={d.outputItemVar || 'item'} onChange={ch} style={S.inp} /></F>
              <F label="Output Index Var"><input type="text" name="outputIndexVar" placeholder="index" value={d.outputIndexVar || 'index'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'ds_list' && <>
            <Sec title="List Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Empty List</option><option value="append">Append Item</option><option value="insert">Insert at Index</option><option value="remove">Remove Item</option><option value="pop">Pop Last Item</option><option value="extend">Extend with List</option><option value="clear">Clear List</option><option value="get">Get Item by Index</option><option value="set">Set Item at Index</option><option value="length">Get Length</option></select></F>
              {d.operation === 'create' && <F label="Initial Data (JSON array)"><input type="text" name="listData" placeholder="[1, 2, 3]" value={d.listData || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation !== 'create' && <F label="List Variable"><input type="text" name="list_var" placeholder="[my_list]" value={d.list_var || ''} onChange={ch} style={S.inp} /></F>}
              {['append', 'remove', 'insert', 'set'].includes(d.operation) && <F label="Value"><input type="text" name="value" placeholder="Item to add/remove/set" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['insert', 'get', 'set'].includes(d.operation) && <F label="Index"><input type="number" name="index" placeholder="0" value={d.index || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation === 'extend' && <F label="Other List Variable"><input type="text" name="otherList" placeholder="[other_list]" value={d.otherList || ''} onChange={ch} style={S.inp} /></F>}
              {['create', 'get', 'length', 'pop'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_dict' && <>
            <Sec title="Dictionary Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Empty Dict</option><option value="set">Set Key/Value</option><option value="get">Get Value by Key</option><option value="remove">Remove Key</option><option value="has_key">Check if Has Key</option><option value="keys">Get All Keys</option><option value="values">Get All Values</option><option value="clear">Clear Dict</option></select></F>
              {d.operation === 'create' && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="my_dict" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation !== 'create' && <F label="Dict Variable"><input type="text" name="dictVar" placeholder="[my_dict]" value={d.dictVar || ''} onChange={ch} style={S.inp} /></F>}
              {['set', 'get', 'remove', 'has_key'].includes(d.operation) && <F label="Key"><input type="text" name="key" placeholder="my_key" value={d.key || ''} onChange={ch} style={S.inp} /></F>}
              {d.operation === 'set' && <F label="Value"><input type="text" name="value" placeholder="my_value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['get', 'has_key', 'keys', 'values'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_string' && <>
            <Sec title="String Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'concat'} onChange={ch} style={S.inp}><option value="concat">Concat</option><option value="substring">Substring</option><option value="replace">Replace</option><option value="lower">To Lowercase</option><option value="upper">To Uppercase</option><option value="trim">Trim</option><option value="split">Split</option><option value="join">Join List</option><option value="length">Get Length</option><option value="contains">Contains</option><option value="match">Regex Match</option></select></F>
              <F label="Input String/Variable"><input type="text" name="inputStr" placeholder="Hello" value={d.inputStr || ''} onChange={ch} style={S.inp} /></F>
              {['concat', 'replace', 'split', 'join', 'contains', 'match'].includes(d.operation) && <F label={d.operation === 'join' ? 'List Variable' : 'Argument (Target/Separator)'}><input type="text" name="arg1" value={d.arg1 || ''} onChange={ch} style={S.inp} /></F>}
              {['replace', 'substring'].includes(d.operation) && <F label={d.operation === 'substring' ? 'End Index / Length' : 'Replacement'}><input type="text" name="arg2" value={d.arg2 || ''} onChange={ch} style={S.inp} /></F>}
              <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'ds_set' && <>
            <Sec title="Set (Unique Collection)" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'create'} onChange={ch} style={S.inp}><option value="create">Create Set</option><option value="add">Add Item</option><option value="remove">Remove Item</option><option value="has">Check Has Item</option><option value="union">Union</option><option value="intersection">Intersection</option><option value="difference">Difference</option></select></F>
              <F label="Set Variable 1"><input type="text" name="set1" placeholder="[my_set]" value={d.set1 || ''} onChange={ch} style={S.inp} /></F>
              {['add', 'remove', 'has'].includes(d.operation) && <F label="Value"><input type="text" name="value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['union', 'intersection', 'difference'].includes(d.operation) && <F label="Set Variable 2"><input type="text" name="set2" placeholder="[other_set]" value={d.set2 || ''} onChange={ch} style={S.inp} /></F>}
              {['create', 'has', 'union', 'intersection', 'difference'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_stack_queue' && <>
            <Sec title="Stack / Queue Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'push'} onChange={ch} style={S.inp}><option value="push">Push (Add to End)</option><option value="pop">Pop (Remove from End)</option><option value="unshift">Unshift (Add to Start)</option><option value="shift">Shift (Remove from Start)</option></select></F>
              <F label="Array/List Variable"><input type="text" name="listVar" placeholder="[my_list]" value={d.listVar || ''} onChange={ch} style={S.inp} /></F>
              {['push', 'unshift'].includes(d.operation) && <F label="Value"><input type="text" name="value" value={d.value || ''} onChange={ch} style={S.inp} /></F>}
              {['pop', 'shift'].includes(d.operation) && <F label="Output Variable Name"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>}
            </Fields>
          </>}

          {t === 'ds_math' && <>
            <Sec title="Math Operations" />
            <Fields>
              <F label="Operation"><select name="operation" value={d.operation || 'add'} onChange={ch} style={S.inp}><option value="add">Add (+)</option><option value="subtract">Subtract (-)</option><option value="multiply">Multiply (*)</option><option value="divide">Divide (/)</option></select></F>
              <F label="Operand 1"><input type="text" name="operand1" placeholder="9" value={d.operand1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Operand 2"><input type="text" name="operand2" placeholder="[current_num]" value={d.operand2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" placeholder="result" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_switch' && <>
            <Sec title="Switch Case" />
            <Fields>
              <F label="Switch Variable"><input type="text" name="switchVar" value={d.switchVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Case Values (comma separated)"><input type="text" name="cases" placeholder="pending, approved, rejected" value={d.cases || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_compare' && <>
            <Sec title="Compare" />
            <Fields>
              <F label="Operator"><select name="operator" value={d.operator || '=='} onChange={ch} style={S.inp}><option value="==">==</option><option value="!=">!=</option><option value=">">&gt;</option><option value="<">&lt;</option></select></F>
              <F label="Value 1"><input type="text" name="val1" value={d.val1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Value 2"><input type="text" name="val2" value={d.val2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['logic_and', 'logic_or'].includes(t) && <>
            <Sec title={t === 'logic_and' ? "AND" : "OR"} />
            <Fields>
              <F label="Condition 1"><input type="text" name="cond1" placeholder="[var1]" value={d.cond1 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Condition 2"><input type="text" name="cond2" placeholder="[var2]" value={d.cond2 || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}
          
          {t === 'logic_not' && <>
            <Sec title="NOT" />
            <Fields>
              <F label="Condition"><input type="text" name="cond" placeholder="[var]" value={d.cond || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_set_var' && <>
            <Sec title="Set Variable" />
            <Fields>
              <F label="Variable Name"><input type="text" name="outputVar" value={d.outputVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Value"><input type="text" name="val" value={d.val || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_for_each' && <>
            <Sec title="For Each" />
            <Fields>
              <F label="List Variable"><input type="text" name="listVar" placeholder="[items]" value={d.listVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Item Output Var"><input type="text" name="itemVar" placeholder="item" value={d.itemVar || 'item'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_while' && <>
            <Sec title="While Loop" />
            <Fields>
              <F label="Condition Expression"><input type="text" name="cond" placeholder="count < 5" value={d.cond || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {['logic_break', 'logic_continue'].includes(t) && <>
            <Sec title={t === 'logic_break' ? "Break" : "Continue"} />
            <div style={{...S.hint, padding: '10px'}}>Interrupts or continues the current loop.</div>
          </>}

          {t === 'logic_retry' && <>
            <Sec title="Retry Block" />
            <Fields>
              <F label="Max Attempts"><input type="number" name="attempts" value={d.attempts || 3} onChange={ch} style={S.inp} /></F>
              <F label="Delay (ms)"><input type="number" name="delay" value={d.delay || 1000} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'logic_try_catch' && <>
            <Sec title="Try / Catch" />
            <div style={{...S.hint, padding: '10px'}}>Connect 'try' and 'catch' paths from this node.</div>
            <Fields>
              <F label="Error Output Var"><input type="text" name="errorVar" value={d.errorVar || 'error_msg'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'flow_parallel' && <>
            <Sec title="Parallel Branching" />
            <div style={{...S.hint, padding: '10px'}}>Executes all connected outputs concurrently.</div>
          </>}

          {t === 'flow_wait' && <>
            <Sec title="Wait / Delay" />
            <Fields>
              <F label="Duration (ms)"><input type="number" name="duration" placeholder="1000" value={d.duration || ''} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'flow_subworkflow' && <>
            <Sec title="Subworkflow" />
            <Fields>
              <F label="Workflow ID"><input type="text" name="workflowId" placeholder="123456789" value={d.workflowId || ''} onChange={ch} style={S.inp} /></F>
              <F label="Input Data (JSON)"><input type="text" name="inputJson" placeholder='{"status":"pending"}' value={d.inputJson || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {t === 'custom_workflow' && <>
            <Sec title="Custom Workflow Action" />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--success-soft)', borderRadius: '6px', margin: '16px 0 12px 0', border: '1px solid var(--success)' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--success)' }}>Capture Dropped Actions</span>
              <input type="checkbox" checked={props.captureNodeId === d.id} onChange={(e) => props.setCaptureNodeId(e.target.checked ? d.id : null)} style={{ accentColor: 'var(--success)' }} />
            </div>

            <div style={{ marginTop: '16px', border: '1px solid var(--border-color)' }}>
              <div style={{ padding: '8px', background: 'var(--input-bg)', fontSize: '11px', fontWeight: 'bold' }}>Child Actions</div>
              <div 
                style={{ padding: '8px', minHeight: '150px', background: 'var(--panel-bg)', display: 'flex', flexDirection: 'column', gap: '4px' }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                onDrop={(e) => {
                  e.preventDefault();
                  const type = e.dataTransfer.getData('application/reactflow');
                  if (!type) return;
                  const newAction = { id: `act-${Date.now()}`, type, label: type.split('_').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ') };
                  const currentChildren = d.children || [];
                  set('children', [...currentChildren, newAction]);
                }}
              >
                {(!d.children || d.children.length === 0) && <div style={{ color: 'var(--text-muted)', fontSize: '11px', textAlign: 'center', padding: '20px' }}>Drag and drop actions here from the sidebar.</div>}
                {(d.children || []).map((act, i) => (
                  <div key={act.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px', background: 'var(--input-bg)', border: '1px solid var(--border-color)', fontSize: '11px' }}>
                    <span style={{ fontWeight: 'bold', width: '20px' }}>{i + 1}.</span>
                    <span style={{ flex: 1 }}>{act.label || act.type}</span>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button title="Cut" onClick={() => { window.__clipboard_action = JSON.stringify(act); set('children', d.children.filter(x => x.id !== act.id)); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><Scissors size={13} /></button>
                      <button title="Copy" onClick={() => { window.__clipboard_action = JSON.stringify(act); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><Copy size={12}/></button>
                      <button title="Delete" onClick={() => {
                        window.__undo_action = JSON.stringify({ act, i });
                        set('children', d.children.filter(x => x.id !== act.id)); 
                      }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'red' }}><Trash2 size={12}/></button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '8px', background: 'var(--input-bg)', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '4px' }}>
                <button title="Undo Delete" onClick={() => {
                  if (window.__undo_action) {
                    const { act, i } = JSON.parse(window.__undo_action);
                    const newC = [...(d.children||[])];
                    newC.splice(i, 0, act);
                    set('children', newC);
                    window.__undo_action = null;
                  }
                }} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', padding: '4px 8px', fontSize: '11px', cursor: 'pointer', color: 'var(--text-main)' }}>Undo</button>
                <button title="Paste" onClick={() => {
                  if (window.__clipboard_action) {
                    const act = JSON.parse(window.__clipboard_action);
                    act.id = `act-${Date.now()}`;
                    set('children', [...(d.children||[]), act]);
                  }
                }} style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-color)', padding: '4px 8px', fontSize: '11px', cursor: 'pointer', color: 'var(--text-main)' }}>Paste</button>
              </div>
            </div>
          </>}

          {/* List Operations that fall under DS */}
          {['ds_filter', 'ds_map', 'ds_sort', 'ds_unique', 'ds_find', 'ds_count', 'ds_group_by', 'ds_merge', 'ds_split'].includes(t) && <>
            <Sec title="Data Structure Operation" />
            <Fields>
              <F label="Input Variable"><input type="text" name="inputVar" placeholder="[my_data]" value={d.inputVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Condition / Field"><input type="text" name="condition" placeholder="amount > 5000" value={d.condition || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

          {/* ══════════ LangGraph: Prompt Chaining ══════════ */}
          {t === 'prompt_chain' && <>
            <Sec title="Prompt Chaining (Sequential LLM)" />
            <Fields>
              <F label="Initial Topic / Input" icon={Target}>
                <input type="text" name="topic" placeholder="Topic or [context_var]" value={d.topic || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Step 1: Initial Prompt" icon={MessageSquare}>
                <textarea name="step1" rows={2} placeholder="Write a draft about: {input}" value={d.step1 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Step 2: Improvement Prompt" icon={MessageSquare}>
                <textarea name="step2" rows={2} placeholder="Review and improve this draft: {previous_output}" value={d.step2 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Step 3: Final Polish" icon={MessageSquare}>
                <textarea name="step3" rows={2} placeholder="Add a surprising twist and polish: {previous_output}" value={d.step3 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Gate Condition (Python expression, optional)" icon={GitBranch}>
                <input type="text" name="gateCondition" placeholder="len(output) > 50" value={d.gateCondition || ''} onChange={ch} style={S.inp} />
              </F>
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="claude">Anthropic Claude</option>
                    <option value="groq">Groq</option>
                  </select>
                </F>
                <F label="Model" icon={Cpu}>
                  <input type="text" name="model" placeholder="gpt-4o / gemini-1.5-flash" value={d.model || ''} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
            </Fields>
          </>}

          {/* ══════════ LangGraph: Parallelization ══════════ */}
          {t === 'parallel_builder' && <>
            <Sec title="Parallelization (Multi-Branch LLM)" />
            <Fields>
              <F label="Common Topic / Input" icon={Target}>
                <input type="text" name="topic" placeholder="e.g., cats or [topic_var]" value={d.topic || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Branch 1: Prompt" icon={MessageSquare}>
                <textarea name="branch1" rows={2} placeholder="Write a joke about: {topic}" value={d.branch1 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Branch 2: Prompt" icon={MessageSquare}>
                <textarea name="branch2" rows={2} placeholder="Write a story about: {topic}" value={d.branch2 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Branch 3: Prompt" icon={MessageSquare}>
                <textarea name="branch3" rows={2} placeholder="Write a poem about: {topic}" value={d.branch3 || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Aggregation Method" icon={Layers}>
                <select name="aggregationMethod" value={d.aggregationMethod || 'template'} onChange={ch} style={S.inp}>
                  <option value="template">Template Formatting</option>
                  <option value="llm_synthesize">LLM Synthesis Agent</option>
                  <option value="json_merge">JSON Merge Object</option>
                </select>
              </F>
              {d.aggregationMethod === 'template' && (
                <F label="Aggregator Template" icon={Code}>
                  <textarea name="aggregatorTemplate" rows={2} placeholder="Story: {branch_2}\n\nJoke: {branch_1}" value={d.aggregatorTemplate || ''} onChange={ch} style={S.mono} />
                </F>
              )}
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="claude">Anthropic Claude</option>
                  </select>
                </F>
                <F label="Model" icon={Cpu}>
                  <input type="text" name="model" placeholder="gpt-4o" value={d.model || ''} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
            </Fields>
          </>}

          {/* ══════════ LangGraph: Orchestrator-Worker ══════════ */}
          {t === 'orchestrator_worker' && <>
            <Sec title="Orchestrator-Worker Pattern" />
            <Fields>
              <F label="Main Goal / Topic" icon={Target}>
                <textarea name="topic" rows={3} placeholder="Create a comprehensive market research report on AI Agents..." value={d.topic || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Max Sections / Workers" icon={Hash}>
                <input type="number" name="maxSections" min={2} max={10} value={d.maxSections || 4} onChange={ch} style={S.inp} />
              </F>
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="claude">Anthropic Claude</option>
                  </select>
                </F>
                <F label="Model" icon={Cpu}>
                  <input type="text" name="model" placeholder="gpt-4o" value={d.model || ''} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
            </Fields>
          </>}

          {/* ══════════ LangGraph: Evaluator-Optimizer ══════════ */}
          {t === 'evaluator_optimizer' && <>
            <Sec title="Evaluator-Optimizer Loop" />
            <Fields>
              <F label="Task / Topic to Optimize" icon={Target}>
                <textarea name="topic" rows={3} placeholder="Write a persuasive email pitch for our product..." value={d.topic || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Success Criteria / Rubric" icon={CheckCircle}>
                <textarea name="criteria" rows={2} placeholder="Must be concise (under 150 words), have an engaging subject line, and no buzzwords." value={d.criteria || ''} onChange={ch} style={S.mono} />
              </F>
              <F label="Max Iterations" icon={RefreshCw}>
                <input type="number" name="maxIterations" min={1} max={10} value={d.maxIterations || 3} onChange={ch} style={S.inp} />
              </F>
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="claude">Anthropic Claude</option>
                  </select>
                </F>
                <F label="Model" icon={Cpu}>
                  <input type="text" name="model" placeholder="gpt-4o" value={d.model || ''} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
            </Fields>
          </>}

          {/* ══════════ LangGraph: Store (Cross-Thread Memory) ══════════ */}
          {(t === 'langgraph_store' || t === 'store') && <>
            <Sec title="LangGraph Store (Cross-Thread Memory)" />
            <Fields>
              <F label="Operation" icon={Settings}>
                <select name="operation" value={d.operation || 'put'} onChange={ch} style={S.inp}>
                  <option value="put">Put Memory (Store / Overwrite)</option>
                  <option value="get">Get Memory (Lookup by Key)</option>
                  <option value="search">Search Memories (Prefix / Keyword)</option>
                  <option value="delete">Delete Memory</option>
                  <option value="list_namespaces">List All Namespaces</option>
                </select>
              </F>
              <F label="Namespace" icon={Globe}>
                <input type="text" name="namespace" placeholder="user_1/memories or system_facts" value={d.namespace || ''} onChange={ch} style={S.inp} />
              </F>
              {['put', 'get', 'delete'].includes(d.operation || 'put') && (
                <F label="Memory Key" icon={Hash}>
                  <input type="text" name="key" placeholder="user_preference or food_taste" value={d.key || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              {(d.operation || 'put') === 'put' && (
                <F label="Memory Data / Value (JSON or [var])" icon={Code}>
                  <textarea name="value" rows={3} placeholder='{"food_preference": "I love pizza"}' value={d.value || ''} onChange={ch} style={S.mono} />
                </F>
              )}
              {d.operation === 'search' && (
                <>
                  <F label="Search Query" icon={Search}>
                    <input type="text" name="query" placeholder="What does user like to eat?" value={d.query || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Result Limit" icon={Hash}>
                    <input type="number" name="limit" min={1} max={100} value={d.limit || 10} onChange={ch} style={S.inp} />
                  </F>
                </>
              )}
            </Fields>
          </>}

          {/* ══════════ LangGraph: Fault Tolerance ══════════ */}
          {t === 'fault_tolerance' && <>
            <Sec title="Fault Tolerance & Resilience" />
            <Fields>
              <F label="Target Task / Expression" icon={Target}>
                <textarea name="task" rows={3} placeholder="Perform sensitive API or LLM call..." value={d.task || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Execution Mode" icon={Settings}>
                <select name="mode" value={d.mode || 'llm'} onChange={ch} style={S.inp}>
                  <option value="llm">LLM Invocation (with auto-retry)</option>
                  <option value="python_eval">Python Expression (with auto-retry)</option>
                </select>
              </F>
              <Row>
                <F label="Max Retry Attempts" icon={RefreshCw}>
                  <input type="number" name="maxAttempts" min={1} max={10} value={d.maxAttempts || 3} onChange={ch} style={S.inp} />
                </F>
                <F label="Timeout (seconds)" icon={Timer}>
                  <input type="number" name="timeout" min={1} max={300} value={d.timeout || 30} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <Row>
                <F label="Initial Delay (s)" icon={Timer}>
                  <input type="number" name="initialInterval" step="0.1" value={d.initialInterval || 1.0} onChange={ch} style={S.inp} />
                </F>
                <F label="Backoff Multiplier" icon={Hash}>
                  <input type="number" name="backoffFactor" step="0.5" value={d.backoffFactor || 2.0} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <F label="Compensation Fallback Value (Saga pattern)" icon={CheckCircle}>
                <textarea name="fallbackValue" rows={2} placeholder="Fallback result returned when all attempts fail..." value={d.fallbackValue || ''} onChange={ch} style={S.mono} />
              </F>
              {d.mode !== 'python_eval' && (
                <>
                  <Row>
                    <F label="Provider" icon={Sparkles}>
                      <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                        <option value="openai">OpenAI</option>
                        <option value="gemini">Google Gemini</option>
                      </select>
                    </F>
                    <F label="Model" icon={Cpu}>
                      <input type="text" name="model" placeholder="gpt-4o" value={d.model || ''} onChange={ch} style={S.inp} />
                    </F>
                  </Row>
                  <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
                </>
              )}
            </Fields>
          </>}

          {/* ══════════ LangGraph: Reducers & Overwrite ══════════ */}
          {t === 'reducer_overwrite' && <>
            <Sec title="State Reducers & Overwrite" />
            <Fields>
              <F label="Operation Mode" icon={Layers}>
                <select name="mode" value={d.mode || 'reduce'} onChange={ch} style={S.inp}>
                  <option value="reduce">Apply Reducer Functions (Append / Sum / Merge)</option>
                  <option value="overwrite">Bypass Reducers with Overwrite (__overwrite__)</option>
                  <option value="private_state">Private State Isolation (Filter for Node)</option>
                </select>
              </F>
              {d.mode === 'overwrite' ? (
                <>
                  <F label="Target Channel Key" icon={Hash}>
                    <input type="text" name="target_key" placeholder="messages" value={d.target_key || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Overwrite Value (JSON / String)" icon={Code}>
                    <textarea name="overwrite_value" rows={3} placeholder='["New replaced messages list"]' value={d.overwrite_value || ''} onChange={ch} style={S.mono} />
                  </F>
                </>
              ) : d.mode === 'private_state' ? (
                <>
                  <F label="Private State Keys (Comma-separated)" icon={Shield}>
                    <input type="text" name="private_keys" placeholder="intermediate_token, secret_calc" value={d.private_keys || ''} onChange={ch} style={S.inp} />
                  </F>
                  <F label="Public State Keys (Passed to Graph)" icon={Globe}>
                    <input type="text" name="public_keys" placeholder="final_answer, status" value={d.public_keys || ''} onChange={ch} style={S.inp} />
                  </F>
                </>
              ) : (
                <>
                  <F label="Key Strategy (JSON)" icon={Settings}>
                    <textarea name="key_strategy" rows={2} placeholder='{"messages": "append", "count": "sum", "metadata": "merge"}' value={d.key_strategy || ''} onChange={ch} style={S.mono} />
                  </F>
                  <F label="Incoming Updates (JSON)" icon={Code}>
                    <textarea name="updates" rows={3} placeholder='{"messages": ["Hello"], "count": 1}' value={d.updates || ''} onChange={ch} style={S.mono} />
                  </F>
                </>
              )}
            </Fields>
          </>}

          {/* ══════════ LangGraph: Command API ══════════ */}
          {t === 'command_node' && <>
            <Sec title="Command API (State Update + Goto Hop)" />
            <Fields>
              <F label="Target Destination (goto)" icon={GitBranch}>
                <input type="text" name="goto" placeholder="node_name or END" value={d.goto || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Graph Scope" icon={Network}>
                <select name="graph_scope" value={d.graph_scope || 'current'} onChange={ch} style={S.inp}>
                  <option value="current">Current Graph</option>
                  <option value="parent">Parent Graph (Command.PARENT)</option>
                </select>
              </F>
              <F label="State Update (JSON Payload)" icon={Code}>
                <textarea name="update" rows={3} placeholder='{"status": "routed", "result": "ready"}' value={d.update || ''} onChange={ch} style={S.mono} />
              </F>
              <Row>
                <F label="Tool Command Mode" icon={Settings}>
                  <select name="is_tool_call" value={d.is_tool_call ? 'yes' : 'no'} onChange={(e) => ch({ target: { name: 'is_tool_call', value: e.target.value === 'yes' } })} style={S.inp}>
                    <option value="no">Normal Node</option>
                    <option value="yes">Inside Tool (Appends ToolMessage)</option>
                  </select>
                </F>
                {d.is_tool_call && (
                  <F label="Tool Call ID" icon={Hash}>
                    <input type="text" name="tool_call_id" placeholder="call_xyz123" value={d.tool_call_id || ''} onChange={ch} style={S.inp} />
                  </F>
                )}
              </Row>
            </Fields>
          </>}

          {/* ══════════ LangGraph: Loop Controller ══════════ */}
          {t === 'loop_controller' && <>
            <Sec title="Loop Controller & Recursion Guard" />
            <Fields>
              <Row>
                <F label="Loop Target Node" icon={RefreshCw}>
                  <input type="text" name="loop_target_node" placeholder="agent_node" value={d.loop_target_node || ''} onChange={ch} style={S.inp} />
                </F>
                <F label="Exit Node" icon={CheckCircle}>
                  <input type="text" name="exit_node" placeholder="END" value={d.exit_node || 'END'} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <Row>
                <F label="Recursion Limit" icon={Hash}>
                  <input type="number" name="recursion_limit" min={1} max={50} value={d.recursion_limit || 10} onChange={ch} style={S.inp} />
                </F>
                <F label="Termination Type" icon={Target}>
                  <select name="termination_type" value={d.termination_type || 'condition'} onChange={ch} style={S.inp}>
                    <option value="condition">Boolean Flag Check</option>
                    <option value="length_threshold">List Length Threshold</option>
                    <option value="score_threshold">Score / Quality Threshold</option>
                  </select>
                </F>
              </Row>
              <Row>
                <F label="Check Key / State Flag" icon={FileText}>
                  <input type="text" name="check_key" placeholder="is_complete / messages / score" value={d.check_key || ''} onChange={ch} style={S.inp} />
                </F>
                <F label="Threshold (Value/Length)" icon={Hash}>
                  <input type="number" name="threshold" value={d.threshold || 5} onChange={ch} style={S.inp} />
                </F>
              </Row>
            </Fields>
          </>}

          {/* ══════════ LangGraph: Mermaid Visualizer ══════════ */}
          {t === 'mermaid_visualizer' && <>
            <Sec title="Mermaid Visualizer & Exporter" />
            <Fields>
              <F label="Diagram Title" icon={FileText}>
                <input type="text" name="title" placeholder="My LangGraph Workflow" value={d.title || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Curve Style" icon={Settings}>
                <select name="curve_style" value={d.curve_style || 'linear'} onChange={ch} style={S.inp}>
                  <option value="linear">Linear (Default)</option>
                  <option value="basis">Basis (Smooth)</option>
                  <option value="stepBefore">Step Before (Orthogonal)</option>
                </select>
              </F>
            </Fields>
          </>}

          {/* ══════════ LangGraph Primitives (Tool Node, Router, Checkpoint, etc.) ══════════ */}
          {t === 'langgraph_tool' && <>
            <Sec title="LangGraph Tool Node" />
            <Fields>
              <F label="Tool Type" icon={Settings}>
                <select name="toolName" value={d.toolName || 'calculator'} onChange={ch} style={S.inp}>
                  <option value="calculator">Calculator (Math eval)</option>
                  <option value="string_ops">String Operations</option>
                  <option value="json_transform">JSON Transform & Path</option>
                  <option value="wikipedia">Wikipedia Search</option>
                </select>
              </F>
              <F label="Tool Input" icon={Code}>
                <input type="text" name="toolInput" placeholder="2 * 3 or [my_var]" value={d.toolInput || ''} onChange={ch} style={S.inp} />
              </F>
              {d.toolName === 'string_ops' && (
                <F label="Operation" icon={Settings}>
                  <select name="operation" value={d.operation || 'upper'} onChange={ch} style={S.inp}>
                    <option value="upper">Uppercase</option>
                    <option value="lower">Lowercase</option>
                    <option value="len">Length</option>
                    <option value="reverse">Reverse</option>
                  </select>
                </F>
              )}
              {d.toolName === 'json_transform' && (
                <F label="JSON Path" icon={Settings}>
                  <input type="text" name="jsonPath" placeholder="user.profile.name" value={d.jsonPath || ''} onChange={ch} style={S.inp} />
                </F>
              )}
            </Fields>
          </>}

          {t === 'langgraph_router' && <>
            <Sec title="Conditional Router" />
            <Fields>
              <F label="Routing Condition (Python expression)" icon={GitBranch}>
                <input type="text" name="condition" placeholder="len(scraped) > 100" value={d.condition || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Evaluated against workflow variables.</span>
              </F>
              <Row>
                <F label="Branch True" icon={CheckCircle}>
                  <input type="text" name="branchTrue" placeholder="yes" value={d.branchTrue || 'yes'} onChange={ch} style={S.inp} />
                </F>
                <F label="Branch False" icon={XCircle}>
                  <input type="text" name="branchFalse" placeholder="no" value={d.branchFalse || 'no'} onChange={ch} style={S.inp} />
                </F>
              </Row>
            </Fields>
          </>}

          {t === 'checkpoint' && <>
            <Sec title="Checkpoint Persistence" />
            <Fields>
              <F label="Operation" icon={Settings}>
                <select name="operation" value={d.operation || 'save'} onChange={ch} style={S.inp}>
                  <option value="save">Save State Snapshot</option>
                  <option value="load">Load State Snapshot</option>
                  <option value="list">List All Checkpoints</option>
                  <option value="delete">Delete Checkpoint</option>
                </select>
              </F>
              <F label="Checkpoint ID" icon={Hash}>
                <input type="text" name="checkpointId" placeholder="thread_1_ckpt" value={d.checkpointId || 'default'} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

          {t === 'human' && <>
            <Sec title="Human Approval (Interrupt)" />
            <Fields>
              <F label="Prompt Question" icon={MessageSquare}>
                <textarea name="question" rows={2} placeholder="Please review and approve the generated draft..." value={d.question || ''} onChange={ch} style={S.mono} />
              </F>
            </Fields>
          </>}

          {t === 'subagent' && <>
            <Sec title="Worker Subagent" />
            <Fields>
              <F label="Worker Task" icon={Target}>
                <textarea name="task" rows={3} placeholder="Specific sub-task to execute..." value={d.task || ''} onChange={ch} style={S.inp} />
              </F>
              <Row>
                <F label="Provider" icon={Sparkles}>
                  <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                    <option value="openai">OpenAI</option>
                    <option value="gemini">Google Gemini</option>
                    <option value="claude">Anthropic Claude</option>
                  </select>
                </F>
                <F label="Model" icon={Cpu}>
                  <input type="text" name="model" placeholder="gpt-4o-mini" value={d.model || ''} onChange={ch} style={S.inp} />
                </F>
              </Row>
              <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />
            </Fields>
          </>}

          {t === 'send_map' && <>
            <Sec title="Send / Fan-Out Map-Reduce" />
            <Fields>
              <F label="Operation" icon={Settings}>
                <select name="operation" value={d.operation || 'fanout'} onChange={ch} style={S.inp}>
                  <option value="fanout">Fan-Out (Map list items)</option>
                  <option value="fanin">Fan-In (Merge lists)</option>
                  <option value="transform">Transform (Expression)</option>
                </select>
              </F>
              {d.operation !== 'fanin' && (
                <F label="Input List Variable" icon={List}>
                  <input type="text" name="inputVar" placeholder="my_list" value={d.inputVar || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              {d.operation === 'fanin' && (
                <F label="Merge Variables (comma separated)" icon={Layers}>
                  <input type="text" name="mergeVars" placeholder="var1, var2, var3" value={d.mergeVars || ''} onChange={ch} style={S.inp} />
                </F>
              )}
              {d.operation === 'fanout' && (
                <F label="Output Template" icon={Code}>
                  <input type="text" name="outputTemplate" placeholder="{item}" value={d.outputTemplate || '{item}'} onChange={ch} style={S.mono} />
                </F>
              )}
            </Fields>
          </>}

          {t === 'state_manager' && <>
            <Sec title="State Manager" />
            <Fields>
              <F label="Operation" icon={Settings}>
                <select name="operation" value={d.operation || 'set'} onChange={ch} style={S.inp}>
                  <option value="set">Set Variable</option>
                  <option value="append">Append to List</option>
                  <option value="delete">Delete Variable</option>
                </select>
              </F>
              <F label="Variable Name" icon={Hash}>
                <input type="text" name="varName" placeholder="my_state_var" value={d.varName || ''} onChange={ch} style={S.inp} />
              </F>
              <F label="Value" icon={Code}>
                <input type="text" name="value" placeholder="New value or [other_var]" value={d.value || ''} onChange={ch} style={S.inp} />
              </F>
            </Fields>
          </>}

        </>
      )}

      {/* ── Code Tab for LLM Nodes ── */}
      {tab === 'Code' && (t === 'chain' || t === 'langgraph') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 14px',
            background: d.useCustomCode ? 'rgba(16, 185, 129, 0.08)' : 'var(--input-bg)',
            borderRadius: '8px',
            border: `1px solid ${d.useCustomCode ? 'var(--success, #10b981)' : 'var(--border-color)'}`,
            transition: 'all 0.2s ease'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>Custom Python LLM Function</span>
                {d.useCustomCode ? (
                  <span style={{ fontSize: '9px', background: '#10b981', color: '#fff', padding: '1px 6px', borderRadius: '10px', fontWeight: 800 }}>ACTIVE</span>
                ) : (
                  <span style={{ fontSize: '9px', background: 'var(--border-color)', color: 'var(--text-muted)', padding: '1px 6px', borderRadius: '10px', fontWeight: 600 }}>OFF</span>
                )}
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                {d.useCustomCode 
                  ? 'Your custom Python function is active and will be executed for this LLM node.' 
                  : 'Toggle ON to write any Python code to call any LLM or model.'}
              </span>
            </div>
            <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px', cursor: 'pointer', flexShrink: 0 }}>
              <input 
                type="checkbox" 
                checked={!!d.useCustomCode} 
                onChange={(e) => {
                  const checked = e.target.checked;
                  set('useCustomCode', checked);
                  if (checked && !d.customCode) {
                    set('customCode', DEFAULT_LLM_PYTHON_CODE);
                  }
                }} 
                style={{ opacity: 0, width: 0, height: 0 }} 
              />
              <span style={{
                position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: d.useCustomCode ? '#10b981' : '#3f3f46',
                borderRadius: '24px', transition: '.2s'
              }}>
                <span style={{
                  position: 'absolute', content: '""', height: '18px', width: '18px', left: d.useCustomCode ? '23px' : '3px', bottom: '3px',
                  backgroundColor: 'white', borderRadius: '50%', transition: '.2s'
                }} />
              </span>
            </label>
          </div>

          {/* Editor Header Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Python Code Block
              </span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>· LiteLLM / OpenAI / Custom</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={() => set('customCode', DEFAULT_LLM_PYTHON_CODE)}
                title="Reset to default template"
                style={{ background: 'none', border: '1px solid var(--border-color)', color: 'var(--text-muted)', borderRadius: '4px', padding: '3px 8px', fontSize: '10px', cursor: 'pointer' }}
              >
                Reset Code
              </button>
            </div>
          </div>

          {/* Monaco Code Editor */}
          <div style={{
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            overflow: 'hidden',
            height: '320px',
            background: '#1e1e1e',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
          }}>
            <Editor
              height="100%"
              defaultLanguage="python"
              language="python"
              theme="vs-dark"
              value={d.customCode !== undefined ? d.customCode : DEFAULT_LLM_PYTHON_CODE}
              onChange={(val) => set('customCode', val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 12.5,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                tabSize: 4,
                automaticLayout: true,
                wordWrap: 'on',
                padding: { top: 8, bottom: 8 }
              }}
            />
          </div>

          {/* Scope Variables Pill Guide */}
          <div style={{ background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '5px' }}>
              Available Scope Variables:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '10.5px', fontFamily: 'monospace' }}>
              <span style={{ background: 'var(--panel-bg)', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-main)' }}>prompt</span>
              <span style={{ background: 'var(--panel-bg)', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-main)' }}>context</span>
              <span style={{ background: 'var(--panel-bg)', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-main)' }}>api_key</span>
              <span style={{ background: 'var(--panel-bg)', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '3px', color: 'var(--text-main)' }}>model</span>
            </div>
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.4 }}>
              Write any function or script to call an LLM. Return result from <code style={{ color: 'var(--text-main)' }}>execute(prompt, context)</code> or set <code style={{ color: 'var(--text-main)' }}>output = ...</code>.
            </div>
          </div>
        </div>
      )}

      {/* ── Live Status / Output Tab ── */}
      {tab === 'Output' && (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {d.runStatus && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px',
              borderRadius: 0, background: '#f9fafb', border: '1px solid #e5e7eb'
            }}>
              {d.runStatus.status === 'running' && <Loader size={12} style={{ animation: 'sp 1s linear infinite' }} />}
              {d.runStatus.status === 'success' && <CheckCircle size={12} color="#111827" />}
              {d.runStatus.status === 'error' && <AlertCircle size={12} color="#6b7280" />}
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#111827' }}>
                {d.runStatus.status === 'running' ? 'Executing...' : d.runStatus.status === 'success' ? 'Completed' : 'Failed'}
              </span>
              <style>{`@keyframes sp{to{transform:rotate(360deg)}}`}</style>
            </div>
          )}

          <div style={S.fld}>
            <label style={S.lbl}><Info size={10} /> Input Context</label>
            <div 
              onMouseEnter={e => e.currentTarget.style.background = 'var(--input-bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              style={{ padding: '10px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 0, fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-main)', maxHeight: '160px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', transition: 'background 0.15s' }}>
              {d.runStatus?.context ? JSON.stringify(d.runStatus.context, null, 2) : 'No context yet.'}
            </div>
          </div>

          <div style={S.fld}>
            <label style={S.lbl}><Activity size={10} /> Output: <strong style={{ color: 'var(--text-main)' }}>{d.outputVar || 'unnamed'}</strong></label>
            <div 
              onMouseEnter={e => e.currentTarget.style.background = 'var(--input-bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              style={{
              padding: '10px', borderRadius: 0, fontSize: '11px', fontFamily: 'monospace', border: '1px solid var(--border-color)',
              maxHeight: '260px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', transition: 'background 0.15s',
              background: 'transparent',
              color: d.runStatus?.error ? '#f87171' : d.runStatus?.result ? 'var(--text-main)' : 'var(--text-muted)'
            }}>
              {d.runStatus?.status === 'running' && 'Executing...'}
              {d.runStatus?.error && `Error: ${d.runStatus.error}`}
              {d.runStatus?.result && (typeof d.runStatus.result === 'object' ? JSON.stringify(d.runStatus.result, null, 2) : d.runStatus.result)}
              {!d.runStatus && 'Not executed yet.'}
            </div>
          </div>
        </div>
      )}
      
      </div> 
      {/* End of inspector-content */}

      <div className="inspector-footer">
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle size={11} /> Node configured</span>
        <button onClick={() => { setNodes(nds => nds.filter(n => n.id !== node.id)); props.setSelectedNodeId?.(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>
          <Trash2 size={14} />
        </button>
      </div>
    </aside>
  );
}
