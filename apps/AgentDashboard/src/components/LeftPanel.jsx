import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import PremiumSidebar from './PremiumSidebar';
import MCPPanel from './MCPPanel';
import SearchSidebarTab from './SearchSidebarTab';
import { Play, File, Plus, Edit2, Trash2, ArrowLeftToLine, ArrowRightToLine, UploadCloud, DownloadCloud, Save, Bot, Zap, Globe, MousePointer, Monitor, ArrowUpRight, Code2, ChevronRight, CheckCircle, ChevronDown, ChevronUp, Minus, Search, Webhook, Clock, Sparkles, GitBranch, Braces, FilePlus, FolderPlus, ChevronLeft, Folder, FileCode2, Layers, Puzzle, Plug, Settings, User, Crown, Server, Database, Maximize, Package, MessageSquare, Palette, FileText, CreditCard, ShoppingBag } from 'lucide-react';

const LeftPanel = (props) => {
  const { activeTab, nodes, edges, setNodes, setEdges, onLoadTemplate, templates, onAddNode, width, currentProject, setCurrentWorkflowFile, currentWorkflowFile } = props;
  const [workflows, setWorkflows] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newWfName, setNewWfName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [expanded, setExpanded] = useState(false);
  const fileInputRef = React.useRef(null);

  // Dynamic Code Files State
  const [codeFiles, setCodeFiles] = useState({
    'utils/': null,
    'main.py': '# Python Script\nprint("Hello World")\n\n# Stdout is captured as output\n'
  });
  const [activeCodeFile, setActiveCodeFile] = useState(props.activeCodeFile || 'main.py');
  const [expandedFolders, setExpandedFolders] = useState({ 'utils/': true, 'utils': true });
  const [isCreatingCodeItem, setIsCreatingCodeItem] = useState(null); // 'file' | 'folder' | null
  const [newCodeItemName, setNewCodeItemName] = useState('');
  const [isCodeFilesMinimized, setIsCodeFilesMinimized] = useState(false);

  useEffect(() => {
    if (currentProject?.code && Array.isArray(currentProject.code) && currentProject.code.length > 0) {
      const fileMap = {};
      currentProject.code.forEach(f => {
        fileMap[f.name] = f.content !== undefined ? f.content : null;
      });
      if (!fileMap['main.py'] && !Object.keys(fileMap).some(k => k.endsWith('.py'))) {
        fileMap['main.py'] = '# Python Script\nprint("Hello World")\n';
      }
      if (!fileMap['utils/'] && !fileMap['utils']) {
        fileMap['utils/'] = null;
      }
      setCodeFiles(fileMap);
    }
  }, [currentProject]);

  useEffect(() => {
    if (props.activeCodeFile) {
      setActiveCodeFile(props.activeCodeFile);
    }
  }, [props.activeCodeFile]);

  const saveCodeFiles = (newFiles) => {
    setCodeFiles(newFiles);
    if (currentProject) {
      fetch('http://localhost:3000/api/projects/code/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: currentProject.id, files: newFiles })
      }).catch(err => console.error('Failed to save code files:', err));
    }
  };

  const handleOpenCode = (filePath) => {
    if (filePath.endsWith('/')) return;
    setActiveCodeFile(filePath);
    if (props.onOpenCodeFile) {
      props.onOpenCodeFile(filePath);
    } else if (props.setActiveTab) {
      props.setActiveTab('code');
    }
  };

  const handleCreateCodeSubmit = () => {
    if (!newCodeItemName.trim()) {
      setIsCreatingCodeItem(null);
      return;
    }
    let name = newCodeItemName.trim();
    const isFolder = isCreatingCodeItem === 'folder';
    if (isFolder && !name.endsWith('/')) {
      name += '/';
    }
    const newFiles = {
      ...codeFiles,
      [name]: isFolder ? null : '# Python Script\nprint("Hello World")\n'
    };
    saveCodeFiles(newFiles);
    if (isFolder) {
      setExpandedFolders(prev => ({ ...prev, [name]: true, [name.replace(/\/$/, '')]: true }));
    } else {
      handleOpenCode(name);
    }
    setIsCreatingCodeItem(null);
    setNewCodeItemName('');
  };

  const handleDeleteCodeItem = (path) => {
    const isFolder = path.endsWith('/');
    const msg = isFolder ? `Delete folder ${path} and all its contents?` : `Delete file ${path}?`;
    if (!window.confirm(msg)) return;
    const newFiles = { ...codeFiles };
    Object.keys(newFiles).forEach(k => {
      if (k === path || (isFolder && k.startsWith(path))) {
        delete newFiles[k];
      }
    });
    saveCodeFiles(newFiles);
  };

  const effectiveWidth = expanded ? Math.min(600, (width || 250) * 2) : (width || 250);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ nodes, edges }, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = "workflow.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleImportClick = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.nodes && parsed.edges && onLoadTemplate) {
          onLoadTemplate(parsed);
        } else {
          alert('Invalid workflow JSON format.');
        }
      } catch {
        alert('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  useEffect(() => {
    if (currentProject && currentProject.workflows) {
      setWorkflows(currentProject.workflows);
    } else {
      const saved = JSON.parse(localStorage.getItem('kf_workflows') || '[]');
      setWorkflows(saved);
    }
  }, [currentProject]);

  const saveWorkflows = (newWorkflows) => {
    setWorkflows(newWorkflows);
    if (!currentProject) {
      localStorage.setItem('kf_workflows', JSON.stringify(newWorkflows));
    }
  };

  const handleNewSubmit = () => {
    if (newWfName.trim()) {
      const safeName = newWfName.trim().replace(/[^a-zA-Z0-9_\-\.]/g, '_');
      const filename = safeName.endsWith('.json') ? safeName : safeName + '.json';
      const newWf = { id: filename, name: safeName, nodes: isCreating ? [] : nodes, edges: isCreating ? [] : edges };
      
      if (currentProject) {
        fetch('http://localhost:3000/api/projects/workflows/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: currentProject.id, filename: filename, nodes: newWf.nodes, edges: newWf.edges })
        }).then(r => r.json()).then(d => {
          if (d.success) {
            setWorkflows([...workflows.filter(w => w.id !== filename), newWf]);
            if (setCurrentWorkflowFile) setCurrentWorkflowFile(filename);
            if (isCreating) {
              setNodes([]);
              setEdges([]);
            }
          }
        }).catch(err => alert('Failed to create workflow: ' + err.message));
      } else {
        saveWorkflows([...workflows, newWf]);
      }
    }
    setIsCreating(false);
    setIsSaving(false);
    setNewWfName('');
  };

  const handleRenameSubmit = (id) => {
    if (editingName.trim()) {
      saveWorkflows(workflows.map(w => w.id === id ? { ...w, name: editingName.trim() } : w));
    }
    setEditingId(null);
  };

  const handleDeleteWorkflow = (id) => {
    if (currentProject) {
      fetch(`http://localhost:3000/api/projects/workflows/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: currentProject.id })
      }).then(r => r.json()).then(d => {
        if (d.success) {
          saveWorkflows(workflows.filter(w => w.id !== id));
        }
      }).catch(err => alert('Failed to delete workflow: ' + err.message));
    } else {
      saveWorkflows(workflows.filter(w => w.id !== id));
    }
  };

  const handleLoadWorkflow = (wf) => {
    setNodes(wf.nodes || []);
    setEdges(wf.edges || []);
    if (setCurrentWorkflowFile) {
      setCurrentWorkflowFile(wf.id);
    }
  };

  const inputStyle = {
    width: '100%', padding: '7px 10px', fontSize: '12.5px',
    background: 'var(--input-bg)', color: 'var(--text-main)',
    border: '1px solid var(--accent-color)', borderRadius: '6px',
    outline: 'none', fontFamily: 'Inter, sans-serif'
  };

  const btnStyle = {
    background: 'var(--input-bg)', color: 'var(--text-muted)',
    border: '1px solid var(--border-color)', padding: '6px 10px',
    borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 500,
    display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.15s'
  };

  const accentBtnStyle = {
    background: 'var(--text-main)', color: 'var(--panel-bg)',
    border: 'none', padding: '6px 10px', borderRadius: '6px',
    cursor: 'pointer', fontSize: '12px', fontWeight: 600,
    display: 'flex', alignItems: 'center', gap: '4px'
  };

  if (activeTab === 'actions') {
    return (
      <div style={{ width: `${effectiveWidth}px`, height: '100%', transition: 'width 0.2s', position: 'relative' }}>
        <PremiumSidebar width={effectiveWidth} onAddNode={onAddNode} />
      </div>
    );
  }

  if (activeTab === 'tools') {
    return (
      <div style={{ width: `${effectiveWidth}px`, height: '100%', transition: 'width 0.2s', position: 'relative' }}>
        <Sidebar nodes={nodes} edges={edges} onLoadTemplate={onLoadTemplate} templates={templates} workflows={workflows} width={effectiveWidth} onAddNode={onAddNode} />
      </div>
    );
  }

  return (
    <div style={{ width: `${effectiveWidth}px`, background: 'var(--panel-bg)', color: 'var(--text-main)', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width 0.2s' }}>
      {/* Panel Header with Title and Controls */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '36px' }}>
        <h3 style={{ 
          margin: 0, 
          fontSize: '11px', 
          fontWeight: 700, 
          color: 'var(--text-main)',
          textTransform: 'capitalize',
          letterSpacing: '0.3px'
        }}>
          {activeTab === 'actions' && 'Actions'}
          {activeTab === 'files' && 'Files'}
          {activeTab === 'search' && 'Search'}
          {activeTab === 'templates' && 'Templates'}
          {activeTab === 'plugins' && 'Plugins'}
          {activeTab === 'integrations' && 'Integrations'}
          {activeTab === 'code' && 'Code'}
          {activeTab === 'settings' && 'Settings'}
          {activeTab === 'mcp' && 'MCP'}
        </h3>
        <button
          onClick={() => setExpanded(!expanded)}
          title={expanded ? 'Collapse' : 'Expand'}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '2px', borderRadius: '4px' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          {expanded ? <ArrowLeftToLine size={13} /> : <ArrowRightToLine size={13} />}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>

        {activeTab === 'tools' && (
          <div style={{ height: '100%', margin: '-10px' }}>
            <Sidebar width={width} onAddNode={onAddNode} />
          </div>
        )}

        {activeTab === 'actions' && (
          <div style={{ height: '100%', margin: '-10px' }}>
            <PremiumSidebar width={width} onAddNode={onAddNode} />
          </div>
        )}

        {activeTab === 'search' && (
          <SearchSidebarTab
            nodes={nodes}
            setNodes={setNodes}
            codeFiles={codeFiles}
            saveCodeFiles={saveCodeFiles}
            onOpenCodeFile={handleOpenCode}
            onSelectNode={props.onSelectNode}
            theme={props.theme}
          />
        )}

        
        {/* FILES TAB */}
        {activeTab === 'files' && (
          <div className="vscode-explorer" style={{ padding: 0, margin: '-10px', height: 'calc(100% + 20px)', display: 'flex', flexDirection: 'column' }}>
            
            {/* WORKFLOWS SECTION */}
            <div className="code-files-heading">
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>WORKFLOWS</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setIsCreating(true)} title="New Workflow" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}><FilePlus size={14} /></button>
              </div>
            </div>
            
            {isCreating && (
              <div style={{ padding: '8px 12px' }}>
                <input 
                  autoFocus
                  placeholder="workflow.json"
                  value={newWfName}
                  onChange={(e) => setNewWfName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleNewSubmit(); if (e.key === 'Escape') setIsCreating(false); }}
                  style={{ width: '100%', padding: '4px 8px', fontSize: '11px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', color: 'var(--text-main)', outline: 'none' }}
                />
              </div>
            )}

            <div className="directory-tree" style={{ padding: '4px 0', minHeight: '60px', flex: isCodeFilesMinimized ? 1 : '0 1 auto', maxHeight: isCodeFilesMinimized ? 'none' : '45%', overflowY: 'auto' }}>
              {workflows.map(wf => (
                <div key={wf.id} className={`explorer-row ${currentWorkflowFile === wf.id ? 'active' : ''}`} style={{ paddingLeft: '8px', paddingRight: '8px', background: currentWorkflowFile === wf.id ? 'var(--input-bg)' : 'transparent' }}>
                  <button className="explorer-name" onClick={() => handleLoadWorkflow(wf)} style={{ paddingLeft: '4px' }}>
                    <Bot size={14} className="file-icon" style={{ marginRight: '6px', color: currentWorkflowFile === wf.id ? 'var(--text-main)' : 'var(--text-muted)' }} />
                    <span style={{ color: currentWorkflowFile === wf.id ? 'var(--text-main)' : 'var(--text-muted)' }}>{wf.name}</span>
                  </button>
                  <div className="explorer-actions" style={{ opacity: currentWorkflowFile === wf.id ? 1 : '' }}>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteWorkflow(wf.id); }} title="Delete"><Trash2 size={12} color="var(--text-muted)" /></button>
                  </div>
                </div>
              ))}
              {workflows.length === 0 && !isCreating && (
                <div style={{ padding: '12px', fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>No workflows found.</div>
              )}
            </div>

            {/* CODE SECTION */}
            <div 
              className="code-files-heading" 
              onClick={() => setIsCodeFilesMinimized(!isCodeFilesMinimized)}
              style={{ 
                borderTop: '1px solid var(--border-color)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                padding: '6px 12px',
                cursor: 'pointer',
                userSelect: 'none',
                marginTop: isCodeFilesMinimized ? 'auto' : undefined,
                background: isCodeFilesMinimized ? 'var(--input-bg)' : 'transparent',
                transition: 'all 0.15s ease'
              }}
              title={isCodeFilesMinimized ? "Click to expand Code Files" : "Click to minimize Code Files"}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>
                  {isCodeFilesMinimized ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                </span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>CODE FILES</span>
              </div>
              
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                {!isCodeFilesMinimized && (
                  <>
                    <button
                      onClick={() => { setIsCreatingCodeItem('file'); setNewCodeItemName(''); }}
                      title="New Code File"
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                    >
                      <FilePlus size={14} />
                    </button>
                    <button
                      onClick={() => { setIsCreatingCodeItem('folder'); setNewCodeItemName(''); }}
                      title="New Folder"
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
                    >
                      <FolderPlus size={14} />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setIsCodeFilesMinimized(!isCodeFilesMinimized)}
                  title={isCodeFilesMinimized ? "Expand Code Files" : "Minimize Code Files"}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                >
                  {isCodeFilesMinimized ? <ChevronUp size={13} /> : <Minus size={13} />}
                </button>
              </div>
            </div>

            {!isCodeFilesMinimized && (
              <>
                {isCreatingCodeItem && (
                  <div style={{ padding: '6px 12px', background: 'var(--input-bg)', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {isCreatingCodeItem === 'folder' ? <Folder size={12} color="var(--text-muted)" /> : <FileCode2 size={12} color="var(--text-muted)" />}
                      <input
                        autoFocus
                        placeholder={isCreatingCodeItem === 'folder' ? 'Folder name...' : 'script.py...'}
                        value={newCodeItemName}
                        onChange={(e) => setNewCodeItemName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCreateCodeSubmit();
                          if (e.key === 'Escape') setIsCreatingCodeItem(null);
                        }}
                        onBlur={handleCreateCodeSubmit}
                        style={{ width: '100%', padding: '4px 6px', fontSize: '11px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', color: 'var(--text-main)', outline: 'none', borderRadius: '4px' }}
                      />
                    </div>
                  </div>
                )}

                <div className="directory-tree" style={{ padding: '4px 0', minHeight: '60px', flex: 1, maxHeight: '45%', overflowY: 'auto' }}>
                  {(() => {
                    const root = { children: {} };
                    Object.keys(codeFiles).forEach(itemPath => {
                      const parts = itemPath.split('/').filter(Boolean);
                      const isDir = itemPath.endsWith('/');
                      let current = root.children;
                      let builtPath = '';
                      parts.forEach((part, i) => {
                        const isLast = i === parts.length - 1;
                        const partIsDir = isDir || !isLast;
                        builtPath += part + (partIsDir ? '/' : '');
                        if (!current[part]) {
                          current[part] = {
                            name: part,
                            path: builtPath,
                            isDir: partIsDir,
                            children: {}
                          };
                        }
                        current = current[part].children;
                      });
                    });

                    const renderNode = (node, level = 0) => {
                      const isFolder = node.isDir;
                      const isExpanded = expandedFolders[node.path] !== false && expandedFolders[node.path.replace(/\/$/, '')] !== false;
                      const isActive = activeCodeFile === node.path || activeCodeFile === node.name;

                      if (isFolder) {
                        return (
                          <div key={node.path}>
                            <div
                              className="explorer-row"
                              style={{
                                paddingLeft: `${8 + level * 12}px`,
                                paddingRight: '8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                              }}
                              onClick={() => setExpandedFolders(prev => ({
                                ...prev,
                                [node.path]: !isExpanded,
                                [node.path.replace(/\/$/, '')]: !isExpanded
                              }))}
                            >
                              <button className="explorer-name" style={{ paddingLeft: '4px', display: 'flex', alignItems: 'center' }}>
                                <span style={{ marginRight: '4px', color: 'var(--text-muted)' }}>
                                  {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                </span>
                                <Folder size={14} className="text-muted-foreground" style={{ marginRight: '6px', color: 'var(--text-muted)' }} />
                                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{node.name}</span>
                              </button>
                              <div className="explorer-actions" style={{ display: 'flex', gap: '4px' }}>
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleDeleteCodeItem(node.path); }}
                                  title="Delete Folder"
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                >
                                  <Trash2 size={12} color="var(--text-muted)" />
                                </button>
                              </div>
                            </div>
                            {isExpanded && (
                              <div>
                                {Object.values(node.children)
                                  .sort((a, b) => b.isDir - a.isDir || a.name.localeCompare(b.name))
                                  .map(child => renderNode(child, level + 1))}
                              </div>
                            )}
                          </div>
                        );
                      } else {
                        return (
                          <div
                            key={node.path}
                            className={`explorer-row ${isActive ? 'active' : ''}`}
                            style={{
                              paddingLeft: `${16 + level * 12}px`,
                              paddingRight: '8px',
                              background: isActive ? 'var(--input-bg)' : 'transparent',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              transition: 'background 0.15s'
                            }}
                            onClick={() => handleOpenCode(node.path)}
                          >
                            <button className="explorer-name" style={{ paddingLeft: '4px', display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                              <FileCode2
                                size={14}
                                className="file-icon"
                                style={{ marginRight: '6px', color: isActive ? 'var(--text-main)' : 'var(--text-muted)' }}
                              />
                              <span style={{ color: isActive ? 'var(--text-main)' : 'var(--text-muted)', fontWeight: isActive ? 600 : 400 }}>
                                {node.name}
                              </span>
                            </button>
                            <div className="explorer-actions" style={{ display: 'flex', gap: '6px', opacity: isActive ? 1 : undefined }}>
                              {props.onOpenCodeModal && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); props.onOpenCodeModal(node.path); }}
                                  title="Open in Code Modal"
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                >
                                  <Maximize size={11} color="var(--text-muted)" />
                                </button>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteCodeItem(node.path); }}
                                title="Delete File"
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                              >
                                <Trash2 size={12} color="var(--text-muted)" />
                              </button>
                            </div>
                          </div>
                        );
                      }
                    };

                    const nodes = Object.values(root.children).sort((a, b) => b.isDir - a.isDir || a.name.localeCompare(b.name));
                    return nodes.length > 0 ? (
                      nodes.map(node => renderNode(node, 0))
                    ) : (
                      <div style={{ padding: '8px 12px', fontSize: '11px', color: 'var(--text-muted)' }}>No code files found.</div>
                    );
                  })()}
                </div>
              </>
            )}
          </div>
        )}


        {activeTab === 'templates' && (
          <div>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '12px' }}>
              Starter Workflows
            </div>
            
            <div className="template-list">
              {templates && templates.map((tpl, i) => (
                <div key={i} className="template-card" onClick={() => { if (onLoadTemplate) onLoadTemplate(tpl.template); }}>
                  <div className={`template-preview ${i % 2 === 0 ? 'rose' : 'green'}`}>
                    <span className="template-index">0{i + 1}</span>
                    <div className="mini-workflow">
                       <span className="mini-node"><Bot size={19} /></span>
                       <span className="mini-node round"><Zap size={19} /></span>
                       <span className="mini-node"><Globe size={19} /></span>
                    </div>
                    <span className="template-category">AI & AUTOMATION</span>
                  </div>
                  <div className="template-copy">
                    <div className="flex items-center justify-between gap-2" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong>{tpl.label}</strong>
                      <ArrowUpRight size={14} />
                    </div>
                    <p>{tpl.template?.nodes?.length || 0} nodes <span style={{ margin: '0 4px' }}>·</span> Starter workflow</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'integrations' && (() => {
          const [selectedCategory, setSelectedCategory] = React.useState('All categories');
          const [searchIntegration, setSearchIntegration] = React.useState('');
          
          const integrationCategories = ['All categories', 'AI', 'Analytics', 'Communication', 'Cybersecurity', 'Data & Storage', 'Developer Tools', 'Development', 'Finance & Accounting', 'HITL'];
          
          const integrationData = [
            { name: 'Autopilot', desc: 'Connect your Autopilot account to automate tasks and streamline your workflows.', icon: Bot, color: '#FF6B6B', category: 'AI' },
            { name: 'AWS', desc: 'Connect your AWS account for cloud operations.', icon: UploadCloud, color: '#FF9500', category: 'Developer Tools' },
            { name: 'Bitbucket', desc: 'Git repository and version control integration.', icon: Package, color: '#0052CC', category: 'Developer Tools' },
            { name: 'Slack', desc: 'Team communication and workflow automation.', icon: MessageSquare, color: '#4A154B', category: 'Communication' },
            { name: 'Docker', desc: 'Container management and orchestration.', icon: Layers, color: '#2496ED', category: 'Developer Tools' },
            { name: 'Figma', desc: 'Design collaboration and prototyping.', icon: Palette, color: '#F24E1E', category: 'Development' },
            { name: 'Google Drive', desc: 'Cloud storage and document management.', icon: Folder, color: '#4285F4', category: 'Data & Storage' },
            { name: 'GitHub', desc: 'Code repository and CI/CD workflows.', icon: Code2, color: '#181717', category: 'Developer Tools' },
            { name: 'Notion', desc: 'Workspace and knowledge management.', icon: FileText, color: '#000000', category: 'Data & Storage' },
            { name: 'Stripe', desc: 'Payment processing and billing automation.', icon: CreditCard, color: '#008CDD', category: 'Finance & Accounting' },
            { name: 'Shopify', desc: 'E-commerce platform and store management.', icon: ShoppingBag, color: '#7AB55C', category: 'Finance & Accounting' },
            { name: 'Salesforce', desc: 'CRM and customer relationship automation.', icon: Globe, color: '#00A1E0', category: 'Communication' },
          ];
          
          const filteredIntegrations = integrationData.filter(int => {
            const categoryMatch = selectedCategory === 'All categories' || int.category === selectedCategory;
            const searchMatch = int.name.toLowerCase().includes(searchIntegration.toLowerCase()) || 
                              int.desc.toLowerCase().includes(searchIntegration.toLowerCase());
            return categoryMatch && searchMatch;
          });
          
          return (
            <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ marginBottom: '12px' }}>
                <label className="search-box" style={{ marginBottom: '10px', position: 'relative', display: 'block' }}>
                  <Search size={13} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input 
                    placeholder="Search integrations..." 
                    value={searchIntegration}
                    onChange={(e) => setSearchIntegration(e.target.value)}
                    style={{ 
                      width: '100%', 
                      padding: '7px 11px 7px 33px', 
                      background: 'var(--input-bg)', 
                      border: '1px solid var(--border-color)', 
                      borderRadius: '3px',
                      fontSize: '11px',
                      color: 'var(--text-main)',
                      outline: 'none',
                      transition: 'all 0.2s ease'
                    }}
                  />
                </label>
                
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px', maxHeight: '70px', overflowY: 'auto' }}>
                  {integrationCategories.map(cat => (
                    <button 
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      style={{
                        padding: '5px 10px',
                        background: cat === selectedCategory ? 'var(--text-main)' : 'var(--input-bg)',
                        color: cat === selectedCategory ? 'var(--bg-color)' : 'var(--text-muted)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '3px',
                        fontSize: '10px',
                        cursor: 'pointer',
                        fontWeight: 500,
                        transition: 'all 0.15s ease',
                        whiteSpace: 'nowrap'
                      }}
                      onMouseEnter={e => {
                        if (cat !== selectedCategory) {
                          e.currentTarget.style.background = 'var(--text-main)';
                          e.currentTarget.style.color = 'var(--bg-color)';
                        }
                      }}
                      onMouseLeave={e => {
                        if (cat !== selectedCategory) {
                          e.currentTarget.style.background = 'var(--input-bg)';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.7px', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>{filteredIntegrations.length} Integrations</span>
                <select style={{ background: 'var(--input-bg)', border: '1px solid var(--border-color)', borderRadius: '3px', padding: '3px 6px', fontSize: '9px', color: 'var(--text-main)', outline: 'none', cursor: 'pointer', transition: 'all 0.15s ease' }}>
                  <option>Popularity</option>
                  <option>A-Z</option>
                  <option>Newest</option>
                </select>
              </div>
              
              <div className="integrations-grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', flex: 1, overflowY: 'auto', paddingRight: '3px' }}>
                {filteredIntegrations.map(integration => (
                  <div 
                    key={integration.name} 
                    className="integration-card"
                    style={{
                      padding: '12px 13px',
                      border: '1px solid var(--border-color)',
                      borderRadius: '0px',
                      background: 'var(--input-bg)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative',
                      overflow: 'hidden',
                      minHeight: '110px',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = integration.color + '88';
                      e.currentTarget.style.background = integration.color + '08';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = `0 3px 10px ${integration.color}18`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.background = 'var(--input-bg)';
                      e.currentTarget.style.transform = 'translateY(0px)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <div style={{ 
                        fontSize: '14px', 
                        width: '28px', 
                        height: '28px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        background: integration.color + '12',
                        borderRadius: '0px',
                        border: `1px solid ${integration.color}22`,
                        flexShrink: 0
                      }}>
                        <integration.icon size={14} color={integration.color} />
                      </div>
                      <h3 style={{ 
                        margin: 0, 
                        fontSize: '11px', 
                        fontWeight: 700, 
                        color: 'var(--text-main)',
                        letterSpacing: '0.2px'
                      }}>
                        {integration.name}
                      </h3>
                    </div>
                    
                    <p style={{ 
                      margin: '0 0 8px 0', 
                      fontSize: '9px', 
                      color: 'var(--text-muted)', 
                      lineHeight: '1.35',
                      fontWeight: 400,
                      flex: 1
                    }}>
                      {integration.desc}
                    </p>
                    
                    <button style={{
                      width: '100%',
                      padding: '5px 8px',
                      background: `linear-gradient(135deg, ${integration.color}, ${integration.color}dd)`,
                      border: 'none',
                      borderRadius: '0px',
                      color: 'white',
                      fontSize: '9px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'scale(1.01)';
                      e.currentTarget.style.boxShadow = `0 2px 6px ${integration.color}33`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                    >
                      Connect
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {activeTab === 'plugins' && (
          <div style={{ padding: '0 4px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '16px' }}>
              Installed Plugins
            </div>
            
            <div className="plugin-card" style={{ 
              padding: '16px', 
              border: '1px solid var(--border-color)', 
              borderRadius: '0px', // No rounded corners
              marginBottom: '12px', 
              background: 'var(--input-bg)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                width: '3px', 
                height: '100%', 
                background: 'linear-gradient(180deg, var(--rose), var(--rose)dd)'
              }} />
              <div className="plugin-icon rose" style={{ 
                background: 'var(--rose-soft)', 
                border: '1px solid var(--rose)33',
                borderRadius: '6px',
                marginBottom: '12px'
              }}>
                <Bot size={18} />
              </div>
              <h2 style={{ fontSize: '13px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main)' }}>OpenAI Integration</h2>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 12px 0', lineHeight: '1.4' }}>Execute agent steps using GPT-4 models. Handles tool calling and memory seamlessly.</p>
              <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>v1.2.0</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--success)', fontWeight: 600 }}>
                  <CheckCircle size={10} color="var(--success)" /> Active
                </span>
              </footer>
            </div>

            <div className="plugin-card" style={{ 
              padding: '16px', 
              border: '1px solid var(--border-color)', 
              borderRadius: '0px', // No rounded corners
              marginBottom: '12px', 
              background: 'var(--input-bg)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                width: '3px', 
                height: '100%', 
                background: 'linear-gradient(180deg, var(--success), var(--success)dd)'
              }} />
              <div className="plugin-icon green" style={{ 
                background: 'var(--success-soft)', 
                border: '1px solid var(--success)33',
                borderRadius: '6px',
                marginBottom: '12px'
              }}>
                <Globe size={18} />
              </div>
              <h2 style={{ fontSize: '13px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main)' }}>Playwright Engine</h2>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '0 0 12px 0', lineHeight: '1.4' }}>Powers the browser automation nodes. Supports Chrome, Firefox, and WebKit.</p>
              <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px' }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>v0.9.1</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--success)', fontWeight: 600 }}>
                  <CheckCircle size={10} color="var(--success)" /> Active
                </span>
              </footer>
            </div>
            
            <button style={{ 
              width: '100%', 
              padding: '12px', 
              background: 'var(--bg-color)', 
              border: '1px dashed var(--border-color)', 
              borderRadius: '0px', // No rounded corners
              color: 'var(--text-main)', 
              fontSize: '11px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: '8px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
               <Plus size={14} /> Install new plugin
            </button>
          </div>
        )}

        {activeTab === 'mcp' && (
          <MCPPanel showToast={props.showToast} onAddNode={props.onAddNode} />
        )}

        {(activeTab === 'settings') && (
          <div style={{ padding: '0 4px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '8px' }}>
              Workspace Settings
            </div>
            
            <div className="settings-section">
              <h2>Appearance</h2>
              <div className="setting-row">
                <div>
                  <h3>Theme preference</h3>
                  <p>Select your interface color scheme.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  <button style={{ padding: '6px 12px', background: 'var(--bg-color)', border: '1px solid var(--text-main)', color: 'var(--text-main)', fontSize: '11px', borderRadius: '4px' }}>System</button>
                  <button style={{ padding: '6px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', color: 'var(--text-main)', fontSize: '11px', borderRadius: '4px' }}>Dark</button>
                </div>
              </div>
            </div>

            <div className="settings-section">
              <h2>Environment Variables</h2>
              <div className="setting-row">
                <div>
                  <h3>API Keys</h3>
                  <p>Global keys for LLMs and services.</p>
                </div>
                <button style={{ alignSelf: 'flex-start', padding: '6px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', color: 'var(--text-main)', fontSize: '11px', borderRadius: '4px', marginTop: '6px' }}>Manage Keys</button>
              </div>
            </div>

            <div className="settings-section" style={{ borderBottom: 'none' }}>
              <h2 style={{ color: 'var(--rose)' }}>Danger Zone</h2>
              <div className="setting-row">
                <div>
                  <h3>Clear workspace</h3>
                  <p>Delete all local workflows and data.</p>
                </div>
                <button style={{ alignSelf: 'flex-start', padding: '6px 12px', background: 'var(--rose-soft)', border: '1px solid var(--rose)', color: 'var(--rose)', fontSize: '11px', borderRadius: '4px', marginTop: '6px' }}>Reset Data</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeftPanel;
