import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function SiteNav() {
  return (
    <header className="glass fixed inset-x-0 top-0 z-50 border-b">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/HyperflowLogo.png"
            alt="Hyperflow Logo"
            className="h-8 w-8 object-contain rounded-none transition-transform group-hover:scale-105"
          />
          <div className="flex items-center gap-1.5 font-display text-lg font-bold tracking-tight">
            <span>hyperflow</span>
            <span className="text-primary font-mono text-xs">.</span>
          </div>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="/#features" className="transition-colors hover:text-foreground">Features</a>
          <a href="/#bypass" className="transition-colors hover:text-foreground">Development Access</a>
          <a href="/#contact" className="transition-colors hover:text-foreground">Contact</a>
          <Link to="/docs" className="transition-colors hover:text-foreground">Documentation</Link>
          <a 
            href="https://www.producthunt.com/products/hyperflow-3?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-hyperflow-4" 
            target="_blank" 
            rel="noopener noreferrer"
            className="transition-opacity hover:opacity-80"
          >
            <img 
              alt="Hyperflow - Build AI agents. Automate workflows. Connect everything. | Product Hunt" 
              width="200" 
              height="43" 
              src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1284102&theme=light&t=1792498766028"
              className="h-auto w-[200px]"
            />
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-5">
          <a href="/#waitlist" className="hidden text-sm font-semibold sm:block hover:text-primary">Book a Call</a>
          <a
            href="/#waitlist"
            className="group flex items-center gap-3 border border-foreground px-4 py-2 text-sm font-semibold transition-colors hover:bg-foreground hover:text-background"
          >
            Get Started <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
      </div>
    </header>
  );
}
