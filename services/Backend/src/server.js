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

// Protected routes requiring 7-day trial or active license
app.use('/api', licenseGuard, executionRoute);
app.use('/api', licenseGuard, workflowRoute);
app.use('/webhook', workflowRoute);
app.use('/api', licenseGuard, mcpRoutes);


// Serve Frontend
app.use(express.static(path.join(__dirname, '../../AgentDashboard/dist')));
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, '../../AgentDashboard/dist/index.html'));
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
