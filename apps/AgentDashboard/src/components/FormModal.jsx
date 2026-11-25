import React, { useState } from 'react';

export default function FormModal({ formRequest, onClose }) {
  const [formData, setFormData] = useState({});
  const [selectedOptions, setSelectedOptions] = useState([]);

  if (!formRequest) return null;
  const { nodeId, type, data } = formRequest;

  const handleSubmit = async (e) => {
    e.preventDefault();
    let result = null;

    if (type === 'form_input') {
      result = formData;
    } else if (type === 'form_selection') {
      result = data.multiple === 'true' ? selectedOptions : selectedOptions[0];
    } else if (type === 'display') {
      result = 'OK';
    } else if (type === 'human_in_the_loop' || type === 'ask_human') {
      result = formData.answer || formData.response || 'Confirmed';
      // Also post to Python backend /action/reply in case python is waiting on it
      try {
        fetch('http://localhost:8000/action/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: result })
        }).catch(() => {});
      } catch (e) {}
    }

    try {
      await fetch('http://localhost:3000/api/form-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId, result })
      });
      onClose();
    } catch (err) {
      console.error('Failed to submit form', err);
    }
  };

  const handleCheckbox = (opt) => {
    if (selectedOptions.includes(opt)) {
      setSelectedOptions(selectedOptions.filter(o => o !== opt));
    } else {
      setSelectedOptions([...selectedOptions, opt]);
    }
  };

  let parsedSchema = [];
  try { parsedSchema = JSON.parse(data.schema || '[]'); } catch (e) {}
  
  const options = (data.options || '').split(',').map(o => o.trim()).filter(Boolean);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
      <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        
        {type === 'display' && (
          <div>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#111827' }}>{data.title || 'Display Output'}</h2>
            <pre style={{ background: '#f3f4f6', padding: '12px', borderRadius: '6px', fontSize: '12px', overflowX: 'auto' }}>
              {typeof data.inputContext === 'object' ? JSON.stringify(data.inputContext, null, 2) : data.inputContext}
            </pre>
            <button onClick={handleSubmit} style={{ width: '100%', padding: '10px', background: '#111827', color: '#fff', border: 'none', borderRadius: '6px', marginTop: '16px', cursor: 'pointer', fontWeight: 600 }}>OK</button>
          </div>
        )}

        {type === 'form_input' && (
          <form onSubmit={handleSubmit}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#111827' }}>{data.title || 'Please fill this form'}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {parsedSchema.map((field, i) => (
                <div key={i}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>{field.label || field.name}</label>
                  <input
                    type={field.type === 'password' ? 'password' : field.type === 'number' ? 'number' : 'text'}
                    required
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                    value={formData[field.name] || ''}
                    onChange={e => setFormData({ ...formData, [field.name]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', background: '#111827', color: '#fff', border: 'none', borderRadius: '6px', marginTop: '20px', cursor: 'pointer', fontWeight: 600 }}>Submit</button>
          </form>
        )}

        {(type === 'human_in_the_loop' || type === 'ask_human') && (
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '28px', height: '28px', background: '#000000', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontWeight: 800, fontSize: '12px' }}>
                  AI
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '14px', color: '#000000', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '-0.02em' }}>Human-in-the-Loop Clarification</h2>
                  <span style={{ fontSize: '10px', color: '#666666' }}>AI Agent requested explicit human input</span>
                </div>
              </div>
              <button 
                type="button" 
                onClick={onClose} 
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#888888', fontWeight: 'bold' }}
              >
                ✕
              </button>
            </div>

            <div style={{ background: '#f9fafb', border: '1px solid #000000', padding: '14px', marginBottom: '16px' }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#f97316', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
                Question from Agent:
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#111827', lineHeight: 1.5, fontWeight: 600 }}>
                {data.question || data.prompt || data.message || 'The AI agent needs clarification or additional input to continue this step safely.'}
              </p>
              {data.contextSummary && (
                <div style={{ marginTop: '8px', fontSize: '11px', color: '#4b5563', borderTop: '1px solid #e5e7eb', paddingTop: '6px' }}>
                  <span style={{ fontWeight: 700 }}>Context:</span> {data.contextSummary}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#111827', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Your Response / Command:</label>
              <textarea
                rows={3}
                autoFocus
                required
                placeholder="Type your instruction or guidance for the AI agent..."
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #000000', borderRadius: '0px', fontSize: '13px', boxSizing: 'border-box', outline: 'none', resize: 'vertical', fontFamily: 'monospace' }}
                value={formData.answer || ''}
                onChange={e => setFormData({ ...formData, answer: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => {
                  setFormData({ answer: 'Proceed with default settings' });
                  setTimeout(() => {
                    handleSubmit({ preventDefault: () => {} });
                  }, 50);
                }}
                style={{ flex: 1, padding: '10px', background: '#ffffff', color: '#000000', border: '1px solid #000000', cursor: 'pointer', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}
              >
                Use Defaults
              </button>
              <button
                type="submit"
                style={{ flex: 2, padding: '10px', background: '#000000', color: '#ffffff', border: '1px solid #000000', cursor: 'pointer', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em' }}
              >
                Send to Agent ↵
              </button>
            </div>
          </form>
        )}

        {type === 'form_selection' && (
          <form onSubmit={handleSubmit}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#111827' }}>{data.prompt || 'Please select an option'}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {options.map((opt, i) => (
                <label key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: '#111827' }}>
                  {data.multiple === 'true' ? (
                    <input type="checkbox" checked={selectedOptions.includes(opt)} onChange={() => handleCheckbox(opt)} />
                  ) : (
                    <input type="radio" name="selection" checked={selectedOptions[0] === opt} onChange={() => setSelectedOptions([opt])} />
                  )}
                  {opt}
                </label>
              ))}
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', background: '#111827', color: '#fff', border: 'none', borderRadius: '6px', marginTop: '20px', cursor: 'pointer', fontWeight: 600 }}>Submit</button>
          </form>
        )}

      </div>
    </div>
  );
}
