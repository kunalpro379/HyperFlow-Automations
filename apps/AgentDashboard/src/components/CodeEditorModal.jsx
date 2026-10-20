import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { X, Play, File, Folder, Plus, Trash2, Save, Terminal as TerminalIcon, Settings } from 'lucide-react';

export default function CodeEditorModal({ isOpen, onClose, node, onSave }) {
  const [files, setFiles] = useState({});
  const [activeFile, setActiveFile] = useState(null);
  const [mainCommand, setMainCommand] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);

  useEffect(() => {
    if (isOpen && node) {
      const initialFiles = node.data.workspace || { 'main.py': '# Write your code here\nprint("Hello World")' };
      setFiles(initialFiles);
      setActiveFile(Object.keys(initialFiles)[0] || null);
      setMainCommand(node.data.mainCommand || 'python main.py');
    }
  }, [isOpen, node]);

  useEffect(() => {
    if (isOpen && terminalRef.current && !xtermRef.current) {
      const term = new Terminal({
        theme: {
          background: '#0a0a0a',
          foreground: 'var(--text-main)',
          cursor: '#ffffff'
        },
        fontFamily: 'monospace',
        fontSize: 12
      });
      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(terminalRef.current);
      fitAddon.fit();
      term.writeln('\x1b[32m$ Workspace Terminal Initialized\x1b[0m');
      
      xtermRef.current = term;
      fitAddonRef.current = fitAddon;

      const handleResize = () => fitAddon.fit();
      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
        term.dispose();
        xtermRef.current = null;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddFile = () => {
    const name = prompt('Enter new file name:');
    if (name && !files[name]) {
      setFiles(prev => ({ ...prev, [name]: '' }));
      setActiveFile(name);
    }
  };

  const handleDeleteFile = (name) => {
    if (window.confirm(`Delete ${name}?`)) {
      const newFiles = { ...files };
      delete newFiles[name];
      setFiles(newFiles);
      if (activeFile === name) {
        setActiveFile(Object.keys(newFiles)[0] || null);
      }
    }
  };

  const handleEditorChange = (value) => {
    if (activeFile) {
      setFiles(prev => ({ ...prev, [activeFile]: value }));
    }
  };

  // Immediate debounce autosave to workflow node state
  useEffect(() => {
    if (node?.id && Object.keys(files).length > 0) {
      const timer = setTimeout(() => {
        onSave(node.id, { workspace: files, mainCommand });
      }, 500); // Auto-save 500ms after user stops typing
      return () => clearTimeout(timer);
    }
  }, [files, mainCommand, node?.id, onSave]);

  const handleSaveAndClose = () => {
    onSave(node.id, { workspace: files, mainCommand });
    onClose();
  };

  const handleRun = async () => {
    if (!xtermRef.current) return;
    const term = xtermRef.current;
    
    setIsRunning(true);
    term.writeln(`\x1b[33m\n$ Executing: ${mainCommand}\x1b[0m`);
    
    try {
      const res = await fetch('http://localhost:3000/api/docker/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files, command: mainCommand })
      });
      
      const data = await res.json();
      if (data.output) {
        // Simple formatting for terminal
        const lines = data.output.split('\n');
        lines.forEach(line => term.writeln(line));
      }
      if (data.error) {
        term.writeln(`\x1b[31m${data.error}\x1b[0m`);
      }
    } catch (err) {
      term.writeln(`\x1b[31mError connecting to execution backend.\x1b[0m`);
    } finally {
      setIsRunning(false);
    }
  };

  const getLanguage = (filename) => {
    if (!filename) return 'plaintext';
    if (filename.endsWith('.js')) return 'javascript';
    if (filename.endsWith('.py')) return 'python';
    if (filename.endsWith('.java')) return 'java';
    if (filename.endsWith('.cpp') || filename.endsWith('.c')) return 'cpp';
    if (filename.endsWith('.rs')) return 'rust';
    if (filename.endsWith('.json')) return 'json';
    return 'plaintext';
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: '#0a0a0a', zIndex: 99999, display: 'flex', flexDirection: 'column',
      color: 'var(--text-main)', fontFamily: 'sans-serif'
    }}>
      {/* Topbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--input-bg)', padding: '8px 16px', borderBottom: '1px solid #262626' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Settings size={16} color="#60a5fa" />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>Cloud IDE / Workspace: {node?.data?.label || 'Script Node'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0a0a0a', padding: '4px 8px', border: '1px solid #262626', borderRadius: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>CMD:</span>
            <input 
              value={mainCommand} 
              onChange={e => setMainCommand(e.target.value)} 
              placeholder="e.g. node index.js"
              style={{ background: 'transparent', border: 'none', color: '#fff', outline: 'none', fontSize: '12px', width: '200px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '4px 8px', borderRadius: '4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
            <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>Auto-saved</span>
          </div>
          <button onClick={handleRun} disabled={isRunning} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: isRunning ? '#333' : '#10b981', color: '#fff', border: 'none', padding: '6px 12px', fontSize: '12px', fontWeight: 600, cursor: isRunning ? 'default' : 'pointer' }}>
            <Play size={14} /> {isRunning ? 'Running...' : 'Run in Docker'}
          </button>
          <button onClick={handleSaveAndClose} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0e639c', color: '#fff', border: 'none', padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }}>
            <Save size={14} /> Save & Close
          </button>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
            <X size={18} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left File Tree */}
        <div style={{ width: '200px', background: 'var(--input-bg)', borderRight: '1px solid #262626', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '8px 12px', borderBottom: '1px solid #262626', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Workspace</span>
            <button onClick={handleAddFile} style={{ background: 'transparent', border: 'none', color: '#ccc', cursor: 'pointer' }}><Plus size={14} /></button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px' }}>
            {Object.keys(files).map(filename => (
              <div 
                key={filename}
                onClick={() => setActiveFile(filename)}
                style={{ 
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '6px 8px', fontSize: '12px', cursor: 'pointer',
                  background: activeFile === filename ? 'var(--border-color)' : 'transparent',
                  color: activeFile === filename ? '#fff' : '#ccc'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <File size={12} color={activeFile === filename ? '#60a5fa' : 'var(--text-muted)'} />
                  {filename}
                </div>
                {filename !== 'main.py' && filename !== 'index.js' && (
                  <Trash2 size={12} color="#ef4444" onClick={(e) => { e.stopPropagation(); handleDeleteFile(filename); }} style={{ cursor: 'pointer' }} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Center Editor & Bottom Terminal */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 2, position: 'relative' }}>
            {activeFile ? (
              <Editor
                height="100%"
                language={getLanguage(activeFile)}
                theme="vs-dark"
                value={files[activeFile]}
                onChange={handleEditorChange}
                options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#555' }}>
                Select or create a file to start editing.
              </div>
            )}
          </div>
          
          <div style={{ flex: 1, borderTop: '1px solid #262626', display: 'flex', flexDirection: 'column', background: '#0a0a0a' }}>
            <div style={{ padding: '6px 12px', background: 'var(--input-bg)', borderBottom: '1px solid #262626', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <TerminalIcon size={14} color="#60a5fa" />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#ccc', textTransform: 'uppercase' }}>Docker Terminal</span>
            </div>
            <div style={{ flex: 1, overflow: 'hidden', padding: '8px' }}>
              <div ref={terminalRef} style={{ width: '100%', height: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
