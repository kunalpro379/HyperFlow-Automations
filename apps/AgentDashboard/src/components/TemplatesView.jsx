import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Cpu,
  Database,
  FileSpreadsheet,
  GitBranch,
  Globe,
  Layers,
  LayoutTemplate,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Workflow,
  X,
} from 'lucide-react';

const TEMPLATE_METADATA = {
  'Production LangGraph Multi-Agent (Store, Send, Eval & HITL)': {
    category: 'Multi-Agent',
    badge: 'Flagship',
    summary:
      'Orchestrator-Worker parallel fan-out, LangGraph Store memory, Python tool execution, Evaluator-Optimizer loop, and HITL approval.',
  },
  'Multi-Agent Swarm (Supervisor & Router)': {
    category: 'Multi-Agent',
    badge: 'Swarm',
    summary:
      'Supervisor router dispatches tasks dynamically across specialized worker agents and merges verified deliverables.',
  },
  'Consensus & Peer Review Loop': {
    category: 'Multi-Agent',
    badge: 'Verification',
    summary:
      'Multi-agent critique and consensus loop where peer reviewers score and refine outputs before final sign-off.',
  },
  'Human-in-the-Loop (HITL Approval)': {
    category: 'Governance & Memory',
    badge: 'HITL',
    summary:
      'Automated execution pauses cleanly for explicit human review, edits, or confirmation before continuing downstream actions.',
  },
  'Memory & LangGraph State Manager': {
    category: 'Governance & Memory',
    badge: 'State',
    summary:
      'Cross-thread key-value memory store combined with stateful checkpoints for persistent context retrieval across runs.',
  },
  'Autonomous Research & Tool Agent': {
    category: 'Research & Tools',
    badge: 'Research',
    summary:
      'Goal-driven research agent pairing live web search, structured synthesis, and iterative tool verification.',
  },
  'ChatGPT Automation': {
    category: 'Browser Automation',
    badge: 'Browser',
    summary:
      'End-to-end Playwright Chrome automation opening ChatGPT, waiting for input readiness, typing prompts, and capturing replies.',
  },
  'Playwright MCP Agent': {
    category: 'MCP & Tools',
    badge: 'MCP',
    summary:
      'Autonomous accessibility-tree browser agent driven via the Playwright MCP server with resilient self-healing snapshots.',
  },
  'Excel MCP Automation': {
    category: 'MCP & Tools',
    badge: 'Office MCP',
    summary:
      'Structured spreadsheet automation pipeline reading ranges, computing metrics, and writing formatted Excel workbooks via MCP.',
  },
};

function MiniTopologyPreview({ nodes = [], edges = [], isDark = false }) {
  const layout = useMemo(() => {
    if (!nodes.length) return { scaledNodes: [], scaledEdges: [] };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    nodes.forEach((n) => {
      const x = n.position?.x ?? 0;
      const y = n.position?.y ?? 0;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    });

    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);
    const padX = 28;
    const padY = 24;
    const width = 320;
    const height = 112;

    const map = {};
    const scaledNodes = nodes.map((n, idx) => {
      const rx = ((n.position?.x ?? idx * 120) - minX) / spanX;
      const ry = ((n.position?.y ?? 0) - minY) / spanY;
      const cx = padX + rx * (width - padX * 2);
      const cy =
        spanY <= 1
          ? height / 2
          : padY + ry * (height - padY * 2);
      const item = {
        id: n.id,
        cx,
        cy,
        label: n.data?.label || n.id,
      };
      map[n.id] = item;
      return item;
    });

    const scaledEdges = (edges || [])
      .map((e) => {
        const s = map[e.source];
        const t = map[e.target];
        if (!s || !t) return null;
        return { id: e.id || `${e.source}-${e.target}`, x1: s.cx, y1: s.cy, x2: t.cx, y2: t.cy };
      })
      .filter(Boolean);

    return { scaledNodes, scaledEdges };
  }, [nodes, edges]);

  const strokeCol = isDark ? '#52525b' : '#cbd5e1';
  const nodeFill = isDark ? '#ffffff' : '#09090b';
  const nodeRing = isDark ? '#27272e' : '#e4e4e7';

  return (
    <svg
      viewBox="0 0 320 112"
      style={{
        width: '100%',
        height: '112px',
        display: 'block',
      }}
    >
      <defs>
        <pattern id="tpl-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.8" fill={isDark ? '#27272e' : '#e4e4e7'} />
        </pattern>
      </defs>
      <rect width="320" height="112" fill="url(#tpl-dots)" />

      {layout.scaledEdges.map((edge) => {
        const midX = (edge.x1 + edge.x2) / 2;
        const d = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
        return (
          <path
            key={edge.id}
            d={d}
            fill="none"
            stroke={strokeCol}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}

      {layout.scaledNodes.map((node, i) => (
        <g key={node.id || i}>
          <circle cx={node.cx} cy={node.cy} r="9" fill={nodeRing} opacity="0.55" />
          <circle cx={node.cx} cy={node.cy} r="5" fill={nodeFill} />
        </g>
      ))}
    </svg>
  );
}

export default function TemplatesView({
  templates = [],
  onLoadTemplate,
  onBlankWorkflow,
  theme = 'light',
  showToast = () => {},
}) {
  const isDark = theme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const fileInputRef = useRef(null);

  const enrichedTemplates = useMemo(() => {
    return (templates || []).map((tpl, index) => {
      const meta = TEMPLATE_METADATA[tpl.label] || {
        category: 'Workflow',
        badge: 'Starter',
        summary: 'Pre-configured automation workflow ready to customize and deploy.',
      };
      const nodes = tpl.template?.nodes || [];
      const edges = tpl.template?.edges || [];
      return {
        ...tpl,
        index,
        category: meta.category,
        badge: meta.badge,
        summary: meta.summary,
        nodeCount: nodes.length,
        edgeCount: edges.length,
        stepLabels: nodes.slice(0, 4).map((n) => n.data?.label).filter(Boolean),
      };
    });
  }, [templates]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    enrichedTemplates.forEach((t) => set.add(t.category));
    return Array.from(set);
  }, [enrichedTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedTemplates.filter((t) => {
      const catOk = selectedCategory === 'All' || t.category === selectedCategory;
      const searchOk =
        !q ||
        t.label.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.stepLabels.some((s) => s.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [enrichedTemplates, selectedCategory, searchQuery]);

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.nodes && parsed.edges && onLoadTemplate) {
          onLoadTemplate(parsed);
          showToast(`Imported workflow from ${file.name}`);
        } else {
          showToast('Invalid workflow JSON (missing nodes/edges)');
        }
      } catch {
        showToast('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const surfaceBg = isDark ? '#121216' : '#ffffff';
  const cardBg = isDark ? '#18181d' : '#ffffff';
  const subtleBg = isDark ? '#1f1f26' : '#f8fafc';
  const borderCol = isDark ? '#27272e' : '#e4e4e7';

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        background: surfaceBg,
        color: 'var(--text-main)',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportJson}
        style={{ display: 'none' }}
      />

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: 'clamp(20px, 3vw, 36px) clamp(16px, 3.2vw, 40px) 64px' }}>
        {/* ── Header Section ──────────────────────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '20px',
            paddingBottom: '24px',
            borderBottom: `1px solid ${borderCol}`,
            marginBottom: '24px',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--text-muted)',
                marginBottom: '8px',
              }}
            >
              <LayoutTemplate size={13} />
              <span>Workflow Blueprints</span>
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.025em',
                color: 'var(--text-main)',
              }}
            >
              Starter Templates
            </h1>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '13.5px',
                color: 'var(--text-muted)',
                maxWidth: '640px',
                lineHeight: 1.5,
              }}
            >
              Launch multi-agent graphs, human-in-the-loop approvals, browser automation pipelines,
              and MCP integrations directly into the workflow canvas.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                height: '36px',
                padding: '0 14px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                borderRadius: '8px',
                color: 'var(--text-main)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <UploadCloud size={14} />
              <span>Import JSON</span>
            </button>

            {onBlankWorkflow && (
              <button
                onClick={onBlankWorkflow}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  height: '36px',
                  padding: '0 16px',
                  background: 'var(--text-main)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'var(--bg-color)',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>Blank Workflow</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Search & Category Filters ───────────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            marginBottom: '26px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '6px 13px',
                    borderRadius: '999px',
                    border: `1px solid ${active ? 'var(--text-main)' : borderCol}`,
                    background: active ? 'var(--text-main)' : cardBg,
                    color: active ? 'var(--bg-color)' : 'var(--text-muted)',
                    fontSize: '12px',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.14s ease',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: subtleBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '8px',
              padding: '0 12px',
              height: '36px',
              minWidth: '260px',
              flex: '0 1 340px',
            }}
          >
            <Search size={14} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Filter templates or node types..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                color: 'var(--text-main)',
                fontSize: '13px',
                width: '100%',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* ── Templates Grid ──────────────────────────────────────────────── */}
        {filteredTemplates.length === 0 ? (
          <div
            style={{
              padding: '56px 24px',
              textAlign: 'center',
              border: `1px dashed ${borderCol}`,
              borderRadius: '10px',
              color: 'var(--text-muted)',
              fontSize: '13.5px',
            }}
          >
            No templates match "{searchQuery}".
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              gap: '20px',
            }}
          >
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.label}
                onClick={() => onLoadTemplate && onLoadTemplate(tpl.template, tpl.label)}
                style={{
                  background: cardBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  transition: 'transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = isDark ? '#52525b' : '#18181b';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = isDark
                    ? '0 10px 26px rgba(0,0,0,0.35)'
                    : '0 10px 26px rgba(0,0,0,0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = borderCol;
                  e.currentTarget.style.transform = 'translateY(0px)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Visual Mini-Graph Header */}
                <div
                  style={{
                    position: 'relative',
                    background: subtleBg,
                    borderBottom: `1px solid ${borderCol}`,
                    padding: '10px 14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                      }}
                    >
                      0{tpl.index + 1} · {tpl.category}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: cardBg,
                        border: `1px solid ${borderCol}`,
                        color: 'var(--text-main)',
                      }}
                    >
                      {tpl.badge}
                    </span>
                  </div>

                  <MiniTopologyPreview
                    nodes={tpl.template?.nodes}
                    edges={tpl.template?.edges}
                    isDark={isDark}
                  />
                </div>

                {/* Card Copy */}
                <div
                  style={{
                    padding: '18px 20px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '8px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '15px',
                        fontWeight: 700,
                        lineHeight: 1.35,
                        color: 'var(--text-main)',
                      }}
                    >
                      {tpl.label}
                    </h3>
                    <ArrowUpRight size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  </div>

                  <p
                    style={{
                      margin: '0 0 14px',
                      fontSize: '12.5px',
                      color: 'var(--text-muted)',
                      lineHeight: 1.5,
                      flex: 1,
                    }}
                  >
                    {tpl.summary}
                  </p>

                  {/* Node Sequence Pills */}
                  {tpl.stepLabels.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '5px',
                        marginBottom: '16px',
                      }}
                    >
                      {tpl.stepLabels.map((step, idx) => (
                        <span
                          key={`${step}-${idx}`}
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 500,
                            padding: '2px 7px',
                            borderRadius: '4px',
                            background: subtleBg,
                            border: `1px solid ${borderCol}`,
                            color: 'var(--text-muted)',
                            maxWidth: '140px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {step}
                        </span>
                      ))}
                      {tpl.nodeCount > tpl.stepLabels.length && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: '4px',
                            color: 'var(--text-muted)',
                          }}
                        >
                          +{tpl.nodeCount - tpl.stepLabels.length} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Footer */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '12px',
                      borderTop: `1px solid ${borderCol}`,
                    }}
                  >
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                      {tpl.nodeCount} nodes · {tpl.edgeCount} edges
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        background: 'var(--text-main)',
                        color: 'var(--bg-color)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                      }}
                    >
                      <span>Use Template</span>
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
