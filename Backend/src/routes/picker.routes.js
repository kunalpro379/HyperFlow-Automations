const express = require('express');
const router = express.Router();
const axios = require('axios');
const { broadcast } = require('../services/sse.service');

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:8000';
let pickerState = 'idle';

router.post('/activate-picker', (req, res) => {
  const { nodeId } = req.body || {};
  pickerState = 'pending';
  broadcast('activate_picker', { nodeId: nodeId || null });
  res.json({ success: true });
});

router.post('/activate-live-record', (req, res) => {
  pickerState = 'live';
  broadcast('activate_live_record', {});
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
  const { selector, label, tagName, nodeId, candidates, optimized, metadata, playwrightCode } = req.body;
  if (!selector) return res.status(400).json({ success: false, error: 'selector is required' });

  pickerState = 'idle';
  broadcast('element_picked', {
    selector,
    label,
    tagName,
    nodeId,
    candidates: candidates || [],
    optimized: optimized || null,
    metadata: metadata || null,
    playwrightCode: playwrightCode || null
  });
  broadcast('picker_status', { status: 'idle' });
  res.json({ success: true });
});

router.post('/live-record', (req, res) => {
  broadcast('live_record_node', req.body);
  res.json({ success: true });
});

// ── Browser Automation Actions & CodeGen Proxy Endpoints ──────────────────────

router.get('/browser/actions', async (req, res) => {
  try {
    const pyRes = await axios.get(`${PYTHON_BACKEND_URL}/browser/actions`, { timeout: 5000 });
    res.json(pyRes.data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/browser/codegen', async (req, res) => {
  try {
    const pyRes = await axios.post(`${PYTHON_BACKEND_URL}/browser/codegen`, req.body, { timeout: 10000 });
    res.json(pyRes.data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/browser/session/:sessionId/script', async (req, res) => {
  try {
    const pyRes = await axios.get(`${PYTHON_BACKEND_URL}/browser/session/${req.params.sessionId}/script`, { timeout: 5000 });
    res.json(pyRes.data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/browser/selector/optimize', async (req, res) => {
  try {
    const pyRes = await axios.post(`${PYTHON_BACKEND_URL}/browser/selector/optimize`, req.body, { timeout: 5000 });
    res.json(pyRes.data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
