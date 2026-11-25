import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Play, Save, X, File, Plus, Trash2, Terminal as TerminalIcon,
  Search, RefreshCw, ChevronLeft, Code2, Loader2, CheckCircle, XCircle,
  FolderOpen, ArrowLeft, FilePlus, FolderPlus, Folder, FileJson, FileCode2, FileText
} from 'lucide-react';

export default function CodeEditorTab({ project, onBack, theme, initialActiveFile }) {
  const [files, setFiles] = useState({ 'main.py': '# Python Script\nprint("Hello World")\n\n# Stdout is captured as the output variable\n' });
  const [activeFile, setActiveFile] = useState('main.py');
  const [output, setOutput] = useState('');
  const [outputType, setOutputType] = useState('idle');
  const [mainCommand, setMainCommand] = useState('python main.py');
  const [execDirectory, setExecDirectory] = useState('/');
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createType, setCreateType] = useState('file');
  const [newItemName, setNewItemName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState({});
  const [selectedFolder, setSelectedFolder] = useState('');
  const [terminalOpen, setTerminalOpen] = useState(false);
  
  const editorRef = useRef(null);
  const terminalRef = useRef(null);
  const isDark = theme === 'dark';

  const bg = 'var(--bg-color)';
  const panelBg = 'var(--panel-bg)';
  const inputBg = 'var(--input-bg)';
  const borderC = 'var(--border-color)';
  const textMain = 'var(--text-main)';
  const textMuted = 'var(--text-muted)';
  const tabActiveBg = 'var(--bg-color)';
  const tabBg = 'var(--panel-bg)';
  
  useEffect(() => {
    if (project?.code) {
      const codeFiles = {};
      (project.code || []).forEach(f => { codeFiles[f.name] = f.content !== undefined ? f.content : ''; });
      if (Object.keys(codeFiles).length > 0) {
        setFiles(codeFiles);
        if (initialActiveFile && codeFiles[initialActiveFile] !== undefined) {
          setActiveFile(initialActiveFile);
        } else {
          setActiveFile(Object.keys(codeFiles)[0]);
        }
      }
    }
  }, [project, initialActiveFile]);

  useEffect(() => {
    if (initialActiveFile && files[initialActiveFile] !== undefined) {
      setActiveFile(initialActiveFile);
    }
  }, [initialActiveFile]);

  const reloadFiles = useCallback(async () => {
    if (!project?.id) return;
    try {
      const res = await fetch('http://localhost:3000/api/projects');
      const data = await res.json();
      const updatedProj = (data.projects || []).find(p => p.id === project.id);
      if (updatedProj?.code) {
        const codeFiles = {};
        (updatedProj.code || []).forEach(f => { codeFiles[f.name] = f.content !== undefined ? f.content : ''; });
        if (Object.keys(codeFiles).length > 0) {
          setFiles(codeFiles);
        }
      }
    } catch {}
  }, [project]);

  const saveFiles = useCallback(async (updatedFiles) => {
    try {
      await fetch('http://localhost:3000/api/projects/code/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project?.id, files: updatedFiles })
      });
    } catch {}
  }, [project]);

  // Auto-save functionality
  useEffect(() => {
    if (Object.keys(files).length > 0) {
      const timer = setTimeout(() => {
        saveFiles(files);
      }, 1000); // Save 1 second after last change
      return () => clearTimeout(timer);
    }
  }, [files, saveFiles]);

  const handleAddFile = (e) => {
    e?.stopPropagation();
    setCreateType('file');
    setIsCreating(true);
    setNewItemName('');
  };

  const handleAddFolder = (e) => {
    e?.stopPropagation();
    setCreateType('folder');
    setIsCreating(true);
    setNewItemName('');
  };

  const submitCreate = () => {
    if (!newItemName.trim()) {
      setIsCreating(false);
      return;
    }
    let name = newItemName.trim();
    if (createType === 'folder' && !name.endsWith('/')) name += '/';
    
    const fullPath = selectedFolder + name;
    
    if (!files[fullPath]) {
      const updated = { ...files, [fullPath]: createType === 'folder' ? null : '' };
      setFiles(updated);
      if (createType === 'file') setActiveFile(fullPath);
      saveFiles(updated);
      if (selectedFolder) {
        setExpandedFolders(prev => ({ ...prev, [selectedFolder]: true }));
      }
    }
    setIsCreating(false);
    setNewItemName('');
  };

  const handleDeleteFile = (name) => {
    const keysToDelete = Object.keys(files).filter(k => k === name || k.startsWith(name));
    if (Object.keys(files).length === keysToDelete.length) {
      alert("Cannot delete all files in the project.");
      return;
    }
    if (!window.confirm(`Delete ${name}${keysToDelete.length > 1 ? ` and its ${keysToDelete.length - 1} contents` : ''}?`)) return;
    
    const updated = { ...files };
    keysToDelete.forEach(k => delete updated[k]);
    setFiles(updated);
    
    if (activeFile && (activeFile === name || activeFile.startsWith(name))) {
      setActiveFile(Object.keys(updated).filter(k => !k.endsWith('/'))[0] || null);
    }
    saveFiles(updated);
  };

  const handleEditorChange = (value) => {
    if (activeFile) {
      const updated = { ...files, [activeFile]: value };
      setFiles(updated);
    }
  };

  const handleRun = async () => {
    setOutputType('running');
    setOutput('Running command...');
    try {
      const res = await fetch('http://localhost:3000/api/execute-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files, command: mainCommand, directory: execDirectory, projectId: project?.id, activeFile })
      });
      const data = await res.json();
      if (data.output !== undefined) {
        setOutput(data.output || '(no output)');
        setOutputType('success');
      } else if (data.error) {
        setOutput(data.error);
        setOutputType('error');
      }
    } catch (err) {
      setOutput('Could not connect to execution server. Make sure the backend is running on port 3000.');
      setOutputType('error');
    }
  };

  const getLanguage = (filename) => {
    if (!filename) return 'plaintext';
    if (filename.endsWith('.py')) return 'python';
    if (filename.endsWith('.js')) return 'javascript';
    if (filename.endsWith('.ts')) return 'typescript';
    if (filename.endsWith('.json')) return 'json';
    if (filename.endsWith('.html')) return 'html';
    if (filename.endsWith('.css')) return 'css';
    if (filename.endsWith('.md')) return 'markdown';
    if (filename.endsWith('.sh')) return 'shell';
    return 'plaintext';
  };

  const getFileIcon = (name) => {
    if (name.endsWith('.py')) return { color: 'var(--text-main)', icon: <FileCode2 size={13} /> };
    if (name.endsWith('.js') || name.endsWith('.ts')) return { color: 'var(--text-main)', icon: <FileCode2 size={13} /> };
    if (name.endsWith('.json')) return { color: 'var(--text-main)', icon: <FileJson size={13} /> };
    if (name.endsWith('.html')) return { color: 'var(--text-main)', icon: <FileCode2 size={13} /> };
    if (name.endsWith('.md')) return { color: 'var(--text-main)', icon: <FileText size={13} /> };
    return { color: 'var(--text-main)', icon: <File size={13} /> };
  };

  // Tree functions
  const handleDragStart = (e, itemPath) => {
    e.dataTransfer.setData('text/plain', itemPath);
    e.stopPropagation();
  };
  const handleDragOver = (e) => { e.preventDefault(); };
  const handleDrop = (e, destFolder) => {
    e.preventDefault(); e.stopPropagation();
    const srcPath = e.dataTransfer.getData('text/plain');
    if (!srcPath || srcPath === destFolder || destFolder.startsWith(srcPath)) return;
    
    const srcName = srcPath.endsWith('/') ? srcPath.slice(0, -1).split('/').pop() + '/' : srcPath.split('/').pop();
    const baseNewPath = destFolder + srcName;
    
    const newFiles = { ...files };
    const keysToMove = Object.keys(newFiles).filter(k => k === srcPath || k.startsWith(srcPath));
    keysToMove.forEach(k => {
      const content = newFiles[k];
      delete newFiles[k];
      const remainder = k.slice(srcPath.length);
      newFiles[baseNewPath + remainder] = content;
    });
    
    setFiles(newFiles);
    if (activeFile && (activeFile === srcPath || activeFile.startsWith(srcPath))) {
      setActiveFile(baseNewPath + activeFile.slice(srcPath.length));
    }
    saveFiles(newFiles);
  };

  const toggleFolder = (path) => {
    setExpandedFolders(prev => ({ ...prev, [path]: prev[path] === false }));
  };

  const renderTree = (node, level = 0) => {
    const isExpanded = expandedFolders[node.path] !== false;
    const isActive = activeFile === node.path;
    const isSelected = selectedFolder === node.path;

    if (!node.isDir) {
      const fi = getFileIcon(node.name);
      return (
        <div key={node.path} draggable onDragStart={(e) => handleDragStart(e, node.path)}
          onClick={(e) => { e.stopPropagation(); setActiveFile(node.path); setSelectedFolder(''); }}
          style={{
             display: 'flex', alignItems: 'center', padding: `6px 10px 6px ${10 + level * 14}px`,
             cursor: 'pointer', background: isActive ? (isDark ? '#333' : '#e0e0e0') : 'transparent',
             borderLeft: isActive ? '2px solid var(--text-main)' : '2px solid transparent',
             color: isActive ? textMain : textMuted, fontSize: '12px'
          }}
          onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = isDark ? '#222' : '#f5f5f5'; }}
          onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
        >
          {sidebarExpanded ? (
            <>
              <div style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: fi.color, marginRight: '6px' }}>
                {fi.icon}
              </div>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.name}</span>
              <Trash2 size={11} className="file-del-btn" style={{ opacity: 0, cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleDeleteFile(node.path); }} />
            </>
          ) : (
            <div style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: fi.color, margin: '0 auto' }}>
              {fi.icon}
            </div>
          )}
        </div>
      );
    } else {
      return (
        <div key={node.path} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, node.path)}>
          <div draggable onDragStart={(e) => handleDragStart(e, node.path)}
             onClick={(e) => { e.stopPropagation(); toggleFolder(node.path); setSelectedFolder(node.path); }}
             style={{
                display: 'flex', alignItems: 'center', padding: `6px 10px 6px ${10 + level * 14}px`,
                cursor: 'pointer', background: isSelected ? (isDark ? '#2a2a2a' : '#eaeaea') : 'transparent',
                color: isSelected ? textMain : textMuted, fontSize: '12px', fontWeight: 600
             }}
             onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = isDark ? '#222' : '#f5f5f5'; }}
             onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
          >
             {sidebarExpanded ? (
               <>
                 {isExpanded ? <FolderOpen size={12} style={{ marginRight: '8px', opacity: 0.7 }} /> : <Folder size={12} style={{ marginRight: '8px', opacity: 0.7 }} />}
                 <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{node.name.replace('/','')}</span>
                 <Trash2 size={11} className="file-del-btn" style={{ opacity: 0, cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); handleDeleteFile(node.path); }} />
               </>
             ) : (
               <Folder size={12} style={{ margin: '0 auto', opacity: 0.7 }} />
             )}
          </div>
          {isExpanded && sidebarExpanded && (
            <div>
              {Object.values(node.children).sort((a,b) => b.isDir - a.isDir || a.name.localeCompare(b.name)).map(child => renderTree(child, level + 1))}
            </div>
          )}
        </div>
      );
    }
  };

  const treeRoot = { children: {} };
  Object.keys(files).forEach(path => {
    const parts = path.split('/').filter(Boolean);
    const isDir = path.endsWith('/');
    let current = treeRoot.children;
    let builtPath = '';
    parts.forEach((part, i) => {
      const isLast = i === parts.length - 1;
      const partIsDir = isDir || !isLast;
      builtPath += part + (partIsDir ? '/' : '');
      if (!current[part]) {
        current[part] = { name: part + (partIsDir ? '/' : ''), path: builtPath, isDir: partIsDir, children: {} };
      }
      current = current[part].children;
    });
  });

  // Refs for terminal execution
  const filesRef = useRef(files);
  filesRef.current = files;
  const activeFileRef = useRef(activeFile);
  activeFileRef.current = activeFile;
  const projectRef = useRef(project);
  projectRef.current = project;
  const termInstance = useRef(null);

  useEffect(() => {
    if (terminalRef.current && !termInstance.current) {
      Promise.all([
        import('xterm'),
        import('xterm-addon-fit'),
        import('xterm/css/xterm.css')
      ]).then(([{ Terminal }, { FitAddon }]) => {
        const term = new Terminal({
          theme: {
            background: isDark ? '#111111' : '#ffffff',
            foreground: isDark ? '#ffffff' : '#000000',
            cursor: isDark ? '#ffffff' : '#000000',
            selection: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.2)'
          },
          fontFamily: "'JetBrains Mono', 'Courier New', monospace",
          fontSize: 13,
          cursorBlink: true,
          convertEol: true
        });
        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);
        term.open(terminalRef.current);
        fitAddon.fit();
        
        term.writeln('\x1b[32mConnecting to actual terminal...\x1b[0m');
        
        // Connect to WebSocket PTY
        const projectId = projectRef.current?.id || '';
        const ws = new WebSocket(`ws://localhost:3000/api/terminal?projectId=${projectId}`);
        
        ws.onopen = () => {
          term.clear();
          term.writeln('\x1b[32mAgentic AI Terminal Connected.\x1b[0m');
        };

        ws.onmessage = (event) => {
          term.write(event.data);
        };

        ws.onclose = () => {
          term.writeln('\r\n\x1b[31mTerminal Disconnected.\x1b[0m');
        };

        term.onData(data => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(data);
          }
        });

        termInstance.current = { term, ws };

        const handleResize = () => fitAddon.fit();
        window.addEventListener('resize', handleResize);
        
        // Return cleanup
        return () => {
          window.removeEventListener('resize', handleResize);
          if (ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
        };
      });
    }
  }, [terminalRef, isDark]);

  return (
    <div style={{ width: '100%', height: '100%', background: bg, display: 'flex', flexDirection: 'column', fontFamily: "'Inter', sans-serif", color: textMain }}>
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <div style={{ width: sidebarExpanded ? '200px' : '40px', background: panelBg, borderRight: `1px solid ${borderC}`, display: 'flex', flexDirection: 'column', transition: 'width 0.2s ease', overflow: 'hidden' }}>
          <div style={{ padding: '8px', borderBottom: `1px solid ${borderC}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', minWidth: '200px' }}>
            {sidebarExpanded && <span style={{ fontSize: '11px', fontWeight: 700, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.6px' }}>Files</span>}
            <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
              {sidebarExpanded && (
                <>
                  <button onClick={handleAddFile} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, display: 'flex', padding: '2px' }} title="New File" onMouseEnter={e => e.currentTarget.style.color = textMain} onMouseLeave={e => e.currentTarget.style.color = textMuted}><FilePlus size={14} /></button>
                  <button onClick={handleAddFolder} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, display: 'flex', padding: '2px' }} title="New Folder" onMouseEnter={e => e.currentTarget.style.color = textMain} onMouseLeave={e => e.currentTarget.style.color = textMuted}><FolderPlus size={14} /></button>
                </>
              )}
              <button onClick={() => setSidebarExpanded(!sidebarExpanded)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, display: 'flex', padding: '2px' }} title={sidebarExpanded ? 'Collapse' : 'Expand'} onMouseEnter={e => e.currentTarget.style.color = textMain} onMouseLeave={e => e.currentTarget.style.color = textMuted}>
                {sidebarExpanded ? <ChevronLeft size={14} /> : <FolderOpen size={14} />}
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, '')} onClick={() => setSelectedFolder('')}>
            {isCreating && sidebarExpanded && (
              <div style={{ display: 'flex', alignItems: 'center', padding: `6px 10px`, gap: '6px', background: inputBg }}>
                {createType === 'file' ? <File size={12} color={textMuted} /> : <Folder size={12} color={textMuted} />}
                <input autoFocus value={newItemName} onChange={e => setNewItemName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submitCreate(); if (e.key === 'Escape') setIsCreating(false); }} onBlur={submitCreate} placeholder={`New ${createType}...`} style={{ background: 'transparent', border: 'none', outline: 'none', color: textMain, fontSize: '12px', width: '100%' }} />
              </div>
            )}
            {Object.values(treeRoot.children).sort((a,b) => b.isDir - a.isDir || a.name.localeCompare(b.name)).map(child => renderTree(child, 0))}
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ background: panelBg, borderBottom: `1px solid ${borderC}`, display: 'flex', alignItems: 'center', minHeight: '36px', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', overflowX: 'auto', flex: 1, alignItems: 'center' }}>
              {onBack && (
                <button
                  onClick={onBack}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    height: '36px', padding: '0 12px',
                    background: 'transparent', border: 'none', borderRight: `1px solid ${borderC}`,
                    color: 'var(--text-main)', fontSize: '11.5px', fontWeight: 600,
                    cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--input-bg)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  title="Back to Workflow"
                >
                  <ArrowLeft size={13} /> Flow Canvas
                </button>
              )}
              {Object.keys(files).filter(f => !f.endsWith('/')).map(filename => {
                const fi = getFileIcon(filename);
                return (
                  <div key={filename} onClick={() => setActiveFile(filename)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0 14px', height: '36px', cursor: 'pointer', flexShrink: 0, background: activeFile === filename ? 'var(--panel-bg)' : 'transparent', borderRight: `1px solid ${borderC}`, borderTop: activeFile === filename ? '2px solid var(--text-main)' : '2px solid transparent', borderBottom: 'none', transition: 'all 0.12s' }}>
                    <span style={{ color: fi.color, display: 'flex', alignItems: 'center' }}>{fi.icon}</span>
                    <span style={{ fontSize: '12px', color: activeFile === filename ? 'var(--text-main)' : textMuted }}>{filename.split('/').pop()}</span>
                  </div>
                );
              })}
            </div>
            
            {/* Editor Actions Toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', gap: '12px' }}>
              <span style={{ fontSize: '10px', color: textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Auto-saved</span>
              <button 
                onClick={reloadFiles}
                title="Sync & Reload Python Files from Project"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}
                onMouseEnter={e => e.currentTarget.style.color = textMain}
                onMouseLeave={e => e.currentTarget.style.color = textMuted}
              >
                <RefreshCw size={12} /> Sync Project
              </button>
              <button 
                onClick={() => {
                  if (editorRef.current) {
                    editorRef.current.trigger('keyboard', 'editor.action.startFindReplaceAction', null);
                  }
                }}
                title="Find & Replace (Ctrl+F)"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}
                onMouseEnter={e => e.currentTarget.style.color = textMain}
                onMouseLeave={e => e.currentTarget.style.color = textMuted}
              >
                <Search size={12} /> Find
              </button>
            </div>
          </div>

          <div style={{ flex: 2, overflow: 'hidden', minHeight: 0 }}>
            {activeFile ? (
              <Editor height="100%" language={getLanguage(activeFile)} theme={isDark ? 'vs-dark' : 'light'} value={files[activeFile]} onChange={handleEditorChange} onMount={(editor) => { editorRef.current = editor; }} options={{ minimap: { enabled: false }, fontSize: 13, fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace", wordWrap: 'on', lineNumbers: 'on', glyphMargin: false, folding: true, lineDecorationsWidth: 8, scrollBeyondLastLine: false, smoothScrolling: true, cursorBlinking: 'smooth', renderWhitespace: 'selection', tabSize: 4, insertSpaces: true, formatOnPaste: true, formatOnType: false, autoClosingBrackets: 'always', autoClosingQuotes: 'always', suggestOnTriggerCharacters: true, quickSuggestions: true }} />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: textMuted, flexDirection: 'column', gap: '12px' }}>
                <Code2 size={36} />
                <span>No file open</span>
              </div>
            )}
          </div>

          {/* Interactive Xterm Terminal */}
          <div style={{ height: '180px', background: isDark ? '#111111' : '#ffffff', borderTop: `1px solid var(--border-color)`, display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', borderBottom: '1px solid var(--border-color)', background: panelBg }}>
              <span style={{ fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', color: textMuted, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800 }}>&gt;_</span> TERMINAL
                </div>
                <div style={{ background: '#059669', color: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: 700, letterSpacing: '0.5px' }}>PREVIEW</div>
              </span>
              <button 
                onClick={() => termInstance.current?.term?.clear()} 
                style={{ background: 'transparent', border: 'none', color: textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}
                onMouseEnter={e => e.currentTarget.style.color = textMain}
                onMouseLeave={e => e.currentTarget.style.color = textMuted}
              >
                <Trash2 size={12}/> Clear
              </button>
            </div>
            <div ref={terminalRef} style={{ flex: 1, padding: '8px 12px', overflow: 'hidden' }} />
          </div>
        </div>
      </div>
      <style>{`
        @keyframes pspin { 100% { transform: rotate(360deg); } }
        @keyframes blink { 50% { opacity: 0; } }
        div:hover .file-del-btn { opacity: 1 !important; }
        .xterm-viewport::-webkit-scrollbar { width: 8px; height: 8px; }
        .xterm-viewport::-webkit-scrollbar-track { background: transparent; }
        .xterm-viewport::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
      `}</style>
    </div>
  );
}
