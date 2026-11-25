import { useState } from "react";
import { FolderOpen, Plus, ArrowRight, X } from "lucide-react";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";

const schema = z.object({
  name: z.string().trim().min(1, 'Give your project a name.').max(60),
  description: z.string().trim().max(240),
  directory: z.string().min(1)
});

export function CreateProjectDialog({ open, onOpenChange, directories, onCreate, initialName = '' }) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState('');
  const [directory, setDirectory] = useState('');
  const [error, setError] = useState('');

  function submit(event) {
    event.preventDefault();
    const result = schema.safeParse({ name, description, directory });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Check your project details.');
      return;
    }
    onCreate(result.data);
    onOpenChange(false);
  }

  const handleBrowse = async () => {
    try {
      if (window.showDirectoryPicker) {
        const dirHandle = await window.showDirectoryPicker();
        setDirectory(dirHandle.name);
      } else {
        const path = prompt("Please enter the full directory path:");
        if (path) setDirectory(path);
      }
    } catch (err) {
      console.error('Directory picker error:', err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px] p-0 border border-slate-200 bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden"
        style={{
          borderRadius: '16px',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)',
          background: '#ffffff'
        }}
      >
        {/* Header with clean icon and title */}
        <div style={{ padding: '24px 28px 16px', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <FolderOpen size={19} strokeWidth={2.2} />
            </div>
            <div>
              <DialogTitle
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: '#0f172a',
                  letterSpacing: '-0.02em',
                  margin: 0
                }}
              >
                Create Project
              </DialogTitle>
              <DialogDescription
                style={{
                  fontSize: '12px',
                  color: '#64748b',
                  marginTop: '2px',
                  lineHeight: 1.4
                }}
              >
                Set up a fresh workspace for your Hyperflow automation.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={submit} style={{ padding: '20px 28px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Project Directory */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label
              htmlFor="project-directory"
              style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}
            >
              PROJECT DIRECTORY
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <FolderOpen size={15} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94a3b8' }} />
                <input
                  id="project-directory"
                  placeholder="e.g. C:/Users/Projects or /workspace"
                  value={directory}
                  onChange={e => setDirectory(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    paddingLeft: '36px',
                    paddingRight: '12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    outline: 'none',
                    transition: 'border-color 0.15s, background-color 0.15s'
                  }}
                  onFocus={e => {
                    e.currentTarget.style.borderColor = '#0284c7';
                    e.currentTarget.style.backgroundColor = '#ffffff';
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleBrowse}
                title="Browse folder"
                style={{
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = '#f1f5f9';
                  e.currentTarget.style.color = '#0f172a';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                  e.currentTarget.style.color = '#475569';
                }}
              >
                <FolderOpen size={14} />
                <span>Browse</span>
              </button>
            </div>
          </div>

          {/* Project Name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label
              htmlFor="project-name"
              style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}
            >
              PROJECT NAME <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id="project-name"
              placeholder="e.g. Customer Onboarding Workflow"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              maxLength={60}
              autoFocus
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                border: `1px solid ${error && !name ? '#ef4444' : '#cbd5e1'}`,
                background: '#ffffff',
                color: '#0f172a',
                fontSize: '12.5px',
                outline: 'none',
                transition: 'border-color 0.15s'
              }}
              onFocus={e => e.currentTarget.style.borderColor = '#0284c7'}
              onBlur={e => e.currentTarget.style.borderColor = error && !name ? '#ef4444' : '#cbd5e1'}
            />
          </div>

          {/* Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label
                htmlFor="project-description"
                style={{ fontSize: '11.5px', fontWeight: 600, color: '#334155', letterSpacing: '0.02em' }}
              >
                DESCRIPTION <span style={{ fontSize: '11px', fontWeight: 400, color: '#94a3b8' }}>Optional</span>
              </label>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>{description.length}/240</span>
            </div>
            <textarea
              id="project-description"
              placeholder="What will this workflow automate?"
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={240}
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0f172a',
                fontSize: '12.5px',
                outline: 'none',
                resize: 'none',
                fontFamily: 'inherit',
                transition: 'border-color 0.15s'
              }}
              onFocus={e => e.currentTarget.style.borderColor = '#0284c7'}
              onBlur={e => e.currentTarget.style.borderColor = '#cbd5e1'}
            />
          </div>

          {error && (
            <div
              style={{
                fontSize: '12px',
                color: '#dc2626',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                padding: '8px 12px',
                borderRadius: '8px'
              }}
            >
              {error}
            </div>
          )}

          {/* Footer Actions */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              style={{
                padding: '8px 16px',
                borderRadius: '20px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = '#f8fafc';
                e.currentTarget.style.color = '#0f172a';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.color = '#475569';
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 20px',
                borderRadius: '20px',
                border: 'none',
                background: '#0284c7',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#0369a1'}
              onMouseLeave={e => e.currentTarget.style.background = '#0284c7'}
            >
              <span>Create Project</span>
              <ArrowRight size={13} strokeWidth={2.5} />
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}