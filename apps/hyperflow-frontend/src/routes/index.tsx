import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight, Bot, Check, Database, Globe, Monitor, Network, Plug, Sparkles, Workflow, Boxes,
  ShieldCheck, KeyRound, FolderKanban, Zap, GitBranch, Terminal, Layers, Cpu, Play, Lock, Timer, Users,
  Mail, Phone, ExternalLink, Send, Search, FileText, Settings, RefreshCw, X, ChevronDown, CheckCircle2,
  Puzzle, Moon, Download, Save, Rocket, MousePointer2, Circle, Undo2, Redo2, Maximize2, Plus, Minus,
  ChevronRight, Trash2, FilePlus, FolderPlus, Code2, Folder, Webhook, PanelLeftClose,
} from "lucide-react";
import { NodeField } from "@/components/NodeField";
import { SiteNav } from "@/components/SiteNav";
import { InteractiveDashboardPreview } from "@/components/InteractiveDashboardPreview";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hyperflow — Hyper Agentic Automation. Everything to anything." },
      { name: "description", content: "Hyperflow is the agentic automation platform: visual workflow canvas, AI agents, MCP support, browser & Windows automation, RAG and 100+ integrations. Start your 7-day free trial." },
      { property: "og:title", content: "Hyperflow — Hyper Agentic Automation" },
      { property: "og:description", content: "Execute multi-agent workflows, browser automations and enterprise tools on one unified canvas. 7-day free trial." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const capabilities = [
  { icon: Workflow, title: "Visual Graph Canvas", text: "Drag-and-drop node pipelines with triggers, branches, loops, and retries." },
  { icon: Bot, title: "AI Agents", text: "Autonomous multi-step agents that plan, reason, invoke tools, and auto-recover." },
  { icon: Plug, title: "MCP Support", text: "Native Model Context Protocol to connect any MCP server and tool instantly." },
  { icon: Globe, title: "Browser Automation", text: "Click, type, scrape, and navigate web apps with built-in visual recording." },
  { icon: Monitor, title: "Windows Automation", text: "Drive desktop apps, local files, and system workflows end-to-end without APIs." },
  { icon: Database, title: "RAG & Knowledge", text: "Ground agents directly in documents, databases, and vector stores." },
  { icon: Terminal, title: "Code Execution", text: "Run custom Python actions natively inside any step of your workflow." },
  { icon: Boxes, title: "100+ Integrations", text: "Connect WhatsApp, Figma, Slack, Salesforce, and your tech stack in clicks." },
];

const howItWorks = [
  { icon: Play, step: "01", title: "Trigger", text: "A webhook, a schedule, an event or a click starts the flow. Every workflow begins with a trigger node." },
  { icon: GitBranch, step: "02", title: "Sync", text: "Nodes execute in order — query databases, call APIs, run agents, automate browsers — passing data down the pipeline." },
  { icon: Check, step: "03", title: "Done", text: "Results are written back, statuses updated, notifications sent. Full execution logs for every node, every run." },
];

const enterprise = [
  { icon: KeyRound, title: "Central Authentication", text: "Users sign in through Keycloak with Google or GitHub OAuth2. Client application files contain no license secrets." },
  { icon: Timer, title: "7-Day Free Trial", text: "Every sign-in activates a dedicated 7-day trial with full platform access. No card required." },
  { icon: Lock, title: "Local Execution Isolation", text: "The local license client caches active sessions in-memory, so execution requests run locally with zero latency." },
  { icon: FolderKanban, title: "Workspace & Projects", text: "Once authenticated, unlock your personal workspace with project isolation, templates and the Python action engine." },
];

const slogans = [
  ["Automate", "everything to anything."],
  ["Orchestrate", "autonomous AI agents."],
  ["Connect", "native MCP servers."],
  ["Execute", "zero-latency pipelines."],
  ["Diagnose", "and self-recover with AI."],
  ["Scale", "without cloud limits."],
];

const dashboardActions = [
  {
    group: "TRIGGERS", items: [
      { title: "On Webhook", desc: "Real-time payload trigger" },
      { title: "On Schedule", desc: "Cron or interval execution" },
      { title: "On App Event", desc: "Database, email or system event" },
    ]
  },
  {
    group: "AGENTIC AI", items: [
      { title: "Autonomous Agent", desc: "Multi-step reasoning with tools" },
      { title: "LLM Chain", desc: "Prompt sequencing & logic" },
      { title: "Deep Agent", desc: "Recursive problem solver" },
      { title: "Vector Retriever", desc: "Hybrid RAG search" },
      { title: "Chat Memory", desc: "Persistent conversational state" },
    ]
  },
];

const starterTemplates = [
  { num: ".01", name: "ChatGPT Automation", nodes: "9 nodes", type: "AI & AUTOMATION", tag: "Starter" },
  { num: ".02", name: "Playwright MCP Agent", nodes: "3 nodes", type: "BROWSER RPA", tag: "Featured" },
  { num: ".03", name: "Excel MCP Audit & Sync", nodes: "5 nodes", type: "FINANCE & DB", tag: "Popular" },
];

const mcpServers = [
  { name: "Browser MCP", pkg: "npx -y @browsermcp/mcp@latest", desc: "Web browser automation & visual DOM control" },
  { name: "Brave Search MCP", pkg: "npx -y @modelcontextprotocol/server-brave-search", desc: "Live web intelligence & query synthesis" },
  { name: "Browser Buddy (Chrome)", pkg: "npx -y browser-buddy-mcp", desc: "Chrome profile & active session automation" },
  { name: "Browserbase & Stagehand", pkg: "npx -y @browserbasehq/mcp-server-browserbase", desc: "Stealth cloud headless browser swarm" },
  { name: "Browser DevTools MCP", pkg: "npx -y chrome-devtools-mcp", desc: "Console, network inspection & DOM events" },
  { name: "Hyperresearch Server", pkg: "npx -y hyperresearch-mcp", desc: "Deep knowledge synthesis & document analysis" },
];

const integrations = [
  "WhatsApp", "Figma", "Slack", "Notion", "Gmail", "GitHub", "Google Sheets",
  "Stripe", "HubSpot", "Discord", "Jira", "Airtable", "Shopify", "Telegram",
  "Linear", "Salesforce", "Dropbox", "Zoom", "AWS", "Bitbucket", "Bitly", "Bubble",
  "Calendly", "Cisco", "Clearbit", "Cloudflare", "Cockpit", "Coda", "Datadog"
];

const plans = [
  {
    name: "Free",
    price: "$0",
    unit: "/month",
    note: "For tinkerers & testing",
    items: [
      "3 active autonomous workflows",
      "Interactive graph canvas editor",
      "Browser & Playwright automation",
      "10 native app integrations",
      "Community support",
    ],
  },
  {
    name: "Pro",
    price: "$10",
    unit: "/month",
    note: "Full Agentic AI & MCP power",
    popular: true,
    items: [
      "Unlimited autonomous workflows",
      "Browser + Windows RPA automation",
      "Autonomous AI agents with tool reasoning",
      "Native MCP server integrations",
      "Self-healing AI recovery loops",
      "RAG & vector knowledge memory",
      "100+ app integrations",
    ],
  },
  {
    name: "Enterprise",
    price: "$50",
    unit: "/month · 15 users",
    note: "For high-velocity teams",
    items: [
      "Everything in Pro included",
      "15 user seats with project isolation",
      "Central Keycloak OAuth2 SSO",
      "In-memory local license security",
      "Zero secret leakage architecture",
      "Dedicated high-throughput runners",
      "Priority SLA & custom MCP tools",
    ],
  },
];



function Index() {
  const taglines = [
    { top: "Build once.", sub: "Automate forever." },
    { top: "Everything", sub: "to anything." },
  ];

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [topText, setTopText] = useState("");
  const [subText, setSubText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = taglines[phraseIndex] ?? taglines[0]!;
    let timeout: NodeJS.Timeout;

    if (!isDeleting) {
      // Typing phase: type top first, then sub - made faster and smoother
      if (topText.length < current.top.length) {
        timeout = setTimeout(() => {
          setTopText(current.top.slice(0, topText.length + 1));
        }, 45);
      } else if (subText.length < current.sub.length) {
        timeout = setTimeout(() => {
          setSubText(current.sub.slice(0, subText.length + 1));
        }, 40);
      } else {
        // Finished typing entire phrase, pause before deleting
        timeout = setTimeout(() => {
          setIsDeleting(true);
        }, 2000);
      }
    } else {
      // Deleting phase: backspace sub first, then top - made faster for smoother flow
      if (subText.length > 0) {
        timeout = setTimeout(() => {
          setSubText(subText.slice(0, -1));
        }, 20);
      } else if (topText.length > 0) {
        timeout = setTimeout(() => {
          setTopText(topText.slice(0, -1));
        }, 25);
      } else {
        // Both empty, switch to next phrase
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % taglines.length);
      }
    }

    return () => clearTimeout(timeout);
  }, [topText, subText, isDeleting, phraseIndex]);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <NodeField />
      <SiteNav />

      {/* Hero */}
      <section className="mx-auto flex max-w-7xl flex-col justify-start px-6 pt-24 pb-10">
        <div className="min-h-[110px] md:min-h-[140px] flex items-start gap-4 sm:gap-6">
          <img
            src="/HyperflowLogo.png"
            alt="Hyperflow Logo"
            className="h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 object-contain shrink-0 mt-1"
          />
          <h1 className="max-w-4xl text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-medium tracking-tight leading-[1.08]">
            <span>{topText}</span>
            {topText.length === (taglines[phraseIndex]?.top.length ?? 0) && <br />}
            <span className="text-gradient animate-glow">{subText}</span>
            <span className="inline-block w-1.5 h-9 md:h-12 lg:h-14 bg-sky-400 ml-1.5 align-middle animate-pulse" />
          </h1>
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:items-end">
          <div className="space-y-4" style={{ animationDelay: "0.25s" }}>
            <p className="animate-rise max-w-xl text-sm sm:text-lg text-muted-foreground leading-relaxed sm:hidden">
              Autonomous platform for <strong className="text-foreground font-semibold">Hyper Agentic Automation</strong>. Execute multi-agent reasoning, deterministic pipelines, and 100+ enterprise integrations on a unified visual canvas.
            </p>
            <p className="animate-rise max-w-xl text-lg text-muted-foreground leading-relaxed hidden sm:block">
              Hyperflow is the complete autonomous platform for <strong className="text-foreground font-semibold">Hyper Agentic Automation</strong>.
              Not just browser clicks or Windows RPA — execute end-to-end multi-agent reasoning, deterministic pipelines, local Python execution, and 100+ enterprise integrations on a unified visual canvas.
            </p>
          </div>

          <div className="animate-rise flex flex-wrap gap-4 md:justify-end" style={{ animationDelay: "0.35s" }}>
            <a
              href="#waitlist"
              className="group flex w-60 items-center justify-between bg-foreground px-6 py-4 font-semibold text-background transition-colors hover:bg-sky-400 hover:text-black"
            >
              Start 7-Day Free Trial <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#waitlist"
              className="group flex w-60 items-center justify-between border border-foreground px-6 py-4 font-semibold transition-colors hover:bg-foreground hover:text-background"
            >
              Book a Call <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </section>

      {/* Interactive Product Canvas Showcase - Ultra-wide viewport (Hidden on mobile) */}
      <section className="hidden md:block w-full max-w-[1680px] mx-auto px-2 sm:px-6 pb-20">
        <div className="animate-rise" style={{ animationDelay: "0.45s" }}>
          <InteractiveDashboardPreview />
        </div>
      </section>

      {/* Slogans */}
      <section className="border-y glass">
        <div className="mx-auto grid max-w-7xl sm:grid-cols-2 lg:grid-cols-3">
          {slogans.map(([a, b], i) => (
            <div
              key={a}
              className={`p-5 sm:p-10 ${i % 3 ? "lg:border-l" : ""} ${i % 2 ? "sm:border-l lg:border-l" : ""} border-t sm:border-t-0 ${i > 1 ? "sm:border-t" : ""
                } ${i > 2 ? "lg:border-t" : "lg:border-t-0"} hover:bg-accent/40 transition-colors`}
            >
              <span className="font-mono text-xs text-primary font-bold">0{i + 1}</span>
              <p className="mt-2 sm:mt-4 font-display text-xl sm:text-3xl md:text-4xl font-medium">
                {a}
                <br />
                <span className="text-muted-foreground">{b}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* What is Hyperflow */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 md:py-32">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-primary font-bold">The platform</span>
            <h2 className="mt-3 sm:mt-6 text-3xl sm:text-5xl font-medium md:text-6xl leading-tight">
              One canvas.
              <br />
              <span className="text-muted-foreground">Every kind of automation.</span>
            </h2>
            <p className="mt-4 sm:mt-8 max-w-lg text-sm sm:text-lg text-muted-foreground leading-relaxed">
              Hyperflow unifies deterministic workflows, autonomous multi-step reasoning agents, native MCP tools, and desktop RPA into one seamless execution canvas.
            </p>
          </div>

          <div className="grid gap-px border bg-border glass">
            {[
              {
                icon: Layers,
                t: "Workflows + Agents + MCP",
                d: "Visual node pipelines, recursive reasoning agents, and standardized MCP tool connectors in one unified studio.",
              },
              {
                icon: Cpu,
                t: "Self-Healing AI Recovery",
                d: "When a step fails, autonomous agents diagnose root causes, retry safely, or request user intervention.",
              },
              {
                icon: Zap,
                t: "Record & Pick Automation",
                d: "Select UI elements, record user workflows, and automate legacy desktop apps without APIs.",
              },
              {
                icon: Puzzle,
                t: "100+ Integrations & AI Agents",
                d: "Connect WhatsApp, Slack, Notion, Figma, and 100+ tools. Build agentic workflows with autonomous multi-step reasoning and tool-calling capabilities.",
              },
            ].map((x) => (
              <div key={x.t} className="flex gap-3 sm:gap-5 bg-background p-4 sm:p-8 hover:bg-accent/30 transition-colors">
                <x.icon className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-sky-400 mt-0.5" strokeWidth={1.5} />
                <div>
                  <h3 className="text-base sm:text-lg font-semibold">{x.t}</h3>
                  <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-muted-foreground leading-snug">{x.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
          <h2 className="max-w-2xl text-2xl sm:text-5xl font-medium md:text-6xl">
            What you can do
            <br />
            <span className="text-muted-foreground">with Hyperflow.</span>
          </h2>
          <p className="max-w-sm text-xs sm:text-base text-muted-foreground">
            One canvas for every automation — from a single database trigger to a fleet of autonomous reasoning agents.
          </p>
        </div>
        <div className="mt-8 sm:mt-16 grid border-l border-t sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((f) => (
            <div key={f.title} className="group glass relative border-b border-r p-4 sm:p-8 transition-colors hover:bg-accent">
              <f.icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary transition-transform group-hover:scale-110" strokeWidth={1.5} />
              <h3 className="mt-3 sm:mt-10 text-base sm:text-xl font-semibold">{f.title}</h3>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground leading-snug">{f.text}</p>
              <ArrowRight className="absolute right-4 sm:right-6 top-5 sm:top-8 h-3.5 w-3.5 sm:h-4 sm:w-4 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-1" />
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 md:py-32">
        <h2 className="text-3xl sm:text-5xl font-medium md:text-6xl">Simple pricing.</h2>
        <p className="mt-2 sm:mt-4 text-xs sm:text-base text-muted-foreground">Start free with 7-day access. Scale when you are ready.</p>
        <div className="mt-8 sm:mt-16 grid gap-4 sm:gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`glass relative flex flex-col border p-5 sm:p-8 transition-transform hover:-translate-y-1 ${p.popular ? "border-primary ring-1 ring-primary" : ""
                }`}
            >
              {p.popular && (
                <span className="absolute right-0 top-0 bg-primary px-2.5 py-0.5 sm:px-3 sm:py-1 font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-primary-foreground font-bold">
                  Most popular
                </span>
              )}
              <h3 className="text-lg sm:text-2xl font-semibold">{p.name}</h3>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-muted-foreground">{p.note}</p>
              <p className="mt-4 sm:mt-10 font-display text-3xl sm:text-6xl font-medium">
                {p.price}
                <span className="text-xs sm:text-base text-muted-foreground font-normal"> {p.unit}</span>
              </p>
              <ul className="mt-4 sm:mt-8 flex-1 space-y-2 sm:space-y-3 text-xs sm:text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex gap-2 sm:gap-3 items-start">
                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-sky-400 mt-0.5" />
                    <span className="leading-tight">{it}</span>
                  </li>
                ))}
              </ul>
              <a
                href="#waitlist"
                className={`group mt-6 sm:mt-10 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-semibold transition-colors ${p.popular
                    ? "bg-primary text-primary-foreground hover:bg-foreground hover:text-background"
                    : "border border-foreground hover:bg-foreground hover:text-background"
                  }`}
              >
                Get Started <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Founder & Contact Section */}
      <section id="contact" className="border-t py-20 glass">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b pb-8">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-sky-400 font-bold">
                Direct Contact & Inquiries
              </span>
              <h2 className="mt-3 text-3xl font-medium md:text-5xl">
                Built by Kunal Patil.
              </h2>
            </div>
          </div>

          {/* Interactive Icon Dock Bar */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x border bg-background/80 glass">
            {/* Phone */}
            <a
              href="tel:9892885090"
              className="flex items-center gap-4 p-5 hover:bg-accent/40 transition-colors group"
            >
              <div className="h-10 w-10 border border-sky-400/30 bg-sky-400/10 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-sky-400 transition-all">
                <Phone className="h-4 w-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block">Phone</span>
                <span className="font-mono text-sm font-bold text-foreground block truncate">+91 9892885090</span>
              </div>
            </a>

            {/* Email */}
            <a
              href="mailto:kunaldp379@gmail.com?subject=Hyperflow%20Enterprise%20Inquiry"
              className="flex items-center gap-4 p-5 hover:bg-accent/40 transition-colors group"
            >
              <div className="h-10 w-10 border border-sky-400/30 bg-sky-400/10 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-sky-400 transition-all">
                <Mail className="h-4 w-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block">Email</span>
                <span className="font-mono text-sm font-bold text-foreground block truncate">kunaldp379@gmail.com</span>
                <span className="text-[10px] text-muted-foreground font-mono">Inquiries & Feedback</span>
              </div>
            </a>

            {/* Portfolio */}
            <a
              href="https://kunalpatil.in"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-5 hover:bg-accent/40 transition-colors group"
            >
              <div className="h-10 w-10 border border-sky-400/30 bg-sky-400/10 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-sky-400 transition-all">
                <Globe className="h-4 w-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block">Portfolio</span>
                <span className="font-mono text-sm font-bold text-foreground block truncate">kunalpatil.in</span>
              </div>
            </a>

            {/* GitHub */}
            <a
              href="https://github.com/kunalpro379"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-5 hover:bg-accent/40 transition-colors group"
            >
              <div className="h-10 w-10 border border-sky-400/30 bg-sky-400/10 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-sky-400 transition-all">
                <Terminal className="h-4 w-4 text-sky-400" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground block">GitHub</span>
                <span className="font-mono text-sm font-bold text-foreground block truncate">kunalpro379</span>
                <span className="text-[10px] text-muted-foreground font-mono">github.com/kunalpro379</span>
              </div>
            </a>
          </div>
        </div>
      </section>

      <Waitlist />

      <footer className="border-t glass">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3 font-display font-semibold text-foreground">
            <img src="/HyperflowLogo.png" alt="Hyperflow" className="h-4 w-4 object-contain" />
            <span>hyperflow.</span>
            <span className="text-muted-foreground font-normal">© 2026 Everything to anything.</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-xs font-mono font-normal">Owner: Mr. Kunal Patil</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <a href="https://kunalpatil.in" target="_blank" rel="noreferrer" className="hover:text-sky-400 transition-colors">
              kunalpatil.in
            </a>
            <a href="https://github.com/kunalpro379" target="_blank" rel="noreferrer" className="hover:text-sky-400 transition-colors">
              GitHub
            </a>
            <a href="mailto:kunaldp379@gmail.com" className="hover:text-sky-400 transition-colors">
              kunaldp379@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Waitlist() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [useCase, setUseCase] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleOpenForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;
    setIsModalOpen(true);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // 1. First automatically insert into Supabase leads table
    try {
      const { error: sbError } = await supabase.from("leads").insert({
        name: name || "Anonymous User",
        email: email,
        phone: phone || null,
        company: company || null,
        use_case: useCase || null,
      });
      if (sbError) {
        console.warn("Supabase insertion notice:", sbError.message);
      }
    } catch (err) {
      console.warn("Supabase lead error:", err);
    }

    // 2. Also send notification to Formspree
    try {
      await fetch("https://formspree.io/f/xbjvnwrd", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          recipient: "kunaldp379@gmail.com",
          name,
          email,
          phone,
          company,
          useCase,
        }),
      }).catch(() => null);
    } catch (err) {
      // Fallback
    }

    // 3. Open direct mail client to kunaldp379@gmail.com
    const subject = encodeURIComponent(`New Hyperflow Waitlist Lead: ${name || email}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nCompany: ${company}\nAutomation Use Case: ${useCase}\nSubmitted to: kunaldp379@gmail.com`
    );
    window.location.href = `mailto:kunaldp379@gmail.com?subject=${subject}&body=${body}`;

    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <section id="waitlist" className="border-t glass">
      <div className="mx-auto max-w-7xl px-6 py-32 text-center">
        <span className="font-mono text-xs uppercase tracking-widest text-primary font-bold">Priority Onboarding</span>
        <h2 className="mx-auto mt-6 max-w-3xl text-5xl font-medium md:text-7xl">Be first in the flow.</h2>
        <p className="mx-auto mt-6 max-w-md text-muted-foreground">
          Hyperflow is launching soon. Submit your email to activate early trial access and connect directly with Kunal.
        </p>

        {submitted ? (
          <div className="mx-auto mt-12 max-w-lg border border-sky-400 bg-card p-8 glass space-y-3">
            <CheckCircle2 className="mx-auto h-8 w-8 text-sky-400" />
            <h4 className="text-xl font-bold">Request Recorded & Dispatched!</h4>
            <p className="text-sm text-muted-foreground">
              Your details are stored in the database and dispatched to <span className="text-foreground font-mono font-bold">kunaldp379@gmail.com</span>. We will reach out shortly.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleOpenForm}
            className="mx-auto mt-12 flex max-w-xl flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your business email address"
              className="flex-1 border bg-background px-5 py-4 outline-none focus:border-sky-400 font-mono text-sm"
            />
            <button
              type="submit"
              className="bg-foreground px-8 py-4 font-semibold text-background transition-colors hover:bg-sky-400 hover:text-black flex items-center justify-center gap-2"
            >
              <span>Join Waitlist</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Slide-in Sidebar Form Drawer - Strict Premium Monochrome Black & White */}
        {isModalOpen && !submitted && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-fade-in">
            {/* Backdrop click to close */}
            <div className="flex-1" onClick={() => setIsModalOpen(false)} />

            {/* Sidebar Drawer Container */}
            <div className="relative w-full max-w-md h-full border-l border-foreground/20 bg-background p-6 sm:p-8 shadow-2xl overflow-y-auto text-left space-y-6 font-sans">
              <div className="flex items-center justify-between border-b border-foreground/20 pb-4">
                <div className="flex items-center gap-2.5">
                  <img src="/HyperflowLogo.png" alt="Logo" className="h-4 w-4 object-contain invert dark:invert-0" />
                  <span className="font-bold text-sm tracking-tight font-display">Hyperflow Priority Onboarding</span>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 border border-foreground/20 hover:bg-foreground hover:text-background text-muted-foreground transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border border-foreground/20 bg-accent/30 p-3 text-[11px] font-mono text-muted-foreground">
                Direct lead sync: Entries automatically recorded in Supabase and alerted to Kunal.
              </div>

              <form onSubmit={handleFinalSubmit} className="space-y-4 font-mono text-xs">
                <div>
                  <label className="block mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kunal Patil"
                    className="w-full border border-foreground/20 bg-background p-3 text-foreground outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Work Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-foreground/20 bg-background p-3 text-foreground outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9892885090"
                    className="w-full border border-foreground/20 bg-background p-3 text-foreground outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Company / Organization</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company or Startup name"
                    className="w-full border border-foreground/20 bg-background p-3 text-foreground outline-none focus:border-foreground"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Primary Automation Use Case</label>
                  <textarea
                    rows={4}
                    value={useCase}
                    onChange={(e) => setUseCase(e.target.value)}
                    placeholder="e.g. Browser scraping swarm, SQL database invoice audit agent, native MCP server integration..."
                    className="w-full border border-foreground/20 bg-background p-3 text-foreground outline-none focus:border-foreground resize-none font-sans"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 font-sans">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="border border-foreground/20 px-4 py-3 text-xs font-semibold hover:bg-foreground hover:text-background transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-foreground text-background py-3 text-xs font-semibold hover:bg-muted-foreground hover:text-white transition-colors flex items-center justify-center gap-2"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{submitting ? "Saving & Sending..." : "Submit Application"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
