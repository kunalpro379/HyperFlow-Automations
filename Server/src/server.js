const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');

const projectsRoute = require('./routes/projects').router;
const streamRoute = require('./routes/stream');
const pickerRoute = require('./routes/picker');
const workflowRoute = require('./routes/workflow');
const executionRoute = require('./routes/execution');

const { setupTerminal } = require('./services/terminal');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// Setup WebSocket PTY Terminal
setupTerminal(server);

// Routes
app.use('/api/stream', streamRoute);
app.use('/api/projects', projectsRoute);
app.use('/api', pickerRoute);
app.use('/api', executionRoute);
app.use('/api', workflowRoute);
app.use('/webhook', workflowRoute);

// Serve Frontend
app.use(express.static(path.join(__dirname, '../../AgentDashboard/dist')));
app.get('*', (req, res) => {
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
