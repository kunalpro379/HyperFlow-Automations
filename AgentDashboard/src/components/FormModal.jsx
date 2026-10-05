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
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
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
