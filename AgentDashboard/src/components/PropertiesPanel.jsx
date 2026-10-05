import React, { useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Settings, Globe, Sparkles, MessageSquare, Key, Activity,
  MousePointer, Type, Camera, Timer, ChevronDown, Code, Send,
  Search, CheckCircle, Loader, AlertCircle, Info, Eye, EyeOff,
  Copy, Crosshair, Upload, Hash, Cookie, Wifi, Move, Maximize,
  ArrowLeft, ArrowRight, RefreshCw, Target, CheckSquare, List,
  Trash2, Maximize2, Minimize2
} from 'lucide-react';

// ── Base styles ───────────────────────────────────────────────────────────────

const S = {
  inp: {
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 10px', borderRadius: 0, fontSize: '12.5px',
    outline: 'none', width: '100%', fontFamily: 'inherit',
    transition: 'border-color 0.12s'
  },
  lbl: {
    fontSize: '10.5px', fontWeight: 700, color: '#aaa',
    textTransform: 'uppercase', letterSpacing: '0.55px',
    display: 'flex', alignItems: 'center', gap: '4px'
  },
  fld: { display: 'flex', flexDirection: 'column', gap: '5px' },
  hint: { fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.5 },
  divider: { border: 'none', borderTop: '1px solid var(--border-color)', margin: '0' },
  sectionHead: {
    fontSize: '10px', fontWeight: 700, color: '#ccc',
    textTransform: 'uppercase', letterSpacing: '0.7px',
    padding: '12px 16px 6px',
  },
  mono: {
    fontFamily: 'Courier New, monospace', fontSize: '12px', resize: 'vertical',
    background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: 'var(--text-main)',
    padding: '8px 10px', borderRadius: 0, outline: 'none', width: '100%'
  },
  codeBlk: {
    fontFamily: 'Courier New, monospace', fontSize: '12px', resize: 'vertical',
    background: '#111', color: 'var(--text-main)', border: '1px solid var(--border-color)',
    padding: '10px 12px', borderRadius: 0, outline: 'none', width: '100%'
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
      padding: '4px 9px', background: '#3b82f6', border: 'none',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: '#fff',
      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0
    }}>
      <Loader size={10} style={{ animation: 'sp 1s linear infinite' }} />
      Activating...
    </button>
  );

  if (st === 'active') return (
    <button onClick={cancel} style={{
      padding: '4px 9px', background: '#3b82f6', border: 'none',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: '#fff',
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
      padding: '4px 9px', background: 'var(--border-color)', border: 'none',
      borderRadius: 0, fontSize: '11px', fontWeight: 600, color: 'var(--text-main)',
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
  return <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>{children}</div>;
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

// ─────────────────────────────────────────────────────────────────────────────
// Main Panel
// ─────────────────────────────────────────────────────────────────────────────

export default function PropertiesPanel(props) { 
  const { selectedNodeId, nodes, setNodes, width } = props;
  const [tab, setTab] = useState('config');
  const [openWindows, setOpenWindows] = useState([]);
  const [loadingWindows, setLoadingWindows] = useState(false);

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
    <div style={{ width: '340px', borderLeft: '1px solid var(--border-color)', background: 'var(--panel-bg)', display: 'flex', flexDirection: 'column', color: 'var(--text-main)' }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
        <Settings size={15} /> Parameters
      </div>
      <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', lineHeight: 1.8 }}>
        <Settings size={30} color="#444" style={{ margin: '0 auto 10px', display: 'block' }} />
        <strong style={{ color: '#aaa', display: 'block', marginBottom: '4px' }}>No node selected</strong>
        Click any node on the canvas to configure it.
      </div>
    </div>
  );

  const set = (name, val) => setNodes(nds => nds.map(n =>
    n.id === node.id ? { ...n, data: { ...n.data, [name]: val } } : n
  ));
  const ch = e => set(e.target.name, e.target.value);

  const t = node.data.type;
  const d = node.data;
  const isBr = t?.startsWith('browser_');

  const NEEDS_SEL = [
    'browser_click','browser_double_click','browser_right_click',
    'browser_fill','browser_type_slowly','browser_clear_fill','browser_focus',
    'browser_hover','browser_wait','browser_extract_text','browser_extract_html',
    'browser_extract_list','browser_extract_table','browser_get_attribute',
    'browser_get_all_attributes','browser_dropdown','browser_check',
    'browser_scroll_to','browser_highlight','browser_count_elements',
    'browser_element_exists','browser_file_upload',
  ];

  return (
    <div style={{ width: '340px', borderLeft: '1px solid var(--border-color)', background: 'var(--panel-bg)', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', flexShrink: 0, alignItems: 'center' }}>
        {[['config', 'Configuration'], ['status', 'Live Status']].map(([id, lbl]) => (
          <div key={id} onClick={() => setTab(id)} style={{
            flex: 1, padding: '12px 0', textAlign: 'center',
            fontSize: '12px', fontWeight: 600, cursor: 'pointer',
            borderBottom: tab === id ? '2px solid var(--text-main)' : '2px solid transparent',
            color: tab === id ? 'var(--text-main)' : 'var(--text-muted)', transition: 'all 0.12s'
          }}>{lbl}</div>
        ))}
        <button 
          title="Delete Node" 
          onClick={() => { setNodes(nds => nds.filter(n => n.id !== node.id)); }} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '0 16px', display: 'flex', alignItems: 'center' }}>
          <Trash2 size={15} />
        </button>
      </div>

      {tab === 'config' ? (
        <>
          {/* ── General (always shown) ── */}
          <Fields>
            <div style={{ height: '4px' }} />
            <F label="Action Name">
              <input type="text" name="label" value={d.label || ''} onChange={ch} style={S.inp} />
            </F>
            <F label="Output Variable Name">
              <input type="text" name="outputVar" placeholder="e.g. page_text, click_result" value={d.outputVar || ''} onChange={ch} style={S.inp} />
              <span style={S.hint}>Other nodes can read this via <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable_name]</code></span>
            </F>
          </Fields>

          {/* ══════════ LLM ══════════ */}
          {(t === 'chain' || t === 'langgraph') && <>
            <Sec title="LLM Settings" />
            <Fields>
              <F label="Provider" icon={Sparkles}>
                <select name="provider" value={d.provider || 'openai'} onChange={ch} style={S.inp}>
                  <option value="openai">OpenAI (GPT-4o)</option>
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
              </> : <PwdField label="API Key" name="apiKey" value={d.apiKey} onChange={ch} />}
              {d.provider === 'azure' && <F label="Azure Endpoint" icon={Globe}><input type="text" name="azureEndpoint" placeholder="https://resource.openai.azure.com/" value={d.azureEndpoint || ''} onChange={ch} style={S.inp} /></F>}
              <F label="Model" icon={Sparkles}><input type="text" name="model" placeholder={d.provider === 'gemini' ? 'gemini-1.5-pro' : d.provider === 'claude' ? 'claude-3-5-sonnet-20240620' : d.provider === 'groq' ? 'llama3-70b-8192' : 'gpt-4o'} value={d.model || ''} onChange={ch} style={S.inp} /></F>
              <F label="System Prompt" icon={MessageSquare}><textarea name="systemPrompt" value={d.systemPrompt || ''} onChange={ch} rows={2} placeholder="You are a helpful assistant..." style={S.mono} /></F>
              <F label="User Prompt" icon={MessageSquare}>
                <textarea name="prompt" value={d.prompt || ''} onChange={ch} rows={4} placeholder="Enter prompt. Use [variable] to pass data from previous nodes." style={S.mono} />
                <span style={S.hint}>Use <code style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '1px 4px', borderRadius: 0, fontSize: '10.5px' }}>[variable_name]</code> to pipe data from other nodes.</span>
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

          {/* ══════════ Browser Session (all browser nodes) ══════════ */}
          {isBr && <>
            <Sec title="Browser Session" />
            <Fields>
              {(t === 'browser_navigate' || t === 'browser_new_tab') && (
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
              {props.setRightWidth && (
                <button 
                  onClick={() => props.setRightWidth(w => w > 400 ? 300 : 700)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px' }}
                >
                  {props.width > 400 ? <><Minimize2 size={12}/> Shrink</> : <><Maximize2 size={12}/> Expand IDE</>}
                </button>
              )}
            </div>
            <Fields>
              <div style={{ height: props.width > 400 ? '450px' : '200px', border: '1px solid var(--border-color)' }}>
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
              <F label="Connection String (URL)">
                <input type="text" name="connection_string" placeholder="sqlite:///test.db or postgresql://user:pass@host/db" value={d.connection_string || ''} onChange={ch} style={S.inp} />
                <span style={S.hint}>Supports [variable]</span>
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
                <F label="Selector / Element target"><input type="text" name="selector" value={d.selector || ''} onChange={ch} style={S.inp} /></F>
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

          {/* List Operations that fall under DS */}
          {['ds_filter', 'ds_map', 'ds_sort', 'ds_unique', 'ds_find', 'ds_count', 'ds_group_by', 'ds_merge', 'ds_split'].includes(t) && <>
            <Sec title="Data Structure Operation" />
            <Fields>
              <F label="Input Variable"><input type="text" name="inputVar" placeholder="[my_data]" value={d.inputVar || ''} onChange={ch} style={S.inp} /></F>
              <F label="Condition / Field"><input type="text" name="condition" placeholder="amount > 5000" value={d.condition || ''} onChange={ch} style={S.inp} /></F>
              <F label="Output Variable"><input type="text" name="outputVar" value={d.outputVar || 'result'} onChange={ch} style={S.inp} /></F>
            </Fields>
          </>}

        </>
      ) : (
        /* ── Live Status Tab ── */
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
  );
}
