const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { loadProjectsDB } = require('./projects'); // Reuse function

// Local script execution
router.post('/local', (req, res) => {
  const { projectId, scriptName } = req.body;
  if (!projectId || !scriptName) {
    return res.status(400).json({ error: 'Missing projectId or scriptName' });
  }

  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const scriptPath = path.join(project.directory, 'code', scriptName);
  if (!fs.existsSync(scriptPath)) {
    return res.status(404).json({ error: 'Script file not found' });
  }

  const ext = path.extname(scriptName).toLowerCase();
  let cmd = '';

  if (ext === '.py') cmd = `python "${scriptPath}"`;
  else if (ext === '.js') cmd = `node "${scriptPath}"`;
  else if (ext === '.bat') cmd = `"${scriptPath}"`;
  else return res.status(400).json({ error: `Unsupported file type: ${ext}` });

  console.log(`[Execute] Running: ${cmd}`);
  exec(cmd, { cwd: path.join(project.directory, 'code') }, (error, stdout, stderr) => {
    if (error) {
      console.error(`[Execute Error] ${error.message}`);
      return res.status(500).json({ error: error.message, stderr });
    }
    res.json({ success: true, output: stdout, stderr });
  });
});

module.exports = router;
