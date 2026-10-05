const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

const files = {
  'routes/sse.routes.js': `const express = require('express');
const router = express.Router();
const state = require('../services/state.service');

router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  res.write('event: connected\\ndata: {}\\n\\n');

  const clientId = Date.now();
  state.addSseClient({ id: clientId, res });

  req.on('close', () => {
    state.removeSseClient(clientId);
    console.log(\`[SSE] Client \${clientId} disconnected. Active: \${state.getSseClients().length}\`);
  });

  console.log(\`[SSE] Client \${clientId} connected. Active: \${state.getSseClients().length}\`);
});
module.exports = router;`,

  'routes/picker.routes.js': `const express = require('express');
const router = express.Router();
const { broadcast } = require('../services/sse.service');

let pickerState = 'idle';

router.post('/activate-picker', (req, res) => {
  const { nodeId } = req.body || {};
  pickerState = 'pending';
  broadcast('activate_picker', { nodeId: nodeId || null });
  res.json({ success: true });
});

router.post('/deactivate-picker', (req, res) => {
  pickerState = 'idle';
  broadcast('deactivate_picker', {});
  res.json({ success: true });
});

router.post('/picker-status', (req, res) => {
  const { status, tabUrl, message } = req.body || {};
  pickerState = status || 'idle';
  broadcast('picker_status', { status, tabUrl: tabUrl || null, message: message || null });
  res.json({ success: true });
});

router.post('/element-picker', (req, res) => {
  const { selector, label, tagName, nodeId } = req.body;
  if (!selector) return res.status(400).json({ success: false, error: 'selector is required' });

  pickerState = 'idle';
  broadcast('element_picked', { selector, label, tagName, nodeId });
  broadcast('picker_status', { status: 'idle' });
  res.json({ success: true });
});
module.exports = router;`,

  'routes/workflow.routes.js': `const express = require('express');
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
        if (parentIds.length > 0) await Promise.all(parentIds.map(pId => getOrCreatePromise(pId)));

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
                const exactMatch = val.match(/^\\[(.*?)\\]$/);
                if (exactMatch && context[exactMatch[1]] !== undefined) return context[exactMatch[1]];
                return val.replace(/\\[(.*?)\\]/g, (match, p1) => {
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
              'browser_navigate', 'browser_go_back', 'browser_go_forward', 'browser_reload', 'browser_new_tab',
              'browser_click', 'browser_double_click', 'browser_right_click', 'browser_fill', 'browser_type_slowly', 'browser_clear_fill', 'browser_press', 'browser_key_combination',
              'browser_file_upload', 'browser_check', 'browser_focus', 'browser_dropdown',
              'browser_extract_text', 'browser_extract_html', 'browser_extract_table', 'browser_extract_list',
              'browser_extract_links', 'browser_get_attribute', 'browser_get_all_attributes',
              'browser_wait', 'browser_wait_for_url', 'browser_wait_for_load', 'browser_wait_for_response',
              'browser_element_exists', 'browser_count_elements', 'browser_hover', 'browser_scroll', 'browser_scroll_to', 'browser_drag_drop',
              'browser_screenshot', 'browser_execute_js', 'browser_page_info', 'browser_submit_form',
              'browser_handle_dialog', 'browser_highlight', 'browser_intercept_request', 'browser_set_viewport', 'browser_emulate_device',
              'browser_get_cookies', 'browser_set_cookie', 'browser_clear_cookies', 'browser_close',
              'util_get_datetime', 'util_format_datetime', 'util_time_math', 'ds_extract_json', 'ds_merge_objects', 'ds_filter_list',
              'logic_if_else', 'logic_regex_match', 'logic_loop_array'
            ].includes(node.data.type) || node.data.type.startsWith('win_') || node.data.type.startsWith('excel_') || node.data.type.startsWith('ds_') || node.data.type.startsWith('logic_')) {
              const pyRes = await axios.post(\`\${PYTHON_BACKEND_URL}/action/execute\`, { ...interpolatedData, inputContext: context });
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
module.exports = router;`,

  'routes/project.routes.js': `const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const DEFAULT_PROJECTS_DIR = path.join(__dirname, '../../Project');
const PROJECTS_DB = path.join(__dirname, '../projects.json');

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}
function saveProjectsDB(data) {
  fs.writeFileSync(PROJECTS_DB, JSON.stringify(data, null, 2));
}

router.get('/projects', (req, res) => {
  res.json({ projects: loadProjectsDB() });
});

router.post('/projects/create', (req, res) => {
  const { name, directory, description } = req.body; // updated for new fields
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const baseDir = directory || DEFAULT_PROJECTS_DIR;
  const safeDir = path.join(baseDir, name.replace(/[^a-zA-Z0-9_\\- ]/g, '_'));

  try {
    if (!fs.existsSync(safeDir)) {
      fs.mkdirSync(safeDir, { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'workflows'), { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'code'), { recursive: true });
      fs.writeFileSync(path.join(safeDir, 'README.md'), \`# \${name}\\n\\n\${description || 'KFusion Workflow Project'}\\n\`);
    }
    
    const project = {
      id: Date.now().toString(),
      name,
      description,
      directory: safeDir,
      createdAt: new Date().toISOString(),
      workflows: [],
      code: []
    };

    const projects = loadProjectsDB();
    projects.unshift(project);
    saveProjectsDB(projects);

    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/projects/:id', (req, res) => {
  const projects = loadProjectsDB();
  const filtered = projects.filter(p => p.id !== req.params.id);
  saveProjectsDB(filtered);
  res.json({ success: true });
});

router.post('/projects/code/save', (req, res) => {
  const { projectId, files } = req.body;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const codeDir = path.join(project.directory, 'code');
  try {
    fs.mkdirSync(codeDir, { recursive: true });
    for (const [filename, content] of Object.entries(files || {})) {
      fs.writeFileSync(path.join(codeDir, filename), content, 'utf8');
    }
    project.code = Object.keys(files || {}).map(name => ({ name }));
    saveProjectsDB(projects);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;`,

  'routes/execute.routes.js': `const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const PROJECTS_DB = path.join(__dirname, '../projects.json');

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}

router.post('/execute-script', (req, res) => {
  const { files, command, projectId } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  let workDir;
  if (projectId) {
    const projects = loadProjectsDB();
    const project = projects.find(p => p.id === projectId);
    if (project) workDir = path.join(project.directory, 'code');
  }
  if (!workDir) {
    workDir = path.join(__dirname, '../temp_exec_' + Date.now());
  }
  fs.mkdirSync(workDir, { recursive: true });

  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(workDir, filename), content, 'utf8');
  }

  exec(command, { cwd: workDir, timeout: 30000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
    if (!projectId) fs.rm(workDir, { recursive: true, force: true }, () => {});
    if (error && !stdout) return res.json({ error: stderr || stdout || error.message });
    res.json({ output: stdout + (stderr ? '\\n[stderr]\\n' + stderr : '') });
  });
});

router.post('/docker/run', (req, res) => {
  const { files, command } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  const tempDir = path.join(__dirname, '../temp_workspace_' + Date.now());
  try {
    fs.mkdirSync(tempDir);
    for (const [filename, content] of Object.entries(files)) {
      fs.writeFileSync(path.join(tempDir, filename), content);
    }
    const normalizedPath = tempDir.replace(/\\\\/g, '/');
    const dockerCmd = \`docker run --rm -v "\${normalizedPath}:/workspace" -w /workspace universal-runner bash -c "\${command}"\`;

    exec(dockerCmd, { timeout: 30000 }, (error, stdout, stderr) => {
      fs.rm(tempDir, { recursive: true, force: true }, () => {});
      if (error) return res.json({ error: stderr || stdout || error.message });
      res.json({ output: stdout });
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});
module.exports = router;`,

  'routes/agent.routes.js': `const express = require('express');
const router = express.Router();
const axios = require('axios');
const PYTHON_BACKEND_URL = 'http://localhost:8000';

router.post('/agent/chat', async (req, res) => {
  const { message, history } = req.body;
  try {
    const pyRes = await axios.post(\`\${PYTHON_BACKEND_URL}/agent/chat\`, { message, history });
    res.json(pyRes.data);
  } catch (err) {
    res.json({ response: \`I received your message: "\${message}". To enable full Gemini AI responses, please make sure the Python backend is running.\` });
  }
});
module.exports = router;`
};

for (const [relPath, content] of Object.entries(files)) {
  fs.writeFileSync(path.join(srcDir, relPath), content);
}
console.log('Routes generated');
