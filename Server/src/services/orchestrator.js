const axios = require('axios');
const state = require('../state');

const PYTHON_BACKEND_URL = 'http://localhost:8000';

const ALLOWED_NODE_TYPES = [
  // LLM & LangChain
  'chain', 'langgraph', 'structured_output', 'document', 'text_splitter',
  'embeddings', 'retriever', 'memory',
  // LangGraph primitives
  'langgraph_tool', 'langgraph_router', 'state_manager', 'send_map',
  'checkpoint', 'human', 'subagent',
  // Code execution
  'script_py', 'script_js', 'script_vbs', 'run_exe',
  // Tools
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
  'browser_switch_frame', 'browser_alert',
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

async function runWorkflowEngine(reqBody) {
  const activeWorkflow = state.getActiveWorkflow();
  if (!activeWorkflow) {
    throw new Error('No workflow deployed yet.');
  }

  const { nodes, edges } = activeWorkflow;
  state.broadcast('workflow_start', { time: Date.now() });

  const context = {};
  const results = {};
  const nodePromises = {};

  const getOrCreatePromise = (nodeId) => {
    if (!nodePromises[nodeId]) {
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return Promise.resolve();

      const incomingEdges = edges.filter(e => e.target === nodeId);
      const parentIds = incomingEdges.map(e => e.source);

      nodePromises[nodeId] = (async () => {
        if (parentIds.length > 0) {
          await Promise.all(parentIds.map(pId => getOrCreatePromise(pId)));
        }

        state.broadcast('node_start', { nodeId: node.id, context });
        console.log(`[Run] Executing node: ${node.data.label}`);

        await new Promise(resolve => setTimeout(resolve, 600));

        let nodeOutput = null;

        try {
          if (node.data.type === 'trigger') {
            nodeOutput = reqBody || 'Webhook received';
          } else {
            const interpolate = (val) => {
              if (typeof val === 'string') {
                if (context[val] !== undefined) return context[val];
                const exactMatch = val.match(/^\[(.*?)\]$/);
                if (exactMatch && context[exactMatch[1]] !== undefined) return context[exactMatch[1]];
                return val.replace(/\[(.*?)\]/g, (match, p1) => {
                  if (context[p1] !== undefined) return typeof context[p1] === 'object' ? JSON.stringify(context[p1]) : context[p1];
                  return match;
                });
              }
              return val;
            };

            const interpolatedData = {};
            for (let key in node.data) {
              interpolatedData[key] = interpolate(node.data[key]);
            }

            if (['form_input', 'form_selection', 'display'].includes(node.data.type)) {
              nodeOutput = await new Promise((resolve) => {
                state.addPendingForm(node.id, resolve);
                state.broadcast('form_request', { nodeId: node.id, type: node.data.type, data: interpolatedData });
              });
            } else if (ALLOWED_NODE_TYPES.includes(node.data.type)) {
              try {
                const res = await axios.post(`${PYTHON_BACKEND_URL}/execute`, {
                  type: node.data.type,
                  ...interpolatedData,
                  inputContext: context
                });
                if (res.data && res.data.success) {
                  nodeOutput = res.data.output;
                } else {
                  throw new Error(res.data.error || 'Backend execution failed');
                }
              } catch (err) {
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

          state.broadcast('node_end', { nodeId: node.id, output: nodeOutput, context });
          console.log(`[Run] Completed node: ${node.data.label}`);
        } catch (error) {
          state.broadcast('node_error', { nodeId: node.id, error: error.message, context });
          console.error(`[Run] Error in node ${node.data.label}:`, error.message);
          throw error;
        }
      })();
    }
    return nodePromises[nodeId];
  };

  const leafNodes = nodes.filter(n => !edges.find(e => e.source === n.id));
  await Promise.all(leafNodes.map(n => getOrCreatePromise(n.id)));
  state.broadcast('workflow_end', { time: Date.now(), results });
  return results;
}

module.exports = { runWorkflowEngine };
