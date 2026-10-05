import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { Play, File, Plus, Edit2, Trash2, ArrowLeftToLine, ArrowRightToLine, UploadCloud, DownloadCloud, Save } from 'lucide-react';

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
    saveWorkflows(workflows.filter(w => w.id !== id));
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

  if (activeTab === 'tools') {
    return (
      <div style={{ width: `${effectiveWidth}px`, transition: 'width 0.2s', position: 'relative' }}>
        <Sidebar nodes={nodes} edges={edges} onLoadTemplate={onLoadTemplate} templates={templates} workflows={workflows} width={effectiveWidth} />
      </div>
    );
  }

  return (
    <div style={{ width: `${effectiveWidth}px`, background: 'var(--panel-bg)', color: 'var(--text-main)', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width 0.2s' }}>
      {/* Panel Header */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-color)', fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>{activeTab}</span>
        <button
          onClick={() => setExpanded(!expanded)}
          title={expanded ? 'Collapse' : 'Expand'}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '2px', borderRadius: '4px' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
        >
          {expanded ? <ArrowLeftToLine size={13} /> : <ArrowRightToLine size={13} />}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>

        {/* FILES TAB */}
        {activeTab === 'files' && (
          <div>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
              <input type="file" accept=".json" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
              <button onClick={handleImportClick} style={btnStyle} title="Import">
                <UploadCloud size={14} />
              </button>
              <button onClick={handleExport} style={btnStyle} title="Export">
                <DownloadCloud size={14} />
              </button>
              <button onClick={() => setIsSaving(true)} style={btnStyle} title="Save Current">
                <Save size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
              <button onClick={() => setIsCreating(true)} style={accentBtnStyle} title="New Workflow">
                <Plus size={13} />
              </button>
            </div>

            {(isCreating || isSaving) && (
              <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
                <input
                  autoFocus
                  placeholder={isCreating ? "Workflow name..." : "Save as..."}
                  value={newWfName}
                  onChange={e => setNewWfName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleNewSubmit()}
                  style={inputStyle}
                />
                <button onClick={handleNewSubmit} style={{ ...accentBtnStyle, padding: '6px 10px' }}>OK</button>
                <button onClick={() => { setIsCreating(false); setIsSaving(false); setNewWfName(''); }} style={{ ...btnStyle, padding: '6px 8px' }}>✕</button>
              </div>
            )}

            {workflows.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '20px', lineHeight: 1.5 }}>
                No workflows saved yet.<br/>Click "New" to create one.
              </p>
            ) : null}

            {workflows.map(wf => (
              <div key={wf.id} style={{ padding: '7px 8px', borderBottom: '1px solid var(--border-color)', borderRadius: '6px', marginBottom: '2px' }}>
                {editingId === wf.id ? (
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      autoFocus value={editingName}
                      onChange={e => setEditingName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleRenameSubmit(wf.id)}
                      style={inputStyle}
                    />
                    <button onClick={() => handleRenameSubmit(wf.id)} style={{ ...accentBtnStyle, padding: '4px 8px' }}>OK</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12.5px' }}>
                    <div onClick={() => handleLoadWorkflow(wf)} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: currentWorkflowFile === wf.id ? 'var(--accent-color)' : 'var(--text-main)', fontWeight: currentWorkflowFile === wf.id ? 600 : 400, flex: 1 }}>
                      <File size={13} color="var(--accent-color)" /> {wf.name}
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Edit2 size={13} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={() => { setEditingId(wf.id); setEditingName(wf.name); }} />
                      <Trash2 size={13} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => handleDeleteWorkflow(wf.id)} />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'templates' && (
          <div>
            {templates.map((tpl, i) => (
              <div key={i}
                onClick={() => { if (onLoadTemplate) onLoadTemplate(tpl.template); }}
                style={{
                  padding: '10px 12px', fontSize: '12.5px', cursor: 'pointer', borderRadius: '8px',
                  color: 'var(--text-main)', background: 'var(--input-bg)',
                  border: '1px solid var(--border-color)', marginBottom: '6px', fontWeight: 500,
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-color)'; e.currentTarget.style.color = 'var(--accent-color)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-main)'; }}
              >
                {tpl.label}
              </div>
            ))}
          </div>
        )}

        {(activeTab === 'extensions' || activeTab === 'settings') && (
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '30px' }}>
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>🔧</div>
            {activeTab} — coming soon
          </div>
        )}
      </div>
    </div>
  );
};

export default LeftPanel;
