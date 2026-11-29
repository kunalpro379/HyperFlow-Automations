*Read this in [French](README.md).*

# A Catalog of Design Patterns for AI Agent Systems

A living catalog of **26 design patterns** for AI agent systems, written in the format of the Gang of Four's *Design Patterns*: a named problem/solution pair, classified along two axes, described by an entry with fixed sections.

The goal of this project is to **maintain this catalog over time** — the agentic systems field moves fast, and patterns settle, get renamed, or merge. The repository is structured so that this maintenance stays cheap, and so that the two language versions do not drift apart.

> The catalog is a design instrument rather than a prescription. As with the GoF, what matters is less the number of patterns applied than the ability to name the problem you have — and to find, often, that B1 and A2 are enough.

## Reading the catalog

| | Web version | Markdown source |
|---|---|---|
| English | [`docs/en/index.html`](docs/en/index.html) | [`content/en/catalog.md`](content/en/catalog.md) |
| Français | [`docs/fr/index.html`](docs/fr/index.html) | [`content/fr/catalog.md`](content/fr/catalog.md) |

The web versions open straight from disk (`file://`, no server needed) and add to the Markdown a sticky index rail listing the 26 patterns grouped by family, current-pattern highlighting as you scroll, the 35 diagrams rendered through Mermaid, and syntax highlighting for the 28 Python samples. The Markdown remains the reference for reading diffs, full-text search, and citation.

## The two axes

A direct transposition of the GoF classification (`creational / structural / behavioral` × `class / object`).

| Purpose | What the pattern addresses |
|---|---|
| **A · Cognitive** | how the agent produces a decision |
| **B · Structural** | how context, tools, and memory are composed |
| **C · Collaborative** | how several agents divide the work |
| **D · Operational** | how the system stays reliable and improves |

| Scope | Resolution |
|---|---|
| **Intra-agent** | within a single loop, fixed when the harness is designed |
| **Inter-agent** | by composition at runtime, dynamically recomposable |

## The 26 patterns

| A · Cognitive | B · Structural | C · Collaborative | D · Operational |
|---|---|---|---|
| A1 Reflex Agent | **B1 Augmented LLM** | C1 Sequential Chaining | D1 Verification Loop |
| **A2 ReAct** | B2 Tool-Skill | C2 Routing | D2 Guardrails |
| A3 Planner-Executor | B3 Semantic & Hierarchical Tool Selection | C3 Parallelization | D3 Human Checkpoint |
| A4 Query Decomposition | B4 Code-Action | C4 Orchestrator-Workers | D4 Event-Driven Trigger |
| A5 Reflection | B5 Context Engineering | C5 Blackboard & Swarm | D5 Durable Execution |
| A6 Tree Search over Plans | B6 Tiered Memory | C6 Debate & Actor-Critic | D6 Trace-Driven Improvement Loop |
| | B7 Bounded Agent Context | | D7 Model Routing & Right-Sizing |

**B1** is the building block, **A2** the root pattern. Pattern names stay in English in both versions: they are proper names, and translating them would break the shared vocabulary the catalog sets out to establish.

Every entry follows the same sections: `Intent` · `Also Known As` · `Motivation` · `Applicability` · `Structure` · `Participants` · `Consequences (+ / −)` · `Implementation` · `Sample Code` · `Known Uses` · `Related Patterns`.

## Contributing

**The only files to edit are the two `content/<lang>/catalog.md`.** The HTML pages are generated artifacts — any direct change under `docs/` will be overwritten by the next build.

```bash
python3 build.py            # regenerates docs/en/index.html and docs/fr/index.html
python3 build.py --check    # fails if an HTML file is stale, or if EN and FR diverge
```

No dependencies: Python 3 standard library only. Marked and Mermaid are served from `docs/vendor/`, not from a CDN.

After any content change, run `build.py` and **commit the regenerated `docs/` files** alongside the Markdown: they are the publishable version.

### The parity rule

`build.py --check` compares the structural signature of the two languages — heading count at each level, the list of A1–D6 identifiers, the number of diagrams and code samples — and exits with code 1 on any divergence. This is the repository's main safeguard: a contribution that adds an entry in only one language is rejected by the check.

### Automated checks

The [`.gitlab-ci.yml`](.gitlab-ci.yml) pipeline replays the checks on every push and every merge request. The four verification jobs are independent and run in parallel: the MR reports everything that blocks at once, rather than one problem at a time.

| Job | What it checks |
|---|---|
| `structure` | EN/FR parity of the catalog and the READMEs, freshness of the `docs/` pages, vendored libraries present |
| `licences` | both license files present and intact, SPDX headers on the files that need them |
| `hygiene` | relative Markdown links, junk files under version control, line endings, trailing newline |
| `dco` | every contributed commit carries a `Signed-off-by` matching its author |

A fifth job, `pages`, publishes `docs/` to GitLab Pages. It runs on the default branch only and depends on `structure`: a stale page or an EN/FR divergence blocks the deployment.

Everything can be replayed locally before pushing, with nothing to install:

```bash
python3 build.py --check    # structure job
python3 ci/checks.py        # licences and hygiene jobs
```

### Adding or changing a pattern

1. Edit **both** `content/<lang>/catalog.md`, keeping the heading format `#### <ID> · <Name> *(family, scope)*` — that is the pattern the navigation rail parses to build the index and the `#p-A1`…`#p-D6` anchors.
2. Respect the fixed sections; that is what makes patterns comparable to one another.
3. Run `python3 build.py` and check that parity comes back green.

The figures shown in the rail (26 patterns, 35 diagrams, 28 samples) are counted in the document at build time: they cannot go stale.

### Conventions for the code samples

Samples are minimal but structurally faithful: they show the shape of the pattern, not a production harness. LangGraph / LangChain 1.x is used wherever the pattern maps onto a framework primitive; elsewhere, plain Python with the smallest possible mock. See section 4 of the catalog for the details and the shared `FakeModel` stub.

## Repository layout

```
content/<lang>/catalog.md    single source, the only files edited
template/catalog.html        layout and navigation rail, shared by both languages
template/strings.json        interface labels specific to each language
template/index.html          bilingual landing page for the published site
build.py                     generation + parity check
ci/checks.py                 licenses, links, repository hygiene
.gitlab-ci.yml               verification and publication pipeline
docs/index.html              generated artifact: landing page, language choice
docs/<lang>/index.html       generated artifacts, publishable
docs/vendor/                 marked and mermaid, pinned — see below
```

`docs/vendor/` is the only part of `docs/` that `build.py` does not generate: marked and mermaid are checked in as-is. The pages load them by relative path rather than from a CDN, which keeps them readable offline and free of any third-party dependency. `build.py` refuses to finish if either is missing. They only change on a version bump — mermaid weighs 3.2 MB, which is why they are served as separate files rather than inlined into the pages, which would otherwise be rewritten in full on every catalog change.

The template is shared: a change to the CSS or the navigation is made once and applies to both languages. Only five values differ between languages (`lang`, title, rail heading, subtitle line, family labels), all of them in `strings.json`.

## Sources

The entry format and the two-axis classification principle come from Gamma, Helm, Johnson & Vlissides, *Design Patterns* (Addison-Wesley, 1994). The content draws in particular on *Building Applications with AI Agents* (Albada, O'Reilly, 2025), *Building Effective Agents* (Anthropic, 2024), *Agentic Design Patterns* (Ng, DeepLearning.AI, 2024), the LangChain publications on loop engineering and middleware, and the ReAct / Tree of Thoughts / Reflexion / Multi-Agent Debate / CodeAct literature.

The full bibliography is in section 8 of each version of the catalog.

## License

The repository is dual-licensed according to the nature of the material.

| Material | License | File |
|---|---|---|
| Catalog prose — `content/**/*.md`, excluding code blocks | **CC BY-SA 4.0** | [`LICENSE`](LICENSE) |
| Catalog code samples, `build.py`, `template/` | **MIT** | [`LICENSE-CODE`](LICENSE-CODE) |

The split is deliberate. The **share-alike** term of CC BY-SA ensures that the catalog, its translations, and any republication stay open and credit their authors. The **code samples**, on the other hand, exist to be copied into your project: putting them under copyleft would discourage the very use they serve, hence the permissive MIT license.

The generated pages under `docs/` combine both: the catalog text remains under CC BY-SA, the layout and scripts under MIT. A comment header states this at the top of each page.

### Reusing the prose

CC BY-SA 4.0 allows you to share and adapt the catalog, including commercially, under three conditions: **give credit**, **indicate changes**, and **redistribute under the same license**. Expected form of credit:

> "A Catalog of Design Patterns for AI Agent Systems", scrumconseil — https://gitlab.com/genaixw/ai-agents-design-patterns — CC BY-SA 4.0. Modified.

Note that the classification, the pattern names, and the ideas are not covered by copyright. Reusing the vocabulary ("A2 ReAct", the four families) in your own documentation carries no obligation — that is precisely the point of the catalog.

### Contributions

Contributions are accepted under these same licenses. Please sign your commits with the [Developer Certificate of Origin](https://developercertificate.org/):

```bash
git commit -s -m "…"
```

This sign-off certifies that you have the right to submit your contribution under the project's license. It is lighter than a CLA, and it avoids having to track down every contributor should the terms ever need to change.
