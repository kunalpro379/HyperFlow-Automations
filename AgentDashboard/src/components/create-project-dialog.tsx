import { useState, type FormEvent } from "react";
import { FolderOpen, Plus, ArrowRight } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";

export type NewProject = { name: string; description: string; directory: string };
const schema = z.object({ name: z.string().trim().min(1, 'Give your project a name.').max(60), description: z.string().trim().max(240), directory: z.string().min(1) });
export function CreateProjectDialog({ open, onOpenChange, directories, onCreate, initialName = '' }: { open: boolean; onOpenChange: (open: boolean) => void; directories: string[]; onCreate: (project: NewProject) => void; initialName?: string }) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState('');
  const [directory, setDirectory] = useState(directories[0] ?? 'Personal');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    const result = schema.safeParse({ name, description, directory });
    if (!result.success) { setError(result.error.issues[0]?.message ?? 'Check your project details.'); return; }
    onCreate(result.data); onOpenChange(false);
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="project-dialog">
    <div className="dialog-project-icon"><FolderOpen size={25} /><span><Plus size={12} /></span></div>
    <DialogHeader><DialogTitle className="dialog-title">Create a new project</DialogTitle><DialogDescription>A fresh space for your next automation.</DialogDescription></DialogHeader>
    <form onSubmit={submit} className="project-form">
      <div><label htmlFor="project-directory">Directory</label><Select value={directory} onValueChange={setDirectory}><SelectTrigger id="project-directory" className="form-control"><div className="flex items-center gap-2"><FolderOpen size={16} /><SelectValue /></div></SelectTrigger><SelectContent>{directories.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select></div>
      <div><label htmlFor="project-name">Project name <span className="text-primary">*</span></label><Input id="project-name" className="form-control" placeholder="e.g. Customer onboarding" value={name} onChange={e => { setName(e.target.value); setError(''); }} maxLength={60} autoFocus /></div>
      <div><label htmlFor="project-description">Description <span className="optional-label">Optional</span></label><Textarea id="project-description" className="form-description" placeholder="What will this project bring together?" value={description} onChange={e => setDescription(e.target.value)} maxLength={240} /><div className="character-count">{description.length}/240</div></div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="dialog-actions"><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="brand" type="submit">Create project <ArrowRight /></Button></div>
    </form>
  </DialogContent></Dialog>;
}