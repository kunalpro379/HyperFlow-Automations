const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const DEFAULT_PROJECTS_DIR = path.join(__dirname, '..', '..', '..', 'Project');
const PROJECTS_DB = path.join(__dirname, '..', '..', 'projects.json');

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}

function saveProjectsDB(data) {
  fs.writeFileSync(PROJECTS_DB, JSON.stringify(data, null, 2));
}

// List projects
router.get('/', (req, res) => {
  const projects = loadProjectsDB();
  
  projects.forEach(project => {
    if (project.code && project.directory) {
      const codeDir = path.join(project.directory, 'code');
      project.code = project.code.map(f => {
        try {
          const content = fs.readFileSync(path.join(codeDir, f.name), 'utf8');
          return { ...f, content };
        } catch {
          return f;
        }
      });
    }

    if (project.directory) {
      const workflowsDir = path.join(project.directory, 'workflows');
      project.workflows = [];
      if (fs.existsSync(workflowsDir)) {
        try {
          const files = fs.readdirSync(workflowsDir);
          files.forEach(file => {
            if (file.endsWith('.json')) {
              try {
                const data = JSON.parse(fs.readFileSync(path.join(workflowsDir, file), 'utf8'));
                project.workflows.push({
                  id: file,
                  name: file.replace('.json', ''),
                  nodes: data.nodes || [],
                  edges: data.edges || []
                });
                
                if (file === 'workflow.json' || !project.workflowData) {
                  project.workflowData = data;
                }
              } catch (e) {
                console.error('Failed to parse workflow file:', file, e);
              }
            }
          });
        } catch (e) {
          console.error('Failed to read workflows directory', e);
        }
      }
    }
  });

  res.json({ projects });
});

// Create project
router.post('/create', (req, res) => {
  const { name, directory } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name required' });

  const baseDir = directory || DEFAULT_PROJECTS_DIR;
  const safeDir = path.join(baseDir, name.replace(/[^a-zA-Z0-9_\- ]/g, '_'));

  try {
    if (!fs.existsSync(safeDir)) {
      fs.mkdirSync(safeDir, { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'workflows'), { recursive: true });
      fs.mkdirSync(path.join(safeDir, 'code'), { recursive: true });
      fs.writeFileSync(path.join(safeDir, 'README.md'), `# ${name}\n\nKFusion Workflow Project\n`);
    }
    
    const project = {
      id: Date.now().toString(),
      name,
      directory: safeDir,
      createdAt: new Date().toISOString(),
      workflows: [],
      code: []
    };

    const projects = loadProjectsDB();
    projects.unshift(project);
    saveProjectsDB(projects);

    console.log(`[Project] Created: ${name} → ${safeDir}`);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete project
router.delete('/:id', (req, res) => {
  const projects = loadProjectsDB();
  const filtered = projects.filter(p => p.id !== req.params.id);
  saveProjectsDB(filtered);
  res.json({ success: true });
});

// Save code files for a project
router.post('/code/save', (req, res) => {
  const { projectId, files } = req.body;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const codeDir = path.join(project.directory, 'code');
  try {
    fs.mkdirSync(codeDir, { recursive: true });
    for (const [filename, content] of Object.entries(files || {})) {
      const isDir = filename.endsWith('/');
      const destPath = path.join(codeDir, filename);
      
      if (isDir) {
        fs.mkdirSync(destPath, { recursive: true });
      } else {
        const dir = path.dirname(destPath);
        fs.mkdirSync(dir, { recursive: true });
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

// Save workflows for a project
router.post('/workflows/save', (req, res) => {
  const { projectId, filename, nodes, edges } = req.body;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const safeFilename = filename ? filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_') : 'workflow.json';
  const finalFilename = safeFilename.endsWith('.json') ? safeFilename : safeFilename + '.json';
  const workflowPath = path.join(project.directory, 'workflows', finalFilename);

  try {
    fs.mkdirSync(path.dirname(workflowPath), { recursive: true });
    fs.writeFileSync(workflowPath, JSON.stringify({ nodes, edges }, null, 2), 'utf8');
    res.json({ success: true, filename: finalFilename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, loadProjectsDB };
