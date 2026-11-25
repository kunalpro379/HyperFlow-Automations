const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const PROJECTS_DB = path.join(__dirname, '../projects.json');

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}

router.post('/execute-script', (req, res) => {
  const { files, command, projectId } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  let workDir;
  if (projectId) {
    const projects = loadProjectsDB();
    const project = projects.find(p => p.id === projectId);
    if (project) workDir = path.join(project.directory, 'code');
  }
  if (!workDir) {
    workDir = path.join(__dirname, '../temp_exec_' + Date.now());
  }
  fs.mkdirSync(workDir, { recursive: true });

  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(workDir, filename), content, 'utf8');
  }

  exec(command, { cwd: workDir, timeout: 30000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
    if (!projectId) fs.rm(workDir, { recursive: true, force: true }, () => {});
    if (error && !stdout) return res.json({ error: stderr || stdout || error.message });
    res.json({ output: stdout + (stderr ? '\n[stderr]\n' + stderr : '') });
  });
});

router.post('/docker/run', (req, res) => {
  const { files, command } = req.body;
  if (!files || !command) return res.status(400).json({ error: 'Missing files or command' });

  const tempDir = path.join(__dirname, '../temp_workspace_' + Date.now());
  try {
    fs.mkdirSync(tempDir);
    for (const [filename, content] of Object.entries(files)) {
      fs.writeFileSync(path.join(tempDir, filename), content);
    }
    const normalizedPath = tempDir.replace(/\\/g, '/');
    const dockerCmd = `docker run --rm -v "${normalizedPath}:/workspace" -w /workspace universal-runner bash -c "${command}"`;

    exec(dockerCmd, { timeout: 30000 }, (error, stdout, stderr) => {
      fs.rm(tempDir, { recursive: true, force: true }, () => {});
      if (error) return res.json({ error: stderr || stdout || error.message });
      res.json({ output: stdout });
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});
module.exports = router;