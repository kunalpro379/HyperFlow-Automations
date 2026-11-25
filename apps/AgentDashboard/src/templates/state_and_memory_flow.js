// Dynamic State & Persistent Memory Architecture Template
// Pattern: Short-term Session Memory + Long-term Vector Store Retrieval + Global Scratchpad / Graph State Manager

export const STATE_AND_MEMORY_TEMPLATE = {
  nodes: [
    {
      id: 'mem_1',
      type: 'customNode',
      position: { x: 60, y: 220 },
      data: {
        label: 'User Query Trigger',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Incoming user prompt: { "query": "What were the user preferences we recorded last week about export formats?" }',
        outputVar: 'query_event'
      }
    },
    {
      id: 'mem_2',
      type: 'customNode',
      position: { x: 360, y: 100 },
      data: {
        label: 'Chat History Memory',
        type: 'memory',
        icon: 'MemoryStick',
        color: '#06b6d4',
        desc: 'Short-term thread memory: window-trimmed conversation history for the current user session',
        memoryType: 'buffer_window',
        k: 5,
        outputVar: 'recent_history'
      }
    },
    {
      id: 'mem_3',
      type: 'customNode',
      position: { x: 360, y: 340 },
      data: {
        label: 'Vector Store Semantic Retrieval',
        type: 'retriever',
        icon: 'Database',
        color: '#8b5cf6',
        desc: 'Long-term Semantic Memory: connects to vector index (Chroma / Supabase / Pinecone) to fetch historical preferences & past context',
        collection: 'user_preferences_knowledge',
        query: '[query_event]',
        topK: 4,
        outputVar: 'retrieved_past_memories'
      }
    },
    {
      id: 'mem_4',
      type: 'customNode',
      position: { x: 700, y: 220 },
      data: {
        label: 'Memory-Augmented Agent',
        type: 'subagent',
        icon: 'Bot',
        color: '#6366f1',
        desc: 'Autonomous agent that synthesizes short-term chat context + long-term vector facts to formulate accurate personalized response',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        systemPrompt: 'You are a Memory-Augmented Personal Assistant Agent. Incorporate recent conversation history and long-term semantic records into your answer.',
        task: 'Respond to user query using context:\n\nRecent History:\n[recent_history]\n\nLong-term Vector Memory:\n[retrieved_past_memories]\n\nQuery:\n[query_event]',
        outputVar: 'agent_response'
      }
    },
    {
      id: 'mem_5',
      type: 'customNode',
      position: { x: 1040, y: 220 },
      data: {
        label: 'Working State (Graph State)',
        type: 'state_manager',
        icon: 'Layers',
        color: '#10b981',
        desc: 'LangGraph style global state dictionary: writes updated variables (state.set("user_preferences", ...)) for downstream nodes to read',
        operation: 'set',
        sessionId: 'user_session_main',
        key: 'last_interaction_state',
        value: '[agent_response]',
        outputVar: 'updated_graph_state'
      }
    }
  ],
  edges: [
    { id: 'mem_e1', source: 'mem_1', target: 'mem_2', animated: true },
    { id: 'mem_e2', source: 'mem_1', target: 'mem_3', animated: true },
    { id: 'mem_e3', source: 'mem_2', target: 'mem_4', animated: true },
    { id: 'mem_e4', source: 'mem_3', target: 'mem_4', animated: true },
    { id: 'mem_e5', source: 'mem_4', target: 'mem_5', animated: true }
  ]
};
