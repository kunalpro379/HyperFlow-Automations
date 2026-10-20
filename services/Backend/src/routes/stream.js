const express = require('express');
const router = express.Router();
const state = require('../state');

router.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  res.write('event: connected\ndata: {}\n\n');

  const clientId = Date.now();
  const sseClients = state.getSseClients();
  sseClients.push({ id: clientId, res });
  state.setSseClients(sseClients);

  const heartbeat = setInterval(() => {
    try { res.write('event: ping\ndata: {}\n\n'); } catch (e) {}
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    state.setSseClients(state.getSseClients().filter(c => c.id !== clientId));
    console.log(`[SSE] Client ${clientId} disconnected. Active: ${state.getSseClients().length}`);
  });

  console.log(`[SSE] Client ${clientId} connected. Active: ${state.getSseClients().length}`);
});

router.post('/broadcast', (req, res) => {
  const { event, data } = req.body;
  if (event) {
    state.broadcast(event, data);
  }
  res.json({ success: true });
});

module.exports = router;
