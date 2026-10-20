const fs = require('fs');
let code = fs.readFileSync('App.jsx', 'utf8');

// Add listener
code = code.replace(
  "eventSource.addEventListener('workflow_start', () => {",
  "eventSource.addEventListener('agent_log', (e) => { const data = JSON.parse(e.data); setAgentLogs((logs) => [...logs, data.message]); });\n    eventSource.addEventListener('workflow_start', () => {"
);

// Pass to AgentPanel
code = code.replace(
  '<AgentPanel onClose={() => setIsAgentOpen(false)} />',
  '<AgentPanel onClose={() => setIsAgentOpen(false)} agentLogs={agentLogs} />'
);

fs.writeFileSync('App.jsx', code);
console.log('Patched App.jsx');
