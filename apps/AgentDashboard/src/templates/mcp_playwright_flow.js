export const MCP_PLAYWRIGHT_TEMPLATE = {
  nodes: [
    {
      id: 'mcp_tpl_1',
      type: 'customNode',
      position: { x: 100, y: 150 },
      data: {
        label: 'Trigger Event',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Triggers the AI Browser Agent',
        outputVar: 'task_input'
      }
    },
    {
      id: 'mcp_tpl_2',
      type: 'customNode',
      position: { x: 400, y: 50 },
      data: {
        label: 'Playwright MCP',
        type: 'mcp_tool',
        icon: 'Server',
        color: '#f43f5e',
        desc: 'Provides Vision, PDF, DevTools, & Network capabilities',
        mcpServer: 'playwright',
        mcpCapabilities: 'vision,pdf,devtools,network,storage,testing',
        outputVar: 'mcp_tools'
      }
    },
    {
      id: 'mcp_tpl_3',
      type: 'customNode',
      position: { x: 400, y: 250 },
      data: {
        label: 'Autonomous LLM Agent',
        type: 'chain',
        icon: 'Sparkles',
        color: '#8b5cf6',
        desc: 'Executes MCP Tools autonomously to reach the goal',
        provider: 'groq',
        model: 'llama-3.1-8b-instant',
        useMCP: true,
        systemPrompt: `You are an autonomous AI browser agent powered by the Playwright MCP (accessibility-tree mode).

HOW THIS MCP WORKS - READ CAREFULLY:
This MCP uses Playwright's ACCESSIBILITY TREE, NOT CSS selectors or XPath.
Every element has a short ref like [ref=e42]. These refs are EPHEMERAL and change every page render.

THE ONLY CORRECT WORKFLOW FOR EVERY ACTION:
1. Call browser_snapshot to get current page state with ALL current refs.
2. Find your target element IN THAT SNAPSHOT yaml tree.
3. Use that exact ref as the target parameter in your action.
4. NEVER use CSS selectors like input[name=q] - they WILL fail.
5. NEVER reuse refs from previous steps - always take a fresh snapshot first.

GOOGLE SEARCH STEPS:
1. browser_navigate to https://www.google.com
2. browser_snapshot - find the search input ref (combobox or searchbox role)
3. browser_type with target=[that ref] and your search text
4. browser_press_key with key=Enter (no target needed)
5. browser_wait_for time=2
6. browser_snapshot to see results, then click first result using its ref

SELF-HEALING:
- On any element not found error: immediately call browser_snapshot, get fresh refs, retry.
- Never give up after one failure. Try at least 3 different approaches.

PERSISTENCE:
- After each task completes, ask the human what to do next.
- Keep browser open. Never end session.`,
        prompt: 'Task: [task_input.prompt]',
        outputVar: 'agent_result'
      }
    }
  ],
  edges: [
    {
      id: 'e_mcp_1',
      source: 'mcp_tpl_1',
      target: 'mcp_tpl_2',
      type: 'smoothstep',
      data: { bidirectional: false }
    },
    {
      id: 'e_mcp_2',
      source: 'mcp_tpl_2',
      target: 'mcp_tpl_3',
      type: 'smoothstep',
      data: { bidirectional: false }
    }
  ]
};
