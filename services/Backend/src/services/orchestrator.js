const axios = require('axios');
const state = require('../state');

const PYTHON_BACKEND_URL = 'http://127.0.0.1:8000';

const ALLOWED_NODE_TYPES = [
  // LLM & LangChain
  'chain', 'langgraph', 'structured_output', 'document', 'text_splitter',
  'embeddings', 'retriever', 'memory', 'deep_agent', 'managed_deep_agent',
  'mda_middleware', 'mda_memory', 'mda_sandbox', 'mda_identity', 'mda_channel_slack',
  'mda_channel_http', 'mda_interrupt', 'mda_schedule', 'mda_eval', 'mda_runtime', 'mda_mcp_endpoint',
  'mda_tools', 'mda_backends', 'mda_permissions', 'mda_multimodal', 'mda_sandboxes',
  'mda_interpreters', 'mda_event_streaming', 'mda_streaming',
  'mda_skills', 'mda_retrieval', 'mda_context_engineering', 'mda_profiles', 'mda_subagents',
  'mda_human_in_the_loop', 'mda_rubrics', 'mda_middleware_custom', 'mcp_browser',
  // LangGraph primitives
  'langgraph_tool', 'langgraph_router', 'state_manager', 'send_map',
  'checkpoint', 'human', 'subagent',
  'prompt_chain', 'parallel_builder', 'orchestrator_worker', 'evaluator_optimizer', 'langgraph_store', 'store', 'fault_tolerance',
  'reducer_overwrite', 'command_node', 'loop_controller', 'mermaid_visualizer',
  // Code execution
  'script_py', 'script_js', 'script_vbs', 'run_exe',
  // Tools & MCP
  'mcp_tool', 'mcp_server', 'mcp_node', 'mcp',
  'http', 'database', 'readfile', 'webscraper',
  // Browser automation
  'browser_navigate', 'browser_go_back', 'browser_go_forward', 'browser_reload', 'browser_new_tab',
  'browser_click', 'browser_double_click', 'browser_right_click',
  'browser_fill', 'browser_type_slowly', 'browser_clear_fill', 'browser_press', 'browser_key_combination',
  'browser_file_upload', 'browser_check', 'browser_focus', 'browser_dropdown',
  'browser_hover', 'browser_drag',
  'browser_wait', 'browser_wait_element', 'browser_wait_network',
  'browser_get_text', 'browser_get_attribute', 'browser_get_html', 'browser_get_title', 'browser_get_url',
  'browser_screenshot', 'browser_pdf',
  'browser_eval', 'browser_cookies', 'browser_set_cookies', 'browser_clear_cookies',
  'browser_switch_frame', 'browser_alert', 'browser_use', 'browser_automation', 'browser_agent',
  // Tools & Excel
  'excel_create_workbook', 'excel_open_workbook', 'excel_save_workbook', 'excel_close_workbook',
  'excel_read_cell', 'excel_write_cell', 'excel_read_range', 'excel_write_range', 'excel_add_sheet', 'excel_delete_sheet',
  // Windows Automation
  'win_start_app', 'win_connect_app', 'win_close_app', 'win_find_window', 'win_focus_window', 'win_resize_window',
  'win_click', 'win_double_click', 'win_right_click', 'win_type_text', 'win_send_keys', 'win_get_text',
  'win_get_element_info', 'win_wait_element', 'win_dropdown_select', 'win_check', 'win_mouse_move', 'win_mouse_click',
  'win_mouse_drag', 'win_mouse_scroll', 'win_screenshot', 'win_get_clipboard', 'win_set_clipboard',
  // Data structures & Logical
  'ds_list', 'ds_dict', 'ds_string', 'ds_set', 'ds_stack_queue',
  'ds_filter', 'ds_map', 'ds_sort', 'ds_unique', 'ds_find',
  'ds_count', 'ds_group_by', 'ds_merge', 'ds_split',
  'ds_math',
  'logic_if', 'logic_switch', 'logic_compare',
  'logic_and', 'logic_or', 'logic_not',
  'logic_while', 'logic_for', 'logic_break', 'logic_continue',
  'logic_try', 'logic_wait'
];

let isRunningState = false;
let isPausedState = false;
let isStoppedState = false;
let pauseResolve = null;

function pauseWorkflow() {
  if (!isRunningState) return { success: false, message: 'No workflow is currently running' };
  isPausedState = true;
  state.broadcast('workflow_paused', { time: Date.now() });
  console.log('[Run] Workflow execution paused.');
  return { success: true, message: 'Workflow paused' };
}

function resumeWorkflow() {
  if (!isRunningState) return { success: false, message: 'No workflow is currently running' };
  isPausedState = false;
  if (pauseResolve) {
    pauseResolve();
    pauseResolve = null;
  }
  state.broadcast('workflow_resumed', { time: Date.now() });
  console.log('[Run] Workflow execution resumed.');
  return { success: true, message: 'Workflow resumed' };
}

let currentActionAbortController = null;

function stopWorkflow() {
  isStoppedState = true;
  isPausedState = false;
  if (pauseResolve) {
    pauseResolve();
    pauseResolve = null;
  }
  isRunningState = false;

  // Immediately notify Python backend to abort ongoing autonomous loops
  axios.post(`${PYTHON_BACKEND_URL}/action/stop`).catch(() => {});

  if (currentActionAbortController) {
    try {
      currentActionAbortController.abort();
    } catch (e) {}
    currentActionAbortController = null;
  }

  state.broadcast('workflow_stopped', { time: Date.now() });
  console.log('[Run] Workflow execution stopped by user.');
  return { success: true, message: 'Workflow stopped' };
}

function getExecutionStatus() {
  return {
    isRunning: isRunningState,
    isPaused: isPausedState,
    isStopped: isStoppedState
  };
}

async function runWorkflowEngine(reqBody) {
  const activeWorkflow = state.getActiveWorkflow();
  if (!activeWorkflow) {
    throw new Error('No workflow deployed yet.');
  }

  // Reset execution flags
  isRunningState = true;
  isPausedState = false;
  isStoppedState = false;
  pauseResolve = null;

  const { nodes, edges } = activeWorkflow;
  state.broadcast('workflow_start', { time: Date.now() });

  const context = {};
  const results = {};

  const executionEdges = edges.filter(e => !e.id || !e.id.startsWith('two_way_'));
  
  // Start nodes are triggers, or nodes with NO incoming unidirectional edges
  let startNodes = nodes.filter(n => n.data && (n.data.type === 'trigger' || n.data.isTrigger));
  if (startNodes.length === 0) {
    startNodes = nodes.filter(n => !executionEdges.find(e => e.target === n.id && !e.data?.bidirectional));
  }
  if (startNodes.length === 0) {
    startNodes = nodes.filter(n => !executionEdges.find(e => e.target === n.id));
  }
  if (startNodes.length === 0 && nodes.length > 0) {
    startNodes = [nodes[0]];
  }

  if (startNodes.length === 0) {
    console.log('[Run] Warning: No start nodes found.');
    isRunningState = false;
    return results;
  }

  // Use a queue to support forward-chaining and cycles!
  const queue = startNodes.map(n => ({ nodeId: n.id, fromNodeId: null, fromEdgeId: null }));
  
  const MAX_ITERATIONS = 1000;
  let iterations = 0;
  const edgeTraversals = {}; // key: `${source}->${target}`, count: number

  while (queue.length > 0 && iterations < MAX_ITERATIONS) {
    if (isStoppedState) {
      console.log('[Run] Execution loop cancelled because workflow was stopped.');
      break;
    }

    if (isPausedState) {
      console.log('[Run] Execution paused. Awaiting resume or stop...');
      await new Promise(resolve => {
        pauseResolve = resolve;
      });
      if (isStoppedState) {
        console.log('[Run] Execution stopped while paused.');
        break;
      }
    }

    iterations++;
    const currentQueueItem = queue.shift();
    const { nodeId, fromNodeId, fromEdgeId } = currentQueueItem;
    const node = nodes.find(n => n.id === nodeId);
    if (!node) continue;

    state.broadcast('node_start', { nodeId: node.id, context });
    console.log(`[Run] Executing node: ${node.data.label} (Iter: ${iterations})`);

    await new Promise(resolve => setTimeout(resolve, 600));
    if (isStoppedState) break;

    let nodeOutput = null;

    try {
      if (node.data.type === 'trigger') {
        nodeOutput = reqBody || 'Webhook received';
      } else {
        const interpolate = (val) => {
          if (typeof val === 'string') {
            if (context[val] !== undefined) return context[val];
            const exactMatch = val.match(/^(?:\[(.*?)]|\{\{(.*?)\}\})$/);
            if (exactMatch) {
              const key = exactMatch[1] || exactMatch[2];
              if (context[key] !== undefined) return context[key];
            }
            return val.replace(/(?:\[(.*?)]|\{\{(.*?)\}\})/g, (match, p1, p2) => {
              const key = p1 || p2;
              if (context[key] !== undefined) return typeof context[key] === 'object' ? JSON.stringify(context[key]) : context[key];
              return match;
            });
          }
          return val;
        };

        const interpolatedData = {};
        for (let key in node.data) {
          interpolatedData[key] = interpolate(node.data[key]);
        }

        if (node.data.type === 'chain' || node.data.type === 'llm' || node.data.label === 'Context AI') {
          // If this is an AI node, remember its provider, model, and apiKey in context for downstream agents
          if (node.data.provider) context._upstream_provider = node.data.provider;
          if (node.data.model) context._upstream_model = node.data.model;
          if (node.data.apiKey) context._upstream_api_key = node.data.apiKey;
        }

        if (['mcp_tool', 'mcp_server', 'mcp_node', 'mcp'].includes(node.data.type)) {
          context._upstream_mcp_server = node.data.mcpServer || 'excel';
          context._upstream_mcp_capabilities = node.data.mcpCapabilities;
        }

        if (['form_input', 'form_selection', 'display'].includes(node.data.type)) {
          // If there is a cycle, this prevents an infinite un-interrupted loop because it awaits user input!
          nodeOutput = await new Promise((resolve) => {
            state.addPendingForm(node.id, resolve);
            state.broadcast('form_request', { nodeId: node.id, type: node.data.type, data: interpolatedData });
          });
        } else if (ALLOWED_NODE_TYPES.includes(node.data.type)) {
          try {
            // For MCP Browser and agents: if task is empty, pull directly from the latest output or agent_task
            if (node.data.type === 'mcp_browser' && !interpolatedData.task) {
              interpolatedData.task = context.agent_task || context.task || (node.data.outputVar && context[node.data.outputVar]) || Object.values(context).reverse().find(v => typeof v === 'string' && v.length > 5);
            }

            // If prompt was left as raw unfilled variable like "[task_input.prompt]", "Task: ", or empty, provide a concrete default task
            const rawPrompt = (interpolatedData.prompt || '').trim();
            if (!rawPrompt || rawPrompt === 'Task:' || rawPrompt === 'Task: [task_input.prompt]' || rawPrompt === '[task_input.prompt]') {
              if (interpolatedData.mcpServer === 'excel' || node.data.mcpServer === 'excel') {
                interpolatedData.prompt = 'Create a monthly expense budget sheet in "workbook.xlsx" with columns: Category, Budget, and Actual. Add 3 expense rows and calculate the total SUM.';
              } else {
                interpolatedData.prompt = context.task || context.agent_task || 'Perform the requested workflow task and summarize all actions completed.';
              }
            }

            const nodeApiKey = (interpolatedData.apiKey || '').trim() || (activeWorkflow.mcpApiKey || '').trim() || (context._upstream_api_key || '').trim();
            const nodeProvider = interpolatedData.provider || activeWorkflow.mcpLlmProvider || (nodeApiKey.startsWith('nvapi-') ? 'nvidia' : 'groq');
            const nodeModel = (interpolatedData.model || '').trim() || (activeWorkflow.mcpModel || '').trim() || (context._upstream_model || '').trim();

            currentActionAbortController = new AbortController();
            const res = await axios.post(`${PYTHON_BACKEND_URL}/action/execute`, {
              type: node.data.type,
              nodeId: node.id,
              ...interpolatedData,
              provider: nodeApiKey ? (nodeApiKey.startsWith('nvapi-') ? 'nvidia' : (nodeApiKey.startsWith('gsk_') ? 'groq' : (nodeApiKey.startsWith('AIza') ? 'gemini' : nodeProvider))) : nodeProvider,
              apiKey: nodeApiKey,
              model: nodeModel,
              inputContext: context,
              mcpSupport: activeWorkflow.mcpSupport !== false,
              aiRecovery: activeWorkflow.aiRecovery !== false,
              mcpPrompt: activeWorkflow.mcpPrompt || '',
              mcpConfigYaml: activeWorkflow.mcpConfigYaml || '',
              llmProvider: activeWorkflow.mcpLlmProvider || 'groq',
              upstreamProvider: context._upstream_provider || activeWorkflow.mcpLlmProvider || 'groq',
              upstreamModel: context._upstream_model || activeWorkflow.mcpModel || '',
              upstreamApiKey: context._upstream_api_key || activeWorkflow.mcpApiKey || '',
              upstreamMcpServer: context._upstream_mcp_server
            }, {
              signal: currentActionAbortController.signal
            });
            currentActionAbortController = null;

            if (res.data && res.data.success) {
              nodeOutput = res.data.output;

              // If node is an LLM/Chain/MCP Browser node, broadcast dedicated LLM message event
              if (['chain', 'llm', 'mcp_browser', 'structured_output', 'prompt_chain'].includes(node.data.type) || node.data.provider) {
                state.broadcast('llm_message', {
                  id: `llm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                  nodeId: node.id,
                  nodeLabel: node.data.label || 'LLM Model',
                  provider: node.data.provider || activeWorkflow.mcpLlmProvider || 'groq',
                  model: node.data.model || activeWorkflow.mcpModel || '',
                  prompt: interpolatedData.prompt || interpolatedData.task || '',
                  response: typeof nodeOutput === 'object' ? JSON.stringify(nodeOutput, null, 2) : String(nodeOutput),
                  timestamp: new Date().toLocaleTimeString(),
                  type: 'response'
                });
              }
            } else {
              throw new Error(res.data.error || 'Backend execution failed');
            }
          } catch (err) {
            currentActionAbortController = null;
            if (isStoppedState || axios.isCancel(err) || err.name === 'CanceledError' || err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
              console.log(`[Run] Node execution cancelled because workflow was stopped.`);
              break;
            }
            console.error(`[Python Backend Error] Node ${node.id}:`, err.message);
            throw err;
          }
        } else {
          nodeOutput = `Mock result for ${node.data.label}`;
        }
      }

      results[node.id] = nodeOutput;
      if (node.data.outputVar) {
        context[node.data.outputVar] = nodeOutput;
      }

      state.broadcast('node_success', { nodeId: node.id, result: nodeOutput, context });
      console.log(`[Run] Completed node: ${node.data.label}`);

      // Push child nodes to the queue (considering bidirectional connections and loop guards)
      const outgoingEdges = [];
      for (const e of executionEdges) {
        if (e.source === node.id) {
          outgoingEdges.push({ ...e, currentSource: e.source, currentTarget: e.target });
        } else if (e.data && e.data.bidirectional && e.target === node.id) {
          // Guard 1: Do not immediately bounce back along the exact same bidirectional edge that just triggered this node
          if (fromNodeId === e.source && fromEdgeId === e.id) {
            continue;
          }
          outgoingEdges.push({ ...e, currentSource: e.target, currentTarget: e.source });
        }
      }
      
      const getDirection = (sourceId, targetId) => {
        const sNode = nodes.find(n => n.id === sourceId);
        const tNode = nodes.find(n => n.id === targetId);
        if (sNode && tNode) {
          const isBackward = tNode.position.x < sNode.position.x - 50 || (tNode.position.y < sNode.position.y - 100);
          return isBackward ? 'backward' : 'forward';
        }
        return 'forward';
      };

      const isSourceAiAgent = ['chain', 'llm', 'deep_agent', 'langgraph', 'prompt_chain'].includes(node.data?.type);

      const queueNextEdge = (edge) => {
        const targetNode = nodes.find(n => n.id === edge.currentTarget);
        if (!targetNode) return;

        // Guard 2: AI agents should NEVER queue upstream MCP tool provider nodes as a downstream execution step
        const isTargetMcpProvider = ['mcp_tool', 'mcp_server', 'mcp_node', 'mcp'].includes(targetNode.data?.type);
        if (isSourceAiAgent && isTargetMcpProvider) {
          return;
        }

        // Guard 3: Prevent runaway infinite loops between nodes without an explicit loop controller
        const edgeKey = `${edge.currentSource}->${edge.currentTarget}`;
        edgeTraversals[edgeKey] = (edgeTraversals[edgeKey] || 0) + 1;
        if (edgeTraversals[edgeKey] > 10) {
          const hasLoopNode = nodes.some(n => n.data?.type === 'loop_controller');
          if (!hasLoopNode) {
            console.warn(`[Run] Cycle threshold reached on ${edgeKey} (${edgeTraversals[edgeKey]} iterations). Halting cycle.`);
            return;
          }
        }

        const dir = getDirection(edge.currentSource, edge.currentTarget);
        state.broadcast('edge_traverse', { edgeId: edge.id, source: edge.currentSource, target: edge.currentTarget, direction: dir });
        queue.push({ nodeId: edge.currentTarget, fromNodeId: node.id, fromEdgeId: edge.id });
      };

      // If logic node, only queue the target of the edge that matches the boolean condition handle ('yes' or 'no')
      if (node.data.type && node.data.type.startsWith('logic_')) {
        const conditionResult = !!nodeOutput;
        const validEdges = outgoingEdges.filter(e => e.sourceHandle === (conditionResult ? 'yes' : 'no') || !e.sourceHandle);
        for (const edge of validEdges) {
          queueNextEdge(edge);
        }
      } else {
        for (const edge of outgoingEdges) {
          queueNextEdge(edge);
        }
      }

    } catch (error) {
      state.broadcast('node_error', { nodeId: node.id, error: error.message, context });
      console.error(`[Run] Error in node ${node.data.label}:`, error.message);
      // We don't throw! The error stops this specific path from continuing, but if there are other parallel paths in the queue, they continue.
    }
  }

  if (iterations >= MAX_ITERATIONS) {
    console.log('[Run] Reached max iterations! Prevented infinite loop run-away.');
  }

  isRunningState = false;
  isPausedState = false;
  state.broadcast('workflow_end', { time: Date.now(), results });
  return results;
}

module.exports = {
  runWorkflowEngine,
  pauseWorkflow,
  resumeWorkflow,
  stopWorkflow,
  getExecutionStatus
};
