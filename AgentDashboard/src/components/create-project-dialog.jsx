import { useState } from "react";
import { FolderOpen, Plus, ArrowRight } from "lucide-react";
import { z } from "zod";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

const schema = z.object({ name: z.string().trim().min(1, 'Give your project a name.').max(60), description: z.string().trim().max(240), directory: z.string().min(1) });
export function CreateProjectDialog({ open, onOpenChange, directories, onCreate, initialName = '' }) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState('');
  const [directory, setDirectory] = useState('');
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const result = schema.safeParse({ name, description, directory });
    if (!result.success) { setError(result.error.issues[0]?.message ?? 'Check your project details.'); return; }
    onCreate(result.data); onOpenChange(false);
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

  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="right" className="project-dialog-side flex flex-col h-full overflow-y-auto sm:max-w-[420px] p-8 border-l border-border/40 shadow-2xl">
    <div className="dialog-project-icon mb-2 w-10 h-10 rounded-lg bg-black text-white flex items-center justify-center"><FolderOpen size={20} strokeWidth={2} /></div>
    <SheetHeader className="mb-2 text-left"><SheetTitle className="text-2xl font-bold tracking-tight">Create project</SheetTitle><SheetDescription className="text-[14px] text-muted-foreground leading-relaxed">A fresh space for your next automation.</SheetDescription></SheetHeader>
    <form onSubmit={submit} className="project-form flex-1 flex flex-col mt-4 gap-7">
      <div className="space-y-2">
        <label htmlFor="project-directory" className="block text-[13px] font-semibold text-foreground">Project directory</label>
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <Input id="project-directory" className="form-control focus-visible:ring-1 focus-visible:ring-black" style={{ paddingLeft: '36px', height: '44px', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }} placeholder="e.g. /home/user/projects" value={directory} onChange={e => setDirectory(e.target.value)} />
            <FolderOpen size={16} className="absolute left-3 top-[14px] text-muted-foreground" />
          </div>
          <Button variant="outline" type="button" className="browse-btn flex-shrink-0 flex items-center justify-center p-0 hover:bg-accent/50" style={{height: '44px', width: '44px', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)'}} onClick={handleBrowse} title="Select Folder">
            <FolderOpen size={18} />
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <label htmlFor="project-name" className="block text-[13px] font-semibold text-foreground">Project name <span className="text-red-500">*</span></label>
        <Input id="project-name" className="form-control focus-visible:ring-1 focus-visible:ring-black" style={{ height: '44px', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }} placeholder="e.g. Customer onboarding" value={name} onChange={e => { setName(e.target.value); setError(''); }} maxLength={60} autoFocus />
      </div>
      
      <div className="space-y-2">
        <label htmlFor="project-description" className="block text-[13px] font-semibold text-foreground">Description <span className="optional-label font-normal ml-1 text-muted-foreground">Optional</span></label>
        <Textarea id="project-description" className="form-description focus-visible:ring-1 focus-visible:ring-black resize-none" style={{ borderRadius: '8px', minHeight: '100px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }} placeholder="What will this project bring together?" value={description} onChange={e => setDescription(e.target.value)} maxLength={240} />
        <div className="character-count text-[11px] text-muted-foreground text-right mt-1.5 font-medium">{description.length}/240</div>
      </div>
      
      {error && <p className="text-[13px] text-destructive bg-destructive/10 p-3 rounded-md font-medium" role="alert">{error}</p>}
      
      <div className="dialog-actions mt-auto border-t border-border/50 pt-6 flex gap-3">
        <Button variant="outline" type="button" className="flex-1 hover:bg-black/5" style={{height: '44px', borderRadius: '8px', fontWeight: 600}} onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" className="flex-1 bg-black text-white hover:bg-black/90 shadow-md" style={{height: '44px', borderRadius: '8px', fontWeight: 600}}>Create project <ArrowRight className="ml-2" size={16} strokeWidth={2.5} /></Button>
      </div>
    </form>
  </SheetContent></Sheet>;
}