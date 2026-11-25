import { useState } from "react";
import {
  Bot, Check, Database, Plug, Sparkles, FolderKanban, Zap, Terminal, Cpu, Play, Timer, Settings,
  Boxes, Workflow, Search, FileText, Puzzle, Rocket, MousePointer2, Circle,
  Undo2, Redo2, Maximize2, Plus, Minus, ChevronDown, ChevronRight, X, Trash2, FilePlus, FolderPlus,
  Globe, Code2, Folder, Webhook, PanelLeftClose,
} from "lucide-react";

type NavId = "actions" | "files" | "templates" | "plugins" | "integrations" | "code" | "settings" | "mcp" | "chatgpt";
type NodeId = "trigger" | "db_query" | "ai_agent" | "mcp_server" | "update_db" | "python_worker" | "notify";

const NODE_W = 217;
const NODES: Record<NodeId, { x: number; y: number; h: number }> = {
  trigger: { x: 10, y: 260, h: 70 },
  db_query: { x: 310, y: 110, h: 70 },
  python_worker: { x: 310, y: 240, h: 70 },
  mcp_server: { x: 310, y: 370, h: 117 },
  ai_agent: { x: 600, y: 220, h: 70 },
  update_db: { x: 890, y: 120, h: 70 },
  notify: { x: 890, y: 310, h: 70 },
};

// Orthogonal connector with rounded corners
function elbow(x1: number, y1: number, x2: number, y2: number, midX: number, r = 14) {
  if (y1 === y2) return `M ${x1} ${y1} H ${x2}`;
  const dir = y2 > y1 ? 1 : -1;
  return `M ${x1} ${y1} H ${midX - r} Q ${midX} ${y1} ${midX} ${y1 + dir * r} V ${y2 - dir * r} Q ${midX} ${y2} ${midX + r} ${y2} H ${x2}`;
}

const edges: { id: string; d: string; step: number }[] = [
  { id: "t-q", d: elbow(227, 295, 310, 145, 268), step: 2 },
  { id: "t-p", d: elbow(227, 295, 310, 275, 268), step: 2 },
  { id: "t-m", d: elbow(227, 295, 310, 428, 268), step: 2 },
  { id: "q-a", d: elbow(527, 145, 600, 255, 563), step: 3 },
  { id: "p-a", d: elbow(527, 275, 600, 255, 563), step: 3 },
  { id: "m-a", d: elbow(527, 428, 600, 255, 563), step: 3 },
  { id: "a-u", d: elbow(817, 255, 890, 155, 853), step: 4 },
  { id: "a-n", d: elbow(817, 255, 890, 345, 853), step: 4 },
];

const mcpServers = [
  { name: "Browser MCP", pkg: "npx -y @browsermcp/mcp@latest", icon: Globe, color: "text-sky-500" },
  { name: "Brave Search MCP", pkg: "npx -y @modelcontextprotocol/server-brave-search", icon: Search, color: "text-orange-500" },
  { name: "Browser Buddy (Chrome)", pkg: "npx -y browser-buddy-mcp", icon: Terminal, color: "text-sky-500" },
  { name: "Browserbase & Stagehand", pkg: "npx -y @browserbasehq/mcp-server-browserbase", icon: Zap, color: "text-rose-500" },
  { name: "Chrome DevTools MCP", pkg: "npx -y chrome-devtools-mcp", icon: Code2, color: "text-sky-500" },
  { name: "Hyperresearch Server", pkg: "npx -y hyperresearch-mcp", icon: Sparkles, color: "text-violet-500" },
];

const integrationList = [
  { n: "Autopilot", c: "AI" }, { n: "Aws", c: "Cloud" }, { n: "Bitbucket", c: "Developer Tools" }, { n: "Bitly", c: "Analytics" },
  { n: "Box", c: "Data & Storage" }, { n: "Bubble", c: "Development" }, { n: "Calendly", c: "Communication" }, { n: "Cisco", c: "Cybersecurity" },
  { n: "Clearbit", c: "Analytics" }, { n: "Cloudflare", c: "Cybersecurity" }, { n: "Cockpit", c: "Development" }, { n: "Coda", c: "Data & Storage" },
];
const integrationCats = ["All categories", "AI", "Analytics", "Communication", "Cybersecurity", "Data & Storage", "Developer Tools", "Development", "Finance & Accounting", "HITL"];

const triggers = [
  { t: "On Webhook", d: "Webhook received", icon: Webhook },
  { t: "On Schedule", d: "Time scheduled", icon: Timer },
  { t: "On App Event", d: "App event", icon: Play },
];
const agentic = [
  { t: "Autonomous Agent", d: "Agent with MCP tools" },
  { t: "LLM Chain", d: "AI chains" },
  { t: "Deep Agent", d: "LangChain Deep Agent" },
  { t: "Managed Deep Agent", d: "Managed Deep Agent" },
  { t: "Structured Output", d: "Structured data" },
  { t: "Document Loader", d: "Load docs" },
  { t: "Text Splitter", d: "Split text" },
  { t: "Embeddings", d: "Text embeddings" },
  { t: "Vector Retriever", d: "Vector search" },
  { t: "Chat Memory", d: "Memory mgmt" },
];
const templates = [
  { n: ".01", name: "ChatGPT Automation", nodes: "9 nodes", bg: "bg-rose-400/20" },
  { n: ".02", name: "Playwright MCP Agent", nodes: "3 nodes", bg: "bg-emerald-400/20" },
  { n: ".03", name: "Excel MCP Automation", nodes: "5 nodes", bg: "bg-rose-400/20" },
];

const railItems: { id: NavId; label: string; icon: any }[] = [
  { id: "actions", label: "Actions", icon: Zap },
  { id: "files", label: "Files", icon: FileText },
  { id: "templates", label: "Templates", icon: FolderKanban },
  { id: "plugins", label: "Plugins", icon: Puzzle },
  { id: "integrations", label: "Integrati...", icon: Boxes },
  { id: "code", label: "Code", icon: Code2 },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "mcp", label: "MCP", icon: Plug },
  { id: "chatgpt", label: "ChatGPT", icon: Bot },
];

function Toggle({ on, onClick, accent }: { on: boolean; onClick: () => void; accent: string }) {
  return (
    <button
      onClick={onClick}
      className={`relative h-4 w-7 border transition-colors ${on ? `${accent} border-transparent` : "bg-muted-foreground/30 border-transparent"}`}
    >
      <span className={`absolute top-0.5 h-3 w-3 bg-white transition-all ${on ? "left-[13px]" : "left-0.5"}`} />
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <span className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function Box({ children, mono }: { children: React.ReactNode; mono?: boolean }) {
  return (
    <div className={`break-words border bg-background px-2 py-1.5 text-[10px] leading-relaxed ${mono ? "font-mono" : ""}`}>{children}</div>
  );
}

export function InteractiveDashboardPreview() {
  const [nav, setNav] = useState<NavId>("actions");
  const [selected, setSelected] = useState<NodeId | null>("update_db");
  const [isRunning, setIsRunning] = useState(false);
  const [step, setStep] = useState<number | null>(null);
  const [mcpSupport, setMcpSupport] = useState(true);
  const [aiRecovery, setAiRecovery] = useState(false);
  const [mcpSearch, setMcpSearch] = useState("");
  const [actionSearch, setActionSearch] = useState("");
  const [intSearch, setIntSearch] = useState("");
  const [intCat, setIntCat] = useState("All categories");
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState<"canvas" | "line">("canvas");
  const [aiMessage, setAiMessage] = useState("");
  const [aiEvents, setAiEvents] = useState<Array<{ type: string; data: Record<string, unknown> }>>([]);
  const [aiRunning, setAiRunning] = useState(false);
  const [hitlPending, setHitlPending] = useState<Array<Record<string, unknown>>>([]);

  const refreshHitl = async () => {
    try {
      const response = await fetch("/api/harness/hitl/pending");
      if (!response.ok) return;
      const payload = await response.json();
      setHitlPending(payload.pending || []);
    } catch {
      setHitlPending([]);
    }
  };

  const sendHarnessMessage = async () => {
    const message = aiMessage.trim();
    if (!message || aiRunning) return;
    setAiRunning(true);
    setAiEvents((events) => [...events, { type: "message", data: { role: "user", content: message } }]);
    setAiMessage("");
    try {
      const response = await fetch("/api/harness/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const payload = await response.json();
      setAiEvents((events) => [
        ...events,
        ...(payload.events || []).map((event: { type: string; data: Record<string, unknown> }) => event),
      ]);
    } catch (error) {
      setAiEvents((events) => [
        ...events,
        { type: "error", data: { message: error instanceof Error ? error.message : "Harness connection failed" } },
      ]);
    } finally {
      setAiRunning(false);
      await refreshHitl();
    }
  };

  const resolveHitl = async (actionId: string, decision: boolean) => {
    await fetch("/api/harness/approval", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionId, decision }),
    });
    await refreshHitl();
  };

  const run = () => {
    if (isRunning) return;
    setIsRunning(true);
    setStep(1);
    setTimeout(() => setStep(2), 1100);
    setTimeout(() => setStep(3), 2200);
    setTimeout(() => setStep(4), 3300);
    setTimeout(() => { setIsRunning(false); setStep(null); }, 4500);
  };

  const showCanvas = nav !== "integrations" && nav !== "code";
  const showDrawer = drawerOpen && ["actions", "files", "templates", "plugins", "mcp", "settings", "chatgpt"].includes(nav);

  const nodeCard = (id: NodeId, kind: string, title: string, Icon: any, tone: "green" | "red", activeSteps: number[], extra?: React.ReactNode) => {
    const p = NODES[id];
    const sel = selected === id;
    const active = step !== null && activeSteps.includes(step);
    return (
      <div
        key={id}
        onClick={() => setSelected(id)}
        style={{ left: p.x, top: p.y, width: NODE_W, minHeight: p.h }}
        className={`absolute cursor-pointer border bg-card p-3 shadow-sm transition-all ${
          sel ? "border-sky-400 ring-2 ring-sky-400" : "border-border hover:border-foreground/60"
        } ${active ? "animate-node-active" : ""} ${id === "mcp_server" ? "border-emerald-500/40" : ""}`}
      >
        <span className="absolute -left-[3px] top-1/2 h-2 w-1.5 -translate-y-1/2 border bg-background" />
        <span className="absolute -right-[3px] top-1/2 h-2 w-1.5 -translate-y-1/2 border bg-background" />
        <div className="flex items-start gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center ${tone === "green" ? "bg-emerald-400/20 text-emerald-500" : "bg-sky-400/20 text-sky-500"}`}>
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <span className="block font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{kind}</span>
            <span className="block text-[13px] font-semibold leading-tight text-foreground">{title}</span>
          </div>
        </div>
        {extra}
      </div>
    );
  };

  const inspector = {
    update_db: {
      tag: "CODE", title: "Update DB Status",
      desc: "Mark audited invoices as Processed and Verified in Kunal_DB.dbo.Invoices",
    },
    trigger: { tag: "TRIGGER", title: "Trigger Event", desc: "Inbound webhook payload listener with instant dispatch." },
    db_query: { tag: "CODE", title: "Query Invoices (SSMS)", desc: "Fetches unprocessed records from Microsoft SQL Server." },
    python_worker: { tag: "PYTHON", title: "Data Normalizer", desc: "Local isolated Python sub-process executing dataframe cleanups." },
    ai_agent: { tag: "AI AGENT", title: "Excel Audit AI Agent", desc: "Autonomous agent with native MCP tools and Python runtime." },
    mcp_server: { tag: "MCP", title: "Excel MCP Server", desc: "Model Context Protocol daemon exposing spreadsheet tools." },
    notify: { tag: "WEBHOOK", title: "Dispatch Slack & Email", desc: "Instant alert dispatched with generated Excel audit reports." },
  } as const;

  return (
    <div className="mx-auto mt-2 w-full max-w-[1600px] border border-border bg-card/90 font-sans shadow-2xl glass">
      {/* Mobile Swipe Hint */}
      <div className="flex md:hidden items-center justify-between px-4 py-2 border-b bg-card/60 text-[10px] font-mono text-muted-foreground">
        <span className="flex items-center gap-1">
          <Workflow className="h-3 w-3 text-sky-400" /> Interactive Studio
        </span>
        <span className="text-sky-400 font-semibold">← Swipe / Slide horizontally →</span>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <div className="min-w-[1040px] lg:min-w-full">
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-background px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <img src="/HyperflowLogo.png" alt="Logo" className="h-3.5 w-3.5 object-contain" />
                hyperflow.
              </span>
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
              <span className="flex items-center gap-1 text-foreground">Kunal Deepak Patil’s workspace <ChevronDown className="h-3 w-3 text-muted-foreground" /></span>
            </div>

            <div className="flex items-center gap-2 font-mono">
              <button className="hidden items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium sm:flex hover:bg-accent transition-colors"><Rocket className="h-3 w-3 text-sky-400" /> Deploy</button>
              <button className="hidden items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium lg:flex hover:bg-accent transition-colors"><MousePointer2 className="h-3 w-3" /> Pick Element</button>
              <button className="hidden items-center gap-1.5 border px-3 py-1.5 text-[11px] font-medium lg:flex hover:bg-accent transition-colors"><Circle className="h-3 w-3 text-rose-500" /> Record</button>
              <button
                onClick={run}
                disabled={isRunning}
                className={`flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-semibold transition-all ${isRunning ? "animate-pulse bg-sky-400 text-black" : "bg-foreground text-background hover:bg-sky-400 hover:text-black"}`}
              >
                <Play className={`h-3 w-3 fill-current ${isRunning ? "animate-spin" : ""}`} /> {isRunning ? "Executing..." : "Run workflow"}
              </button>
              <span className="flex items-center gap-2 border border-sky-400/40 bg-sky-400/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-400">
                <span className="flex h-4 w-4 items-center justify-center bg-sky-400 text-[9px] text-black font-bold">K</span> 7D TRIAL
              </span>
            </div>
          </div>

          {/* Body */}
          <div className="flex h-[660px]">
            {/* Icon rail */}
            <div className="hidden w-16 shrink-0 flex-col items-center justify-between border-r bg-card/70 py-2 lg:flex select-none">
              <div className="flex w-full flex-col items-center gap-1">
                {railItems.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => { setNav(id); setDrawerOpen(true); }}
                    className={`flex w-14 flex-col items-center gap-1 px-1 py-2 text-[9px] font-mono transition-colors ${nav === id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="max-w-full truncate">{label}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => { setNav("chatgpt"); setDrawerOpen(true); void refreshHitl(); }}
                className={`flex w-14 flex-col items-center gap-1 px-1 py-2 text-[9px] font-mono transition-colors ${
                  nav === "chatgpt" ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Sparkles className="h-4 w-4 text-sky-400" /> AI Agent
              </button>
            </div>

            {/* Drawer */}
            {showDrawer && (
              <div className="hidden w-[250px] shrink-0 flex-col overflow-y-auto border-r bg-card/50 text-xs md:flex font-mono">
                <div className="flex items-center justify-between border-b px-3 py-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider">{nav === "mcp" ? "MCP" : nav}</span>
                  <button onClick={() => setDrawerOpen(false)} className="text-muted-foreground hover:text-foreground"><PanelLeftClose className="h-3.5 w-3.5" /></button>
                </div>

                {nav === "actions" && (
                  <div className="space-y-3 p-3 font-sans">
                    <div className="flex items-center gap-2 border bg-background px-2.5 py-2 font-mono">
                      <Search className="h-3 w-3 text-sky-400" />
                      <input value={actionSearch} onChange={(e) => setActionSearch(e.target.value)} placeholder="Search actions..." className="w-full bg-transparent text-[11px] outline-none" />
                    </div>
                    <div className="flex items-center gap-1.5 bg-sky-400/10 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-400 font-mono"><Webhook className="h-3 w-3" /> Triggers</div>
                    <div className="space-y-1.5">
                      {triggers.filter((t) => t.t.toLowerCase().includes(actionSearch.toLowerCase())).map((t) => (
                        <div key={t.t} className="flex cursor-pointer items-center gap-2.5 border bg-background p-2 hover:border-foreground/50 transition-colors">
                          <div className="flex h-7 w-7 items-center justify-center bg-sky-400/15 text-sky-400"><t.icon className="h-3.5 w-3.5" /></div>
                          <div className="flex-1"><div className="text-[11px] font-semibold">{t.t}</div><div className="text-[10px] text-muted-foreground">{t.d}</div></div>
                          <Plus className="h-3 w-3 text-muted-foreground" />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 bg-violet-400/10 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-400 font-mono"><Sparkles className="h-3 w-3" /> Agentic AI</div>
                    <div className="space-y-1.5">
                      {agentic.filter((t) => t.t.toLowerCase().includes(actionSearch.toLowerCase())).map((t) => (
                        <div key={t.t} className="flex cursor-pointer items-center gap-2.5 border bg-background p-2 hover:border-foreground/50 transition-colors">
                          <div className="flex h-7 w-7 items-center justify-center bg-violet-400/15 text-violet-400"><Sparkles className="h-3.5 w-3.5" /></div>
                          <div className="flex-1"><div className="text-[11px] font-semibold">{t.t}</div><div className="text-[10px] text-muted-foreground">{t.d}</div></div>
                          <Plus className="h-3 w-3 text-muted-foreground" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {nav === "templates" && (
                  <div className="space-y-3 p-3 font-sans">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground font-mono">Starter Workflows</div>
                    {templates.map((t) => (
                      <div key={t.n} className="cursor-pointer border bg-background hover:border-foreground/50 transition-colors">
                        <div className={`relative flex h-24 items-center justify-center gap-2 ${t.bg} [background-image:radial-gradient(#888_1px,transparent_1px)] [background-size:10px_10px]`}>
                          <span className="absolute left-2 top-1 font-mono text-[9px] text-muted-foreground">{t.n}</span>
                          {[Bot, Zap, Globe].map((I, i) => (
                            <span key={i} className="flex h-8 w-8 items-center justify-center border bg-background"><I className="h-3.5 w-3.5" /></span>
                          ))}
                          <span className="absolute bottom-1 left-2 font-mono text-[8px] uppercase text-muted-foreground">AI & Automation</span>
                        </div>
                        <div className="p-2.5">
                          <div className="text-[11px] font-semibold">{t.name}</div>
                          <div className="mt-1 text-[10px] text-muted-foreground">{t.nodes} · Starter workflow</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {nav === "mcp" && (
                  <div className="space-y-3 p-3 font-sans">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground font-mono">Model Context Protocol</div>
                    <div className="flex items-center gap-2 border bg-background px-2.5 py-2 font-mono">
                      <Search className="h-3 w-3 text-muted-foreground" />
                      <input value={mcpSearch} onChange={(e) => setMcpSearch(e.target.value)} placeholder="Search MCP servers..." className="w-full bg-transparent text-[11px] outline-none" />
                    </div>
                    {mcpServers.filter((m) => m.name.toLowerCase().includes(mcpSearch.toLowerCase())).map((m) => (
                      <div key={m.name} className="space-y-2 border bg-background p-3">
                        <div className="flex items-center gap-2">
                          <m.icon className={`h-3.5 w-3.5 ${m.color}`} />
                          <span className="flex-1 truncate text-[11px] font-semibold">{m.name}</span>
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span className="relative h-3.5 w-7 border border-emerald-500 bg-emerald-500/20"><span className="absolute right-0.5 top-0.5 h-2 w-2 bg-emerald-500" /></span>
                        </div>
                        <code className="block truncate font-mono text-[9px] text-muted-foreground">{m.pkg}</code>
                        <div className="flex gap-2 font-mono">
                          <span className="flex flex-1 items-center justify-center gap-1 border border-emerald-500/40 bg-emerald-500/10 py-1 text-[10px] font-semibold text-emerald-600">● Connected</span>
                          <span className="flex flex-1 items-center justify-center gap-1 border border-sky-400/40 bg-sky-400/10 py-1 text-[10px] font-semibold text-sky-500">+ Add Node</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {nav === "files" && (
                  <div className="p-3 text-[11px] text-muted-foreground font-mono">
                    <div className="mb-2 flex gap-2"><FilePlus className="h-3.5 w-3.5 text-foreground" /><FolderPlus className="h-3.5 w-3.5 text-foreground" /></div>
                    <div className="flex items-center gap-2 px-1 py-1.5"><Folder className="h-3.5 w-3.5 text-sky-400" /> utils</div>
                    <div className="flex items-center gap-2 bg-accent px-1 py-1.5 text-foreground"><FileText className="h-3.5 w-3.5 text-sky-400" /> main.py</div>
                  </div>
                )}

                {nav === "plugins" && (
                  <div className="p-4 text-[11px] text-muted-foreground font-mono leading-relaxed">
                    Extend Hyperflow with community plugins & custom runtime agents.
                  </div>
                )}
                {nav === "settings" && (
                  <div className="p-4 text-[11px] text-muted-foreground font-mono leading-relaxed">
                    Workspace, OAuth2 tokens, Keycloak credentials and high-throughput runner settings.
                  </div>
                )}
                {nav === "chatgpt" && (
                  <div className="flex min-h-0 flex-1 flex-col p-3 font-sans">
                    <div className="mb-2 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-bold">Hyperflow AI Harness</div>
                        <div className="text-[9px] text-emerald-500">ConnectorService connected</div>
                      </div>
                      <Sparkles className="h-4 w-4 text-sky-400" />
                    </div>
                    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
                      {aiEvents.map((event, index) => (
                        <div key={index} className="border bg-background p-2 text-[10px] leading-relaxed">
                          <div className="mb-1 font-mono text-[9px] font-bold uppercase text-muted-foreground">{event.type}</div>
                          {typeof event.data.content === "string"
                            ? event.data.content
                            : typeof event.data.summary === "string"
                              ? event.data.summary
                              : typeof event.data.message === "string"
                                ? event.data.message
                                : typeof event.data.text === "string"
                                  ? event.data.text
                                  : JSON.stringify(event.data)}
                        </div>
                      ))}
                      {hitlPending.map((action, index) => (
                        <div key={String(action.id || index)} className="border border-amber-400/60 bg-amber-400/5 p-2">
                          <div className="text-[10px] font-bold">HITL approval</div>
                          <div className="mt-1 text-[9px] text-muted-foreground">{String(action.title || "Approve tool action")}</div>
                          <div className="mt-2 flex gap-2">
                            <button onClick={() => resolveHitl(String(action.id), true)} className="flex-1 bg-emerald-500 py-1 text-[9px] font-bold text-white">Approve</button>
                            <button onClick={() => resolveHitl(String(action.id), false)} className="flex-1 border py-1 text-[9px] font-bold">Reject</button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={aiMessage}
                        onChange={(event) => setAiMessage(event.target.value)}
                        onKeyDown={(event) => { if (event.key === "Enter") void sendHarnessMessage(); }}
                        placeholder="Ask the harness..."
                        className="min-w-0 flex-1 border bg-background px-2 py-2 text-[10px] outline-none"
                      />
                      <button onClick={sendHarnessMessage} disabled={aiRunning} className="border px-2 text-sky-400">
                        <Send className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Main area */}
            <div className="relative min-w-0 flex-1 overflow-hidden bg-background">
              {nav === "integrations" && (
                <div className="flex h-full flex-col overflow-y-auto p-6 font-sans">
                  <h3 className="text-3xl font-semibold tracking-tight">Connect anything to everything</h3>
                  <div className="mt-5 flex max-w-xl items-center gap-2 border bg-card px-4 py-3">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <input value={intSearch} onChange={(e) => setIntSearch(e.target.value)} placeholder="Search for workflows, nodes, tasks..." className="w-full bg-transparent text-sm outline-none" />
                  </div>
                  <div className="mt-6 flex gap-6">
                    <div className="hidden w-44 shrink-0 sm:block">
                      <div className="mb-3 text-sm font-semibold">Categories</div>
                      {integrationCats.map((c) => (
                        <label key={c} onClick={() => setIntCat(c)} className="flex cursor-pointer items-center gap-2 py-1.5 text-xs text-muted-foreground hover:text-foreground">
                          <span className={`flex h-3.5 w-3.5 items-center justify-center border ${intCat === c ? "border-sky-400 bg-sky-400" : ""}`}>{intCat === c && <span className="h-1.5 w-1.5 bg-black" />}</span>
                          {c}
                        </label>
                      ))}
                    </div>
                    <div className="flex-1">
                      <div className="mb-3 flex items-center justify-between text-sm font-semibold">192 Integrations <span className="border px-2 py-1 text-[11px] font-normal">Sort: Popularity</span></div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {integrationList
                          .filter((i) => i.n.toLowerCase().includes(intSearch.toLowerCase()) && (intCat === "All categories" || i.c === intCat))
                          .map((i) => (
                            <div key={i.n} className="border bg-card p-5 text-center hover:border-foreground/50 transition-colors">
                              <div className="mx-auto flex h-10 w-10 items-center justify-center bg-accent text-sm font-bold">{i.n[0]}</div>
                              <div className="mt-3 text-sm font-semibold">{i.n}</div>
                              <p className="mt-1 text-[11px] leading-snug text-muted-foreground">Connect your {i.n} account to automate tasks and streamline your workflows.</p>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {nav === "code" && (
                <div className="flex h-full flex-col font-mono">
                  <div className="flex items-center gap-3 border-b px-3 py-2 text-[11px]">
                    <button onClick={() => setNav("actions")} className="text-muted-foreground hover:text-foreground">← Flow Canvas</button>
                    <span className="flex items-center gap-1.5 border-b-2 border-foreground px-2 py-1 font-mono"><FileText className="h-3 w-3 text-sky-400" /> main.py</span>
                    <span className="ml-auto font-mono text-[10px] text-muted-foreground">AUTO-SAVED</span>
                  </div>
                  <div className="flex flex-1 overflow-hidden">
                    <div className="hidden w-40 shrink-0 border-r p-2 text-[11px] sm:block">
                      <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-muted-foreground">FILES <span className="flex gap-1.5"><FilePlus className="h-3 w-3" /><FolderPlus className="h-3 w-3" /></span></div>
                      <div className="flex items-center gap-2 px-1 py-1.5"><Folder className="h-3.5 w-3.5 text-sky-400" /> utils <Trash2 className="ml-auto h-3 w-3 text-muted-foreground" /></div>
                      <div className="flex items-center gap-2 bg-accent px-1 py-1.5 text-foreground"><FileText className="h-3.5 w-3.5 text-sky-400" /> main.py <Trash2 className="ml-auto h-3 w-3 text-muted-foreground" /></div>
                    </div>
                    <pre className="flex-1 overflow-auto p-3 font-mono text-[12px] leading-6">
                      <span className="text-muted-foreground">1  </span><span className="text-emerald-600"># Python Script</span>{"\n"}
                      <span className="text-muted-foreground">2  </span><span className="text-sky-500">print</span>(<span className="text-rose-500">"Hello World"</span>){"\n"}
                      <span className="text-muted-foreground">3  </span>{"\n"}
                      <span className="text-muted-foreground">4  </span><span className="text-emerald-600"># Stdout is captured as the output variable</span>
                    </pre>
                  </div>
                  <div className="h-32 border-t bg-card/60 p-3 font-mono text-[11px]">
                    <div className="mb-2 flex items-center gap-2 text-[10px] text-muted-foreground">&gt;_ TERMINAL <span className="bg-emerald-600 px-1.5 py-0.5 font-bold text-white">PREVIEW</span></div>
                    <span className="text-emerald-600">Connecting to actual terminal...</span>
                  </div>
                </div>
              )}

              {showCanvas && view === "line" && (
                <div className="h-full overflow-y-auto p-6 font-mono text-xs">
                  <h4 className="mb-4 text-lg font-bold font-sans">Black Book</h4>
                  {[
                    ["01", "TRIGGER", "Trigger Event"],
                    ["02", "CODE", "Query Invoices (SSMS)"],
                    ["03", "MCP", "Excel MCP Server"],
                    ["04", "AI AGENT", "Excel Audit AI Agent"],
                    ["05", "CODE", "Update DB Status"],
                  ].map(([n, k, t]) => (
                    <div key={n} className="flex items-center gap-4 border-b py-3">
                      <span className="text-muted-foreground">{n}</span>
                      <span className="w-20 text-[10px] text-muted-foreground">{k}</span>
                      <span className="font-semibold text-foreground">{t}</span>
                    </div>
                  ))}
                </div>
              )}

              {showCanvas && view === "canvas" && (
                <div className="relative h-full overflow-auto">
                  <div className="absolute inset-0 bg-[radial-gradient(#888_1px,transparent_1px)] opacity-20 [background-size:20px_20px] pointer-events-none" />

                  {/* Title + toolbar */}
                  <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 p-4">
                    <div>
                      <div className="text-lg font-bold">Black Book <span className="text-muted-foreground">···</span></div>
                      <div className="text-[11px] text-muted-foreground font-mono">Personal workspace / workflow</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <div className="flex items-center gap-2 border bg-background px-2.5 py-1.5">
                        <Toggle on={mcpSupport} onClick={() => setMcpSupport(!mcpSupport)} accent="bg-sky-400" />
                        <span className="font-semibold text-sky-400">MCP support</span>
                        <span className="border border-sky-400/40 bg-sky-400/10 px-1.5 text-sky-400">+ Prompt</span>
                      </div>
                      <div className="flex items-center gap-2 border border-foreground/20 bg-background px-2.5 py-1.5">
                        <Toggle on={aiRecovery} onClick={() => setAiRecovery(!aiRecovery)} accent="bg-sky-400" />
                        <Cpu className="h-3 w-3 text-sky-400" />
                        <span className="font-semibold text-foreground">AI Recovery</span>
                        <span className="border bg-accent px-1.5 text-muted-foreground">LLM</span>
                      </div>
                      <button className="flex items-center gap-1.5 border bg-background px-2.5 py-1.5 text-muted-foreground hover:text-foreground"><Search className="h-3 w-3" /> Find / Replace</button>
                      <button className="border bg-background p-1.5 text-muted-foreground hover:text-foreground"><Undo2 className="h-3 w-3" /></button>
                      <button className="border bg-background p-1.5 text-muted-foreground hover:text-foreground"><Redo2 className="h-3 w-3" /></button>
                      <button className="border bg-background p-1.5 text-muted-foreground hover:text-foreground"><Maximize2 className="h-3 w-3" /></button>
                    </div>
                  </div>

                  {/* Stage */}
                  <div className="relative z-10 flex justify-center py-2">
                    <div style={{ width: 1140 * zoom, height: 520 * zoom }}>
                      <div className="relative origin-top-left" style={{ width: 1140, height: 520, transform: `scale(${zoom})` }} onClick={() => setSelected(null)}>
                        <svg className="pointer-events-none absolute inset-0 h-full w-full" width={1140} height={520}>
                          <defs>
                            <marker id="hf-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><polygon points="0 0, 8 4, 0 8" className="fill-foreground" /></marker>
                            <marker id="hf-arrow-active" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><polygon points="0 0, 8 4, 0 8" fill="#38bdf8" /></marker>
                          </defs>
                          {edges.map((e) => {
                            const on = step !== null && step >= e.step;
                            return (
                              <path
                                key={e.id}
                                d={e.d}
                                fill="none"
                                strokeWidth={on ? 2 : 1.8}
                                stroke={on ? "#38bdf8" : "currentColor"}
                                strokeDasharray={on ? "5 5" : undefined}
                                className={on ? "animate-dash-flow" : "text-border"}
                                markerEnd={on ? "url(#hf-arrow-active)" : "url(#hf-arrow)"}
                              />
                            );
                          })}
                        </svg>

                        <div onClick={(e) => e.stopPropagation()}>
                          {nodeCard("trigger", "TRIGGER", "Trigger Event", Webhook, "red", [1])}
                          {nodeCard("db_query", "CODE", "Query Invoices (SSMS)", Database, "green", [2])}
                          {nodeCard("python_worker", "PYTHON", "Data Normalizer", Terminal, "green", [2])}
                          {nodeCard(
                            "mcp_server", "MODEL CONTEXT PROTOCOL", "Excel MCP Server", FileText, "green", [2],
                            <div className="mt-2 space-y-1.5">
                              <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 px-2 py-1 font-mono text-[10px] font-bold text-emerald-600">■ Excel MCP</span>
                              <div className="font-mono text-[9px] text-muted-foreground">⚡ LLM Tool Provider (All Tools)</div>
                            </div>,
                          )}
                          {nodeCard("ai_agent", "AI AGENT", "Excel Audit AI Agent", Sparkles, "red", [3])}
                          {nodeCard("update_db", "CODE", "Update DB Status", Database, "green", [4])}
                          {nodeCard("notify", "WEBHOOK", "Dispatch Alerts", Zap, "red", [4])}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Zoom controls */}
                  <div className="absolute bottom-4 left-4 z-20 flex flex-col border bg-background font-mono">
                    <button onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))} className="p-2 hover:bg-accent"><Plus className="h-4 w-4" /></button>
                    <button onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))} className="border-t p-2 hover:bg-accent"><Minus className="h-4 w-4" /></button>
                    <button onClick={() => setZoom(1)} className="border-t p-2 hover:bg-accent"><Maximize2 className="h-4 w-4" /></button>
                  </div>

                  {/* Footer stats */}
                  <div className="absolute bottom-3 right-4 z-20 flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
                    <span>7 nodes</span><span>·</span><span>8 connections</span>
                    <span className="border bg-background px-2 py-1">Workflow Canvas</span>
                  </div>
                </div>
              )}
            </div>

            {/* Inspector: only when a node is selected, narrower */}
            {showCanvas && view === "canvas" && selected && (
              <div className="hidden w-[230px] shrink-0 overflow-y-auto border-l bg-card/50 text-xs lg:block font-mono">
                <div className="flex items-center justify-between border-b px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="bg-sky-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-400">{inspector[selected].tag}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">NODE 0{["trigger", "db_query", "python_worker", "mcp_server", "ai_agent", "update_db", "notify"].indexOf(selected) + 1}</span>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
                </div>

                <div className="space-y-3 p-3">
                  <h4 className="text-sm font-bold font-sans">{inspector[selected].title}</h4>
                  <p className="text-[11px] leading-relaxed text-muted-foreground font-sans">{inspector[selected].desc}</p>
                  <div className="flex gap-4 border-b text-[11px]">
                    <span className="border-b-2 border-foreground pb-1.5 font-semibold">Parameters</span>
                    <span className="pb-1.5 text-muted-foreground">Output</span>
                  </div>

                  {selected === "update_db" && (
                    <>
                      <Field label="Output variable name"><Box>db_update_result</Box></Field>
                      <Field label="Connection string (ODBC / SQLAlchemy URL)"><Box mono>DRIVER={"\\{ODBC Driver 17 for SQL Server\\}"};SERVER=Kunal_DB;</Box></Field>
                      <div className="flex gap-1.5 text-[10px]">
                        {["SSMS Kunal_DB", "SQLite", "PostgreSQL"].map((x) => <span key={x} className="border bg-background px-1.5 py-0.5">{x}</span>)}
                      </div>
                      <Field label="Operation"><Box>Execute Custom Query</Box></Field>
                      <Field label="SQL Query">
                        <Box mono>UPDATE Kunal_DB.dbo.Invoices SET Processing_Status = 'Processed', Bot_Status = 'Audited_In_Excel', Remarks = 'Excel audit sheet generated with formulas' WHERE Invoice_ID = {"\\{context.invoice_id\\}"}</Box>
                      </Field>
                    </>
                  )}
                  {selected === "trigger" && (
                    <>
                      <Field label="Endpoint"><Box mono>POST /v1/workflows/kunal-audit/trigger</Box></Field>
                      <Field label="Auth protocol"><Box mono>Keycloak Bearer Token / Webhook HMAC</Box></Field>
                    </>
                  )}
                  {selected === "db_query" && (
                    <Field label="Query"><Box mono>SELECT TOP 100 * FROM Invoices WHERE Status = 'Pending';</Box></Field>
                  )}
                  {selected === "ai_agent" && (
                    <>
                      <Field label="Tools bound"><Box mono>Excel MCP Server (read_range, calculate_formulas, format_cells)</Box></Field>
                      <Field label="Self-healing"><Box mono>Auto-Recovery Mode: Active</Box></Field>
                    </>
                  )}
                  {selected === "mcp_server" && (
                    <Field label="Protocol spec"><Box mono>Model Context Protocol v1.0</Box></Field>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
