const express = require('express');
const router = express.Router();
const { broadcast } = require('../services/sse.service');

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
  const { selector, label, tagName, nodeId } = req.body;
  if (!selector) return res.status(400).json({ success: false, error: 'selector is required' });

  pickerState = 'idle';
  broadcast('element_picked', { selector, label, tagName, nodeId });
  broadcast('picker_status', { status: 'idle' });
  res.json({ success: true });
});

router.post('/live-record', (req, res) => {
  broadcast('live_record_node', req.body);
  res.json({ success: true });
});
module.exports = router;