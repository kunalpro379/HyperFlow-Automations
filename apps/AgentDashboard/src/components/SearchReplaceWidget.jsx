import React, { useState } from 'react';
import { Search, Replace, X, ChevronUp, ChevronDown } from 'lucide-react';

export default function SearchReplaceWidget({ nodes, setNodes, onNodeClick, isToolbarButton = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [replace, setReplace] = useState('');
  const [matches, setMatches] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);

  // Function to find matches across all node data values
  const handleSearch = () => {
    if (!search.trim()) {
      setMatches([]);
      setCurrentIndex(-1);
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, _highlight: undefined } })));
      return;
    }

    const foundMatches = [];
    nodes.forEach(node => {
      Object.entries(node.data).forEach(([key, value]) => {
        if (typeof value === 'string' && value.toLowerCase().includes(search.toLowerCase())) {
          foundMatches.push({
            nodeId: node.id,
            key,
            value,
            node
          });
        }
      });
    });

    setMatches(foundMatches);
    
    // Inject highlight into matching nodes
    const matchIds = new Set(foundMatches.map(m => m.nodeId));
    setNodes(nds => nds.map(n => {
      if (matchIds.has(n.id)) {
        return { ...n, data: { ...n.data, _highlight: search } };
      }
      return { ...n, data: { ...n.data, _highlight: undefined } };
    }));

    if (foundMatches.length > 0) {
      setCurrentIndex(0);
      onNodeClick(null, foundMatches[0].node); // select the first matched node
    } else {
      setCurrentIndex(-1);
    }
  };

  const handleNext = () => {
    if (matches.length === 0) return;
    const nextIndex = (currentIndex + 1) % matches.length;
    setCurrentIndex(nextIndex);
    onNodeClick(null, matches[nextIndex].node);
  };

  const handlePrev = () => {
    if (matches.length === 0) return;
    const prevIndex = (currentIndex - 1 + matches.length) % matches.length;
    setCurrentIndex(prevIndex);
    onNodeClick(null, matches[prevIndex].node);
  };

  const handleReplace = () => {
    if (currentIndex >= 0 && currentIndex < matches.length) {
      const match = matches[currentIndex];
      
      setNodes(nds => nds.map(n => {
        if (n.id === match.nodeId) {
          const newVal = n.data[match.key].replace(new RegExp(search, 'gi'), replace);
          return { ...n, data: { ...n.data, [match.key]: newVal } };
        }
        return n;
      }));
      
      // Re-run search to update matches
      setTimeout(handleSearch, 0);
    }
  };

  const handleReplaceAll = () => {
    if (matches.length === 0) return;
    
    setNodes(nds => nds.map(n => {
      let updatedData = { ...n.data };
      let changed = false;
      
      Object.entries(updatedData).forEach(([key, value]) => {
        if (typeof value === 'string' && value.toLowerCase().includes(search.toLowerCase())) {
          updatedData[key] = value.replace(new RegExp(search, 'gi'), replace);
          changed = true;
        }
      });
      
      if (changed) {
        return { ...n, data: updatedData };
      }
      return n;
    }));
    
    // Clear matches after replace all
    setMatches([]);
    setCurrentIndex(-1);
  };

  const closeWidget = () => {
    setIsOpen(false);
    setSearch('');
    setReplace('');
    setMatches([]);
    setCurrentIndex(-1);
    setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, _highlight: undefined } })));
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        title="Find & Replace in canvas nodes"
        style={{
          position: isToolbarButton ? 'static' : 'absolute',
          top: isToolbarButton ? undefined : '23px',
          right: isToolbarButton ? undefined : '135px',
          zIndex: 10,
          background: 'transparent',
          color: 'var(--text-muted)',
          border: 'none',
          borderRadius: '20px',
          padding: '4px 9px',
          height: '26px',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          cursor: 'pointer',
          fontSize: '11.5px',
          fontWeight: 500,
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = 'rgba(0,0,0,0.05)';
          e.currentTarget.style.color = 'var(--text-main)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = 'var(--text-muted)';
        }}
      >
        <Search size={12} />
        <span>Find</span>
      </button>
    );
  }

  return (
    <div style={{
      position: 'absolute',
      top: '42px',
      right: isToolbarButton ? '0px' : '135px',
      zIndex: 20,
      background: 'var(--panel-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '8px',
      padding: '12px',
      width: '320px',
      boxShadow: '0 12px 36px rgba(0,0,0,0.25)',
      color: 'var(--text-main)',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-main)' }}>Find & Replace</span>
        <button onClick={closeWidget} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}><X size={14} /></button>
      </div>

      <div style={{ display: 'flex', gap: '4px' }}>
        <input 
          placeholder="Find..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          style={{ flex: 1, background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '6px', fontSize: '12px', outline: 'none', borderRadius: 0 }} 
        />
        <button onClick={handleSearch} style={{ background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', borderLeft: 'none', padding: '6px', cursor: 'pointer', borderRadius: 0 }}>
          <Search size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: '4px' }}>
        <input 
          placeholder="Replace with..." 
          value={replace}
          onChange={e => setReplace(e.target.value)}
          style={{ flex: 1, background: 'var(--input-bg)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '6px', fontSize: '12px', outline: 'none', borderRadius: 0 }} 
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          {matches.length > 0 ? `${currentIndex + 1} of ${matches.length}` : 'No matches'}
        </span>
        
        <div style={{ display: 'flex', gap: '4px' }}>
          <button onClick={handlePrev} disabled={matches.length === 0} style={{ background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: matches.length ? 'var(--text-main)' : 'var(--text-muted)', padding: '4px', cursor: matches.length ? 'pointer' : 'default', borderRadius: 0 }}><ChevronUp size={14} /></button>
          <button onClick={handleNext} disabled={matches.length === 0} style={{ background: 'var(--input-bg)', border: '1px solid var(--border-color)', color: matches.length ? 'var(--text-main)' : 'var(--text-muted)', padding: '4px', cursor: matches.length ? 'pointer' : 'default', borderRadius: 0 }}><ChevronDown size={14} /></button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
        <button onClick={handleReplace} disabled={matches.length === 0} style={{ flex: 1, background: matches.length ? 'var(--text-main)' : 'var(--input-bg)', color: matches.length ? 'var(--bg-color)' : 'var(--text-muted)', border: 'none', padding: '6px', fontSize: '11px', cursor: matches.length ? 'pointer' : 'default', borderRadius: 0, fontWeight: 600 }}>
          Replace
        </button>
        <button onClick={handleReplaceAll} disabled={matches.length === 0} style={{ flex: 1, background: 'var(--input-bg)', color: matches.length ? 'var(--text-main)' : 'var(--text-muted)', border: '1px solid var(--border-color)', padding: '6px', fontSize: '11px', cursor: matches.length ? 'pointer' : 'default', borderRadius: 0 }}>
          Replace All
        </button>
      </div>
    </div>
  );
}
