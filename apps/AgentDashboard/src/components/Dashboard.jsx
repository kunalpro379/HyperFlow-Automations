import React, { useState, useEffect, useRef } from "react";
import {
  FolderOpen,
  FolderPlus,
  Play,
  Clock3,
  Search,
  Star,
  Trash2,
  Workflow,
  ChevronRight,
  MoreHorizontal,
  Plus,
  LayoutTemplate,
  Home,
  Zap,
  Globe,
  SlidersHorizontal,
  Code2,
  Terminal,
  ExternalLink,
  ChevronDown,
  Sparkles,
  Layers,
  ArrowRight
} from 'lucide-react';
import { CreateProjectDialog } from "./create-project-dialog";
import { PricingTab } from "./PricingTab";
import OnboardingSurveyModal from "./OnboardingSurveyModal";
import LowPolyBackground from "./LowPolyBackground";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';

const directories = ['Personal', 'Business', 'Marketing', 'Development'];

export default function Dashboard({ onOpenProject, theme = 'light', onToggleTheme, user, license, onOpenAuth }) {
  const [projects, setProjects] = useState([]);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [section, setSection] = useState('Overview'); // 'Overview', 'Projects', 'Favorites', 'Templates', 'Pricing'
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    const userId = user?.keycloakId || user?.email || 'default';
    fetch(`http://localhost:3000/api/projects?userId=${encodeURIComponent(userId)}`, {
      headers: { 'x-user-id': userId }
    })
      .then(r => r.json())
      .then(d => {
        if (d.projects) setProjects(d.projects);
      })
      .catch(e => console.error(e));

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
      if (data.success) {
        setProjects(prev => [{
          ...data.project,
          category: project.directory === 'Personal' ? 'Business' : project.directory,
          count: 0,
          active: 0,
          starred: false,
          updated: 'Just now'
        }, ...prev]);
        setCreateOpen(false);
        setNotice(`Project "${project.name}" created`);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleImportProject(e) {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    try {
      const topLevelFolder = files[0].webkitRelativePath.split('/')[0];
      const name = topLevelFolder + ' (Imported)';

      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  projectId: newProj.id,
                  filename: file.name,
                  nodes,
                  edges
                })
              });
              newProj.workflows.push({ id: file.name, name: file.name.replace('.json', ''), nodes, edges });
            } catch (err) {
              console.error(err);
            }
          } else if (isCode) {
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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ projectId: newProj.id, files: codeFiles })
          });
        }

        setProjects(prev => [{ ...newProj, count: newProj.workflows.length, active: 0, starred: false, updated: 'Just now' }, ...prev]);
        setNotice(`"${name}" imported successfully`);
      }
    } catch (err) {
      console.error('Failed to import project', err);
    } finally {
      e.target.value = null;
    }
  }

  function toggleStar(id, e) {
    if (e) e.stopPropagation();
    setProjects(prev => prev.map(p => p.id === id ? { ...p, starred: !p.starred } : p));
  }

  const filteredProjects = projects.filter(p => {
    const matchesQuery = !query || `${p.name} ${p.description || ''}`.toLowerCase().includes(query.toLowerCase());
    if (section === 'Favorites') return matchesQuery && p.starred;
    return matchesQuery;
  });

  const templates = [
    { id: 't-mas', name: 'Multi-Agent Swarm (Supervisor & Router)', desc: 'Master LLM breaks user intent into subtasks and routes to specialized worker agents.', count: 5, tag: 'Swarm' },
    { id: 't-cpr', name: 'Consensus & Peer Review Loop', desc: 'Peer discussion and evaluator-optimizer loop between coder and review agents with human gate.', count: 4, tag: 'Consensus' },
    { id: 't-hitl', name: 'Interactive Human-in-the-Loop (HITL)', desc: 'Pauses before critical financial / DB actions, requests human sign-off via UI popup.', count: 5, tag: 'Approval' },
    { id: 't-mem', name: 'Memory & LangGraph State Manager', desc: 'Short-term session memory + vector semantic store + global working state dictionary.', count: 5, tag: 'Memory' },
    { id: 't-tool', name: 'Autonomous Research & Tool Agent', desc: 'Combines live web scraping, local Python execution, and structured schema output.', count: 5, tag: 'Agents' },
    { id: 't1', name: 'Web Scraping & Extraction Pipeline', desc: 'Auto-navigate, extract product data & write directly to JSON/CSV.', count: 4, tag: 'Browser' },
    { id: 't2', name: 'Playwright Browser Test & Recovery', desc: 'End-to-end user journey test suite with auto-repair LLM fallback.', count: 5, tag: 'Testing' },
    { id: 't3', name: 'Multi-Agent MCP Coordinator', desc: 'Chain local files, Postgres, and browser automation via Model Context Protocol.', count: 6, tag: 'Agents' },
    { id: 't4', name: 'REST API Webhook & Dispatcher', desc: 'Listen to incoming triggers and dispatch parsed payloads to multiple endpoints.', count: 3, tag: 'Integration' }
  ];

  return (
    <div
      style={{
        display: 'flex',
        height: '100%',
        width: '100%',
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      {/* 3D Low-Poly Architectural Faceted Background */}
      <LowPolyBackground isDark={false} style={{ opacity: 0.95 }} />

      {/* ── 1. VS Code Sleek Left Navigation Bar ── */}
      <aside
        style={{
          width: '240px',
          backgroundColor: 'rgba(248, 250, 252, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRight: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          padding: '16px 12px 14px',
          position: 'relative',
          zIndex: 10
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 8px 16px', borderBottom: '1px solid #e2e8f0' }}>
          <img
            src="/HyperflowLogo.png"
            alt="Hyperflow"
            style={{ width: '22px', height: '22px', objectFit: 'contain' }}
          />
          <span style={{ fontSize: '14px', fontWeight: 700, letterSpacing: '-0.02em', color: '#0f172a' }}>
            hyperflow
          </span>
          <span style={{ fontSize: '10px', background: '#ecfdf5', color: '#059669', padding: '1px 6px', borderRadius: '12px', fontWeight: 600, marginLeft: 'auto' }}>
            Studio
          </span>
        </div>

        {/* Workspace selector / profile row */}
        <div
          onClick={onOpenAuth}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 10px',
            margin: '12px 0 16px',
            borderRadius: '8px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            cursor: 'pointer',
            transition: 'background 0.15s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f1f5f9'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
          title="Account & Subscription"
        >
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              background: '#0284c7',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              fontWeight: 700
            }}
          >
            {user ? (user.username || user.email || 'U').charAt(0).toUpperCase() : 'H'}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user ? (user.displayName || user.username || user.email) : 'Workspace'}
            </div>
            <div style={{ fontSize: '10px', color: license?.allowed ? '#059669' : '#64748b', fontWeight: 500 }}>
              {license?.allowed ? `${license?.trialDaysLeft ?? 7}d Trial Active` : 'Free Trial'}
            </div>
          </div>
          <ChevronRight size={12} color="#94a3b8" />
        </div>

        {/* Navigation Section */}
        <div style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8', padding: '0 8px 6px' }}>
          Navigation
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {[
            { id: 'Overview', label: 'Overview', icon: Home },
            { id: 'Projects', label: 'Projects', icon: FolderOpen, count: projects.length },
            { id: 'Favorites', label: 'Favorites', icon: Star, count: projects.filter(p => p.starred).length },
            { id: 'Templates', label: 'Templates', icon: LayoutTemplate, count: templates.length }
          ].map(item => {
            const isActive = section === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 10px',
                  borderRadius: '6px',
                  background: isActive ? '#ffffff' : 'transparent',
                  border: `1px solid ${isActive ? '#e2e8f0' : 'transparent'}`,
                  color: isActive ? '#0f172a' : '#64748b',
                  fontSize: '12px',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.04)' : 'none',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.color = '#0f172a';
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = '#64748b';
                  }
                }}
              >
                <Icon size={14} color={isActive ? '#0284c7' : 'currentColor'} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 500 }}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ flex: 1 }} />

        {/* Quick action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
          <button
            onClick={() => { setTemplateName(''); setCreateOpen(true); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '6px',
              background: '#0284c7',
              border: 'none',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(2, 132, 199, 0.2)',
              transition: 'background 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#0369a1'}
            onMouseLeave={e => e.currentTarget.style.background = '#0284c7'}
          >
            <Plus size={14} />
            <span>New Project</span>
          </button>

          <input type="file" webkitdirectory="" directory="" multiple style={{ display: 'none' }} ref={fileInputRef} onChange={handleImportProject} />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '6px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#475569',
              fontSize: '11.5px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.color = '#0f172a'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#475569'; }}
          >
            <FolderOpen size={13} />
            <span>Import Folder</span>
          </button>
        </div>
      </aside>

      {/* ── 2. Main Content Area (Clean White Layout with 3D Faceted Backdrop) ── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
          backgroundColor: 'transparent',
          position: 'relative',
          zIndex: 5
        }}
      >
        {/* Top Header Filter Bar */}
        <header
          style={{
            height: '48px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            gap: '16px',
            flexShrink: 0
          }}
        >
          {/* Breadcrumb Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
            <span style={{ color: '#64748b' }}>Workspace</span>
            <span style={{ color: '#cbd5e1' }}>/</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{section}</span>
          </div>

          {/* Search Box */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 12px',
              borderRadius: '20px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              width: '280px',
              transition: 'all 0.15s ease'
            }}
          >
            <Search size={13} color="#94a3b8" />
            <input
              type="text"
              placeholder="Filter workflows or projects..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '12px',
                color: '#0f172a',
                width: '100%'
              }}
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: '11px', padding: 0 }}
              >
                ✕
              </button>
            )}
          </div>
        </header>

        {/* Content Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
          {section === 'Templates' ? (
            <div>
              <div style={{ marginBottom: '18px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>Automation Templates</h2>
                <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>Start instantly with battle-tested automation architectures.</p>
              </div>

              {/* Template clean list table */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                {templates.map((tpl, i) => (
                  <div
                    key={tpl.id}
                    onClick={() => { setTemplateName(tpl.name); setCreateOpen(true); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 18px',
                      borderBottom: i === templates.length - 1 ? 'none' : '1px solid #f1f5f9',
                      backgroundColor: '#ffffff',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '6px', background: '#eff6ff', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Workflow size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{tpl.name}</div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>{tpl.desc}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 600, background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '12px' }}>
                        {tpl.tag}
                      </span>
                      <span style={{ fontSize: '11.5px', color: '#0284c7', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        Use Template <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {/* Header Title + Actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>
                    {section === 'Favorites' ? 'Favorite Workflows' : 'Your Projects & Workflows'}
                  </h2>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                    {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'} in workspace
                  </p>
                </div>

                <button
                  onClick={() => { setTemplateName(''); setCreateOpen(true); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    background: '#0284c7',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(2, 132, 199, 0.2)',
                    transition: 'background 0.15s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#0369a1'}
                  onMouseLeave={e => e.currentTarget.style.background = '#0284c7'}
                >
                  <Plus size={13} />
                  <span>Create Project</span>
                </button>
              </div>

              {/* Clean Table / List of Projects (No boxy cards) */}
              {filteredProjects.length === 0 ? (
                <div
                  style={{
                    padding: '48px 24px',
                    textAlign: 'center',
                    border: '1px dashed #cbd5e1',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc'
                  }}
                >
                  <FolderOpen size={32} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>No projects found</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    {query ? 'Try a different search query' : 'Create your first automation workflow to get started'}
                  </div>
                  <button
                    onClick={() => { setTemplateName(''); setCreateOpen(true); }}
                    style={{
                      marginTop: '16px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '20px',
                      background: '#0284c7',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={13} />
                    <span>Create New Project</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#ffffff'
                  }}
                >
                  {/* Table Header */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(220px, 2fr) 120px 100px 140px 80px',
                      padding: '8px 18px',
                      backgroundColor: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#64748b',
                      letterSpacing: '0.02em'
                    }}
                  >
                    <span>PROJECT / WORKFLOW</span>
                    <span>DIRECTORY</span>
                    <span>WORKFLOWS</span>
                    <span>LAST UPDATED</span>
                    <span style={{ textAlign: 'right' }}>ACTIONS</span>
                  </div>

                  {/* Table Rows */}
                  {filteredProjects.map((p, index) => (
                    <div
                      key={p.id || index}
                      onClick={() => onOpenProject(p)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(220px, 2fr) 120px 100px 140px 80px',
                        alignItems: 'center',
                        padding: '12px 18px',
                        borderBottom: index === filteredProjects.length - 1 ? 'none' : '1px solid #f1f5f9',
                        backgroundColor: '#ffffff',
                        cursor: 'pointer',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = '#ffffff'}
                    >
                      {/* Name & Icon */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            backgroundColor: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#0284c7',
                            flexShrink: 0
                          }}
                        >
                          <FolderOpen size={14} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.name}
                          </div>
                          {p.description && (
                            <div style={{ fontSize: '11px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Directory */}
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {p.directory || 'Personal'}
                      </span>

                      {/* Workflows count */}
                      <span style={{ fontSize: '12px', color: '#0f172a', fontWeight: 500 }}>
                        {p.workflows?.length ?? p.count ?? 1} flow{(p.workflows?.length ?? p.count ?? 1) === 1 ? '' : 's'}
                      </span>

                      {/* Updated */}
                      <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                        {p.updated || 'Recently'}
                      </span>

                      {/* Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }} onClick={e => e.stopPropagation()}>
                        <button
                          onClick={e => toggleStar(p.id, e)}
                          title={p.starred ? "Remove favorite" : "Add to favorites"}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: p.starred ? '#f59e0b' : '#94a3b8',
                            cursor: 'pointer',
                            padding: '4px',
                            borderRadius: '50%',
                            display: 'flex'
                          }}
                        >
                          <Star size={14} fill={p.starred ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setDeleteId(p.id);
                          }}
                          title="Delete project"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: '4px',
                            borderRadius: '50%',
                            display: 'flex'
                          }}
                          onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                          onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Dialogs */}
      {createOpen && (
        <CreateProjectDialog
          key={templateName}
          open={createOpen}
          onOpenChange={setCreateOpen}
          directories={directories}
          initialName={templateName}
          onCreate={newProject}
        />
      )}

      {notice && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#0f172a',
            color: '#ffffff',
            padding: '10px 18px',
            borderRadius: '8px',
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000
          }}
        >
          {notice}
        </div>
      )}

      {/* Delete Confirmation */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a' }}>
          <DialogTitle style={{ fontSize: '15px', fontWeight: 700 }}>Delete Project?</DialogTitle>
          <DialogDescription style={{ fontSize: '12px', color: '#64748b' }}>
            This will permanently remove this project and its saved workflows.
          </DialogDescription>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <button
              onClick={() => setDeleteId(null)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#475569',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setProjects(prev => prev.filter(p => p.id !== deleteId));
                setDeleteId(null);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                background: '#ef4444',
                border: 'none',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <OnboardingSurveyModal
        isOpen={surveyOpen}
        onClose={() => setSurveyOpen(false)}
        user={user}
        onCompleted={() => setSurveyOpen(false)}
      />
    </div>
  );
}
