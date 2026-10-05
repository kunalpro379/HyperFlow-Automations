const fs = require('fs');
let c = fs.readFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/Dashboard.jsx', 'utf8');

c = c.replace(/import \{ useState \} from 'react';\n/g, '');
c = c.replace(/@\/components\//g, './');
c = c.replace(/.*category; count: number; active: number; variant: number; starred: boolean; updated \};\n/g, '');

fs.writeFileSync('f:/Agentic AI Projects/Workflow/Workflow/AgentDashboard/src/components/Dashboard.jsx', c);
console.log('Fixed');
