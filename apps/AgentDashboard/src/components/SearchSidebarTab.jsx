import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  GitBranch,
  RefreshCw,
  ReplaceAll,
  Trash2,
} from 'lucide-react';

function buildMatcher(query, { matchCase, wholeWord, useRegex }) {
  if (!query) return null;
  try {
    let pattern = useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (wholeWord) pattern = `\\b${pattern}\\b`;
    return new RegExp(pattern, matchCase ? 'g' : 'gi');
  } catch {
    return null;
  }
}

function matchPathFilter(filePath, includeStr, excludeStr) {
  const norm = filePath.toLowerCase();
  const includes = includeStr
    .split(',')
    .map(s => s.trim().replace(/^\.\//, '').toLowerCase())
    .filter(Boolean);
  const excludes = excludeStr
    .split(',')
    .map(s => s.trim().replace(/^\.\//, '').toLowerCase())
    .filter(Boolean);

  if (includes.length > 0 && !includes.some(pat => norm.includes(pat.replace(/\*/g, '')))) {
    return false;
  }
  if (excludes.some(pat => norm.includes(pat.replace(/\*/g, '')))) {
    return false;
  }
  return true;
}

export default function SearchSidebarTab({
  nodes = [],
  setNodes,
  codeFiles = {},
  saveCodeFiles,
  onOpenCodeFile,
  onSelectNode,
  theme = 'light',
}) {
  const isDark = theme === 'dark';
  const [query, setQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showReplace, setShowReplace] = useState(true);
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [includeFilter, setIncludeFilter] = useState('');
  const [excludeFilter, setExcludeFilter] = useState('');
  const [expandedGroups, setExpandedGroups] = useState({});

  const matcher = useMemo(
    () => buildMatcher(query, { matchCase, wholeWord, useRegex }),
    [query, matchCase, wholeWord, useRegex]
  );

  const fileResults = useMemo(() => {
    if (!matcher) return [];
    const groups = [];
    Object.entries(codeFiles || {}).forEach(([filePath, content]) => {
      if (filePath.endsWith('/') || typeof content !== 'string') return;
      if (!matchPathFilter(filePath, includeFilter, excludeFilter)) return;
      const lines = content.split('\n');
      const hits = [];
      lines.forEach((line, idx) => {
        matcher.lastIndex = 0;
        if (matcher.test(line)) {
          hits.push({ line: idx + 1, text: line.trim() });
        }
      });
      if (hits.length > 0) {
        groups.push({ filePath, hits });
      }
    });
    return groups;
  }, [matcher, codeFiles, includeFilter, excludeFilter]);

  const nodeResults = useMemo(() => {
    if (!matcher) return [];
    const hits = [];
    (nodes || []).forEach(node => {
      const matchedFields = [];
      Object.entries(node.data || {}).forEach(([key, val]) => {
        if (key === '_highlight' || typeof val !== 'string') return;
        matcher.lastIndex = 0;
        if (matcher.test(val)) {
          matchedFields.push({ key, val });
        }
      });
      if (matchedFields.length > 0) {
        hits.push({ node, matchedFields });
      }
    });
    return hits;
  }, [matcher, nodes]);

  const totalMatches =
    fileResults.reduce((acc, g) => acc + g.hits.length, 0) + nodeResults.length;

  const handleReplaceAll = () => {
    if (!matcher) return;
    if (fileResults.length > 0 && saveCodeFiles) {
      const updated = { ...codeFiles };
      fileResults.forEach(({ filePath }) => {
        if (typeof updated[filePath] === 'string') {
          updated[filePath] = updated[filePath].replace(matcher, replaceText);
        }
      });
      saveCodeFiles(updated);
    }
    if (nodeResults.length > 0 && setNodes) {
      setNodes(nds =>
        nds.map(n => {
          const nextData = { ...n.data };
          let changed = false;
          Object.entries(nextData).forEach(([k, v]) => {
            if (k !== '_highlight' && typeof v === 'string') {
              matcher.lastIndex = 0;
              if (matcher.test(v)) {
                nextData[k] = v.replace(matcher, replaceText);
                changed = true;
              }
            }
          });
          return changed ? { ...n, data: nextData } : n;
        })
      );
    }
  };

  const clearAll = () => {
    setQuery('');
    setReplaceText('');
    setIncludeFilter('');
    setExcludeFilter('');
  };

  const toggleBtnStyle = active => ({
    padding: '2px 5px',
    borderRadius: '4px',
    border: `1px solid ${active ? '#2563eb' : 'transparent'}`,
    background: active ? (isDark ? 'rgba(37,99,235,0.22)' : '#dbeafe') : 'transparent',
    color: active ? '#2563eb' : 'var(--text-muted)',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: 1.2,
  });

  const inputStyle = {
    width: '100%',
    padding: '6px 8px',
    borderRadius: '5px',
    border: '1px solid var(--border-color)',
    background: 'var(--bg-color)',
    color: 'var(--text-main)',
    fontSize: '12px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', height: '100%' }}>
      {/* Top Action Strip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          {query ? `${totalMatches} result${totalMatches === 1 ? '' : 's'}` : 'Workspace & Canvas'}
        </span>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            type="button"
            onClick={() => setQuery(q => q)}
            title="Refresh Search"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
          >
            <RefreshCw size={12} />
          </button>
          <button
            type="button"
            onClick={clearAll}
            title="Clear Search Results"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Search + Replace Boxes */}
      <div style={{ display: 'flex', gap: '4px', alignItems: 'flex-start' }}>
        <button
          type="button"
          onClick={() => setShowReplace(prev => !prev)}
          title="Toggle Replace"
          style={{
            marginTop: '6px',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '2px',
          }}
        >
          {showReplace ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search"
              style={{ ...inputStyle, paddingRight: '76px' }}
            />
            <div style={{ position: 'absolute', right: '4px', display: 'flex', gap: '2px' }}>
              <button type="button" onClick={() => setMatchCase(v => !v)} title="Match Case" style={toggleBtnStyle(matchCase)}>
                Aa
              </button>
              <button type="button" onClick={() => setWholeWord(v => !v)} title="Match Whole Word" style={toggleBtnStyle(wholeWord)}>
                ab
              </button>
              <button type="button" onClick={() => setUseRegex(v => !v)} title="Use Regular Expression" style={toggleBtnStyle(useRegex)}>
                .*
              </button>
            </div>
          </div>

          {showReplace && (
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <input
                type="text"
                value={replaceText}
                onChange={e => setReplaceText(e.target.value)}
                placeholder="Replace"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={handleReplaceAll}
                disabled={!matcher || totalMatches === 0}
                title="Replace All"
                style={{
                  padding: '5px 7px',
                  borderRadius: '5px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-color)',
                  color: matcher && totalMatches > 0 ? 'var(--text-main)' : 'var(--text-muted)',
                  cursor: matcher && totalMatches > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <ReplaceAll size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Include / Exclude Filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingLeft: '17px' }}>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' }}>files to include</div>
          <input
            type="text"
            value={includeFilter}
            onChange={e => setIncludeFilter(e.target.value)}
            placeholder="e.g. main.py, utils"
            style={inputStyle}
          />
        </div>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '3px' }}>files to exclude</div>
          <input
            type="text"
            value={excludeFilter}
            onChange={e => setExcludeFilter(e.target.value)}
            placeholder="e.g. node_modules, dist"
            style={inputStyle}
          />
        </div>
      </div>

      {/* Results List */}
      <div style={{ flex: 1, overflowY: 'auto', marginTop: '4px', borderTop: '1px solid var(--border-color)', paddingTop: '6px' }}>
        {!query.trim() ? (
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '10px 4px', textAlign: 'center' }}>
            Type to search across project code files and workflow nodes.
          </div>
        ) : totalMatches === 0 ? (
          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '10px 4px', textAlign: 'center' }}>
            No matches found for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {fileResults.map(group => {
              const isOpen = expandedGroups[group.filePath] !== false;
              return (
                <div key={group.filePath}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroups(prev => ({ ...prev, [group.filePath]: !isOpen }))
                    }
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '4px 6px',
                      border: 'none',
                      borderRadius: '4px',
                      background: 'transparent',
                      color: 'var(--text-main)',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                      {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      <FileCode2 size={12} color="#2563eb" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {group.filePath}
                      </span>
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{group.hits.length}</span>
                  </button>
                  {isOpen &&
                    group.hits.map(hit => (
                      <div
                        key={`${group.filePath}:${hit.line}`}
                        onClick={() => onOpenCodeFile?.(group.filePath)}
                        style={{
                          padding: '3px 8px 3px 24px',
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={`Line ${hit.line}: ${hit.text}`}
                      >
                        <span style={{ marginRight: '6px', opacity: 0.7 }}>{hit.line}:</span>
                        <span>{hit.text}</span>
                      </div>
                    ))}
                </div>
              );
            })}

            {nodeResults.map(({ node, matchedFields }) => (
              <div
                key={node.id}
                onClick={() => onSelectNode?.(node)}
                style={{
                  padding: '5px 8px',
                  borderRadius: '5px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-color)',
                  cursor: 'pointer',
                  fontSize: '11.5px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                  <GitBranch size={12} color="#16a34a" />
                  <span>{node.data?.label || node.id}</span>
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {matchedFields.map(f => `${f.key}: ${f.val}`).join(' · ').slice(0, 75)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
