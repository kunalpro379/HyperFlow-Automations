let activeWorkflow = null;
let sseClients = [];
let pendingForms = {};

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach(client => {
    try { client.res.write(msg); } catch (e) { /* ignore dead clients */ }
  });
}

module.exports = {
  getActiveWorkflow: () => activeWorkflow,
  setActiveWorkflow: (wf) => { activeWorkflow = wf; },
  getSseClients: () => sseClients,
  setSseClients: (clients) => { sseClients = clients; },
  getPendingForms: () => pendingForms,
  addPendingForm: (nodeId, resolveObj) => { pendingForms[nodeId] = resolveObj; },
  getPendingForm: (nodeId) => pendingForms[nodeId],
  deletePendingForm: (nodeId) => { delete pendingForms[nodeId]; },
  broadcast
};
