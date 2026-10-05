const fs = require('fs');
let c = fs.readFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/Dashboard.jsx', 'utf8');

c = c.replace(/function Dashboard\(\) \{/g, 'function Dashboard({ onOpenProject, theme, onToggleTheme }) {');
c = c.replace(/import React, \{ useState \} from 'react';/g, 'import React, { useState, useEffect } from "react";');
c = c.replace(/const \[projects, setProjects\] = useState\(initialProjects\);/g, `const [projects, setProjects] = useState([]);
  useEffect(() => {
    fetch('http://localhost:3000/api/projects').then(r => r.json()).then(d => {
      if(d.projects) setProjects(d.projects);
    }).catch(e => console.error(e));
  }, []);`);

c = c.replace(/function newProject\(project\) \{/g, `async function newProject(project) {
    try {
      const res = await fetch('http://localhost:3000/api/projects/create', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(project)
      });
      const data = await res.json();
      if(data.success) {
        setProjects([data.project, ...projects]);
        setCreateOpen(false);
        setNotice('Project created');
      }
    } catch(err) {
      console.error(err);
    }
    // original logic wrapped out
`);

c = c.replace(/setSelected\(p\)/g, 'onOpenProject(p)');
c = c.replace(/selected \?/g, 'false ?'); // disabled inline detail view, it will open the workflow
c = c.replace(/export default function/g, 'export default function');
fs.writeFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/Dashboard.jsx', c);
console.log('Patched Dashboard.jsx');
