const express = require('express');
const router = express.Router();
const state = require('../state');

let pickerState = 'idle';

router.post('/activate-picker', (req, res) => {
  const { nodeId } = req.body || {};
  console.log(`[Picker] Dashboard activated picker for node: ${nodeId ? nodeId : 'global (topbar)'}`);
  pickerState = 'pending';
  state.broadcast('activate_picker', { nodeId: nodeId || null });
  res.json({ success: true });
});

router.post('/deactivate-picker', (req, res) => {
  console.log('[Picker] Dashboard deactivated picker.');
  pickerState = 'idle';
  state.broadcast('deactivate_picker', {});
  res.json({ success: true });
});

router.post('/picker-status', (req, res) => {
  const { status, tabUrl, message } = req.body || {};
  pickerState = status || 'idle';
  console.log(`[Picker] Status update: ${status} ${tabUrl ? '→ ' + tabUrl : ''}`);
  state.broadcast('picker_status', { status, tabUrl: tabUrl || null, message: message || null });
  res.json({ success: true });
});

router.post('/element-picker', (req, res) => {
  const { selector, label, tagName, nodeId } = req.body;
  if (!selector) return res.status(400).json({ success: false, error: 'selector is required' });

  console.log(`[Picker] Element picked: "${selector}" label="${label}" node=${nodeId}`);
  pickerState = 'idle';
  state.broadcast('element_picked', { selector, label, tagName, nodeId });
  state.broadcast('picker_status', { status: 'idle' });
  res.json({ success: true });
});

module.exports = router;
