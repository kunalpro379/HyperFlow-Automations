const express = require('express');
const router = express.Router();
const state = require('../state');
const { runWorkflowEngine, pauseWorkflow, resumeWorkflow, stopWorkflow, getExecutionStatus } = require('../services/orchestrator');

router.post('/deploy', (req, res) => {
  state.setActiveWorkflow(req.body);
  console.log(`[Deploy] Workflow deployed: ${req.body.nodes.length} nodes.`);
  res.json({ success: true, message: 'Workflow deployed and listening for webhooks.' });
});

router.post('/human-ask', (req, res) => {
  const { nodeId, type, data } = req.body;
  console.log(`[Human-in-the-Loop] Triggering dashboard popup: "${data?.question || 'Clarification needed'}"`);
  state.broadcast('form_request', {
    nodeId: nodeId || 'mcp_agent_hitl',
    type: type || 'human_in_the_loop',
    data: data || {}
  });
  res.json({ success: true, message: 'Broadcasted to dashboard.' });
});

router.post('/form-submit', async (req, res) => {
  const { nodeId, result } = req.body;
  
  // Forward response directly to Python backend so waiting agents resume immediately
  try {
    const axios = require('axios');
    await axios.post('http://localhost:8000/action/reply', { message: typeof result === 'object' ? JSON.stringify(result) : String(result) });
  } catch (err) {
    // Python may or may not be waiting on this specific port, ignore error
  }

  const resolveForm = state.getPendingForm(nodeId);
  if (resolveForm) {
    resolveForm(result);
    state.deletePendingForm(nodeId);
  }
  res.json({ success: true });
});

router.post('/trigger', async (req, res) => {
  try {
    const results = await runWorkflowEngine(req.body);
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Allow triggering via GET as well for simple webhooks
router.get('/trigger', async (req, res) => {
  try {
    const results = await runWorkflowEngine(req.query);
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run directly from dashboard
router.post('/run', async (req, res) => {
  try {
    const results = await runWorkflowEngine(req.body || {});
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Pause running workflow
router.post('/pause', (req, res) => {
  const result = pauseWorkflow();
  res.json(result);
});

// Resume paused workflow
router.post('/resume', (req, res) => {
  const result = resumeWorkflow();
  res.json(result);
});

// Stop running workflow immediately
router.post('/stop', (req, res) => {
  const result = stopWorkflow();
  res.json(result);
});

// Get current execution status
router.get('/status', (req, res) => {
  res.json(getExecutionStatus());
});

module.exports = router;
