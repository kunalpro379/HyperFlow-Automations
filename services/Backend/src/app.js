const express = require('express');
const cors = require('cors');
const path = require('path');

// Routes
const sseRoutes = require('./routes/sse.routes');
const pickerRoutes = require('./routes/picker.routes');
const workflowRoutes = require('./routes/workflow.routes');
const projectRoutes = require('./routes/project.routes');
const executeRoutes = require('./routes/execute.routes');
const agentRoutes = require('./routes/agent.routes');
const mcpRoutes = require('./routes/mcp.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// API Routes
app.use('/api', sseRoutes);
app.use('/api', pickerRoutes);
app.use('/api', workflowRoutes);
app.use('/webhook', workflowRoutes); // for /webhook/trigger
app.use('/api', projectRoutes);
app.use('/api', executeRoutes);
app.use('/api', agentRoutes);
app.use('/api', mcpRoutes);


// Serve Frontend
const frontendDist = path.resolve(__dirname, '../../../apps/AgentDashboard/dist');
app.use(express.static(frontendDist));
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

module.exports = app;
