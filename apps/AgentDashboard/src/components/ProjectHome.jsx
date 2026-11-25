import React, { useState, useEffect } from 'react';
import { FolderPlus, Folder, ChevronRight, Code, GitBranch, Clock, Trash2, FolderOpen, Plus, Search, Zap, Sun, Moon } from 'lucide-react';

const Logo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
    <img
      src="/HyperflowLogo.png"
      alt="Hyperflow Logo"
      style={{
        width: '36px',
        height: '36px',
        objectFit: 'contain'
      }}
    />
    <div>
      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main, #ffffff)', letterSpacing: '-0.5px' }}>hyperflow<span style={{ color: '#38bdf8' }}>.</span></div>
      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '-2px', letterSpacing: '0.3px', fontWeight: 500 }}>Workflow Studio</div>
    </div>
  </div>
);

export default function ProjectHome({ theme, onOpenProject, onToggleTheme }) {
  const [projects, setProjects] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDir, setProjectDir] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/projects');
      const data = await res.json();
      setProjects(data.projects || []);
    } catch {
      const saved = JSON.parse(localStorage.getItem('kf_projects') || '[]');
      setProjects(saved);
    }
  };

  const handleCreate = async () => {
    if (!projectName.trim()) { setError('Project name is required'); return; }
    setCreating(true);
    setError('');
    try {
      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName.trim(), directory: projectDir.trim() || null })
      });
      const data = await res.json();
      if (data.success) {
        setShowCreate(false);
        setProjectName('');
        setProjectDir('');
        loadProjects();
      } else {
        setError(data.error || 'Failed to create project');
      }
    } catch {
      // Fallback: local only
      const newProject = {
        id: Date.now().toString(),
        name: projectName.trim(),
        directory: projectDir.trim() || null,
        createdAt: new Date().toISOString(),
        workflows: [],
        code: []
      };
      const saved = JSON.parse(localStorage.getItem('kf_projects') || '[]');
      saved.unshift(newProject);
      localStorage.setItem('kf_projects', JSON.stringify(saved));
      setProjects(saved);
      setShowCreate(false);
      setProjectName('');
      setProjectDir('');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    try {
      await fetch(`http://localhost:3000/api/projects/${id}`, { method: 'DELETE' });
    } catch {}
    const saved = JSON.parse(localStorage.getItem('kf_projects') || '[]');
    const filtered = saved.filter(p => p.id !== id);
    localStorage.setItem('kf_projects', JSON.stringify(filtered));
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  const isDark = theme === 'dark';
  const filtered = projects.filter(p => p.name.toLowerCase().includes(searchQ.toLowerCase()));

  const bg = isDark ? '#0f1117' : '#f8fafc';
  const cardBg = isDark ? '#161b26' : '#ffffff';
  const cardBorder = isDark ? '#2a3045' : '#e2e8f0';
  const textMain = isDark ? '#dde4f4' : '#0f172a';
  const textMuted = isDark ? '#7b8aaa' : '#64748b';
  const inputBg = isDark ? '#1c2030' : '#f1f5f9';

  return (
    <div style={{
      width: '100vw', height: '100vh',
      background: bg,
      display: 'flex', flexDirection: 'column',
      fontFamily: "'Inter', sans-serif",
      color: textMain,
      overflow: 'hidden'
    }}>
      {/* Top */}
      <div style={{
        padding: '20px 40px',
        borderBottom: `1px solid ${cardBorder}`,
        background: isDark ? '#131720' : '#ffffff',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <Logo />
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={onToggleTheme}
            style={{
              background: inputBg, border: `1px solid ${cardBorder}`, color: textMuted,
              padding: '7px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </span>
          </button>
          <button
            onClick={() => setShowCreate(true)}
            style={{
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', border: 'none', color: '#ffffff',
              padding: '9px 18px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: '6px',
              boxShadow: '0 4px 14px rgba(99,102,241,0.35)'
            }}
          >
            <Plus size={15} /> New Project
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
        
        {/* Hero Text */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: textMain, marginBottom: '6px' }}>
            Your Projects
          </h1>
          <p style={{ fontSize: '14px', color: textMuted }}>
            Select a project to open the workflow studio, or create a new one.
          </p>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '24px', position: 'relative', maxWidth: '400px' }}>
          <Search size={15} color={textMuted} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
            placeholder="Search projects..."
            style={{
              width: '100%', padding: '10px 12px 10px 36px',
              background: inputBg, border: `1px solid ${cardBorder}`, borderRadius: '10px',
              color: textMain, fontSize: '13px', outline: 'none', fontFamily: "'Inter', sans-serif"
            }}
          />
        </div>

        {/* Create Modal */}
        {showCreate && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)'
          }}>
            <div style={{
              background: isDark ? '#161b26' : '#ffffff',
              border: `1px solid ${cardBorder}`,
              borderRadius: '16px', padding: '28px',
              width: '460px', boxShadow: '0 20px 60px rgba(0,0,0,0.4)'
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: textMain, marginBottom: '6px' }}>Create New Project</h2>
              <p style={{ fontSize: '12.5px', color: textMuted, marginBottom: '20px' }}>
                A project folder will be created with <code>workflows/</code> and <code>code/</code> subdirectories.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' }}>Project Name *</label>
                  <input
                    autoFocus
                    value={projectName}
                    onChange={e => setProjectName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleCreate()}
                    placeholder="My Automation Project"
                    style={{
                      width: '100%', padding: '10px 12px',
                      background: inputBg, border: `1px solid ${error && !projectName ? '#ef4444' : cardBorder}`,
                      borderRadius: '8px', color: textMain, fontSize: '13px', outline: 'none',
                      fontFamily: "'Inter', sans-serif"
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' }}>Directory (optional)</label>
                  <input
                    value={projectDir}
                    onChange={e => setProjectDir(e.target.value)}
                    placeholder="C:\Users\me\Projects (leave blank for default)"
                    style={{
                      width: '100%', padding: '10px 12px',
                      background: inputBg, border: `1px solid ${cardBorder}`,
                      borderRadius: '8px', color: textMain, fontSize: '13px', outline: 'none',
                      fontFamily: "'Inter', sans-serif"
                    }}
                  />
                  <p style={{ fontSize: '11px', color: textMuted, marginTop: '4px' }}>
                    Leave blank to create in the default <code>Project/</code> folder.
                  </p>
                </div>
              </div>

              {error && <div style={{ marginTop: '10px', fontSize: '12px', color: '#f87171' }}>{error}</div>}

              <div style={{ marginTop: '20px', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => { setShowCreate(false); setError(''); setProjectName(''); setProjectDir(''); }}
                  style={{ background: inputBg, border: `1px solid ${cardBorder}`, color: textMuted, padding: '9px 18px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px' }}>
                  Cancel
                </button>
                <button onClick={handleCreate} disabled={creating}
                  style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', border: 'none', color: '#ffffff', padding: '9px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, opacity: creating ? 0.7 : 1, boxShadow: '0 4px 14px rgba(99,102,241,0.3)' }}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Project Grid */}
        {filtered.length === 0 && !showCreate ? (
          <div style={{ textAlign: 'center', paddingTop: '60px' }}>
            <div style={{ width: '72px', height: '72px', borderRadius: '20px', background: isDark ? '#1c2030' : '#edf0f7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <FolderOpen size={32} color={textMuted} />
            </div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: textMain, marginBottom: '8px' }}>No projects yet</div>
            <div style={{ fontSize: '13px', color: textMuted, marginBottom: '20px' }}>Create your first project to get started with workflow automation.</div>
            <button onClick={() => setShowCreate(true)}
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', border: 'none', color: '#ffffff', padding: '11px 22px', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, boxShadow: '0 4px 14px rgba(99,102,241,0.35)' }}>
              <FolderPlus size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Create Project
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
            {/* New Project Card */}
            <div
              onClick={() => setShowCreate(true)}
              style={{
                background: 'transparent',
                border: `2px dashed ${cardBorder}`,
                borderRadius: '14px',
                padding: '24px',
                cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: '10px', minHeight: '140px',
                transition: 'all 0.18s'
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.background = isDark ? '#1c2038' : '#f5f3ff'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = cardBorder; e.currentTarget.style.background = 'transparent'; }}
            >
              <Plus size={28} color="#6366f1" />
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#6366f1' }}>New Project</span>
            </div>

            {filtered.map(project => (
              <div key={project.id}
                style={{
                  background: cardBg,
                  border: `1px solid ${cardBorder}`,
                  borderRadius: '14px', padding: '20px',
                  cursor: 'pointer',
                  transition: 'all 0.18s', position: 'relative',
                  boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = isDark ? '0 6px 20px rgba(79,110,247,0.15)' : '0 6px 20px rgba(79,110,247,0.1)'; e.currentTarget.style.borderColor = '#4f6ef755'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = cardBorder; }}
                onClick={() => onOpenProject(project)}
              >
                {/* Delete button */}
                <button
                  onClick={e => { e.stopPropagation(); handleDelete(project.id); }}
                  style={{ position: 'absolute', top: '12px', right: '12px', background: 'transparent', border: 'none', cursor: 'pointer', color: textMuted, padding: '4px', borderRadius: '6px', display: 'flex' }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#f87171'; e.currentTarget.style.background = 'rgba(248,113,113,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = textMuted; e.currentTarget.style.background = 'transparent'; }}
                  title="Delete project"
                >
                  <Trash2 size={13} />
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <div style={{
                    width: '38px', height: '38px', borderRadius: '10px',
                    background: isDark ? '#222' : '#f0f0f0',
                    border: '1px solid ' + cardBorder,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Folder size={18} color={textMain} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: textMain, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: '20px' }}>
                      {project.name}
                    </div>
                    <div style={{ fontSize: '11px', color: textMuted, marginTop: '1px' }}>
                      {project.directory || 'Default location'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: textMuted }}>
                    <GitBranch size={12} />
                    <span>{(project.workflows || []).length} flows</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: textMuted }}>
                    <Code size={12} />
                    <span>{(project.code || []).length} scripts</span>
                  </div>
                </div>

                {project.createdAt && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: textMuted, marginTop: '10px', paddingTop: '10px', borderTop: `1px solid ${cardBorder}` }}>
                    <Clock size={11} />
                    <span>Created {new Date(project.createdAt).toLocaleDateString()}</span>
                    <ChevronRight size={12} style={{ marginLeft: 'auto' }} color="#4f6ef7" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
