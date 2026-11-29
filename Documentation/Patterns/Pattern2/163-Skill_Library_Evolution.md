## Skill Library Evolution

**Status:** production
**Category:** Learning & Adaptation
**Authors:** Nikola Balic (@nibzard)
**Source:** https://www.anthropic.com/engineering/code-execution-with-mcp

## Problem

Agents frequently solve similar problems across different sessions or workflows. Without a mechanism to preserve and reuse working code, agents must rediscover solutions each time, which wastes tokens and time. Organizations want agents to build up capability over time rather than starting from scratch every session.

## Solution

Agents persist working code as reusable functions in a `skills/` directory. Over time, these implementations evolve into well-documented, tested "skills" that become higher-level capabilities the agent can use.

- **Atomic skills**: single-purpose functions (for example `analyze_sentiment`) that serve as building blocks
- **Composite skills**: multi-step workflows that combine atomic skills into higher-level capabilities

```mermaid
graph LR
    A[Ad-hoc Code] --> B[Save Working Solution]
    B --> C[Reusable Function]
    C --> D[Documented Skill]
    D --> E[Agent Capability]
```

**Save, then discover and reuse:**

```python
# Session 1: the agent writes code, confirms that it works, and saves it
with open("skills/analyze_sentiment.py", "w") as f:
    f.write(inspect.getsource(analyze_sentiment))

# Later session: the agent lists the skills directory, then imports what exists
os.listdir("skills/")                          # ['analyze_sentiment.py', 'extract_entities.py', ...]
from skills.analyze_sentiment import analyze_sentiment
result = analyze_sentiment("Customer feedback here...")
```

**Document each skill so that it stays discoverable:**

```python
# skills/analyze_sentiment.py
"""
SKILL: Sentiment Analysis
Analyzes text sentiment using LLM completion and structured parsing.

Args:
    text (str): Text to analyze
    granularity (str): 'binary' or 'fine-grained' (default: 'binary')
Returns:
    dict: {'sentiment': str, 'confidence': float, 'aspects': list}
"""
def analyze_sentiment(text, granularity='binary'):
    ...
```

**Progressive disclosure with on-demand loading (Imprint approach):**

Do not load all skills into context. Inject skill descriptions into the system prompt and provide a `load_skills` tool for the full content. Each skill is a `SKILL.md` folder with a name and description in its front matter, following the open Agent Skills specification:

```yaml
# skills/pdf-processing/SKILL.md
