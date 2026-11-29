const express = require('express');
const router = express.Router();
const state = require('../services/state.service');
const { broadcast } = require('../services/sse.service');
const axios = require('axios');
const PYTHON_BACKEND_URL = 'http://localhost:8000';

router.post('/deploy', (req, res) => {
  state.setActiveWorkflow(req.body);
  res.json({ success: true, message: 'Workflow deployed.' });
});

router.post('/form-submit', (req, res) => {
  const { nodeId, result } = req.body;
  const pendingForms = state.getPendingForms();
  if (pendingForms[nodeId]) {
    pendingForms[nodeId](result);
    state.removePendingForm(nodeId);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'No pending form found' });
  }
});

router.post('/trigger', async (req, res) => {
  const activeWorkflow = state.getActiveWorkflow();
  if (!activeWorkflow) return res.status(400).json({ error: 'No workflow deployed.' });

  const { nodes, edges } = activeWorkflow;
  broadcast('workflow_start', { time: Date.now() });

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
        try {
          if (parentIds.length > 0) await Promise.all(parentIds.map(pId => getOrCreatePromise(pId)));
        } catch (parentErr) {
          throw parentErr;
        }

        broadcast('node_start', { nodeId: node.id, context });
        await new Promise(resolve => setTimeout(resolve, 600));

        let nodeOutput = null;
        try {
          if (node.data.type === 'trigger') {
            nodeOutput = req.body || 'Webhook received';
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
            for (let key in node.data) interpolatedData[key] = interpolate(node.data[key]);

            if (['form_input', 'form_selection', 'display'].includes(node.data.type)) {
              nodeOutput = await new Promise((resolve) => {
                state.addPendingForm(node.id, resolve);
                broadcast('form_request', { nodeId: node.id, type: node.data.type, data: interpolatedData });
              });
            } else if ([
              'chain', 'langgraph', 'structured_output', 'document', 'text_splitter', 'embeddings', 'retriever', 'memory',
              'langgraph_tool', 'langgraph_router', 'state_manager', 'send_map', 'checkpoint', 'human', 'subagent',
              'script_py', 'script_js', 'script_vbs', 'run_exe', 'http', 'database', 'readfile', 'webscraper',
              'mcp_tool', 'mcp_server', 'mcp_node', 'mcp',
              'browser_navigate', 'browser_go_back', 'browser_go_forward', 'browser_reload', 'browser_new_tab',
              'browser_click', 'browser_double_click', 'browser_right_click', 'browser_fill', 'browser_type_slowly', 'browser_clear_fill', 'browser_press', 'browser_key_combination',
              'browser_file_upload', 'browser_check', 'browser_focus', 'browser_dropdown',
              'browser_extract_text', 'browser_extract_html', 'browser_extract_table', 'browser_extract_list',
              'browser_extract_links', 'browser_get_attribute', 'browser_get_all_attributes',
              'browser_wait', 'browser_wait_for_url', 'browser_wait_for_load', 'browser_wait_for_response',
              'browser_element_exists', 'browser_count_elements', 'browser_hover', 'browser_scroll', 'browser_scroll_to', 'browser_drag_drop',
              'browser_screenshot', 'browser_execute_js', 'browser_page_info', 'browser_submit_form',
              'browser_handle_dialog', 'browser_highlight', 'browser_intercept_request', 'browser_set_viewport', 'browser_emulate_device',
              'browser_get_cookies', 'browser_set_cookie', 'browser_clear_cookies', 'browser_close', 'browser_automation',
              'util_get_datetime', 'util_format_datetime', 'util_time_math', 'ds_extract_json', 'ds_merge_objects', 'ds_filter_list',
              'logic_if_else', 'logic_regex_match', 'logic_loop_array'
            ].includes(node.data.type) || node.data.type.startsWith('win_') || node.data.type.startsWith('excel_') || node.data.type.startsWith('ds_') || node.data.type.startsWith('logic_')) {
              const pyRes = await axios.post(`${PYTHON_BACKEND_URL}/action/execute`, { ...interpolatedData, inputContext: context });
              if (pyRes.data.success) {
                nodeOutput = pyRes.data.output;
              } else throw new Error(pyRes.data.error || 'Python execution failed');
            } else {
              nodeOutput = 'Action completed.';
            }
          }

          if (node.data.outputVar && nodeOutput) context[node.data.outputVar] = nodeOutput;
          results[node.id] = { success: true, output: nodeOutput };
          broadcast('node_success', { nodeId: node.id, result: nodeOutput, context });
          return nodeOutput;
        } catch (err) {
          broadcast('node_error', { nodeId: node.id, error: err.message, context });
          throw err;
        }
      })();
    }
    return nodePromises[nodeId];
  };

  try {
    await Promise.all(nodes.map(n => getOrCreatePromise(n.id)));
    broadcast('workflow_end', { success: true });
    res.json({ success: true, results });
  } catch (error) {
    broadcast('workflow_end', { success: false, error: error.message });
    res.status(500).json({ success: false, error: 'Workflow execution halted.' });
  }
});
module.exports = router;