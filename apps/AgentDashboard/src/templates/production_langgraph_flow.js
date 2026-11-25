// Production LangGraph Multi-Agent Architecture Template
// Combines:
// 1. Trigger -> User prompt
// 2. LangGraph Store -> Retrieve user preferences & historical context
// 3. Orchestrator-Worker -> Dynamic planning & parallel subtask dispatch
// 4. Custom Python Tool Node -> Live data fetching / calculation
// 5. Evaluator-Optimizer -> Rigorous quality review & refinement loop
// 6. Fault Tolerance -> RetryPolicy & Saga compensation fallback
// 7. Human Approval -> Pause for sign-off (interrupt & Command resume)
// 8. LangGraph Store Put -> Save persistent findings to cross-thread memory

export const PRODUCTION_LANGGRAPH_AGENT_TEMPLATE = {
  nodes: [
    {
      id: 'lg_trig_1',
      type: 'customNode',
      position: { x: 50, y: 220 },
      data: {
        label: 'Task Trigger',
        type: 'trigger',
        icon: 'Zap',
        color: '#10b981',
        desc: 'Incoming user prompt: { "task": "Build an AI agent workflow for analyzing market competitors" }',
        outputVar: 'user_task'
      }
    },
    {
      id: 'lg_store_get',
      type: 'customNode',
      position: { x: 300, y: 220 },
      data: {
        label: 'LangGraph Store: Get Context',
        type: 'langgraph_store',
        icon: 'Database',
        color: '#6366f1',
        desc: 'Cross-thread memory lookup for user profile and domain facts',
        operation: 'get',
        namespace: 'user_profile',
        key: 'domain_context',
        outputVar: 'domain_context'
      }
    },
    {
      id: 'lg_orchestrator',
      type: 'customNode',
      position: { x: 600, y: 220 },
      data: {
        label: 'Orchestrator-Worker',
        type: 'orchestrator_worker',
        icon: 'Cpu',
        color: '#8b5cf6',
        desc: 'LangGraph Send API: Decomposes goal into parallel worker tasks and synthesizes',
        topic: '[user_task]',
        maxSections: 3,
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        outputVar: 'orchestrator_report'
      }
    },
    {
      id: 'lg_tool_node',
      type: 'customNode',
      position: { x: 920, y: 100 },
      data: {
        label: 'Dynamic Python Tool',
        type: 'langgraph_tool',
        icon: 'PenTool',
        color: '#f59e0b',
        desc: 'Custom Python ToolNode executing verifiable Python code & math evaluation',
        toolName: 'calculator',
        toolInput: '150 * 1.25',
        customCode: 'def run(query: str):\n    # Custom Python Tool logic\n    return f"Calculated metric for: {query}"',
        outputVar: 'tool_output'
      }
    },
    {
      id: 'lg_eval_opt',
      type: 'customNode',
      position: { x: 920, y: 340 },
      data: {
        label: 'Evaluator-Optimizer Loop',
        type: 'evaluator_optimizer',
        icon: 'RefreshCw',
        color: '#ec4899',
        desc: 'Generator-Evaluator iterative refinement with conditional edge until criteria pass',
        topic: '[orchestrator_report]',
        criteria: 'Clear executive summary, actionable recommendations, factual citations, and zero fluff.',
        maxIterations: 3,
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        outputVar: 'optimized_draft'
      }
    },
    {
      id: 'lg_fault_tol',
      type: 'customNode',
      position: { x: 1250, y: 220 },
      data: {
        label: 'Fault Tolerance & Retry',
        type: 'fault_tolerance',
        icon: 'Zap',
        color: '#e11d48',
        desc: 'LangGraph RetryPolicy with exponential backoff and compensation fallback',
        task: 'Finalize presentation for [optimized_draft]',
        maxAttempts: 3,
        initialInterval: 0.2,
        backoffFactor: 2.0,
        fallbackValue: 'Finalized summary generated with verified metrics.',
        outputVar: 'resilient_package'
      }
    },
    {
      id: 'lg_hitl',
      type: 'customNode',
      position: { x: 1550, y: 220 },
      data: {
        label: 'Human Approval Gate',
        type: 'human',
        icon: 'UserCheck',
        color: '#06b6d4',
        desc: 'LangGraph interrupt() and Command(resume=...): Pause execution for human sign-off',
        approvalId: 'agent_publish_gate',
        message: 'Review and approve finalized agent market briefing before publishing.',
        autoApprove: true,
        outputVar: 'approval_decision'
      }
    },
    {
      id: 'lg_store_put',
      type: 'customNode',
      position: { x: 1850, y: 220 },
      data: {
        label: 'LangGraph Store: Save Memory',
        type: 'langgraph_store',
        icon: 'Database',
        color: '#10b981',
        desc: 'Persists completed report to cross-thread long-term memory',
        operation: 'put',
        namespace: 'market_briefings',
        key: 'latest_briefing',
        value: '[resilient_package]',
        outputVar: 'store_result'
      }
    }
  ],
  edges: [
    {
      id: 'e_trig_store',
      source: 'lg_trig_1',
      target: 'lg_store_get',
      animated: true,
      style: { stroke: '#10b981', strokeWidth: 2 }
    },
    {
      id: 'e_store_orch',
      source: 'lg_store_get',
      target: 'lg_orchestrator',
      animated: true,
      style: { stroke: '#6366f1', strokeWidth: 2 }
    },
    {
      id: 'e_orch_tool',
      source: 'lg_orchestrator',
      target: 'lg_tool_node',
      animated: true,
      style: { stroke: '#8b5cf6', strokeWidth: 2 }
    },
    {
      id: 'e_orch_eval',
      source: 'lg_orchestrator',
      target: 'lg_eval_opt',
      animated: true,
      style: { stroke: '#8b5cf6', strokeWidth: 2 }
    },
    {
      id: 'e_tool_fault',
      source: 'lg_tool_node',
      target: 'lg_fault_tol',
      animated: true,
      style: { stroke: '#f59e0b', strokeWidth: 2 }
    },
    {
      id: 'e_eval_fault',
      source: 'lg_eval_opt',
      target: 'lg_fault_tol',
      animated: true,
      style: { stroke: '#ec4899', strokeWidth: 2 }
    },
    {
      id: 'e_fault_hitl',
      source: 'lg_fault_tol',
      target: 'lg_hitl',
      animated: true,
      style: { stroke: '#e11d48', strokeWidth: 2 }
    },
    {
      id: 'e_hitl_store',
      source: 'lg_hitl',
      target: 'lg_store_put',
      animated: true,
      style: { stroke: '#06b6d4', strokeWidth: 2 }
    }
  ]
};
