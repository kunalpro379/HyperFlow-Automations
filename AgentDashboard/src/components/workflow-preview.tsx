import { Globe, Mail, MessageSquare, Database, Sparkles, GitBranch, FileText, Check, Clock3, Webhook, ShoppingBag, Sheet } from "lucide-react";

const nodes = [Globe, GitBranch, Database, Check, Mail, Sparkles, MessageSquare, Sheet, Clock3, Webhook, ShoppingBag, FileText];
export function WorkflowPreview({ variant = 0 }: { variant?: number }) {
  const sequence = [variant % nodes.length, (variant + 1) % nodes.length, (variant + 2) % nodes.length];
  return <div className={`workflow-preview preview-${variant % 6}`} aria-label="Workflow connection preview">
    <div className="workflow-path"><span className="flow-end" />{sequence.map((n, index) => {
      const Icon = nodes[n] ?? Globe;
      return <div className="flow-step" key={index}><div className={`flow-node node-${index}`}><Icon size={21} /></div><span className="flow-connector"><span /></span></div>;
    })}<span className="flow-end" /></div>
    <span className="preview-caption">{['Trigger', 'Transform', 'Deliver'][variant % 3]} → {['Sync', 'Enrich', 'Notify'][variant % 3]} → Done</span>
  </div>;
}