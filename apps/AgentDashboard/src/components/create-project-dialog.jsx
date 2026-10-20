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

  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="right" className="project-dialog-side flex flex-col h-full overflow-y-auto sm:max-w-[420px] p-8 border-l border-neutral-800 bg-[#0a0a0a] text-white rounded-none shadow-none">
    <div className="dialog-project-icon mb-2 w-11 h-11 rounded-none bg-white text-black border border-white flex items-center justify-center"><FolderOpen size={20} strokeWidth={2.2} /></div>
    <SheetHeader className="mb-2 text-left"><SheetTitle className="text-2xl font-bold tracking-tight text-white uppercase">Create project</SheetTitle><SheetDescription className="text-[13.5px] text-neutral-400 leading-relaxed">A fresh isolated space for your next Hyperflow automation.</SheetDescription></SheetHeader>
    <form onSubmit={submit} className="project-form flex-1 flex flex-col mt-4 gap-6">
      <div className="space-y-1.5">
        <label htmlFor="project-directory" className="block text-[13px] font-semibold text-white uppercase tracking-wider text-[11px]">Project directory</label>
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <Input id="project-directory" className="form-control rounded-none bg-black text-white border-neutral-800" style={{ paddingLeft: '36px', height: '42px', borderRadius: '0px' }} placeholder="e.g. /home/user/projects" value={directory} onChange={e => setDirectory(e.target.value)} />
            <FolderOpen size={16} className="absolute left-3 top-[13px] text-neutral-400" />
          </div>
          <Button variant="outline" type="button" className="browse-btn flex-shrink-0 flex items-center justify-center p-0 rounded-none border-neutral-800 bg-black text-white hover:bg-neutral-900" style={{height: '42px', width: '42px', borderRadius: '0px'}} onClick={handleBrowse} title="Select Folder">
            <FolderOpen size={17} />
          </Button>
        </div>
      </div>
      
      <div className="space-y-1.5">
        <label htmlFor="project-name" className="block text-[13px] font-semibold text-white uppercase tracking-wider text-[11px]">Project name <span className="text-white">*</span></label>
        <Input id="project-name" className="form-control rounded-none bg-black text-white border-neutral-800" style={{ height: '42px', borderRadius: '0px' }} placeholder="e.g. Customer onboarding" value={name} onChange={e => { setName(e.target.value); setError(''); }} maxLength={60} autoFocus />
      </div>
      
      <div className="space-y-1.5">
        <label htmlFor="project-description" className="block text-[13px] font-semibold text-white uppercase tracking-wider text-[11px]">Description <span className="optional-label font-normal ml-1 text-neutral-500">Optional</span></label>
        <Textarea id="project-description" className="form-description rounded-none bg-black text-white border-neutral-800 resize-none" style={{ borderRadius: '0px', minHeight: '96px', padding: '10px 14px' }} placeholder="What will this project bring together?" value={description} onChange={e => setDescription(e.target.value)} maxLength={240} />
        <div className="character-count text-[11px] text-neutral-500 text-right mt-1 font-medium">{description.length}/240</div>
      </div>
      
      {error && <p className="text-[13px] text-white bg-neutral-900 border border-neutral-700 p-3 rounded-none font-medium" role="alert">{error}</p>}
      
      <div className="dialog-actions mt-auto border-t border-neutral-800 pt-5 flex gap-3">
        <Button variant="outline" type="button" className="flex-1 rounded-none border-neutral-700 bg-black text-white hover:bg-neutral-900 transition-all duration-150" style={{height: '42px', borderRadius: '0px', fontWeight: 700}} onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" className="flex-1 rounded-none bg-white hover:bg-neutral-200 text-black border border-white transition-all duration-150" style={{height: '42px', borderRadius: '0px', fontWeight: 800}}>Create project <ArrowRight className="ml-1.5" size={15} strokeWidth={2.5} /></Button>
      </div>
    </form>
  </SheetContent></Sheet>;
}