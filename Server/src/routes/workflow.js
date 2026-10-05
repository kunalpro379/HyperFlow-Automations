const express = require('express');
const router = express.Router();
const state = require('../state');
const { runWorkflowEngine } = require('../services/orchestrator');

router.post('/deploy', (req, res) => {
  state.setActiveWorkflow(req.body);
  console.log(`[Deploy] Workflow deployed: ${req.body.nodes.length} nodes.`);
  res.json({ success: true, message: 'Workflow deployed and listening for webhooks.' });
});

router.post('/form-submit', (req, res) => {
  const { nodeId, result } = req.body;
  const resolveForm = state.getPendingForm(nodeId);
  if (resolveForm) {
    resolveForm(result);
    state.deletePendingForm(nodeId);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'No pending form found for this node' });
  }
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

module.exports = router;
