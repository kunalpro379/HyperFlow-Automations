// Multi-Agent Supervisor / Router Architecture Template
// Pattern: Supervisor LLM receives user intent, plans the workflow, routes to Specialist Sub-Agents (Coder vs Web Research vs Analyst), and summarizes the result.

export const MULTI_AGENT_SUPERVISOR_TEMPLATE = {
  nodes: [
    {
      id: 'mas_1',
      type: 'customNode',
      position: { x: 80, y: 240 },
      data: {
        label: 'User Query Trigger',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Captures incoming request: { "task": "Analyze NVIDIA Q3 earnings and write an executive briefing" }',
        outputVar: 'user_task'
      }
    },
    {
      id: 'mas_2',
      type: 'customNode',
      position: { x: 380, y: 240 },
      data: {
        label: 'Supervisor / Router Agent',
        type: 'subagent',
        icon: 'Cpu',
        color: '#8b5cf6',
        desc: 'Master supervisor: evaluates user goal, chooses appropriate specialist subagent, sets up task parameters',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are the Master Orchestration Supervisor. Given a high-level user request, break it down and delegate to the right specialist sub-agent (Web Researcher, Data Analyst, or Code Generator). Output the selected specialist and structured sub-task instructions.',
        task: '[user_task]',
        outputVar: 'supervisor_plan'
      }
    },
    {
      id: 'mas_3',
      type: 'customNode',
      position: { x: 740, y: 80 },
      data: {
        label: 'Web Researcher Sub-Agent',
        type: 'subagent',
        icon: 'Search',
        color: '#0284c7',
        desc: 'Specialist Sub-Agent #1: Researches web, extracts live figures, and summarizes citations',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are a deep-dive Web Research Specialist Agent. Retrieve, analyze, and synthesize facts, tables, and news on the topic.',
        task: 'Extract all relevant factual insights based on the supervisor instructions: [supervisor_plan]',
        outputVar: 'research_findings'
      }
    },
    {
      id: 'mas_4',
      type: 'customNode',
      position: { x: 740, y: 400 },
      data: {
        label: 'Code & Data Specialist',
        type: 'subagent',
        icon: 'Terminal',
        color: '#10b981',
        desc: 'Specialist Sub-Agent #2: Writes computation scripts, cleans data, and generates structured statistics',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are a specialized Python and Data Analysis Agent. Create executable calculations, statistics, and verifiable formulas for the given task.',
        task: 'Generate data calculations and analysis for: [supervisor_plan]',
        outputVar: 'code_analysis'
      }
    },
    {
      id: 'mas_5',
      type: 'customNode',
      position: { x: 1100, y: 240 },
      data: {
        label: 'Synthesizer & Executive Briefing',
        type: 'chain',
        icon: 'Sparkles',
        color: '#6366f1',
        desc: 'Merges researcher insights and code findings into a polished final briefing for the user',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are an Executive Briefing Synthesizer. Combine the multi-agent findings into a clear, publication-ready executive summary with sections, action items, and data tables.',
        prompt: 'Synthesize the findings from our specialist agents into a final report:\n\nResearch Findings:\n[research_findings]\n\nCode & Data Analysis:\n[code_analysis]',
        outputVar: 'final_agent_briefing'
      }
    }
  ],
  edges: [
    { id: 'mas_e1', source: 'mas_1', target: 'mas_2', animated: true },
    { id: 'mas_e2', source: 'mas_2', target: 'mas_3', animated: true },
    { id: 'mas_e3', source: 'mas_2', target: 'mas_4', animated: true },
    { id: 'mas_e4', source: 'mas_3', target: 'mas_5', animated: true },
    { id: 'mas_e5', source: 'mas_4', target: 'mas_5', animated: true }
  ]
};
