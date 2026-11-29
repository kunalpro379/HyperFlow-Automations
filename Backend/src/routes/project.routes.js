const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const DEFAULT_PROJECTS_DIR = path.join(__dirname, '../../Project');
const PROJECTS_DB = path.join(__dirname, '../projects.json');

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}
function saveProjectsDB(data) {
  fs.writeFileSync(PROJECTS_DB, JSON.stringify(data, null, 2));
}

router.get('/projects', (req, res) => {
  res.json({ projects: loadProjectsDB() });
});

router.post('/projects/create', (req, res) => {
  const { name, directory, description } = req.body; // updated for new fields
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const baseDir = directory || DEFAULT_PROJECTS_DIR;
  const safeDir = path.join(baseDir, name.replace(/[^a-zA-Z0-9_\- ]/g, '_'));

  try {
    if (!fs.existsSync(safeDir)) {
      fs.mkdirSync(safeDir, { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'workflows'), { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'code'), { recursive: true });
      fs.writeFileSync(path.join(safeDir, 'README.md'), `# ${name}\n\n${description || 'KFusion Workflow Project'}\n`);
    }
    
    const project = {
      id: Date.now().toString(),
      name,
      description,
      directory: safeDir,
      createdAt: new Date().toISOString(),
      workflows: [],
      code: []
    };

    const projects = loadProjectsDB();
    projects.unshift(project);
    saveProjectsDB(projects);

    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/projects/:id', (req, res) => {
  const projects = loadProjectsDB();
  const filtered = projects.filter(p => p.id !== req.params.id);
  saveProjectsDB(filtered);
  res.json({ success: true });
});

router.post('/projects/code/save', (req, res) => {
  const { projectId, files } = req.body;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const codeDir = path.join(project.directory, 'code');
  try {
    fs.mkdirSync(codeDir, { recursive: true });
    for (const [filename, content] of Object.entries(files || {})) {
      const destPath = path.join(codeDir, filename);
      if (filename.endsWith('/')) {
        fs.mkdirSync(destPath, { recursive: true });
      } else {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        if (content !== null && content !== undefined) {
          fs.writeFileSync(destPath, content, 'utf8');
        }
      }
    }
    project.code = Object.keys(files || {}).map(name => ({ name }));
    saveProjectsDB(projects);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;