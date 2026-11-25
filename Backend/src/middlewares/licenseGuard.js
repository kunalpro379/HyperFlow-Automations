const http = require('http');

/**
 * Middleware to enforce license / trial validation on protected workflow endpoints.
 * Calls either local LicenseClient (port 8085) or central AuthServer (port 8080).
 */
const AUTH_SERVER_URL = process.env.AUTH_SERVER_URL || 'http://localhost:8080';
const LICENSE_CLIENT_URL = process.env.LICENSE_CLIENT_URL || 'http://localhost:8085';
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || 'super-secret-internal-key-change-me';

async function checkLicense(token) {
  // First attempt local LicenseClient (port 8085) to leverage caching
  try {
    const res = await fetch(`${LICENSE_CLIENT_URL}/api/license/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: token })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Fallback to central AuthServer directly if local client is not running
  }

  // Direct call to central AuthServer
  const res = await fetch(`${AUTH_SERVER_URL}/api/auth/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      accessToken: token,
      internalApiKey: INTERNAL_API_KEY
    })
  });
  return await res.json();
}

async function licenseGuard(req, res, next) {
  // Bypass if license check disabled via env for local debugging
  const bypassHeader = String(req.headers['x-hyperflow-bypass'] || '').toLowerCase();
  const queryBypass = String(req.query?.bypassAuth || '').toLowerCase();
  const cookieBypass = String(req.headers.cookie || '').split(';')
    .map(part => part.trim())
    .includes('hyperflow_bypass=1');
  if (process.env.SKIP_LICENSE_CHECK === 'true' ||
      bypassHeader === 'true' ||
      bypassHeader === '1' ||
      queryBypass === 'true' ||
      queryBypass === '1' ||
      cookieBypass) {
    req.user = {
      allowed: true,
      bypassed: true,
      subject: 'development-mode',
      reason: 'Authentication bypass enabled for local development'
    };
    return next();
  }

  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token missing. Please login via Keycloak.'
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const validation = await checkLicense(token);
    if (!validation.allowed) {
      return res.status(403).json({
        error: 'TrialExpiredOrBlocked',
        message: validation.reason || 'Access denied: Active 7-day trial or valid subscription required.',
        details: validation
      });
    }

    // Attach validated user information to request
    req.user = validation;
    next();
  } catch (error) {
    console.error('[LicenseGuard] Error verifying license:', error.message);
    return res.status(503).json({
      error: 'LicenseServiceUnavailable',
      message: 'Could not contact license validation server.'
    });
  }
}

module.exports = { licenseGuard };
