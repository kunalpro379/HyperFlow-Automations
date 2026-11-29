// ── Shared AgentEvent → chat-message reducer used by every chat surface ──
// Normalizes the Harness (:5050) SSE event stream into renderable message
// blocks: text, thought_block, command, read_action, checklist,
// subagents_block, background_tasks, subsystems, browser_step, system.

const lastIdx = (arr, pred) => {
  for (let i = arr.length - 1; i >= 0; i--) if (pred(arr[i])) return i;
  return -1;
};

const lastUserIdx = (msgs) => lastIdx(msgs, m => m.role === 'user');

/**
 * Apply one parsed AgentEvent to the chat state.
 * api: {
 *   setMessages(fn), setIsThinking(bool), setIsRunning(bool)?,
 *   setPendingHITL(obj|null), setSandbox?(obj), setPlan?(fn), thoughtTime?
 * }
 * Returns true if the event was consumed.
 */
export function applyAgentEvent(event, api) {
  if (!event || !event.type) return false;
  const payload = event.data && typeof event.data === 'object'
    ? { ...event.data, ...event }
    : event;
  const type = event.type;
  const { setMessages, setIsThinking, setIsRunning, setPendingHITL, setSandbox, setPlan } = api;

  const push = (msg) => setMessages(prev => [...prev, msg]);
  const sysMsg = (content) => push({ role: 'system', type: 'text', content });

  if (type === 'task_start') {
    setIsThinking?.(true);
    setIsRunning?.(true);
    return true;
  }
  if (type === 'sandbox_status') {
    setSandbox?.(payload);
    return true;
  }
  if (type === 'adapt_started') {
    sysMsg('Harness² sweep running in background...');
    return true;
  }
  if (type === 'adapt_completed') {
    sysMsg(payload?.success === false && payload?.error
      ? `Sweep error: ${payload.error}`
      : 'Harness² adaptation sweep completed.');
    return true;
  }
  if (type === 'subagent_event') {
    setIsThinking?.(false);
    const rawTitle = payload.title || payload.prompt || payload.role || 'Subagent Task';
    const cleanTitle = String(rawTitle).replace(/^Subagent:\s*/i, '').slice(0, 90);
    const taskItem = {
      id: payload.id || `agent_${Date.now()}`,
      title: cleanTitle,
      role: payload.role || 'Specialist',
      status: payload.status || 'in_progress',
      detail: payload.detail || '',
      result: payload.result || '',
      elapsed: payload.elapsed || '',
      background: Boolean(payload.background),
      depth: payload.depth || 0,
    };
    setMessages(prev => {
      const uIdx = lastUserIdx(prev);
      let idx = lastIdx(prev, m => m.type === 'subagents_block' && (m.tasks || []).some(t => t.id === taskItem.id));
      if (idx === -1) {
        const turnIdx = lastIdx(prev, m => m.type === 'subagents_block');
        if (turnIdx > uIdx) idx = turnIdx;
      }
      if (idx !== -1) {
        const curr = prev[idx];
        const tIdx = curr.tasks.findIndex(t => t.id === taskItem.id);
        const newTasks = tIdx === -1
          ? [...curr.tasks, taskItem]
          : curr.tasks.map((t, i) => (i === tIdx ? { ...t, ...taskItem, title: payload.title ? cleanTitle : t.title } : t));
        const updated = [...prev];
        updated[idx] = {
          ...curr,
          tasks: newTasks,
          focus: cleanTitle ? `Subagent: ${cleanTitle}` : curr.focus,
          completed: newTasks.filter(t => t.status === 'done' || t.status === 'completed').length,
          total: newTasks.length,
        };
        return updated;
      }
      return [...prev, {
        role: 'assistant', type: 'subagents_block',
        focus: `Subagent: ${cleanTitle}`, tasks: [taskItem],
        completed: (taskItem.status === 'done' || taskItem.status === 'completed') ? 1 : 0,
        total: 1,
      }];
    });
    return true;
  }
  if (type === 'background_task') {
    setIsThinking?.(false);
    const taskItem = {
      id: payload.task_id || payload.id || `bg_${Date.now()}`,
      kind: payload.kind || 'tool',
      name: payload.title || payload.name || payload.tool_name || 'task',
      status: payload.status || 'queued',
      depth: payload.depth || 0,
      result_preview: payload.result_preview || '',
    };
    setMessages(prev => {
      let updated = [...prev];
      if (taskItem.kind === 'tool' && (taskItem.status === 'completed' || taskItem.status === 'failed' || taskItem.status === 'cancelled')) {
        updated = updated.map(m => (m.type === 'command' && m.task_id === taskItem.id)
          ? { ...m, status: taskItem.status === 'completed' ? 'Done' : (taskItem.status === 'failed' ? 'Error' : 'Canceled'), output: taskItem.result_preview || m.output }
          : m);
      }
      const uIdx = lastUserIdx(updated);
      let idx = lastIdx(updated, m => m.type === 'background_tasks' && (m.tasks || []).some(t => t.id === taskItem.id));
      if (idx === -1) {
        const turnIdx = lastIdx(updated, m => m.type === 'background_tasks');
        if (turnIdx > uIdx) idx = turnIdx;
      }
      if (idx === -1) return [...updated, { role: 'assistant', type: 'background_tasks', tasks: [taskItem] }];
      const curr = updated[idx];
      const tIdx = curr.tasks.findIndex(t => t.id === taskItem.id);
      const newTasks = tIdx === -1
        ? [...curr.tasks, taskItem]
        : curr.tasks.map((t, i) => (i === tIdx ? { ...t, ...taskItem } : t));
      updated[idx] = { ...curr, tasks: newTasks };
      return updated;
    });
    return true;
  }
  if (type === 'background_wait') {
    setPlan?.(prev => ({ ...(prev || {}), focus: `Waiting for ${(payload.tasks || []).length} background task(s) to finish...` }));
    return true;
  }
  if (type === 'background_wait_done') {
    setPlan?.(prev => ({ ...(prev || {}), focus: payload.idle ? 'Background tasks settled — collecting results' : 'Some background tasks are still running' }));
    return true;
  }
  if (type === 'multiagent_event') {
    setIsThinking?.(false);
    const kind = payload.kind || '';
    if (kind === 'result' || kind === 'error') return true;
    const nodeId = payload.node_id || payload.to_node || payload.id || 'node';
    const nodeItem = {
      id: `${payload.orchestrator || 'agent'}:${nodeId}`,
      orchestrator: payload.orchestrator || 'agent',
      node_id: nodeId,
      name: payload.name || nodeId,
      status: kind === 'handoff' ? 'handoff' : (payload.status || 'pending'),
      detail: payload.detail || payload.message || '',
      result_preview: payload.result_preview || '',
    };
    setMessages(prev => {
      let idx = lastIdx(prev, m => m.type === 'subsystems');
      const uIdx = lastUserIdx(prev);
      if (idx <= uIdx) idx = -1;
      if (idx === -1) return [...prev, { role: 'assistant', type: 'subsystems', nodes: [nodeItem] }];
      const curr = prev[idx];
      const nIdx = curr.nodes.findIndex(n => n.id === nodeItem.id);
      const newNodes = nIdx === -1
        ? [...curr.nodes, nodeItem]
        : curr.nodes.map((n, i) => (i === nIdx ? { ...n, ...nodeItem } : n));
      const updated = [...prev];
      updated[idx] = { ...curr, nodes: newNodes };
      return updated;
    });
    return true;
  }
  if (type === 'file_read') {
    setIsThinking?.(false);
    push({ role: 'assistant', type: 'read_action', file: payload.file || 'file', line: payload.line || '' });
    return true;
  }
  if (type === 'command_exec') {
    setIsThinking?.(false);
    push({
      role: 'assistant', type: 'command',
      task_id: payload.task_id || payload.taskId || undefined,
      command: payload.command || payload.cmd || 'command',
      cwd: payload.cwd || '',
      output: payload.output || '',
      status: payload.status || 'Done',
    });
    return true;
  }
  if (type === 'checklist_update' || type === 'tasks' || type === 'plan') {
    setIsThinking?.(false);
    const rawSteps = payload.steps || payload.items || [];
    const steps = rawSteps.map((s, i) => {
      if (typeof s === 'string') return { id: `step_${i + 1}`, title: s, status: 'pending' };
      return {
        id: s.id || `step_${i + 1}`,
        title: s.title || s.text || `Step ${i + 1}`,
        status: s.status || (s.done ? 'done' : 'pending'),
        role: s.role || 'Task',
      };
    });
    const entry = {
      role: 'assistant', type: 'checklist', steps,
      focus: payload.focus || '', elapsed: payload.elapsed || '',
      total: payload.total || steps.length,
      completed: payload.completed !== undefined ? payload.completed : steps.filter(s => s.status === 'done' || s.status === 'completed').length,
    };
    setMessages(prev => {
      const idx = lastIdx(prev, m => m.type === 'checklist');
      const uIdx = lastUserIdx(prev);
      if (idx > uIdx) {
        const updated = [...prev];
        updated[idx] = entry;
        return updated;
      }
      return [...prev, entry];
    });
    return true;
  }
  if (type === 'reasoning_chunk' || type === 'thought_block' || type === 'thought') {
    setIsThinking?.(true);
    const text = payload.chunk || payload.thoughtText || payload.text || (typeof payload.data === 'string' ? payload.data : '') || '';
    if (!text) return true;
    const duration = payload.duration || api.thoughtTime || 1;
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'assistant' && last.type === 'thought_block') {
        let merged = last.thoughtText || '';
        if (!merged) merged = text;
        else if (text === merged) { /* dup */ }
        else if (text.startsWith(merged)) merged = text;
        else merged = merged + text;
        return [...prev.slice(0, -1), { ...last, thoughtText: merged, duration, isStreaming: true }];
      }
      return [...prev, { role: 'assistant', type: 'thought_block', thoughtText: text, duration, isStreaming: true }];
    });
    return true;
  }
  if (type === 'message_chunk' || type === 'text_delta' || type === 'delta' || type === 'token') {
    setIsThinking?.(false);
    const chunk = payload.chunk || payload.delta || payload.text || '';
    if (!chunk) return true;
    setMessages(prev => {
      const updated = prev.map(m => m.type === 'thought_block' && m.isStreaming ? { ...m, isStreaming: false } : m);
      const last = updated[updated.length - 1];
      if (last && last.role === 'assistant' && last.type === 'text') {
        if (last.content === chunk || (chunk.length > 25 && last.content.includes(chunk))) return updated;
        return [...updated.slice(0, -1), { ...last, content: (last.content || '') + chunk, isStreaming: true }];
      }
      return [...updated, { role: 'assistant', type: 'text', content: chunk, isStreaming: true }];
    });
    return true;
  }
  if (type === 'message' || type === 'final' || type === 'done' || type === 'assistant_message' || type === 'reply') {
    setIsThinking?.(false);
    setIsRunning?.(false);
    // user echo events are ignored — surfaces add user msgs locally
    if (payload.role === 'user') return true;
    const text = String(payload.text || payload.content || payload.reply || '').trim();
    setMessages(prev => {
      const updated = prev.map(m => m.type === 'thought_block' && m.isStreaming ? { ...m, isStreaming: false } : m);
      const lastIdxText = lastIdx(updated, m => m.role === 'assistant' && m.type === 'text');
      if (lastIdxText !== -1) {
        const last = updated[lastIdxText];
        if (!text || last.content?.trim() === text || last.content?.includes(text) || text.includes(last.content?.trim() || '')) {
          const copy = [...updated];
          copy[lastIdxText] = { ...last, content: text || last.content, isStreaming: false };
          return copy;
        }
      }
      if (text) {
        if (updated.some(m => m.role === 'assistant' && m.type === 'text' && m.content?.trim() === text)) return updated;
        return [...updated, { role: 'assistant', type: 'text', content: text, isStreaming: false }];
      }
      return updated;
    });
    return true;
  }
  if (type === 'hitl_request' || type === 'hitl') {
    setPendingHITL?.(payload);
    return true;
  }
  if (type === 'hitl_resolved') {
    setPendingHITL?.(null);
    sysMsg(payload.decision ? '[Approved]' : '[Rejected]');
    return true;
  }
  if (type === 'error') {
    setIsThinking?.(false);
    setIsRunning?.(false);
    const errText = payload.message || payload.error || 'Execution error';
    push({ role: 'assistant', type: 'text', content: `Error: ${errText}`, isStreaming: false });
    return true;
  }
  return false;
}

/** Append a toolkit-produced browser card into the message stream. */
export function pushBrowserCard(setMessages, card) {
  setMessages(prev => [...prev, { role: 'assistant', type: card.type || 'browser_result', ...card }]);
}

let _uid = 0;
export const uid = (p = 'm') => `${p}_${Date.now()}_${++_uid}`;

/**
 * The harness emits every run event to BOTH the chat POST stream and the
 * global /harness/stream bus. Surfaces subscribe to both, so identical
 * events arrive twice. Deduplicate on type+timestamp+data fingerprint.
 */
export function createEventDeduper(max = 4000) {
  const seen = new Set();
  return (ev) => {
    if (!ev || typeof ev !== 'object') return false;
    let fp = '';
    try { fp = JSON.stringify(ev.data ?? '').slice(0, 140); } catch { fp = ''; }
    const key = `${ev.type}|${ev.timestamp ?? ''}|${fp}`;
    if (seen.has(key)) return true;
    seen.add(key);
    if (seen.size > max) {
      const arr = [...seen];
      seen.clear();
      arr.slice(-Math.floor(max / 2)).forEach(k => seen.add(k));
    }
    return false;
  };
}
