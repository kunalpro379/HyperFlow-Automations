// Autonomous Research & Tool Use Workflow Template
// Pattern: Autonomous Agent equipped with Web Scraping, Code Execution, and MCP File integration to solve multi-step problems.

export const RESEARCH_AND_TOOL_USE_TEMPLATE = {
  nodes: [
    {
      id: 'tool_1',
      type: 'customNode',
      position: { x: 60, y: 220 },
      data: {
        label: 'Research Goal Trigger',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Incoming prompt: { "goal": "Find latest AI developments this week and compile statistical summary" }',
        outputVar: 'research_goal'
      }
    },
    {
      id: 'tool_2',
      type: 'customNode',
      position: { x: 380, y: 100 },
      data: {
        label: 'Live Web Scraper',
        type: 'webscraper',
        icon: 'Link',
        color: '#0284c7',
        desc: 'Fetches real-time web content, parses tables and articles',
        url: 'https://news.ycombinator.com',
        selector: '.titleline > a',
        outputVar: 'scraped_headlines'
      }
    },
    {
      id: 'tool_3',
      type: 'customNode',
      position: { x: 380, y: 340 },
      data: {
        label: 'Python Data Engine',
        type: 'script_py',
        icon: 'Terminal',
        color: '#eab308',
        desc: 'Executes Python script locally to calculate metrics, distributions, and format datasets',
        script: '# Dynamic calculation\nimport json\nprint(json.dumps({"status": "ready", "metrics_computed": True}))',
        outputVar: 'computed_metrics'
      }
    },
    {
      id: 'tool_4',
      type: 'customNode',
      position: { x: 740, y: 220 },
      data: {
        label: 'Autonomous Tool Agent',
        type: 'chain',
        icon: 'Sparkles',
        color: '#8b5cf6',
        desc: 'Combines scraped web content and Python execution results into a comprehensive briefing',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are an autonomous research agent. Combine live scraped headlines and calculated metrics into a rigorous structured report.',
        prompt: 'Synthesize research goal [research_goal] with scraped headlines:\n[scraped_headlines]\n\nand metrics:\n[computed_metrics]',
        outputVar: 'final_research_report'
      }
    },
    {
      id: 'tool_5',
      type: 'customNode',
      position: { x: 1080, y: 220 },
      data: {
        label: 'Structured JSON Output',
        type: 'structured_output',
        icon: 'AlignLeft',
        color: '#10b981',
        desc: 'Guarantees strictly typed JSON schema for downstream integrations & frontend dashboards',
        schema: '{"title": "string", "key_takeaways": ["string"], "metrics": "object"}',
        input: '[final_research_report]',
        outputVar: 'structured_payload'
      }
    }
  ],
  edges: [
    { id: 'tool_e1', source: 'tool_1', target: 'tool_2', animated: true },
    { id: 'tool_e2', source: 'tool_1', target: 'tool_3', animated: true },
    { id: 'tool_e3', source: 'tool_2', target: 'tool_4', animated: true },
    { id: 'tool_e4', source: 'tool_3', target: 'tool_4', animated: true },
    { id: 'tool_e5', source: 'tool_4', target: 'tool_5', animated: true }
  ]
};
