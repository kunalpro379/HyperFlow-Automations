const fs = require('fs');

// Convert index.tsx
let idx = fs.readFileSync('f:/Agentic AI Projects/Workflow/Workflow/workflow-builder-hub/src/routes/index.tsx', 'utf8');
idx = idx.replace(/import \{ createFileRoute \} from '@tanstack\/react-router';/g, '');
idx = idx.replace(/export const Route = createFileRoute\('\/'\)\([\s\S]*?\n\}\);/g, '');
idx = idx.replace(/type Project =[\s\S]*?;/g, '');
idx = idx.replace(/import \{ CreateProjectDialog, type NewProject \} from '@\/components\/create-project-dialog';/g, 'import { CreateProjectDialog } from "./create-project-dialog";');
idx = idx.replace(/import \{ WorkflowPreview \} from '@\/components\/workflow-preview';/g, 'import { WorkflowPreview } from "./workflow-preview";');
idx = idx.replace(/<Project \| null>/g, '');
idx = idx.replace(/: Project\[\]/g, '');
idx = idx.replace(/: NewProject/g, '');
idx = idx.replace(/: string \| null/g, '');
idx = idx.replace(/: string/g, '');

const dashboardMatch = idx.match(/function Dashboard\(\) \{[\s\S]*/);
if (dashboardMatch) {
  const finalDashboard = `import React, { useState } from 'react';\n` + idx.substring(0, dashboardMatch.index) + '\nexport default ' + dashboardMatch[0];
  fs.writeFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/Dashboard.jsx', finalDashboard);
}

// Convert create-project-dialog.tsx
let d = fs.readFileSync('f:/Agentic AI Projects/Workflow/Workflow/workflow-builder-hub/src/components/create-project-dialog.tsx', 'utf8');
d = d.replace(/export type NewProject = .*?;/g, '');
d = d.replace(/import \{ useState, type FormEvent \}/g, 'import { useState }');
d = d.replace(/: \{ open: boolean; onOpenChange: \(open: boolean\) => void; directories: string\[\]; onCreate: \(project: any\) => void; initialName\?: string \}/g, '');
d = d.replace(/event: FormEvent/g, 'event');
fs.writeFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/create-project-dialog.jsx', d);

// Also copy workflow-preview.tsx -> .jsx
let wp = fs.readFileSync('f:/Agentic AI Projects/Workflow/Workflow/workflow-builder-hub/src/components/workflow-preview.tsx', 'utf8');
wp = wp.replace(/: \{ variant: number \}/g, '');
fs.writeFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/workflow-preview.jsx', wp);
