import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { NodeField } from "@/components/NodeField";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — Hyperflow" },
      { name: "description", content: "Hyperflow documentation for agents, workflows, MCP, RAG and integrations. Coming at launch." },
      { property: "og:title", content: "Documentation — Hyperflow" },
      { property: "og:description", content: "Guides for agents, workflows, MCP and 100+ integrations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Docs,
});

const sections = ["Getting started", "Workflows", "AI Agents", "Browser automation", "Windows automation", "MCP servers", "RAG", "Integrations"];

function Docs() {
  return (
    <div className="relative min-h-screen">
      <NodeField />
      <SiteNav />
      <main className="mx-auto max-w-5xl px-6 pb-24 pt-40">
        <span className="font-mono text-xs uppercase tracking-widest text-primary">Documentation</span>
        <h1 className="mt-6 text-6xl font-medium md:text-7xl">Docs are on the way.</h1>
        <p className="mt-6 max-w-lg text-muted-foreground">Full guides ship with launch. Here's what will be covered.</p>
        <div className="mt-14 grid border-l border-t sm:grid-cols-2">
          {sections.map((s, i) => (
            <div key={s} className="glass flex items-center justify-between border-b border-r p-6">
              <span><span className="mr-4 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>{s}</span>
              <span className="font-mono text-[10px] uppercase text-muted-foreground">Soon</span>
            </div>
          ))}
        </div>
        <Link to="/" hash="waitlist" className="group mt-12 inline-flex w-64 items-center justify-between bg-foreground px-6 py-4 font-semibold text-background hover:bg-primary hover:text-primary-foreground">
          Join the waitlist <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </main>
    </div>
  );
}
