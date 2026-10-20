import React, { useEffect, useRef, useState } from 'react';
import { Terminal, X, Send } from 'lucide-react';

export default function ReasoningTerminal({ logs, onClose }) {
  const endRef = useRef(null);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending) return;
    
    setIsSending(true);
    try {
      await fetch('http://localhost:8000/action/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      setInput('');
    } catch (e) {
      console.error("Failed to send reply to agent:", e);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: '450px',
      height: '500px',
      backgroundColor: '#1E1E1E',
      color: '#00FF00',
      borderRadius: '8px',
      border: '1px solid #333',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: 'monospace',
      fontSize: '12px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
      zIndex: 1000
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 12px',
        borderBottom: '1px solid #333',
        backgroundColor: '#252526',
        borderTopLeftRadius: '8px',
        borderTopRightRadius: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ccc' }}>
          <Terminal size={14} />
          <span style={{ fontWeight: 600 }}>Autonomous Agent Reasoning</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#ccc', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} />
        </button>
      </div>
      
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        {logs.length === 0 ? (
          <div style={{ color: '#666', fontStyle: 'italic' }}>Waiting for agent reasoning logs...</div>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} style={{ 
              whiteSpace: 'pre-wrap', 
              wordBreak: 'break-word', 
              opacity: 0.9,
              color: log.includes('[System]') ? '#888' : log.includes('[Human-in-Loop]') ? '#FFA500' : log.includes('[Human Reply]') ? '#00FFFF' : '#00FF00'
            }}>
              {log}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <div style={{
        padding: '10px',
        borderTop: '1px solid #333',
        display: 'flex',
        gap: '8px',
        backgroundColor: '#252526',
        borderBottomLeftRadius: '8px',
        borderBottomRightRadius: '8px'
      }}>
        <input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Reply to agent..."
          style={{
            flex: 1,
            backgroundColor: '#1E1E1E',
            border: '1px solid #444',
            borderRadius: '4px',
            color: '#fff',
            padding: '6px 10px',
            fontFamily: 'monospace',
            outline: 'none'
          }}
          disabled={isSending}
        />
        <button 
          onClick={handleSend}
          disabled={isSending}
          style={{
            backgroundColor: '#007ACC',
            border: 'none',
            borderRadius: '4px',
            color: '#fff',
            padding: '0 12px',
            cursor: isSending ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: isSending ? 0.7 : 1
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
