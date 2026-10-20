const express = require('express');
const router = express.Router();

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000';

// GET all MCP servers
router.get('/mcp/servers', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/servers`);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST toggle MCP server
router.post('/mcp/toggle', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST update MCP settings
router.post('/mcp/settings', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST add new MCP server
router.post('/mcp/add', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST delete MCP server
router.post('/mcp/delete', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST execute MCP tool
router.post('/mcp/execute', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST toggle ALL MCP servers (global MCP support toggle)
router.post('/mcp/toggle-all', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/toggle-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST get dynamic tools for an MCP server
router.post('/mcp/tools', async (req, res) => {
  try {
    const response = await fetch(`${BACKEND_URL}/mcp/tools`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
