const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const DEFAULT_PROJECTS_DIR = path.join(__dirname, '..', '..', '..', 'Projects');
const PROJECTS_DB = path.join(__dirname, '..', '..', 'projects.json');
const AUTH_SERVER_URL = process.env.AUTH_SERVER_URL || 'http://localhost:8080';

async function syncProjectToSupabase(project) {
  try {
    await axios.post(`${AUTH_SERVER_URL}/api/db/projects/sync`, {
      id: project.id,
      userId: project.userId || 'default',
      name: project.name,
      description: project.description || '',
      directory: project.directory || 'Personal',
      category: project.category || 'All workflows',
      starred: !!project.starred,
      workflowCount: project.workflows ? project.workflows.length : (project.count || 0),
      activeCount: project.active || 0,
      folderPath: project.folderPath || project.directory || '',
      metadataJson: JSON.stringify({ codeCount: (project.code || []).length })
    }, { timeout: 3000 });
  } catch (err) {
    // Non-blocking log if AuthServer is rebooting
    // console.warn('[Supabase Sync] Project sync notice:', err.message);
  }
}

async function deleteProjectFromSupabase(projectId) {
  try {
    await axios.delete(`${AUTH_SERVER_URL}/api/db/projects/${projectId}`, { timeout: 3000 });
  } catch (err) {}
}

function loadProjectsDB() {
  try { return JSON.parse(fs.readFileSync(PROJECTS_DB, 'utf8')); } catch { return []; }
}

function saveProjectsDB(data) {
  fs.writeFileSync(PROJECTS_DB, JSON.stringify(data, null, 2));
}

// List projects (isolated per user)
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'] || req.query.userId;
  let projects = loadProjectsDB();
  
  if (userId) {
    projects = projects.filter(p => !p.userId || p.userId === userId || p.userId === 'global');
  }
  
  projects.forEach(project => {
    const actualDir = project.folderPath || project.directory;
    if (actualDir) {
      let codeDir = path.join(actualDir, 'code');
      if (!fs.existsSync(codeDir) && fs.existsSync(path.join(actualDir, 'Code'))) {
        codeDir = path.join(actualDir, 'Code');
      }
      if (!fs.existsSync(codeDir)) {
        try { fs.mkdirSync(codeDir, { recursive: true }); } catch (e) {}
      }

      const scanCodeDir = (dir, rel = '') => {
        let items = [];
        try {
          const list = fs.readdirSync(dir, { withFileTypes: true });
          for (const item of list) {
            const relPath = rel ? `${rel}/${item.name}` : item.name;
            if (item.isDirectory()) {
              items.push({ name: `${relPath}/`, isDir: true, content: null });
              items = items.concat(scanCodeDir(path.join(dir, item.name), relPath));
            } else {
              try {
                const content = fs.readFileSync(path.join(dir, item.name), 'utf8');
                items.push({ name: relPath, isDir: false, content });
              } catch {
                items.push({ name: relPath, isDir: false, content: '' });
              }
            }
          }
        } catch (e) {}
        return items;
      };

      const foundFiles = scanCodeDir(codeDir);
      if (foundFiles.length === 0) {
        try {
          fs.mkdirSync(path.join(codeDir, 'utils'), { recursive: true });
          const mainPath = path.join(codeDir, 'main.py');
          if (!fs.existsSync(mainPath)) {
            fs.writeFileSync(mainPath, '# Python Script\nprint("Hello World")\n\n# Stdout is captured as the output variable\n', 'utf8');
          }
        } catch (e) {}
        project.code = [
          { name: 'utils/', isDir: true, content: null },
          { name: 'main.py', isDir: false, content: '# Python Script\nprint("Hello World")\n\n# Stdout is captured as the output variable\n' }
        ];
      } else {
        project.code = foundFiles;
      }
    }

    if (actualDir) {
      const workflowsDir = path.join(actualDir, 'workflows');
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

  // Store inside the root Projects folder directly
  const safeDir = path.join(DEFAULT_PROJECTS_DIR, name.replace(/[^a-zA-Z0-9_\- ]/g, '_'));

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
      directory: directory || 'Personal',
      folderPath: safeDir,
      createdAt: new Date().toISOString(),
      userId: req.body.userId || req.headers['x-user-id'] || 'default',
      workflows: [],
      code: []
    };

    const projects = loadProjectsDB();
    projects.unshift(project);
    saveProjectsDB(projects);

    // Sync project to Supabase PostgreSQL database
    syncProjectToSupabase(project);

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

  // Sync delete to Supabase PostgreSQL database
  deleteProjectFromSupabase(req.params.id);

  res.json({ success: true });
});

// Save code files for a project
router.post('/code/save', (req, res) => {
  const { projectId, files } = req.body;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const actualDir = project.folderPath || project.directory;
  const codeDir = path.join(actualDir, 'code');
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

  const actualDir = project.folderPath || project.directory;
  const safeFilename = filename ? filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_') : 'workflow.json';
  const finalFilename = safeFilename.endsWith('.json') ? safeFilename : safeFilename + '.json';
  const workflowPath = path.join(actualDir, 'workflows', finalFilename);

  try {
    fs.mkdirSync(path.dirname(workflowPath), { recursive: true });
    fs.writeFileSync(workflowPath, JSON.stringify({ nodes, edges }, null, 2), 'utf8');
    res.json({ success: true, filename: finalFilename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a workflow
router.delete('/workflows/:filename', (req, res) => {
  const { projectId } = req.body;
  const { filename } = req.params;
  const projects = loadProjectsDB();
  const project = projects.find(p => p.id === projectId);
  
  if (!project) return res.status(404).json({ error: 'Project not found' });
  
  const actualDir = project.folderPath || project.directory;
  const workflowPath = path.join(actualDir, 'workflows', filename);
  try {
    if (fs.existsSync(workflowPath)) {
      fs.unlinkSync(workflowPath);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, loadProjectsDB };
