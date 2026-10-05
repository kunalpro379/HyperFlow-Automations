import React, { useState, useEffect } from "react";


import { ArrowUpRight, Bell, ChevronDown, ChevronRight, ChevronsLeft, Clock3, Folder, FolderOpen, Grid2X2, HelpCircle, Home, LayoutTemplate, List, MoreHorizontal, Plus, Search, Settings2, Sparkles, Star, Workflow, Zap, ArrowLeft, Check, X, SlidersHorizontal, Play, PanelLeft, Building2, Megaphone, Code2, Headphones, ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { CreateProjectDialog } from "./create-project-dialog";
import { WorkflowPreview } from "./workflow-preview";
import { PricingTab } from "./PricingTab";



const initialProjects = [
  { id: '1', name: 'Customer onboarding', description: 'A warm welcome, on autopilot. Connect every step of the customer journey.', directory: 'Business', category: 'Business', count: 6, active: 4, variant: 0, starred: true, updated: '2 hours ago' },
  { id: '2', name: 'Content engine', description: 'From a spark of an idea to your next great post. Keep your content flowing.', directory: 'Marketing', category: 'Marketing', count: 4, active: 3, variant: 5, starred: false, updated: '5 hours ago' },
  { id: '3', name: 'Daily data sync', description: 'All your data, in the right place. Keep your tools perfectly in sync.', directory: 'Development', category: 'Development', count: 3, active: 3, variant: 7, starred: false, updated: 'Yesterday' },
  { id: '4', name: 'Support assistant', description: 'Faster answers. Happier customers. Give your support team a helping hand.', directory: 'Business', category: 'Support', count: 5, active: 2, variant: 6, starred: false, updated: 'Yesterday' },
  { id: '5', name: 'Lead enrichment', description: 'Turn new leads into meaningful connections with a little more context.', directory: 'Marketing', category: 'Business', count: 4, active: 2, variant: 1, starred: true, updated: '2 days ago' },
];
const categories = [{ name: 'All workflows', icon: Workflow }, { name: 'Business', icon: Building2 }, { name: 'Marketing', icon: Megaphone }, { name: 'Development', icon: Code2 }, { name: 'Support', icon: Headphones }];
const directories = ['Personal', 'Business', 'Marketing', 'Development'];

export default function Dashboard({ onOpenProject, theme, onToggleTheme }) {
  const [projects, setProjects] = useState([]);
  useEffect(() => {
    fetch('http://localhost:3000/api/projects').then(r => r.json()).then(d => {
      if(d.projects) setProjects(d.projects);
    }).catch(e => console.error(e));
  }, []);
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
      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(project)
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
  function toggleStar(id) { setProjects(prev => prev.map(p => p.id === id ? { ...p, starred: !p.starred } : p)); }
  function navigate(next) { setSection(next); setSelected(null); setQuery(''); setDirectory('All directories'); setCategory('All workflows'); setTab(next === 'Templates' ? 'Templates' : 'Projects'); }
  return <div className={`workspace ${collapsed ? 'is-collapsed' : ''}`}>
    <aside className="app-sidebar">
      <a className="brand" href="/" aria-label="Flowspace home"><span className="brand-mark"><Workflow size={22} /></span><span className="brand-name">flowspace<span className="brand-dot">.</span></span></a>
      <Button variant="outline" className="workspace-selector" title="Personal workspace"><span className="workspace-avatar">K</span><span className="sidebar-copy">Kunal’s workspace<span className="workspace-plan">Personal workspace</span></span><ChevronDown className="sidebar-copy" /></Button>
      <div className="nav-label sidebar-copy">WORKSPACE</div>
      <nav className="main-nav">{[{ name:'Overview',icon:Home },{ name:'Projects',icon:FolderOpen },{ name:'Favorites',icon:Star },{ name:'Templates',icon:LayoutTemplate },{ name:'Pricing',icon:Zap }].map(item => <Button variant="navigation" key={item.name} className={`nav-item ${section === item.name ? 'nav-active' : ''}`} title={item.name} onClick={() => navigate(item.name)}><item.icon /><span className="sidebar-copy">{item.name}</span>{item.name === 'Projects' && <span className="nav-count sidebar-copy">{projects.length}</span>}{item.name === 'Templates' && <span className="new-tag sidebar-copy">NEW</span>}</Button>)}</nav>


      <div className="sidebar-bottom"><div className="profile-row"><span className="profile-avatar">KP</span><span className="sidebar-copy profile-copy"><strong>Kunal Patil</strong><span>Personal account</span></span><Button size="icon" variant="ghost" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeft /> : <ChevronsLeft />}</Button></div></div>
    </aside>
    <main className="workspace-main">
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><ChevronRight size={13} /><strong>{false ? selected.name : section}</strong></div><div className="topbar-actions"><span className="saved-indicator"><span />All systems operational</span><Button variant="ghost" size="icon" title="Notifications" aria-label="Notifications" onClick={() => setUtility('Notifications')}><Bell size={17} /></Button><span className="topbar-avatar">KP</span></div></header>
      {section === 'Pricing' ? <PricingTab /> : false ? <div className="project-detail"><Button variant="ghost" onClick={() => setSelected(null)}><ArrowLeft />All projects</Button><div className="detail-heading"><div><span className="directory-badge"><Folder size={13} />{selected.directory}</span><h1>{selected.name}</h1><p>{selected.description || 'Your new automation project.'}</p></div><Button variant="outline" onClick={() => toggleStar(selected.id)}><Star fill={projects.find(p => p.id === selected.id)?.starred ? 'currentColor' : 'none'} />Favorite</Button></div><div className="section-heading"><h2>Workflows <span>{selected.count}</span></h2><span className="demo-label">Preview project</span></div>{selected.count > 0 ? <div className="detail-workflows">{Array.from({length:selected.count}, (_, i) => <div className="workflow-row" key={i}><div className="workflow-row-icon"><Workflow /></div><div><strong>{['Capture & route incoming data','Enrich and sync records','Send team notifications','Update customer records','Generate weekly summary','Follow-up sequence'][i]}</strong><span>Updated {selected.updated.toLowerCase()}</span></div><span className={`status-pill ${i < selected.active ? 'active' : ''}`}><span />{i < selected.active ? 'Active' : 'Draft'}</span></div>)}</div> : <div className="empty-state"><Workflow size={36}/><h3>A fresh start</h3><p>No workflows in this project yet.</p><Button variant="brand" onClick={() => { setSelected(null); setTab('Templates'); }}>Browse templates <ArrowRight /></Button></div>}</div> : <>
      <section className="workspace-hero"><span className="hero-eyebrow"><span className="tiny-spark">✦</span> LESS BUSYWORK. MORE POSSIBILITY.</span><h1>What will you automate today?</h1><p>Connect your tools. Simplify your day. Make room for what matters.</p><div className="hero-tabs"><Button variant="pill" className={tab === 'Projects' ? 'selected-pill' : ''} onClick={() => setTab('Projects')}><FolderOpen size={14}/>Projects</Button><Button variant="pill" className={tab === 'Templates' ? 'selected-pill' : ''} onClick={() => setTab('Templates')}><LayoutTemplate size={14}/>Templates <span className="tiny-spark">✦</span></Button></div><div className="hero-search"><Search size={21}/><Input aria-label="Search projects" placeholder={tab === 'Projects' ? 'Search your projects and workflows...' : 'Find your next automation...'} value={query} onChange={e => setQuery(e.target.value)} />{query ? <Button size="icon" variant="ghost" aria-label="Clear search" onClick={() => setQuery('')}><X /></Button> : <span className="search-decoration"><SlidersHorizontal size={16}/></span>}</div><div className="category-pills">{categories.map((c,i) => <Button variant="pill" key={c.name} className={`category-pill ${category === c.name ? 'selected-category' : ''}`} onClick={() => setCategory(c.name)}><c.icon className={`category-icon-${i}`} />{c.name}</Button>)}</div></section>
      <div className="projects-area"><div className="section-heading"><div><div className="heading-line"><h2>{tab === 'Templates' ? 'Workflow templates' : section === 'Favorites' ? 'Your favorites' : 'Your projects'}</h2><span className="project-count">{tab === 'Templates' ? 5 : projects.length}</span></div><p>{tab === 'Templates' ? 'A head start for your next big idea.' : 'A home for every idea. A workflow for every possibility.'}</p></div><Button variant="brand" className="create-button" onClick={() => { setTemplateName(''); setCreateOpen(true); }}><Plus size={17}/>Create project</Button></div>
      <div className="projects-toolbar"><div className="directory-filter"><span className="result-count">{filtered.length} {tab === 'Templates' ? 'templates' : 'projects'}</span></div><div className="sort-controls"><span className="sort-label">Sort by</span><Select value={sort} onValueChange={setSort}><SelectTrigger aria-label="Sort projects"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="updated">Last updated</SelectItem><SelectItem value="name">Name A–Z</SelectItem><SelectItem value="workflows">Most workflows</SelectItem></SelectContent></Select><div className="view-toggle"><Button variant="ghost" size="icon" className={view === 'grid' ? 'view-selected' : ''} title="Grid view" aria-label="Grid view" onClick={() => setView('grid')}><Grid2X2 /></Button><Button variant="ghost" size="icon" className={view === 'list' ? 'view-selected' : ''} title="List view" aria-label="List view" onClick={() => setView('list')}><List /></Button></div></div></div>
      <div className={`project-grid ${view === 'list' ? 'list-view' : ''}`}>{filtered.map(p => <article className="project-card" key={p.id}><div className="card-preview-wrap" onClick={() => tab === 'Projects' ? onOpenProject(p) : (setTemplateName(p.name),setCreateOpen(true))}><WorkflowPreview variant={p.variant}/></div><div className="project-card-content"><div className="card-title-row"><Button variant="link" className="project-title" onClick={() => tab === 'Projects' ? onOpenProject(p) : (setTemplateName(p.name),setCreateOpen(true))}>{p.name}</Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="card-more" aria-label={`Options for ${p.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => onOpenProject(p)}><FolderOpen size={15}/>Open project</DropdownMenuItem><DropdownMenuItem onClick={() => toggleStar(p.id)}><Star size={15}/>{p.starred ? 'Remove favorite' : 'Add to favorites'}</DropdownMenuItem><DropdownMenuItem onClick={() => setDeleteId(p.id)} className="text-destructive">Delete project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div><p className="project-description">{p.description || 'A new space for your connected workflows.'}</p><div className="card-metadata"><span className="directory-badge"><Folder size={12}/>{p.directory}</span>{tab === 'Projects' ? <span className="workflow-count"><Workflow size={13}/>{p.count} workflows</span> : <span className="template-tag">Use template <ArrowUpRight size={12}/></span>}</div><div className="card-footer"><span className="updated-time"><Clock3 size={12}/>{p.updated}</span><div className="card-footer-right"><span className="active-count"><span/>{p.active} active</span><Button variant="ghost" size="icon" className={`favorite-button ${p.starred ? 'is-starred' : ''}`} aria-label={`${p.starred ? 'Unfavorite' : 'Favorite'} ${p.name}`} title="Favorite project" onClick={() => toggleStar(p.id)}><Star fill={p.starred ? 'currentColor' : 'none'}/></Button></div></div></div></article>)}{tab === 'Projects' && !query && directory === 'All directories' && category === 'All workflows' && section !== 'Favorites' && <Button variant="ghost" className="new-project-card" onClick={() => {setTemplateName('');setCreateOpen(true);}}><span className="new-project-plus"><Plus size={23}/></span><strong>Make something new</strong><span>Your next great workflow starts here.</span><span className="new-project-link">Create a project <ArrowRight size={14}/></span></Button>}</div>{filtered.length === 0 && <div className="empty-state"><Search size={28}/><h3>{section === 'Favorites' ? 'No favorites yet' : 'No projects found'}</h3><p>{section === 'Favorites' ? 'Your starred projects will appear here.' : 'Try another search or directory.'}</p><Button variant="outline" onClick={() => { setQuery('');setDirectory('All directories');setCategory('All workflows'); }}>Clear filters</Button></div>}
      <footer className="workspace-footer"><span><span className="footer-logo">✦</span> A little automation. A lot more time.</span><span>Made for your flow.</span></footer></div></>}
    </main>
    {createOpen && <CreateProjectDialog key={templateName} open={createOpen} onOpenChange={setCreateOpen} directories={directories} initialName={templateName} onCreate={newProject}/>}
    {notice && <div className="success-notice" role="status"><span><Check size={16}/></span>{notice}<Button variant="ghost" size="icon" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={14}/></Button></div>}
    <Dialog open={!!utility} onOpenChange={() => setUtility('')}><DialogContent><DialogTitle>{utility}</DialogTitle><DialogDescription>{utility === 'Notifications' ? 'You’re all caught up. No new notifications.' : utility === 'Workspace' ? 'Kunal’s personal workspace · Session preview' : utility === 'Plans' ? 'You’re exploring the Flowspace preview. Billing is not connected.' : 'Flowspace preview · Project creation is available for this session. Live n8n execution is not connected.'}</DialogDescription><Button variant="outline" onClick={() => setUtility('')}>Got it</Button></DialogContent></Dialog>
    <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}><DialogContent><DialogTitle>Delete this project?</DialogTitle><DialogDescription>This will remove the project from this workspace.</DialogDescription><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button><Button variant="destructive" onClick={() => {setProjects(prev => prev.filter(p => p.id !== deleteId));setDeleteId(null);}}>Delete project</Button></div></DialogContent></Dialog>
  </div>;
}
