const express = require('express');
const router = express.Router();
const state = require('../services/state.service');

router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  res.write('event: connected\ndata: {}\n\n');

  const clientId = Date.now();
  state.addSseClient({ id: clientId, res });

  req.on('close', () => {
    state.removeSseClient(clientId);
    console.log(`[SSE] Client ${clientId} disconnected. Active: ${state.getSseClients().length}`);
  });

  console.log(`[SSE] Client ${clientId} connected. Active: ${state.getSseClients().length}`);
});
module.exports = router;