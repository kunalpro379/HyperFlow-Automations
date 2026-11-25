const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const axios = require('axios');
const { loadProjectsDB } = require('./projects');

const PYTHON_BACKEND_URL = 'http://localhost:8000';

// Docker Code Execution Bridge
router.post('/docker/run', (req, res) => {
  const { files, command } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  const tempDir = path.join(__dirname, '..', '..', 'temp_workspace_' + Date.now());
  
  try {
    fs.mkdirSync(tempDir);
    for (const [filename, content] of Object.entries(files)) {
      fs.writeFileSync(path.join(tempDir, filename), content);
    }

    const normalizedPath = tempDir.replace(/\\/g, '/');
    const dockerCmd = `docker run --rm -v "${normalizedPath}:/workspace" -w /workspace universal-runner bash -c "${command}"`;

    exec(dockerCmd, { timeout: 30000 }, (error, stdout, stderr) => {
      fs.rm(tempDir, { recursive: true, force: true }, () => {});

      if (error) {
        return res.json({ error: stderr || stdout || error.message });
      }
      res.json({ output: stdout });
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to prepare workspace or execute docker.' });
  }
});

// Local Script Execution
router.post('/execute-script', (req, res) => {
  const { files, command, projectId, activeFile } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  let workDir;
  if (projectId) {
    const projects = loadProjectsDB();
    const project = projects.find(p => p.id === projectId);
    if (project) {
      workDir = path.join(project.directory, 'code');
    }
  }
  
  if (!workDir) {
    workDir = path.join(__dirname, '..', '..', 'temp_exec_' + Date.now());
    fs.mkdirSync(workDir, { recursive: true });
  } else {
    fs.mkdirSync(workDir, { recursive: true });
  }

  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(workDir, filename), content, 'utf8');
  }

  console.log(`[Execute] Running: ${command} in ${workDir}`);

  exec(command, { cwd: workDir, timeout: 30000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
    if (!projectId) {
      fs.rm(workDir, { recursive: true, force: true }, () => {});
    }
    
    if (error && !stdout) {
      return res.json({ error: stderr || stdout || error.message });
    }
    res.json({ output: stdout + (stderr ? '\n[stderr]\n' + stderr : '') });
  });
});

// Agent Chat
router.post('/agent/chat', async (req, res) => {
  const { message, history } = req.body;
  
  try {
    const pyRes = await axios.post(`${PYTHON_BACKEND_URL}/agent/chat`, { message, history });
    res.json(pyRes.data);
  } catch (err) {
    res.json({ response: `I received your message: "${message}". To enable full Gemini AI responses, please make sure the Python backend is running on port 8000.` });
  }
});

module.exports = router;
