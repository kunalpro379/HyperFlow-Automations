const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');

const projectsRoute = require('./routes/projects').router;
const streamRoute = require('./routes/stream');
const pickerRoute = require('./routes/picker');
const workflowRoute = require('./routes/workflow');
const executionRoute = require('./routes/execution');
const mcpRoutes = require('./routes/mcp.routes');

const { setupTerminal } = require('./services/terminal');
const { licenseGuard } = require('./middlewares/licenseGuard');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

const server = http.createServer(app);

// Setup WebSocket PTY Terminal
setupTerminal(server);

// Routes
app.use('/api/stream', streamRoute);
app.use('/api/projects', projectsRoute);
app.use('/api', pickerRoute);

// Public endpoints for agent-to-human interaction and webhooks
app.post('/api/human-ask', (req, res) => {
  const { nodeId, type, data } = req.body;
  console.log(`[Human-in-the-Loop] Triggering dashboard popup: "${data?.question || 'Clarification needed'}"`);
  const state = require('./state');
  state.broadcast('form_request', {
    nodeId: nodeId || 'mcp_agent_hitl',
    type: type || 'human_in_the_loop',
    data: data || {}
  });
  res.json({ success: true, message: 'Broadcasted to dashboard.' });
});

// ── Harness Agent & ConnectorService Proxy Endpoints ─────────────────────────
const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:8000';
const HARNESS_CONNECTOR_URL = process.env.HARNESS_CONNECTOR_URL || 'http://127.0.0.1:5050';
const axios = require('axios');

async function harnessProxy(method, endpoint, data = null, timeout = 45000) {
  try {
    const url5050 = `${HARNESS_CONNECTOR_URL}${endpoint}`;
    if (method === 'get') {
      return await axios.get(url5050, { timeout });
    } else {
      return await axios.post(url5050, data, { timeout });
    }
  } catch (err5050) {
    const url8000 = `${PYTHON_BACKEND_URL}${endpoint}`;
    if (method === 'get') {
      return await axios.get(url8000, { timeout });
    } else {
      return await axios.post(url8000, data, { timeout });
    }
  }
}

app.get('/api/harness/status', async (req, res) => {
  try {
    const r = await harnessProxy('get', '/harness/status', null, 5000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

app.get('/api/harness/models', async (req, res) => {
  try {
    const r = await harnessProxy('get', '/harness/models', null, 5000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

app.post('/api/harness/model', async (req, res) => {
  try {
    const r = await harnessProxy('post', '/harness/model', req.body, 5000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

app.get('/api/harness/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const http = require('http');
  const proxyReq = http.request({
    hostname: '127.0.0.1',
    port: 5050,
    path: '/harness/stream',
    method: 'GET',
    headers: req.headers
  }, (proxyRes) => {
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    res.write(`data: ${JSON.stringify({ type: 'heartbeat' })}\n\n`);
    res.end();
  });

  req.on('close', () => {
    proxyReq.destroy();
  });
});

app.post('/api/harness/chat', async (req, res) => {
  try {
    const r = await harnessProxy('post', '/harness/chat', req.body, 60000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

app.post('/api/harness/approval', async (req, res) => {
  try {
    const r = await harnessProxy('post', '/harness/approval', req.body, 5000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

app.get('/api/harness/hitl/pending', async (req, res) => {
  try {
    const r = await harnessProxy('get', '/harness/hitl/pending', null, 5000);
    res.json(r.data);
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

// Protected routes requiring 7-day trial or active license
app.use('/api', licenseGuard, executionRoute);
app.use('/api', licenseGuard, workflowRoute);
app.use('/webhook', workflowRoute);
app.use('/api', licenseGuard, mcpRoutes);


// Serve Frontend - support both development and production layouts
const dashboardDist = path.join(__dirname, '../../AgentDashboard/dist');
const dashboardDistAlt = path.join(__dirname, '../../../apps/AgentDashboard/dist');
const frontendPath = require('fs').existsSync(dashboardDist) ? dashboardDist : dashboardDistAlt;

console.log('[Backend] Serving frontend from:', frontendPath);
app.use(express.static(frontendPath));

// SPA fallback - serve index.html for all non-API routes
app.use((req, res, next) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/webhook')) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  } else {
    next();
  }
});

server.listen(PORT, () => {
  console.log(`\n[Server] Node.js Server running on http://localhost:${PORT}`);
  console.log(`[Server] SSE stream:       GET  /api/stream`);
  console.log(`[Server] Element Picker:   POST /api/element-picker`);
  console.log(`[Server] Deploy:           POST /api/deploy`);
  console.log(`[Server] Run Workflow:     POST /webhook/trigger`);
  console.log(`[Server] Projects:         GET  /api/projects`);
  console.log(`[Server] Execute Script:   POST /api/execute-script\n`);
});
