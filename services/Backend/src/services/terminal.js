const WebSocket = require('ws');
const pty = require('node-pty');
const path = require('path');
const fs = require('fs');
const { loadProjectsDB } = require('../routes/projects'); // Access to DB loader

function setupTerminal(server) {
  const wss = new WebSocket.Server({ server, path: '/api/terminal' });

  wss.on('connection', (ws, req) => {
    const isWindows = process.platform === 'win32';
    const shell = isWindows ? 'powershell.exe' : 'bash';
    
    let cwd = process.cwd();
    try {
      const urlParams = new URLSearchParams(req.url.split('?')[1] || '');
      const projectId = urlParams.get('projectId');
      if (projectId) {
        const projects = loadProjectsDB();
        const project = projects.find(p => p.id === projectId);
        if (project) {
          cwd = path.join(project.directory, 'code');
          if (!fs.existsSync(cwd)) fs.mkdirSync(cwd, { recursive: true });
        }
      }
    } catch (err) {}

    const ptyProcess = pty.spawn(shell, [], {
      name: 'xterm-color',
      cols: 80,
      rows: 24,
      cwd: cwd,
      env: process.env
    });

    ptyProcess.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    ws.on('message', (msg) => {
      ptyProcess.write(msg.toString());
    });

    ws.on('close', () => {
      try { ptyProcess.kill(); } catch (e) {}
    });
  });

  return wss;
}

module.exports = { setupTerminal };
