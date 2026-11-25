/**
 * harness.routes.js
 * Proxies all /harness/* requests to the ConnectorService (FastAPI, port 5050).
 * The SSE /harness/stream route is handled specially to pipe the chunked response.
 */

const express = require('express');
const router = express.Router();
const http = require('http');
const https = require('https');

const HARNESS_SERVICE_URL = process.env.HARNESS_SERVICE_URL || 'http://localhost:5050';

// ── Generic proxy helper ────────────────────────────────────────────────────

/**
 * Proxy a request to the ConnectorService.
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {string}  path   - path on ConnectorService (e.g. '/harness/status')
 * @param {string}  method - HTTP method
 * @param {any}     body   - request body (will be JSON-serialised)
 */
function proxyToHarness(req, res, path, method = 'GET', body = null) {
  const baseUrl = new URL(HARNESS_SERVICE_URL);
  const options = {
    hostname: baseUrl.hostname,
    port: baseUrl.port || (baseUrl.protocol === 'https:' ? 443 : 80),
    path,
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  };

  const client = baseUrl.protocol === 'https:' ? https : http;

  const proxyReq = client.request(options, (proxyRes) => {
    res.status(proxyRes.statusCode || 200);
    // Forward relevant headers
    const fwd = ['content-type', 'cache-control', 'x-request-id'];
    fwd.forEach((h) => {
      if (proxyRes.headers[h]) res.setHeader(h, proxyRes.headers[h]);
    });

    let raw = '';
    proxyRes.setEncoding('utf8');
    proxyRes.on('data', (chunk) => { raw += chunk; });
    proxyRes.on('end', () => {
      try {
        res.json(JSON.parse(raw));
      } catch {
        res.send(raw);
      }
    });
  });

  proxyReq.on('error', (err) => {
    console.error(`[harness.routes] proxy error → ${path}: ${err.message}`);
    res.status(502).json({
      success: false,
      error: 'ConnectorService unavailable',
      detail: err.message,
    });
  });

  if (body) {
    proxyReq.write(typeof body === 'string' ? body : JSON.stringify(body));
  }
  proxyReq.end();
}

// ── Existing endpoints (preserved) ─────────────────────────────────────────

router.get('/harness/status', (req, res) =>
  proxyToHarness(req, res, '/harness/status'));

router.get('/harness/models', (req, res) =>
  proxyToHarness(req, res, '/harness/models'));

router.post('/harness/model', (req, res) =>
  proxyToHarness(req, res, '/harness/model', 'POST', req.body));

router.get('/harness/hitl/pending', (req, res) =>
  proxyToHarness(req, res, '/harness/hitl/pending'));

router.post('/harness/approval', (req, res) =>
  proxyToHarness(req, res, '/harness/approval', 'POST', req.body));

// ── New endpoints ───────────────────────────────────────────────────────────

router.post('/harness/chat', (req, res) => {
  // Chat endpoint returns SSE — pipe the stream directly
  const baseUrl = new URL(HARNESS_SERVICE_URL);
  const body = JSON.stringify(req.body || {});

  const options = {
    hostname: baseUrl.hostname,
    port: baseUrl.port || (baseUrl.protocol === 'https:' ? 443 : 80),
    path: '/harness/chat',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      Accept: 'text/event-stream',
    },
  };

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const client = baseUrl.protocol === 'https:' ? https : http;
  const proxyReq = client.request(options, (proxyRes) => {
    proxyRes.pipe(res);
    proxyRes.on('end', () => res.end());
  });

  proxyReq.on('error', (err) => {
    console.error('[harness.routes] /harness/chat SSE error:', err.message);
    res.write(
      `data: ${JSON.stringify({ type: 'error', data: { message: err.message } })}\n\n`
    );
    res.end();
  });

  proxyReq.write(body);
  proxyReq.end();

  req.on('close', () => proxyReq.destroy());
});

router.post('/harness/context', (req, res) =>
  proxyToHarness(req, res, '/harness/context', 'POST', req.body));

router.get('/harness/sessions', (req, res) =>
  proxyToHarness(req, res, '/harness/sessions'));

router.delete('/harness/session/:id', (req, res) =>
  proxyToHarness(req, res, `/harness/session/${req.params.id}`, 'DELETE'));

router.get('/harness/history/:id', (req, res) =>
  proxyToHarness(req, res, `/harness/history/${req.params.id}`));

// ── SSE stream proxy ────────────────────────────────────────────────────────

router.get('/harness/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  const url = new URL('/harness/stream', HARNESS_SERVICE_URL);
  const client = url.protocol === 'https:' ? https : http;

  const harnessReq = client.request(
    url,
    { headers: { Accept: 'text/event-stream' } },
    (harnessRes) => {
      harnessRes.pipe(res);
      harnessRes.on('end', () => res.end());
    }
  );

  harnessReq.on('error', (err) => {
    console.error('[harness.routes] /harness/stream error:', err.message);
    res.write(
      `data: ${JSON.stringify({ type: 'error', data: { message: err.message } })}\n\n`
    );
    // Keep the SSE connection alive so the client can reconnect
  });

  harnessReq.end();

  req.on('close', () => harnessReq.destroy());
});

module.exports = router;
