const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const baseDir = __dirname;
const backendDir = path.join(baseDir, 'Backend');
const dashboardDir = path.join(baseDir, 'AgentDashboard');

console.log('====================================================');
console.log('   HYPERFLOW DESKTOP ORCHESTRATOR (NODE.JS)');
console.log('   Starting Backend Services & Desktop Studio');
console.log('====================================================');

function isPortActive(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/stream`, () => resolve(true));
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(name, port, timeoutMs = 30000) {
  process.stdout.write(`[*] [${name}] Waiting for port ${port}...`);
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const active = await isPortActive(port);
    if (active) {
      console.log(` Ready.`);
      return true;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  console.log(` Timed out.`);
  return false;
}

// 1. Launch Node.js Backend Server on port 3000 if not already running
let backendProcess = null;

(async () => {
  const active = await isPortActive(3000);
  if (active) {
    console.log('[*] Backend Server is already active on port 3000. Reusing existing instance.');
  } else {
    console.log('[*] Starting Backend Server...');
    backendProcess = spawn('node', ['server.js'], {
      cwd: backendDir,
      shell: true,
      stdio: 'inherit',
      env: { ...process.env, PORT: '3000' }
    });

    backendProcess.on('error', (err) => {
      console.error('[!] Backend process failed to spawn:', err);
    });
  }

  await waitForPort('Backend', 3000, 15000);

  console.log('[*] Launching Hyperflow Windows Desktop Application...');
  const electronProcess = spawn('bun', ['run', 'electron', '.'], {
    cwd: dashboardDir,
    shell: true,
    stdio: 'inherit'
  });

  electronProcess.on('exit', (code) => {
    console.log(`[Hyperflow Desktop] App closed with code ${code}. Cleaning up backend...`);
    try {
      backendProcess.kill();
    } catch (e) {}
    process.exit(code || 0);
  });
})();

process.on('SIGINT', () => {
  console.log('\n[!] Shutting down Hyperflow Desktop and services...');
  try { backendProcess.kill(); } catch (e) {}
  process.exit(0);
});
