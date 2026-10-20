import React, { useState, useEffect } from "react";


import { ArrowUpRight, Bell, ChevronDown, ChevronRight, ChevronsLeft, Clock3, Folder, FolderOpen, Grid2X2, HelpCircle, Home, LayoutTemplate, List, MoreHorizontal, Plus, Search, Settings2, Sparkles, Star, Trash2, Workflow, Zap, ArrowLeft, Check, X, SlidersHorizontal, Play, PanelLeft, Building2, Megaphone, Code2, Headphones, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { CreateProjectDialog } from "./create-project-dialog";
import { WorkflowPreview } from "./workflow-preview";
import { PricingTab } from "./PricingTab";
import OnboardingSurveyModal from "./OnboardingSurveyModal";
import LowPolyBackground from "./LowPolyBackground";

const initialProjects = [];
const categories = [{ name: 'All workflows', icon: Workflow }, { name: 'Business', icon: Building2 }, { name: 'Marketing', icon: Megaphone }, { name: 'Development', icon: Code2 }, { name: 'Support', icon: Headphones }];
const directories = ['Personal', 'Business', 'Marketing', 'Development'];

export default function Dashboard({ onOpenProject, theme, onToggleTheme, user, license, onOpenAuth }) {
  const [projects, setProjects] = useState([]);
  const [surveyOpen, setSurveyOpen] = useState(false);

  useEffect(() => {
    const userId = user?.keycloakId || user?.email || 'default';
    fetch(`http://localhost:3000/api/projects?userId=${encodeURIComponent(userId)}`, {
      headers: { 'x-user-id': userId }
    }).then(r => r.json()).then(d => {
      if(d.projects) setProjects(d.projects);
    }).catch(e => console.error(e));

    // Check if user has completed the onboarding survey in the Supabase DB
    if (user && user.email) {
      const authHost = import.meta.env.VITE_AUTH_SERVER_URL || 'http://localhost:8080';
      fetch(`${authHost}/api/survey/${encodeURIComponent(userId)}`)
        .then(r => r.json())
        .then(d => {
          if (!d.completed) {
            setSurveyOpen(true);
          }
        })
        .catch(() => {});
    }
  }, [user]);
  const [collapsed, setCollapsed] = useState(false);
  const [section, setSection] = useState('Overview');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All workflows');
  const [directory, setDirectory] = useState('All directories');
  const [sort, setSort] = useState('updated');
  const [view, setView] = useState('grid');
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [utility, setUtility] = useState('');
  const [tab, setTab] = useState('Projects');
  const [templateName, setTemplateName] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const filtered = projects.filter(p => (!query || `${p.name} ${p.description}`.toLowerCase().includes(query.toLowerCase())) && (category === 'All workflows' || p.category === category) && (directory === 'All directories' || p.directory === directory) && (section !== 'Favorites' || p.starred)).sort((a,b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'workflows' ? b.count-a.count : 0);
  async function newProject(project) {
    try {
      const userId = user?.keycloakId || user?.email || 'default';
      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify({ ...project, userId })
      });
      const data = await res.json();
      if(data.success) {
        setProjects(prev => [{ ...data.project, category: project.directory === 'Personal' ? 'Business' : project.directory, count: 0, active: 0, variant: prev.length % 6, starred: false, updated: 'Just now' }, ...prev]);
        setCreateOpen(false);
        setTab('Projects');
        setSection('Overview');
        setQuery('');
        setDirectory('All directories');
        setCategory('All workflows');
        setNotice(`“${project.name}” project created`);
      }
    } catch(err) {
      console.error(err);
    }
  }

  const fileInputRef = React.useRef(null);

  async function handleImportProject(e) {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    try {
      // The first part of the relative path is the folder name
      const topLevelFolder = files[0].webkitRelativePath.split('/')[0];
      const name = topLevelFolder + ' (Imported)';

      // 1. Create Project
      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ name, directory: 'Personal' })
      });
      const data = await res.json();

      if (data.success) {
        const newProj = data.project;
        newProj.workflows = [];
        newProj.code = [];
        
        const codeFiles = {};
        
        for (const file of files) {
          const pathParts = file.webkitRelativePath.split('/');
          if (pathParts.length < 2) continue;
          
          const categoryRaw = pathParts[1].toLowerCase(); 
          const isWorkflow = categoryRaw === 'workflows' || categoryRaw === 'workflow';
          const isCode = categoryRaw === 'code' || categoryRaw === 'codes';
          
          if (isWorkflow && file.name.endsWith('.json')) {
            const text = await file.text();
            try {
              const parsed = JSON.parse(text);
              const nodes = parsed.nodes || [];
              const edges = parsed.edges || [];
              
              await fetch('http://localhost:3000/api/projects/workflows/save', {
                method: 'POST',
                headers: {'Content-Type':'application/json'},
                body: JSON.stringify({
                  projectId: newProj.id,
                  filename: file.name,
                  nodes,
                  edges
                })
              });
              
              const wfData = {
                id: file.name,
                name: file.name.replace('.json', ''),
                nodes,
                edges
              };
              
              newProj.workflows.push(wfData);
              if (!newProj.workflowData) {
                newProj.workflowData = wfData;
              }
              
            } catch(err) { alert('Failed parsing workflow: ' + file.name + ' - ' + err.message); }
          } 
          else if (isCode) {
            const relativeCodePath = pathParts.slice(2).join('/');
            if (relativeCodePath) {
              codeFiles[relativeCodePath] = await file.text();
              newProj.code.push({ name: relativeCodePath, content: codeFiles[relativeCodePath] });
            }
          }
        }

        if (Object.keys(codeFiles).length > 0) {
          await fetch('http://localhost:3000/api/projects/code/save', {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({
              projectId: newProj.id,
              files: codeFiles
            })
          });
        }

        // 3. Update UI
        setProjects(prev => [{ ...newProj, category: 'Personal', count: newProj.workflows.length, active: 0, variant: prev.length % 6, starred: false, updated: 'Just now' }, ...prev]);
        setTab('Projects');
        setSection('Overview');
        setNotice(`“${name}” imported successfully!`);
      }
    } catch(err) {
      console.error('Failed to import project', err);
      alert('Error importing: ' + err.message);
    } finally {
      e.target.value = null; // reset input
    }
  }
  function toggleStar(id) { setProjects(prev => prev.map(p => p.id === id ? { ...p, starred: !p.starred } : p)); }
  function navigate(next) { setSection(next); setSelected(null); setQuery(''); setDirectory('All directories'); setCategory('All workflows'); setTab(next === 'Templates' ? 'Templates' : 'Projects'); }
  return (
    <div className={`workspace ${collapsed ? 'is-collapsed' : ''}`} style={{ position: 'relative' }}>
      <LowPolyBackground isDark={theme === 'dark'} />
      <aside className="app-sidebar" style={{ position: 'relative', zIndex: 10 }}>
        <a className="brand" href="/" aria-label="Hyperflow home"><span className="brand-mark" style={{ background: 'transparent', border: 'none' }}><img src="/HyperflowLogo.png" alt="Hyperflow" style={{ width: '28px', height: '28px', objectFit: 'contain' }} /></span><span className="brand-name">hyperflow<span className="brand-dot">.</span></span></a>
      <Button variant="outline" className="workspace-selector" onClick={() => setUtility('Workspace')} aria-label="Current Workspace">
        <span className="workspace-avatar">{user ? (user.username || user.email || 'U').charAt(0).toUpperCase() : 'H'}</span>
        <span className="sidebar-copy" style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600, color: '#ffffff' }}>
            {user ? `${user.displayName || user.username || user.email}’s workspace` : 'Hyperflow Workspace'}
          </span>
          <span className="workspace-plan">Personal workspace</span>
        </span>
        <ChevronDown className="sidebar-copy" style={{ flexShrink: 0 }} />
      </Button>
      <div className="nav-label sidebar-copy">WORKSPACE</div>
      <nav className="main-nav">{[{ name:'Overview',icon:Home },{ name:'Projects',icon:FolderOpen },{ name:'Favorites',icon:Star },{ name:'Templates',icon:LayoutTemplate },{ name:'Pricing',icon:Zap }].map(item => <Button variant="navigation" key={item.name} className={`nav-item ${section === item.name ? 'nav-active' : ''}`} title={item.name} onClick={() => navigate(item.name)}><item.icon /><span className="sidebar-copy">{item.name}</span>{item.name === 'Projects' && <span className="nav-count sidebar-copy">{projects.length}</span>}{item.name === 'Templates' && <span className="new-tag sidebar-copy">NEW</span>}</Button>)}</nav>


      <div className="sidebar-bottom">
        <div className="profile-row" onClick={onOpenAuth} style={{ cursor: 'pointer' }} title="Click to view subscription & account">
          <span className="profile-avatar" style={{ background: '#ffffff', color: '#000000', borderRadius: '0px', fontWeight: 800 }}>
            {user ? (user.displayName || user.username || user.email || 'U').charAt(0).toUpperCase() : 'HP'}
          </span>
          <span className="sidebar-copy profile-copy">
            <strong>{user ? (user.displayName || user.username || user.email) : 'Hyperflow User'}</strong>
            <span style={{ color: license?.allowed ? '#ffffff' : '#888888', fontWeight: 700, letterSpacing: '0.04em' }}>
              {license?.allowed ? `${license.trialDaysLeft ?? 7}D TRIAL ACTIVE` : 'TRIAL EXPIRED'}
            </span>
          </span>
          <Button size="icon" variant="ghost" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={(e) => { e.stopPropagation(); setCollapsed(!collapsed); }}>{collapsed ? <PanelLeft /> : <ChevronsLeft />}</Button>
        </div>
      </div>
    </aside>
    <main className="workspace-main">
      <header className="topbar">
        <div className="breadcrumb">
          <span>Workspace</span><ChevronRight size={13} /><strong>{false ? selected.name : section}</strong>
        </div>
        <div className="topbar-actions">
          <span className="saved-indicator"><span />Central Auth Connected</span>
          <Button variant="ghost" size="icon" title="Notifications" aria-label="Notifications" onClick={() => setUtility('Notifications')}><Bell size={17} /></Button>
          <div onClick={onOpenAuth} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} title="Account & License">
            <span className="topbar-avatar" style={{ background: '#ffffff', color: '#000000', borderRadius: '0px', fontWeight: 800 }}>
              {user ? (user.displayName || user.username || user.email || 'U').charAt(0).toUpperCase() : 'HP'}
            </span>
          </div>
        </div>
      </header>
      {section === 'Pricing' ? <PricingTab onOpenAuth={onOpenAuth} onStartTrial={() => setSurveyOpen(true)} /> : false ? <div className="project-detail"><Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft />All projects</Button><div className="detail-heading"><div><span className="directory-badge"><Folder size={13} />{selected.directory}</span><h1>{selected.name}</h1><p>{selected.description || 'Your new automation project.'}</p></div><Button variant="outline" onClick={() => toggleStar(selected.id)}><Star fill={projects.find(p => p.id === selected.id)?.starred ? 'currentColor' : 'none'} />Favorite</Button></div><div className="section-heading"><h2>Workflows <span>{selected.count}</span></h2><span className="demo-label">Preview project</span></div>{selected.count > 0 ? <div className="detail-workflows">{Array.from({length:selected.count}, (_, i) => <div className="workflow-row" key={i}><div className="workflow-row-icon"><Workflow /></div><div><strong>{['Capture & route incoming data','Enrich and sync records','Send team notifications','Update customer records','Generate weekly summary','Follow-up sequence'][i]}</strong><span>Updated {selected.updated.toLowerCase()}</span></div><span className={`status-pill ${i < selected.active ? 'active' : ''}`}><span />{i < selected.active ? 'Active' : 'Draft'}</span></div>)}</div> : <div className="empty-state"><Workflow size={36}/><h3>A fresh start</h3><p>No workflows in this project yet.</p><Button variant="brand" onClick={() => { setSelected(null); setTab('Templates'); }}>Browse templates <ArrowRight /></Button></div>}</div> : <>
      <section className="workspace-hero"><span className="hero-eyebrow">HYPERFLOW AUTONOMOUS WORKSPACE</span><h1>What will you automate today?</h1><p>Connect your tools. Simplify your day. Make room for what matters.</p><div className="hero-tabs"><Button variant="pill" className={tab === 'Projects' ? 'selected-pill' : ''} onClick={() => setTab('Projects')}><FolderOpen size={14}/>Projects</Button><Button variant="pill" className={tab === 'Templates' ? 'selected-pill' : ''} onClick={() => setTab('Templates')}><LayoutTemplate size={14}/>Templates</Button></div><div className="hero-search"><Search size={21}/><Input aria-label="Search projects" placeholder={tab === 'Projects' ? 'Search your projects and workflows...' : 'Find your next automation...'} value={query} onChange={e => setQuery(e.target.value)} />{query ? <Button size="icon" variant="ghost" aria-label="Clear search" onClick={() => setQuery('')}><X /></Button> : <span className="search-decoration"><SlidersHorizontal size={16}/></span>}</div><div className="category-pills">{categories.map((c,i) => <Button variant="pill" key={c.name} className={`category-pill ${category === c.name ? 'selected-category' : ''}`} onClick={() => setCategory(c.name)}><c.icon className={`category-icon-${i}`} />{c.name}</Button>)}</div></section>
      <div className="projects-area"><div className="section-heading"><div><div className="heading-line"><h2>{tab === 'Templates' ? 'Workflow templates' : section === 'Favorites' ? 'Your favorites' : 'Your projects'}</h2><span className="project-count">{tab === 'Templates' ? 5 : projects.length}</span></div><p>{tab === 'Templates' ? 'A head start for your next big idea.' : 'A home for every idea. A workflow for every possibility.'}</p></div><div style={{ display: 'flex', gap: '8px' }}><input type="file" webkitdirectory="" directory="" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleImportProject} /><Button variant="outline" className="create-button" onClick={() => fileInputRef.current.click()}><Plus size={17}/>Import project</Button><Button variant="brand" className="create-button" onClick={() => { setTemplateName(''); setCreateOpen(true); }}><Plus size={17}/>Create project</Button></div></div>
      <div className="projects-toolbar"><div className="directory-filter"><span className="result-count">{filtered.length} {tab === 'Templates' ? 'templates' : 'projects'}</span></div><div className="sort-controls"><span className="sort-label">Sort by</span><Select value={sort} onValueChange={setSort}><SelectTrigger aria-label="Sort projects"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="updated">Last updated</SelectItem><SelectItem value="name">Name A–Z</SelectItem><SelectItem value="workflows">Most workflows</SelectItem></SelectContent></Select><div className="view-toggle"><Button variant="ghost" size="icon" className={view === 'grid' ? 'view-selected' : ''} title="Grid view" aria-label="Grid view" onClick={() => setView('grid')}><Grid2X2 /></Button><Button variant="ghost" size="icon" className={view === 'list' ? 'view-selected' : ''} title="List view" aria-label="List view" onClick={() => setView('list')}><List /></Button></div></div></div>
      <div className={`project-grid ${view === 'list' ? 'list-view' : ''}`}>{filtered.map(p => <article className={`project-card card-variant-${p.variant ?? 0}`} key={p.id}><div className="card-preview-wrap" onClick={() => tab === 'Projects' ? onOpenProject(p) : (setTemplateName(p.name),setCreateOpen(true))}><WorkflowPreview variant={p.variant}/></div><div className="project-card-content"><div className="card-title-row"><Button variant="link" className="project-title" onClick={() => tab === 'Projects' ? onOpenProject(p) : (setTemplateName(p.name),setCreateOpen(true))}>{p.name}</Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="card-more" aria-label={`Options for ${p.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-44 p-1 rounded-none shadow-xl border border-neutral-800 bg-neutral-950 text-white"><DropdownMenuItem onClick={() => onOpenProject(p)} className="rounded-none gap-2.5 py-2 cursor-pointer font-medium text-[13px] hover:bg-neutral-900"><FolderOpen size={15} className="text-neutral-400"/>Open project</DropdownMenuItem><DropdownMenuItem onClick={() => toggleStar(p.id)} className="rounded-none gap-2.5 py-2 cursor-pointer font-medium text-[13px] hover:bg-neutral-900"><Star size={15} className={p.starred ? "text-white fill-white" : "text-neutral-400"}/>{p.starred ? 'Remove favorite' : 'Add to favorites'}</DropdownMenuItem><DropdownMenuItem onClick={() => setDeleteId(p.id)} className="rounded-none gap-2.5 py-2 cursor-pointer font-medium text-[13px] text-white hover:bg-neutral-900"><Trash2 size={15} className="text-neutral-400"/>Delete project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div><p className="project-description">{p.description || 'A new space for your connected workflows.'}</p><div className="card-metadata"><span className="directory-badge"><Folder size={12}/>{p.directory}</span>{tab === 'Projects' ? <span className="workflow-count"><Workflow size={13}/>{p.count} workflows</span> : <span className="template-tag">Use template <ArrowUpRight size={12}/></span>}</div><div className="card-footer"><span className="updated-time"><Clock3 size={12}/>{p.updated}</span><div className="card-footer-right"><span className="active-count"><span/>{p.active} active</span><Button variant="ghost" size="icon" className={`favorite-button ${p.starred ? 'is-starred' : ''}`} aria-label={`${p.starred ? 'Unfavorite' : 'Favorite'} ${p.name}`} title="Favorite project" onClick={() => toggleStar(p.id)}><Star fill={p.starred ? 'currentColor' : 'none'}/></Button></div></div></div></article>)}{tab === 'Projects' && !query && directory === 'All directories' && category === 'All workflows' && section !== 'Favorites' && <Button variant="ghost" className="new-project-card" onClick={() => {setTemplateName('');setCreateOpen(true);}}><span className="new-project-plus"><Plus size={23}/></span><strong>Make something new</strong><span>Your next great workflow starts here.</span><span className="new-project-link">Create a project <ArrowRight size={14}/></span></Button>}</div>{filtered.length === 0 && <div className="empty-state"><Search size={28}/><h3>{section === 'Favorites' ? 'No favorites yet' : 'No projects found'}</h3><p>{section === 'Favorites' ? 'Your starred projects will appear here.' : 'Try another search or directory.'}</p><Button variant="outline" onClick={() => { setQuery('');setDirectory('All directories');setCategory('All workflows'); }}>Clear filters</Button></div>}
      <footer className="workspace-footer"><span><span className="footer-logo">■</span> Hyperflow Autonomous Workflows.</span><span>hyperflow. · Enterprise Cloud Engine</span></footer></div></>}
    </main>
    {createOpen && <CreateProjectDialog key={templateName} open={createOpen} onOpenChange={setCreateOpen} directories={directories} initialName={templateName} onCreate={newProject}/>}
    {notice && <div className="success-notice" role="status"><span><Check size={16}/></span>{notice}<Button variant="ghost" size="icon" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={14}/></Button></div>}
    <Dialog open={!!utility} onOpenChange={() => setUtility('')}><DialogContent><DialogTitle>{utility}</DialogTitle><DialogDescription>{utility === 'Notifications' ? 'You’re all caught up. No new notifications.' : utility === 'Workspace' ? `${user ? (user.displayName || user.username || user.email) : 'User'}’s personal workspace` : utility === 'Plans' ? 'Active 7-Day Enterprise Trial.' : 'Hyperflow Workspace · Multi-Agent Orchestration'}</DialogDescription><Button variant="outline" onClick={() => setUtility('')}>Got it</Button></DialogContent></Dialog>
    <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}><DialogContent><DialogTitle>Delete this project?</DialogTitle><DialogDescription>This will remove the project from this workspace.</DialogDescription><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button><Button variant="destructive" onClick={() => {setProjects(prev => prev.filter(p => p.id !== deleteId));setDeleteId(null);}}>Delete project</Button></div></DialogContent></Dialog>
    <OnboardingSurveyModal isOpen={surveyOpen} onClose={() => setSurveyOpen(false)} user={user} onCompleted={() => setSurveyOpen(false)} />
    </div>
  );
}
