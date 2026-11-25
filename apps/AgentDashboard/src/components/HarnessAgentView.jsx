import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bot,
  Sparkles,
  X,
  Trash2,
  Copy,
  Check,
  Zap,
  Brain,
  Terminal,
  ChevronDown,
  ChevronUp,
  Plus,
  Clock,
  MoreHorizontal,
  Code2,
  Mic,
  ArrowUp,
  Folder,
  Laptop,
  FileText,
  Lock,
  ThumbsUp,
  ThumbsDown,
  GitFork,
  BarChart2,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  Ban,
  SquareTerminal,
  FileCode,
  ChevronRight,
  Shield,
  Box,
  ListTodo,
  Circle,
  PlayCircle,
  HelpCircle,
  Send
} from 'lucide-react';

// Triad Devin/Hyperflow hexagon logo
export const HyperflowTriadIcon = ({ size = 28, color = 'currentColor', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    {/* Hexagon 1: Top Center */}
    <path
      d="M16 2L20.5 4.6V9.8L16 12.4L11.5 9.8V4.6L16 2Z"
      fill={color}
    />
    {/* Hexagon 2: Bottom Right */}
    <path
      d="M24 16L28.5 18.6V23.8L24 26.4L19.5 23.8V18.6L24 16Z"
      fill={color}
    />
    {/* Hexagon 3: Bottom Left */}
    <path
      d="M8 16L12.5 18.6V23.8L8 26.4L3.5 23.8V18.6L8 16Z"
      fill={color}
    />
  </svg>
);

function MarkdownCodeBlock({ language, code, isDark }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        margin: '12px 0',
        borderRadius: '8px',
        overflow: 'hidden',
        border: `1px solid ${isDark ? '#27272e' : '#e2e8f0'}`,
        background: isDark ? '#141416' : '#f8fafc',
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace"
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          background: isDark ? '#1b1b20' : '#f1f5f9',
          borderBottom: `1px solid ${isDark ? '#27272e' : '#e2e8f0'}`,
          fontSize: '11.5px',
          color: isDark ? '#a1a1aa' : '#64748b'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Code2 size={13} />
          <span style={{ textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
            {language || 'code'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: copied ? (isDark ? '#60a5fa' : '#2563eb') : 'inherit',
            fontSize: '11px',
            padding: '2px 6px',
            borderRadius: '4px'
          }}
          title="Copy Code"
        >
          {copied ? <Check size={12} color={isDark ? '#60a5fa' : '#2563eb'} /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '12px 14px',
          overflowX: 'auto',
          fontSize: '12.5px',
          lineHeight: '1.6',
          color: isDark ? '#e4e4e7' : '#1e293b'
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function formatStreamingThought(text) {
  if (!text) return '';
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const paragraphs = [];
  let currentPara = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (currentPara.length > 0) {
        paragraphs.push(currentPara.join(' ').replace(/\s+([,.:;?!])/g, '$1').trim());
        currentPara = [];
      }
      continue;
    }

    const isMarkdownBlock = /^([-*+]|\d+\.|\#|>|```)/.test(line);
    if (isMarkdownBlock) {
      if (currentPara.length > 0) {
        paragraphs.push(currentPara.join(' ').replace(/\s+([,.:;?!])/g, '$1').trim());
        currentPara = [];
      }
      paragraphs.push(line);
      continue;
    }

    currentPara.push(line);
  }

  if (currentPara.length > 0) {
    paragraphs.push(currentPara.join(' ').replace(/\s+([,.:;?!])/g, '$1').trim());
  }

  return paragraphs.join('\n\n');
}

export function parseAiQuestionOptions(text) {
  if (!text || typeof text !== 'string') return null;

  // Ignore generic conversational greetings that end with '?'
  const trimmedLower = text.trim().toLowerCase();
  if (
    trimmedLower.length < 160 &&
    /(how can i help|how may i help|what can i do for you|what would you like me to help)/i.test(trimmedLower) &&
    !/(1\.|yes\s*\/\s*no|true\s*\/\s*false|confirm|proceed\?)/i.test(trimmedLower)
  ) {
    return null;
  }

  const options = [];
  const lines = text.split('\n');
  for (const line of lines) {
    const match = line.match(/^(\d+)[\t.\s\-\)]\s*([^\t\n\r|]{3,70})/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= 1 && num <= 20) {
        let label = match[2].trim().replace(/\s*-\s*.*$/, '');
        if (label.length > 32) label = label.slice(0, 30) + '...';
        options.push({
          id: num,
          label: `${num}. ${label}`,
          value: `${num}`
        });
      }
    }
  }

  const hasYesNo = /(yes\s*\/\s*no|true\s*\/\s*false|would you like me to proceed|shall i proceed|confirm before)/i.test(text);
  const hasExplicitChoice = options.length >= 2 || hasYesNo || /(please specify|which one would you like|choose an option|select one)/i.test(text);
  if (!hasExplicitChoice) return null;

  // Extract the actual question sentence(s) for clear context
  const questionLines = lines.filter(l => /\?|please specify|which one|choose|select|confirm/i.test(l));
  const questionText = (questionLines[questionLines.length - 1] || '').trim();

  return {
    hasQuestion: true,
    questionText,
    options: options.slice(0, 10),
    hasYesNo
  };
}

const AVAILABLE_MODELS = [
  'NVIDIA Nemotron Ultra',
  'NVIDIA Nemotron Nano Reasoning',
  'SWE-2 Nemotron Flash',
  'SWE-2 Flash Medium'
];

export default function HarnessAgentView({
  onClose,
  nodes = [],
  activeCodeFile = 'main.py',
  theme = 'light'
}) {
  const [activeTabTitle, setActiveTabTitle] = useState('Open Amazon India');
  const [sessionId, setSessionId] = useState('default_session');
  const [sessionsList, setSessionsList] = useState({});
  const [showSessionPicker, setShowSessionPicker] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [thoughtTime, setThoughtTime] = useState(1);
  const [selectedModel, setSelectedModel] = useState('NVIDIA Nemotron Ultra');
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [copiedCmdIdx, setCopiedCmdIdx] = useState(null);
  const [pendingHITL, setPendingHITL] = useState(null);
  const [hitlInput, setHitlInput] = useState('');
  const [collapsedThoughts, setCollapsedThoughts] = useState({});
  const [collapsedCommands, setCollapsedCommands] = useState({});
  const [collapsedSubagents, setCollapsedSubagents] = useState({});
  const [currentPlan, setCurrentPlan] = useState({
    steps: [],
    focus: '',
    elapsed: '',
    completed: 0,
    total: 0
  });
  const [sandboxInfo, setSandboxInfo] = useState({
    kind: 'local',
    workspace: 'Hyperflow',
    limits: { timeout_s: 60, memory_mb: 2048, network: false }
  });
  const [showSandboxDetails, setShowSandboxDetails] = useState(false);
  const [permissions, setPermissions] = useState({ tools: [], groups: [] });
  const [showPermsModal, setShowPermsModal] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const sseRef = useRef(null);
  const thinkingTimerRef = useRef(null);

  const isDark = theme === 'dark';

  // Live timer for thought duration
  useEffect(() => {
    if (isThinking) {
      thinkingTimerRef.current = setInterval(() => {
        setThoughtTime(prev => prev + 1);
      }, 1000);
    } else {
      if (thinkingTimerRef.current) clearInterval(thinkingTimerRef.current);
    }
    return () => {
      if (thinkingTimerRef.current) clearInterval(thinkingTimerRef.current);
    };
  }, [isThinking]);

  // Check ConnectorService health and establish SSE connection
  useEffect(() => {
    let active = true;

    const checkHealth = async () => {
      try {
        const res = await fetch('http://localhost:5050/harness/status', { method: 'GET' });
        if (res.ok && active) {
          const data = await res.json().catch(() => ({}));
          setBackendOnline(true);
          if (data.currentSandbox) {
            setSandboxInfo(prev => ({ ...prev, kind: data.currentSandbox }));
          }
        } else if (active) {
          setBackendOnline(false);
        }
      } catch (err) {
        if (active) setBackendOnline(false);
      }
    };

    checkHealth();
    const loadSessionsAndHistory = async () => {
      try {
        const sRes = await fetch('http://localhost:5050/harness/sessions');
        if (sRes.ok && active) {
          const sData = await sRes.json();
          if (sData.sessions) setSessionsList(sData.sessions);
          const sid = sData.activeSessionId || 'default_session';
          setSessionId(sid);
          if (sData.sessions?.[sid]?.title) {
            setActiveTabTitle(sData.sessions[sid].title);
          }
          const hRes = await fetch(`http://localhost:5050/harness/history/${encodeURIComponent(sid)}`);
          if (hRes.ok && active) {
            const hData = await hRes.json();
            if (Array.isArray(hData.history) && hData.history.length > 0) {
              setMessages(hData.history);
            }
          }
        }
      } catch {}
    };
    loadSessionsAndHistory();
    const interval = setInterval(checkHealth, 5000);

    let eventSource = null;
    let reconnectTimeout = null;
    const sseEndpoint = 'http://localhost:5050/harness/stream';

    const connectSSE = () => {
      if (!active) return;
      try {
        if (eventSource) eventSource.close();
        eventSource = new EventSource(sseEndpoint);
        sseRef.current = eventSource;

        eventSource.onopen = () => {
          if (active) setBackendOnline(true);
        };

        eventSource.onmessage = (e) => {
          try {
            const data = JSON.parse(e.data);
            handleStreamEvent(data);
          } catch (err) {
            console.debug('SSE parse:', e.data);
          }
        };

        eventSource.onerror = () => {
          if (eventSource) eventSource.close();
          if (active) {
            reconnectTimeout = setTimeout(connectSSE, 2500);
          }
        };
      } catch (e) {
        if (active) reconnectTimeout = setTimeout(connectSSE, 2500);
      }
    };

    connectSSE();

    return () => {
      active = false;
      clearInterval(interval);
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (sseRef.current) sseRef.current.close();
    };
  }, []);

  const handleStreamEvent = (event) => {
    if (!event || !event.type) return;
    const payload = event.data && typeof event.data === 'object' ? { ...event.data, ...event } : event;
    const type = event.type;

    if (type === 'sandbox_status') {
      setSandboxInfo(prev => ({ ...prev, ...payload }));
    } else if (type === 'subagent_event') {
      setIsThinking(false);
      setMessages(prev => {
        const existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'subagents_block') : -1;
        const taskItem = {
          id: payload.id || `agent_${Date.now()}`,
          title: payload.title || 'Subagent Task',
          role: payload.role || 'Specialist Agent',
          prompt: payload.prompt || '',
          status: payload.status || 'in_progress',
          result: payload.result || '',
          elapsed: payload.elapsed || ''
        };
        if (existingIdx !== -1) {
          const updated = [...prev];
          const curr = updated[existingIdx];
          const tIdx = curr.tasks.findIndex(t => t.id === taskItem.id);
          let newTasks = [...curr.tasks];
          if (tIdx !== -1) {
            newTasks[tIdx] = { ...newTasks[tIdx], ...taskItem };
          } else {
            newTasks.push(taskItem);
          }
          updated[existingIdx] = {
            ...curr,
            tasks: newTasks,
            focus: payload.title ? `Subagent [${payload.role}]: ${payload.title}` : curr.focus,
            completed: newTasks.filter(t => t.status === 'done').length,
            total: newTasks.length
          };
          return updated;
        }
        return [
          ...prev,
          {
            role: 'assistant',
            type: 'subagents_block',
            focus: `Subagent [${payload.role}]: ${payload.title}`,
            tasks: [taskItem],
            completed: taskItem.status === 'done' ? 1 : 0,
            total: 1
          }
        ];
      });
    } else if (type === 'thought') {
      setIsThinking(true);
      setThoughtTime(payload.duration || 1);
    } else if (type === 'file_read') {
      setIsThinking(false);
      setCurrentPlan(prev => ({
        ...prev,
        focus: payload.file ? `Inspecting ${payload.file}` : prev.focus,
        elapsed: thoughtTime ? `${Math.floor(thoughtTime / 60)}m ${String(thoughtTime % 60).padStart(2, '0')}s` : prev.elapsed
      }));
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          type: 'read_action',
          file: payload.file || 'main.py',
          line: payload.line || '',
          sandbox: payload.sandbox || sandboxInfo.kind
        }
      ]);
    } else if (type === 'command_exec') {
      setIsThinking(false);
      const cmdName = payload.command || 'ls';
      setCurrentPlan(prev => ({
        ...prev,
        focus: cmdName ? `Executing: ${cmdName.split('\n')[0].slice(0, 45)}` : prev.focus,
        elapsed: thoughtTime ? `${Math.floor(thoughtTime / 60)}m ${String(thoughtTime % 60).padStart(2, '0')}s` : prev.elapsed
      }));
      setMessages(prev => {
        const existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'command' && m.command === cmdName) : -1;
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            output: payload.output !== undefined && payload.output !== '' ? payload.output : updated[existingIdx].output,
            status: payload.status || 'Completed',
            sandbox: payload.sandbox || updated[existingIdx].sandbox || sandboxInfo.kind
          };
          return updated;
        }
        return [
          ...prev,
          {
            role: 'assistant',
            type: 'command',
            command: cmdName,
            cwd: payload.cwd || '...\\Hyperflow',
            output: payload.output || '',
            status: payload.status || 'Analyzing..',
            sandbox: payload.sandbox || sandboxInfo.kind
          }
        ];
      });
    } else if (type === 'hitl_request' || type === 'hitl') {
      setPendingHITL(payload);
    } else if (type === 'checklist_update' || type === 'tasks') {
      setIsThinking(false);
      const rawSteps = payload.steps || payload.items || [];
      const steps = rawSteps.map((s, i) => {
        if (typeof s === 'string') {
          const isDone = s.startsWith('[x]') || s.startsWith('✓') || s.includes('done');
          const isInProgress = s.startsWith('[>]') || s.startsWith('⠿') || s.includes('in_progress');
          const cleanTitle = s.replace(/^\[(x|>| )\]\s*/, '').replace(/^[✓⠿○]\s*/, '').trim();
          return {
            id: `step_${i+1}`,
            title: cleanTitle,
            status: isDone ? 'done' : (isInProgress ? 'in_progress' : 'pending'),
            role: 'Task'
          };
        }
        return {
          id: s.id || `step_${i+1}`,
          title: s.title || s.text || `Step ${i+1}`,
          status: s.status || (s.done ? 'done' : 'pending'),
          role: s.role || 'Task'
        };
      });
      const completedCount = steps.filter(st => st.status === 'done' || st.status === 'completed').length;
      const activeStep = steps.find(st => st.status === 'in_progress');
      const planObj = {
        steps: steps,
        focus: payload.focus || (activeStep ? activeStep.title : ''),
        elapsed: payload.elapsed || (thoughtTime ? `${Math.floor(thoughtTime / 60)}m ${String(thoughtTime % 60).padStart(2, '0')}s` : '2m 04s'),
        total: payload.total || steps.length,
        completed: payload.completed !== undefined ? payload.completed : completedCount
      };
      setCurrentPlan(planObj);
      setMessages(prev => {
        const existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'checklist') : -1;
        const checklistEntry = {
          role: 'assistant',
          type: 'checklist',
          ...planObj
        };
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = checklistEntry;
          return updated;
        }
        return [...prev, checklistEntry];
      });
    } else if (type === 'reasoning_chunk' || type === 'thought_block') {
      setIsThinking(true);
      const text = payload.chunk || payload.thoughtText || (typeof payload.data === 'string' ? payload.data : '') || '';
      if (!text) return;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last && last.role === 'assistant' && last.type === 'thought_block') {
          let newThought = last.thoughtText || '';
          if (!newThought) {
            newThought = text;
          } else if (text === newThought) {
            // Already contains this exact text
          } else if (text.startsWith(newThought)) {
            // Full reasoning text replacement
            newThought = text;
          } else {
            // Stream token/chunk append without artificial newline insertion
            newThought = newThought + text;
          }
          return [
            ...prev.slice(0, -1),
            { ...last, thoughtText: newThought, duration: thoughtTime, isStreaming: true }
          ];
        } else {
          return [
            ...prev,
            { role: 'assistant', type: 'thought_block', thoughtText: text, duration: thoughtTime, isStreaming: true }
          ];
        }
      });
    } else if (type === 'message_chunk') {
      setIsThinking(false);
      const chunk = payload.chunk || '';
      if (!chunk) return;
      setMessages(prev => {
        const updated = prev.map(m => m.type === 'thought_block' && m.isStreaming ? { ...m, isStreaming: false } : m);
        const last = updated[updated.length - 1];
        if (last && last.role === 'assistant' && last.type === 'text') {
          if (last.content === chunk || (chunk.length > 25 && last.content.includes(chunk))) {
            return updated;
          }
          return [
            ...updated.slice(0, -1),
            { ...last, content: last.content + chunk, isStreaming: true }
          ];
        } else {
          return [
            ...updated,
            { role: 'assistant', type: 'text', content: chunk, isStreaming: true }
          ];
        }
      });
    } else if (type === 'message' || type === 'final' || type === 'done') {
      setIsThinking(false);
      const text = (payload.text || payload.content || '').trim();
      setCurrentPlan(prev => {
        const hasSteps = prev.steps && prev.steps.length > 0;
        return {
          ...prev,
          steps: hasSteps ? prev.steps.map(s => ({ ...s, status: 'done' })) : prev.steps,
          focus: hasSteps ? 'Task completed successfully' : prev.focus,
          completed: hasSteps ? prev.steps.length : prev.completed,
          total: hasSteps ? prev.steps.length : prev.total
        };
      });
      setMessages(prev => {
        const updated = prev.map(m => m.type === 'thought_block' && m.isStreaming ? { ...m, isStreaming: false } : m);
        const lastIdx = updated.findLastIndex ? updated.findLastIndex(m => m.role === 'assistant' && m.type === 'text') : -1;
        if (lastIdx !== -1) {
          const last = updated[lastIdx];
          if (!text || last.content?.trim() === text || last.content?.includes(text) || text.includes(last.content?.trim())) {
            const copy = [...updated];
            copy[lastIdx] = { ...last, content: text || last.content, isStreaming: false };
            return copy;
          }
        }
        if (text) {
          const exists = updated.some(m => m.role === 'assistant' && m.type === 'text' && m.content?.trim() === text);
          if (exists) return updated;
          return [...updated, { role: 'assistant', type: 'text', content: text, isStreaming: false }];
        }
        return updated;
      });
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, pendingHITL]);

  // Persist conversation thread to backend
  useEffect(() => {
    if (!isThinking && messages.length > 0 && backendOnline) {
      const timer = setTimeout(() => {
        fetch(`http://localhost:5050/harness/history/${encodeURIComponent(sessionId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages, title: activeTabTitle })
        }).catch(() => {});
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [messages, isThinking, sessionId, activeTabTitle, backendOnline]);

  const switchSession = async (targetSid) => {
    setSessionId(targetSid);
    setShowSessionPicker(false);
    setPendingHITL(null);
    setIsThinking(false);
    if (sessionsList[targetSid]?.title) {
      setActiveTabTitle(sessionsList[targetSid].title);
    }
    try {
      const res = await fetch(`http://localhost:5050/harness/history/${encodeURIComponent(targetSid)}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data.history) ? data.history : []);
      }
    } catch {
      setMessages([]);
    }
  };

  const createNewSession = async () => {
    const newSid = `session_${Date.now()}`;
    const title = 'New Hyperflow Task';
    setSessionId(newSid);
    setActiveTabTitle(title);
    setMessages([]);
    setPendingHITL(null);
    setCurrentPlan({ steps: [], focus: '', elapsed: '', completed: 0, total: 0 });
    setShowSessionPicker(false);
    try {
      const res = await fetch('http://localhost:5050/harness/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: newSid, title, model: selectedModel })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session) {
          setSessionsList(prev => ({ ...prev, [newSid]: data.session }));
        }
      }
    } catch {}
  };

  const lastAssistantMsg = messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && messages[messages.length - 1]?.type === 'text'
    ? messages[messages.length - 1]
    : null;
  const detectedPrompt = !pendingHITL && !isThinking && lastAssistantMsg
    ? parseAiQuestionOptions(lastAssistantMsg.content)
    : null;

  const handleSend = async (textOverride = null) => {
    const text = (typeof textOverride === 'string' ? textOverride : input).trim();
    if (!text) return;

    // Attach active file tag if present
    const userMsg = {
      role: 'user',
      content: text,
      type: 'text',
      attachedFile: activeCodeFile && activeCodeFile !== 'main.py' ? activeCodeFile : (text.includes('Name_mismatch') ? 'Name_mismatch.py' : null)
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setHitlInput('');
    setIsThinking(true);
    setThoughtTime(1);
    setCurrentPlan({
      steps: [],
      focus: `Analyzing: "${text.slice(0, 45)}${text.length > 45 ? '...' : ''}"`,
      elapsed: '0s',
      completed: 0,
      total: 0
    });

    if (messages.length === 0) {
      setActiveTabTitle(text.slice(0, 18) + (text.length > 18 ? '...' : ''));
    }

    const contextPayload = {
      message: text,
      sessionId: sessionId,
      model: selectedModel,
      activeWorkspace: 'Hyperflow',
      activeCodeFile: activeCodeFile,
      workflowNodeCount: nodes.length,
      workflowNodes: nodes.map(n => ({ id: n.id, type: n.type, label: n.data?.label || n.type })),
      metadata: {
        agent: 'Hyperflow',
        developer: 'Kunal Patil',
        model: 'NVIDIA Nemotron'
      },
      history: messages
    };

    try {
      const targetUrl = 'http://localhost:5050/harness/chat';
      const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
      let res;
      try {
        res = await fetch(targetUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(contextPayload)
        });
      } catch (err) {
        res = await fetch('http://localhost:5050/api/harness/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify(contextPayload)
        });
      }

      if (res && res.ok) {
        let data = {};
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/event-stream')) {
          // Read streaming chunks line-by-line
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data:')) {
                const jsonStr = trimmed.slice(5).trim();
                if (jsonStr === '[DONE]') continue;
                try {
                  const evData = JSON.parse(jsonStr);
                  handleStreamEvent(evData);
                } catch {}
              }
            }
          }
          setIsThinking(false);
          return;
        } else {
          data = await res.json().catch(() => ({}));
        }
        setIsThinking(false);

        // Process deep agent checklist if returned
        if (data.checklist) {
          const checklistEntry = {
            role: 'assistant',
            type: 'checklist',
            steps: data.checklist.steps || [],
            focus: data.checklist.focus || '',
            elapsed: data.checklist.elapsed || '',
            total: data.checklist.total || (data.checklist.steps || []).length,
            completed: data.checklist.completed || 0
          };
          setCurrentPlan(checklistEntry);
          setMessages(prev => {
            const existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'checklist') : -1;
            if (existingIdx !== -1) {
              const updated = [...prev];
              updated[existingIdx] = checklistEntry;
              return updated;
            }
            return [...prev, checklistEntry];
          });
        }

        // Process file read actions if returned
        if (data.actions && Array.isArray(data.actions)) {
          data.actions.forEach(act => {
            if (act.action === 'Read') {
              setMessages(prev => [
                ...prev,
                { role: 'assistant', type: 'read_action', file: act.file, line: act.line || '' }
              ]);
            }
          });
        }

        // Process terminal commands if returned
        if (data.command) {
          const cmd = data.command.cmd || data.command.command || 'ls';
          setMessages(prev => {
            const existingCmdIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'command' && m.command === cmd) : -1;
            if (existingCmdIdx !== -1) {
              const updated = [...prev];
              updated[existingCmdIdx] = {
                ...updated[existingCmdIdx],
                command: cmd,
                cwd: data.command.cwd || updated[existingCmdIdx].cwd,
                output: data.command.output || updated[existingCmdIdx].output,
                status: data.command.status || 'Completed'
              };
              return updated;
            }
            return [
              ...prev,
              {
                role: 'assistant',
                type: 'command',
                command: cmd,
                cwd: data.command.cwd || '...\\Hyperflow',
                output: data.command.output || '',
                status: data.command.status || 'Completed'
              }
            ];
          });
        }

        // Process assistant reply
        if (data.reply || data.response) {
          const finalReply = (data.reply || data.response).trim();
          setMessages(prev => {
            const exists = prev.some(m =>
              m.role === 'assistant' &&
              m.type === 'text' &&
              (m.content?.trim() === finalReply || m.content?.includes(finalReply) || finalReply.includes(m.content?.trim()))
            );
            if (exists) {
              return prev.map(m => m.type === 'text' ? { ...m, isStreaming: false } : m);
            }
            const last = prev[prev.length - 1];
            if (last && last.role === 'assistant' && last.type === 'text') {
              return [
                ...prev.slice(0, -1),
                { ...last, content: finalReply, isStreaming: false }
              ];
            }
            return [
              ...prev,
              {
                role: 'assistant',
                type: 'text',
                content: finalReply,
                isStreaming: false
              }
            ];
          });
        }

        if (data.hitl) {
          setPendingHITL(data.hitl);
        }
      } else {
        throw new Error('Harness server not responding');
      }
    } catch (err) {
      setIsThinking(false);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          type: 'text',
          content: `Unable to connect to Hyperflow Harness Connector on port 5050. Please ensure super.py is running.`
        }
      ]);
    }
  };

  const handleHITLDecision = async (approved, alwaysAllow = false) => {
    const action = pendingHITL;
    try {
      await fetch('http://localhost:5050/harness/approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionId: action?.actionId || action?.id || 'action_1',
          decision: approved,
          alwaysAllow: Boolean(alwaysAllow)
        })
      });
    } catch { }

    if (approved) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          type: 'command',
          command: action?.command || action?.arguments?.command || action?.toolName || 'command',
          cwd: 'C:\\Users\\admin',
          output: alwaysAllow
            ? 'Action approved and granted permanent session permission.'
            : 'Action approved by Human In The Loop.',
          status: 'Completed',
          dotStatus: 'approved',
          sandbox: sandboxInfo.kind
        }
      ]);
    } else {
      // Mimic Screenshot 2 & 3: Hollow dot + Rejected note
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          type: 'command',
          command: action?.command || action?.arguments?.command || 'command',
          cwd: 'C:\\Users\\admin',
          output: '',
          status: 'Rejected',
          dotStatus: 'rejected',
          rejectionNote: `Rejected ${action?.risk || 'action'} by Human In The Loop`,
          sandbox: sandboxInfo.kind
        }
      ]);
    }
    setPendingHITL(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleThought = (idx) => {
    setCollapsedThoughts(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleCommand = (idx) => {
    setCollapsedCommands(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const copyText = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const copyCommandText = (cmd, output, idx) => {
    navigator.clipboard.writeText(`${cmd}\n${output || ''}`);
    setCopiedCmdIdx(idx);
    setTimeout(() => setCopiedCmdIdx(null), 1800);
  };

  // Helper for syntax highlight in terminal command lines
  const renderCommandLine = (cmdStr) => {
    const parts = (cmdStr || '').split(' ');
    const firstWord = parts[0] || '';
    const rest = parts.slice(1).join(' ');

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontFamily: "'JetBrains Mono', Consolas, monospace", flexWrap: 'wrap' }}>
        <span style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 600 }}>{firstWord}</span>
        {rest && <span style={{ color: isDark ? '#93c5fd' : '#1d4ed8' }}>{rest}</span>}
      </div>
    );
  };

  // Helper to extract clean command name for the header (e.g. "Command python, py" or "Command ls in ...")
  const getHeaderCmdName = (cmdStr) => {
    if (!cmdStr) return 'command';
    const first = cmdStr.split(' ')[0];
    if (cmdStr.includes(';')) {
      const parts = cmdStr.split(';').map(p => p.trim().split(' ')[0]).filter(Boolean);
      return parts.join(', ');
    }
    return first;
  };

  const totalSteps = currentPlan?.total || currentPlan?.steps?.length || 1;
  const completedSteps = currentPlan?.completed !== undefined
    ? currentPlan.completed
    : (currentPlan?.steps || []).filter(s => s.status === 'done' || s.status === 'completed').length;
  const progressPercent = Math.min(100, Math.round((completedSteps / totalSteps) * 100));

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: isDark ? '#141417' : '#ffffff',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: isDark ? '#f4f4f5' : '#18181b',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* ── Top Header / Tab Bar (Matching Screenshot 2: [Name_mismatch.py] + Clock + More) ── */}
      <div
        style={{
          height: '42px',
          borderBottom: `1px solid ${isDark ? '#27272e' : '#eef0f2'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          background: isDark ? '#18181c' : '#fafafa',
          flexShrink: 0,
          zIndex: 10
        }}
      >
        {/* Left: Active Task Tab with subtle loading spinner */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              fontWeight: 500,
              color: isDark ? '#f4f4f5' : '#27272a',
              background: isDark ? '#1f1f24' : '#ffffff',
              padding: '5px 14px',
              borderRadius: '6px',
              border: `1px solid ${isDark ? '#2d2d35' : '#e5e7eb'}`,
              maxWidth: '320px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                border: `2px solid ${isDark ? '#52525b' : '#a1a1aa'}`,
                borderTopColor: isDark ? '#f4f4f5' : '#18181b',
                animation: isThinking ? 'spin 1s linear infinite' : 'none'
              }}
            />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeTabTitle}
            </span>
          </div>

          {/* Sandbox Indicator Pill */}
          <div
            onClick={() => setShowSandboxDetails(prev => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '6px',
              cursor: 'pointer',
              background: isDark ? 'rgba(56, 189, 248, 0.12)' : '#e0f2fe',
              color: isDark ? '#38bdf8' : '#0284c7',
              border: `1px solid ${isDark ? '#0284c7' : '#bae6fd'}`
            }}
            title="Sandbox Environment Isolation"
          >
            <Box size={13} />
            <span>Sandbox: {sandboxInfo.kind.toUpperCase()}</span>
            <ChevronDown size={12} />
          </div>

          {/* HITL Permissions Pill */}
          <div
            onClick={() => setShowPermsModal(prev => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '6px',
              cursor: 'pointer',
              background: isDark ? 'rgba(37, 99, 235, 0.12)' : '#eff6ff',
              color: isDark ? '#60a5fa' : '#2563eb',
              border: `1px solid ${isDark ? '#2563eb' : '#bfdbfe'}`
            }}
            title="Human-In-The-Loop Approval Policy"
          >
            <ShieldAlert size={13} />
            <span>HITL Active</span>
          </div>
        </div>

        {/* Right: Tab Actions: +, Clock, More, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Connection status dot */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              color: backendOnline ? (isDark ? '#60a5fa' : '#2563eb') : '#71717a',
              marginRight: '6px'
            }}
            title={backendOnline ? 'Connected to Harness Backend (Port 5050)' : 'Harness Backend Offline'}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: backendOnline ? '#2563eb' : '#71717a', display: 'inline-block' }} />
            <span>{backendOnline ? 'Online' : 'Disconnected'}</span>
          </div>

          <button
            onClick={createNewSession}
            title="New Conversation"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#a1a1aa' : '#71717a', padding: '6px', borderRadius: '4px', display: 'flex' }}
          >
            <Plus size={16} />
          </button>
          <button
            onClick={() => setShowSessionPicker(prev => !prev)}
            title="Conversations"
            style={{
              background: showSessionPicker ? (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)') : 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: showSessionPicker ? (isDark ? '#ffffff' : '#18181b') : (isDark ? '#a1a1aa' : '#71717a'),
              padding: '6px',
              borderRadius: '4px',
              display: 'flex'
            }}
          >
            <Clock size={16} />
          </button>
          <button
            title="More Options"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#a1a1aa' : '#71717a', padding: '6px', borderRadius: '4px', display: 'flex' }}
          >
            <MoreHorizontal size={16} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Close Hyperflow View"
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#a1a1aa' : '#71717a', padding: '6px', borderRadius: '4px', display: 'flex' }}
            >
              <X size={17} />
            </button>
          )}
        </div>
      </div>

      {/* ── Conversations Drawer (Threads & Vector-Backed Sessions) ── */}
      {showSessionPicker && (
        <div
          style={{
            position: 'absolute',
            top: '48px',
            right: '16px',
            width: '310px',
            maxHeight: '72vh',
            zIndex: 60,
            borderRadius: '10px',
            background: isDark ? '#18181b' : '#ffffff',
            border: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`,
            boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <div style={{ padding: '12px', borderBottom: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: isDark ? '#a1a1aa' : '#71717a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Conversations
              </span>
              <button
                onClick={() => setShowSessionPicker(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#a1a1aa' : '#71717a', display: 'flex', padding: '2px' }}
              >
                <X size={14} />
              </button>
            </div>
            <button
              onClick={createNewSession}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '7px',
                border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`,
                background: isDark ? '#27272a' : '#f4f4f5',
                color: isDark ? '#f4f4f5' : '#18181b',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Plus size={14} />
              <span>New Conversation</span>
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '6px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {Object.entries(sessionsList)
              .sort(([, a], [, b]) => (b?.last_active || 0) - (a?.last_active || 0))
              .map(([sid, s]) => {
                const isActive = sid === sessionId;
                const diffSec = Math.max(0, Math.floor(Date.now() / 1000 - (s?.last_active || Date.now() / 1000)));
                const relTime = diffSec < 60 ? `${diffSec}s` : diffSec < 3600 ? `${Math.floor(diffSec / 60)}m` : diffSec < 86400 ? `${Math.floor(diffSec / 3600)}h` : `${Math.floor(diffSec / 86400)}d`;
                return (
                  <div
                    key={sid}
                    onClick={() => switchSession(sid)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '7px',
                      cursor: 'pointer',
                      background: isActive ? (isDark ? 'rgba(59, 130, 246, 0.14)' : '#eff6ff') : 'transparent',
                      border: `1px solid ${isActive ? (isDark ? '#2563eb' : '#bfdbfe') : 'transparent'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: isActive ? 600 : 500, color: isDark ? '#f4f4f5' : '#18181b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s?.title || sid}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: isDark ? '#71717a' : '#71717a', marginTop: '2px' }}>
                        <Folder size={11} />
                        <span>Hyperflow</span>
                        <span>({s?.message_count || 0})</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      <span style={{ fontSize: '11px', color: isDark ? '#71717a' : '#9ca3af' }}>{relTime}</span>
                      {isActive && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3b82f6' }} />}
                    </div>
                  </div>
                );
              })}
            {Object.keys(sessionsList).length === 0 && (
              <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: isDark ? '#71717a' : '#9ca3af' }}>
                No saved conversations yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sandbox Info Popover / Dropdown */}
      {showSandboxDetails && (
        <div
          style={{
            position: 'absolute',
            top: '48px',
            left: '260px',
            width: '320px',
            padding: '14px',
            borderRadius: '10px',
            background: isDark ? '#1e1e24' : '#ffffff',
            border: `1px solid ${isDark ? '#3b3b48' : '#e2e8f0'}`,
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
            zIndex: 100,
            fontSize: '12.5px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Box size={14} color="#38bdf8" /> Sandbox Isolation Details</span>
            <button
              onClick={() => setShowSandboxDetails(false)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', color: isDark ? '#cbd5e1' : '#475569' }}>
            <div><strong>Environment:</strong> {sandboxInfo.kind.toUpperCase()} Sandbox</div>
            <div><strong>Isolated Workspace:</strong> {sandboxInfo.workspace}</div>
            <div><strong>Resource Limits:</strong> 2048 MB Memory, 60s Timeout</div>
            <div><strong>Network Security:</strong> Scrubbed & Isolated</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              onClick={async () => {
                await fetch('http://localhost:5050/harness/sandbox', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ sandbox: 'local' })
                }).catch(() => {});
                setSandboxInfo(prev => ({ ...prev, kind: 'local' }));
                setShowSandboxDetails(false);
              }}
              style={{
                flex: 1,
                padding: '5px',
                borderRadius: '5px',
                border: `1px solid ${isDark ? '#3b3b48' : '#cbd5e1'}`,
                background: sandboxInfo.kind === 'local' ? '#0284c7' : 'transparent',
                color: sandboxInfo.kind === 'local' ? '#ffffff' : 'inherit',
                cursor: 'pointer'
              }}
            >
              Local Sandbox
            </button>
            <button
              onClick={async () => {
                await fetch('http://localhost:5050/harness/sandbox', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ sandbox: 'docker' })
                }).catch(() => {});
                setSandboxInfo(prev => ({ ...prev, kind: 'docker' }));
                setShowSandboxDetails(false);
              }}
              style={{
                flex: 1,
                padding: '5px',
                borderRadius: '5px',
                border: `1px solid ${isDark ? '#3b3b48' : '#cbd5e1'}`,
                background: sandboxInfo.kind === 'docker' ? '#0284c7' : 'transparent',
                color: sandboxInfo.kind === 'docker' ? '#ffffff' : 'inherit',
                cursor: 'pointer'
              }}
            >
              Docker Sandbox
            </button>
          </div>
        </div>
      )}

      {/* HITL Permissions Popover */}
      {showPermsModal && (
        <div
          style={{
            position: 'absolute',
            top: '48px',
            left: '420px',
            width: '320px',
            padding: '14px',
            borderRadius: '10px',
            background: isDark ? '#1e1e24' : '#ffffff',
            border: `1px solid ${isDark ? '#3b3b48' : '#e2e8f0'}`,
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
            zIndex: 100,
            fontSize: '12.5px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><ShieldAlert size={14} color="#fbbf24" /> HITL Permission Policy</span>
            <button
              onClick={() => setShowPermsModal(false)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ color: isDark ? '#cbd5e1' : '#475569', lineHeight: 1.5 }}>
            <div><strong>Auto-Approve:</strong> WORKSPACE_WRITE</div>
            <div><strong>Prompt on:</strong> EXTERNAL & SENSITIVE tools</div>
            <div><strong>Deny Above:</strong> DANGEROUS actions</div>
          </div>
          <button
            onClick={async () => {
              await fetch('http://localhost:5050/harness/permissions', { method: 'DELETE' }).catch(() => {});
              setShowPermsModal(false);
            }}
            style={{
              padding: '6px',
              borderRadius: '5px',
              border: `1px solid ${isDark ? '#e11d48' : '#f43f5e'}`,
              background: 'transparent',
              color: isDark ? '#f43f5e' : '#e11d48',
              cursor: 'pointer',
              fontWeight: 500
            }}
          >
            Clear Stored Grants
          </button>
        </div>
      )}

      {/* ── Main 70% / 30% Split Layout Container ── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          width: '100%',
          height: 'calc(100% - 42px)',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* ── LEFT 70%: Agent Interaction Flow & Chat Stream ── */}
        <div
          style={{
            flex: '0 0 70%',
            width: '70%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            overflow: 'hidden',
            borderRight: `1px solid ${isDark ? '#27272e' : '#eef0f2'}`
          }}
        >
          {/* Scrollable message stream */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingBottom: '160px' // Space for floating input card
            }}
          >
        {/* Empty State: Matching Screenshot 1 */}
        {messages.length === 0 && !isThinking && (
          <div
            style={{
              flex: 1,
              width: '100%',
              minHeight: '60vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              position: 'relative',
              userSelect: 'none'
            }}
          >
            {/* Wavy contour lines watermark */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                pointerEvents: 'none',
                opacity: isDark ? 0.05 : 0.04,
                backgroundImage: `radial-gradient(circle at 50% 50%, currentColor 1.2px, transparent 1.2px)`,
                backgroundSize: '28px 28px'
              }}
            />

            {/* Triad Hexagonal Logo */}
            <div style={{ marginBottom: '16px', transform: 'scale(1.4)' }}>
              <HyperflowTriadIcon size={48} color={isDark ? '#e4e4e7' : '#18181b'} />
            </div>

            <div style={{ fontSize: '20px', fontWeight: 600, color: isDark ? '#f4f4f5' : '#18181b', marginBottom: '8px' }}>
              Hyperflow Local
            </div>
            <div style={{ fontSize: '14px', color: isDark ? '#71717a' : '#71717a', maxWidth: '420px', lineHeight: 1.5 }}>
              Describe your task to Hyperflow. Autonomous coding agent developed by <strong>Kunal Patil</strong> powered by <strong>NVIDIA Nemotron</strong>.
            </div>
          </div>
        )}

        {/* Message Stream Container (Centered, max-width 880px) */}
        {messages.length > 0 && (
          <div
            style={{
              width: '100%',
              maxWidth: '880px',
              padding: '24px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            {messages.map((msg, idx) => {
              // User message bubble (Screenshot 2: With attached file badge)
              if (msg.role === 'user') {
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      marginTop: '6px'
                    }}
                  >
                    <div
                      style={{
                        background: isDark ? '#26262d' : '#f0f0f2',
                        color: isDark ? '#f4f4f5' : '#18181b',
                        padding: '10px 18px',
                        borderRadius: '18px 18px 4px 18px',
                        fontSize: '14px',
                        lineHeight: '1.5',
                        maxWidth: '82%',
                        wordBreak: 'break-word',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '6px'
                      }}
                    >
                      {msg.attachedFile && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: isDark ? 'rgba(56, 189, 248, 0.15)' : '#e0f2fe',
                            color: isDark ? '#38bdf8' : '#0369a1',
                            border: `1px solid ${isDark ? '#075985' : '#bae6fd'}`,
                            padding: '1px 8px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontFamily: 'monospace',
                            fontWeight: 500
                          }}
                        >
                          <FileCode size={12} />
                          <span>{msg.attachedFile}</span>
                        </span>
                      )}
                      <span>{msg.content}</span>
                    </div>
                  </div>
                );
              }

              // Deep Agents Multi-Agent Orchestration Card
              if (msg.type === 'subagents_block') {
                const isCollapsed = collapsedSubagents[idx];
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '820px', width: '100%' }}>
                    <div
                      style={{
                        borderRadius: '12px',
                        border: `1px solid ${isDark ? '#3b3b4f' : '#e2e8f0'}`,
                        background: isDark ? '#181822' : '#f8faff',
                        padding: '16px 20px',
                        boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      {/* Header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Bot size={16} color={isDark ? '#a855f7' : '#9333ea'} />
                          <span style={{ fontSize: '13px', fontWeight: 600, color: isDark ? '#f4f4f5' : '#0f172a' }}>
                            Deep Agents Multi-Agent Orchestration
                          </span>
                          <span style={{
                            fontSize: '11px',
                            padding: '1px 8px',
                            borderRadius: '10px',
                            background: isDark ? 'rgba(168, 85, 247, 0.2)' : '#f3e8ff',
                            color: isDark ? '#c084fc' : '#7e22ce',
                            fontWeight: 500
                          }}>
                            {msg.completed || 0}/{msg.total || msg.tasks?.length || 0} Finished
                          </span>
                        </div>
                        <div
                          onClick={() => setCollapsedSubagents(prev => ({ ...prev, [idx]: !prev[idx] }))}
                          style={{ cursor: 'pointer', color: isDark ? '#a1a1aa' : '#64748b', display: 'flex' }}
                        >
                          {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                        </div>
                      </div>

                      {/* Subagents List */}
                      {!isCollapsed && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {(msg.tasks || []).map((t, tIdx) => {
                            const isDone = t.status === 'done';
                            const isInProgress = t.status === 'in_progress';
                            return (
                              <div
                                key={tIdx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
                                  border: `1px solid ${isDark ? '#272733' : '#eef2f6'}`,
                                  fontSize: '13px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {isDone ? (
                                    <CheckCircle2 size={16} color={isDark ? "#60a5fa" : "#2563eb"} />
                                  ) : isInProgress ? (
                                    <span style={{ color: '#38bdf8', animation: 'spin 1.2s linear infinite', display: 'flex' }}>
                                      <Loader2 size={15} />
                                    </span>
                                  ) : (
                                    <span style={{ width: '14px', height: '14px', borderRadius: '50%', border: `1.5px solid ${isDark ? '#52525b' : '#cbd5e1'}`, display: 'inline-block' }} />
                                  )}
                                  <span style={{
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    padding: '2px 7px',
                                    borderRadius: '5px',
                                    background: isDark ? '#2e1065' : '#f3e8ff',
                                    color: isDark ? '#d8b4fe' : '#7e22ce'
                                  }}>
                                    {t.role || 'Specialist'}
                                  </span>
                                  <span style={{ color: isDark ? '#e4e4e7' : '#18181b', fontWeight: 500 }}>
                                    {t.title}
                                  </span>
                                </div>
                                {t.elapsed && (
                                  <span style={{ fontSize: '11px', color: isDark ? '#71717a' : '#94a3b8' }}>
                                    {t.elapsed}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Focus subtext */}
                      {msg.focus && (
                        <div style={{ fontSize: '12px', color: isDark ? '#a1a1aa' : '#64748b', fontStyle: 'italic', paddingTop: '2px' }}>
                          Current Focus: {msg.focus}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              // Deep Agents Live Checklist Card (Matches user screenshot)
              if (msg.type === 'checklist') {
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '820px', width: '100%' }}>
                    <div
                      style={{
                        borderRadius: '12px',
                        border: `1px solid ${isDark ? '#282830' : '#e2e8f0'}`,
                        background: isDark ? '#19191d' : '#f8fafc',
                        padding: '16px 20px',
                        boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.25)' : '0 1px 4px rgba(0,0,0,0.02)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      {/* Steps List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(msg.steps || []).map((step, sIdx) => {
                          const isDone = step.status === 'done';
                          const isInProgress = step.status === 'in_progress';
                          return (
                            <div
                              key={sIdx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                fontSize: '13.5px',
                                lineHeight: '1.4'
                              }}
                            >
                              {/* Status Icon matching screenshot */}
                              {isDone ? (
                                <span style={{ color: isDark ? '#71717a' : '#94a3b8', display: 'flex', alignItems: 'center' }}>
                                  <CheckCircle2 size={16} strokeWidth={2} />
                                </span>
                              ) : isInProgress ? (
                                <span style={{ color: isDark ? '#f4f4f5' : '#0f172a', fontWeight: 600, display: 'flex', alignItems: 'center', letterSpacing: '1px' }}>
                                  <span style={{ animation: 'pulse 1.2s infinite' }}>⠿</span>
                                </span>
                              ) : (
                                <span style={{ color: isDark ? '#52525b' : '#cbd5e1', display: 'flex', alignItems: 'center' }}>
                                  <span style={{ width: '14px', height: '14px', borderRadius: '50%', border: `1.5px solid currentColor`, display: 'inline-block' }} />
                                </span>
                              )}

                              {/* Title */}
                              <span
                                style={{
                                  color: isDone
                                    ? (isDark ? '#71717a' : '#94a3b8')
                                    : isInProgress
                                    ? (isDark ? '#f4f4f5' : '#0f172a')
                                    : (isDark ? '#a1a1aa' : '#64748b'),
                                  fontWeight: isInProgress ? 500 : 400
                                }}
                              >
                                {step.title}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Focus & Elapsed Subtext below card */}
                    {(msg.focus || msg.elapsed) && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '12.5px',
                          color: isDark ? '#71717a' : '#94a3b8',
                          paddingLeft: '4px',
                          paddingRight: '4px'
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
                          {msg.focus || 'Deep Agents running asynchronously...'}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                          {msg.elapsed && <span>{msg.elapsed}</span>}
                          <ChevronRight size={14} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              // Real-time Streaming Thoughts / Reasoning Block
              if (msg.type === 'thought_block') {
                const isCollapsed = collapsedThoughts[idx];
                const cleanThoughtText = formatStreamingThought(msg.thoughtText || '').trim();
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '820px', width: '100%' }}>
                    <div
                      onClick={() => toggleThought(idx)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        userSelect: 'none',
                        background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', color: isDark ? '#93c5fd' : '#0284c7', fontWeight: 500 }}>
                        <Brain size={15} style={{ color: isDark ? '#38bdf8' : '#0284c7', animation: (msg.isStreaming || isThinking) ? 'pulse 1.2s infinite' : 'none' }} />
                        <span>Thoughts {msg.duration ? `(${msg.duration}s)` : '(1s)'}</span>
                        {msg.isStreaming && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: isDark ? '#38bdf8' : '#0284c7', marginLeft: '4px' }}>
                            <Loader2 size={11} className="animate-spin" />
                            <span>Thinking...</span>
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isDark ? '#71717a' : '#9ca3af' }}>
                        {cleanThoughtText && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              copyText(cleanThoughtText, `thought_${idx}`);
                            }}
                            title="Copy Thoughts"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              color: 'inherit',
                              padding: '2px',
                              display: 'flex'
                            }}
                          >
                            {copiedIdx === `thought_${idx}` ? <Check size={12} color={isDark ? "#60a5fa" : "#2563eb"} /> : <Copy size={12} />}
                          </button>
                        )}
                        {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                      </div>
                    </div>

                    {!isCollapsed && cleanThoughtText && (
                      <div
                        style={{
                          padding: '10px 16px',
                          borderRadius: '8px',
                          background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                          borderLeft: `2.5px solid ${isDark ? '#38bdf8' : '#0284c7'}`,
                          fontSize: '12.5px',
                          color: isDark ? '#cbd5e1' : '#475569',
                          lineHeight: 1.6,
                          wordBreak: 'break-word'
                        }}
                      >
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({ children }) => <p style={{ margin: '0.35em 0', lineHeight: 1.6 }}>{children}</p>,
                            ul: ({ children }) => <ul style={{ listStyleType: 'disc', paddingLeft: '18px', margin: '0.35em 0' }}>{children}</ul>,
                            ol: ({ children }) => <ol style={{ listStyleType: 'decimal', paddingLeft: '18px', margin: '0.35em 0' }}>{children}</ol>,
                            li: ({ children }) => <li style={{ margin: '0.15em 0' }}>{children}</li>,
                            code: ({ inline, children }) => (
                              <code style={{
                                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                fontSize: '11.5px',
                                color: isDark ? '#93c5fd' : '#1d4ed8'
                              }}>
                                {children}
                              </code>
                            ),
                            blockquote: ({ children }) => (
                              <blockquote style={{
                                borderLeft: `2px solid ${isDark ? '#4b5563' : '#cbd5e1'}`,
                                paddingLeft: '10px',
                                margin: '0.35em 0',
                                color: isDark ? '#9ca3af' : '#64748b'
                              }}>
                                {children}
                              </blockquote>
                            )
                          }}
                        >
                          {cleanThoughtText}
                        </ReactMarkdown>
                        {msg.isStreaming && (
                          <span
                            style={{
                              display: 'inline-block',
                              width: '6px',
                              height: '13px',
                              background: isDark ? '#38bdf8' : '#0284c7',
                              marginLeft: '3px',
                              verticalAlign: 'middle',
                              animation: 'pulse 0.8s infinite'
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              // Read Action Pill Item (Matching Screenshot 2: Read [Name_mismatch.py #L559])
              if (msg.type === 'read_action') {
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: isDark ? '#a1a1aa' : '#71717a', fontWeight: 500 }}>
                      <Brain size={15} style={{ color: isDark ? '#38bdf8' : '#0284c7', animation: isThinking ? 'pulse 1.2s infinite' : 'none' }} />
                      <span>Thoughts {msg.duration ? `(${msg.duration}s)` : ''}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: isDark ? '#a1a1aa' : '#52525b', paddingLeft: '2px' }}>
                      <Folder size={14} color={isDark ? '#71717a' : '#9ca3af'} />
                      <span>Read</span>
                      <span
                        style={{
                          background: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                          color: isDark ? '#60a5fa' : '#2563eb',
                          border: `1px solid ${isDark ? '#1e3a8a' : '#bfdbfe'}`,
                          padding: '1px 7px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontFamily: 'monospace',
                          fontWeight: 500
                        }}
                      >
                        {msg.file} {msg.line}
                      </span>
                    </div>
                  </div>
                );
              }

              // Command Terminal Card (Matches Screenshot 1, 2, 3)
              if (msg.type === 'command') {
                const isCollapsed = collapsedCommands[idx];
                const isRejected = msg.dotStatus === 'rejected' || msg.status === 'Rejected';
                const isCancelled = msg.status === 'Canceled';

                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '820px' }}>
                    {/* Thoughts indicator above command */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12.5px',
                        color: isDark ? '#a1a1aa' : '#71717a',
                        fontWeight: 500,
                        cursor: 'pointer'
                      }}
                      onClick={() => toggleThought(idx)}
                    >
                      <Brain size={15} style={{ color: isDark ? '#38bdf8' : '#0284c7', animation: isThinking ? 'pulse 1.2s infinite' : 'none' }} />
                      <span>Thoughts {msg.duration ? `(${msg.duration}s)` : ''}</span>
                    </div>

                    {/* Monospace Command execution box */}
                    <div
                      style={{
                        borderRadius: '12px',
                        border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                        background: isDark ? '#18181c' : '#ffffff',
                        padding: '14px 18px',
                        fontSize: '12.5px',
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.2)' : '0 1px 4px rgba(0,0,0,0.02)'
                      }}
                    >
                      {/* Top Header: window icon + Command name + Copy button */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '10px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: isDark ? '#a1a1aa' : '#52525b', fontSize: '12.5px', flexWrap: 'wrap' }}>
                          <SquareTerminal size={14} />
                          <span>Command {getHeaderCmdName(msg.command)} in {msg.cwd || 'C:\\Users\\admin'}</span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: isDark ? 'rgba(56, 189, 248, 0.12)' : '#e0f2fe',
                              color: isDark ? '#38bdf8' : '#0369a1',
                              border: `1px solid ${isDark ? '#075985' : '#bae6fd'}`,
                              fontWeight: 500
                            }}
                          >
                            Sandbox: {msg.sandbox || sandboxInfo.kind}
                          </span>
                        </div>
                        <button
                          onClick={() => copyCommandText(msg.command, msg.output, idx)}
                          title="Copy Command & Output"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: isDark ? '#71717a' : '#9ca3af',
                            padding: '3px',
                            display: 'flex'
                          }}
                        >
                          {copiedCmdIdx === idx ? <Check size={13} color={isDark ? "#60a5fa" : "#2563eb"} /> : <Copy size={13} />}
                        </button>
                      </div>

                      {/* Command Line with Circle Indicator */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          marginBottom: msg.output ? '10px' : '4px'
                        }}
                      >
                        {isRejected || isCancelled ? (
                          <span style={{ color: isDark ? '#71717a' : '#94a3b8', fontSize: '13px', lineHeight: '1.4' }}>○</span>
                        ) : (
                          <span style={{ color: '#0284c7', fontSize: '13px', lineHeight: '1.4' }}>●</span>
                        )}
                        {renderCommandLine(msg.command)}
                      </div>

                      {/* Terminal Output */}
                      {msg.output && !isCollapsed && (
                        <div
                          style={{
                            color: isDark ? '#a1a1aa' : '#64748b',
                            whiteSpace: 'pre-wrap',
                            lineHeight: '1.7',
                            fontSize: '12px',
                            paddingLeft: '18px'
                          }}
                        >
                          {msg.output}
                        </div>
                      )}

                      {/* Expand/Collapse Chevron */}
                      {msg.output && (
                        <div
                          onClick={() => toggleCommand(idx)}
                          style={{
                            display: 'flex',
                            justifyContent: 'center',
                            marginTop: '8px',
                            cursor: 'pointer',
                            color: isDark ? '#71717a' : '#9ca3af'
                          }}
                        >
                          {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                        </div>
                      )}
                    </div>

                    {/* Status note below card */}
                    {isRejected ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: isDark ? '#71717a' : '#9ca3af', paddingLeft: '4px' }}>
                        <Ban size={13} />
                        <span>{msg.rejectionNote || 'Rejected background terminal command'}</span>
                      </div>
                    ) : isCancelled ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: isDark ? '#71717a' : '#9ca3af', paddingLeft: '4px' }}>
                        <Ban size={13} />
                        <span>Canceled background terminal command</span>
                      </div>
                    ) : (
                      <div style={{ fontSize: '12px', color: isDark ? '#71717a' : '#9ca3af', fontStyle: 'italic', paddingLeft: '4px' }}>
                        {msg.status || 'Analyzing..'}
                      </div>
                    )}
                  </div>
                );
              }

              // Assistant standard response (Formatted Markdown + Action Bar)
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '820px' }}>
                  <div
                    style={{
                      fontSize: '14px',
                      lineHeight: '1.65',
                      color: isDark ? '#e4e4e7' : '#18181b',
                      paddingLeft: '2px'
                    }}
                  >
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({ children }) => <p style={{ margin: '0.45em 0', lineHeight: 1.65 }}>{children}</p>,
                        table: ({ children }) => (
                          <div style={{ overflowX: 'auto', margin: '14px 0', borderRadius: '8px', border: `1px solid ${isDark ? '#3b3b48' : '#e2e8f0'}` }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                              {children}
                            </table>
                          </div>
                        ),
                        thead: ({ children }) => (
                          <thead style={{ background: isDark ? 'rgba(255,255,255,0.06)' : '#f8fafc', borderBottom: `2px solid ${isDark ? '#3b3b48' : '#e2e8f0'}` }}>
                            {children}
                          </thead>
                        ),
                        tbody: ({ children }) => <tbody>{children}</tbody>,
                        tr: ({ children }) => (
                          <tr style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'}` }}>
                            {children}
                          </tr>
                        ),
                        th: ({ children }) => (
                          <th style={{ padding: '9px 13px', fontWeight: 600, color: isDark ? '#f1f5f9' : '#1e293b', borderBottom: `1px solid ${isDark ? '#3b3b48' : '#e2e8f0'}` }}>
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td style={{ padding: '8px 13px', color: isDark ? '#cbd5e1' : '#334155', borderBottom: `1px solid ${isDark ? '#272733' : '#f1f5f9'}` }}>
                            {children}
                          </td>
                        ),
                        ul: ({ children }) => <ul style={{ listStyleType: 'disc', paddingLeft: '20px', margin: '0.5em 0' }}>{children}</ul>,
                        ol: ({ children }) => <ol style={{ listStyleType: 'decimal', paddingLeft: '20px', margin: '0.5em 0' }}>{children}</ol>,
                        li: ({ children }) => <li style={{ margin: '0.25em 0' }}>{children}</li>,
                        h1: ({ children }) => <h1 style={{ fontSize: '18px', fontWeight: 600, margin: '0.7em 0 0.3em' }}>{children}</h1>,
                        h2: ({ children }) => <h2 style={{ fontSize: '16px', fontWeight: 600, margin: '0.6em 0 0.25em' }}>{children}</h2>,
                        h3: ({ children }) => <h3 style={{ fontSize: '14.5px', fontWeight: 600, margin: '0.5em 0 0.2em' }}>{children}</h3>,
                        blockquote: ({ children }) => (
                          <blockquote style={{
                            borderLeft: `3px solid ${isDark ? '#3b82f6' : '#2563eb'}`,
                            paddingLeft: '12px',
                            margin: '0.6em 0',
                            color: isDark ? '#94a3b8' : '#64748b',
                            fontStyle: 'italic'
                          }}>
                            {children}
                          </blockquote>
                        ),
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              color: isDark ? '#60a5fa' : '#2563eb',
                              textDecoration: 'underline',
                              textUnderlineOffset: '2px'
                            }}
                          >
                            {children}
                          </a>
                        ),
                        pre: ({ children }) => <>{children}</>,
                        code: ({ node, inline, className, children, ...props }) => {
                          const codeText = String(children).replace(/\n$/, '');
                          const match = /language-(\w+)/.exec(className || '');
                          const isCodeBlock = !inline && (Boolean(match) || codeText.includes('\n'));

                          if (isCodeBlock) {
                            return (
                              <MarkdownCodeBlock
                                language={match ? match[1] : ''}
                                code={codeText}
                                isDark={isDark}
                              />
                            );
                          }

                          // If lock file (bun.lock)
                          if (codeText.includes('.lock') || codeText.includes('lock.json')) {
                            return (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  padding: '1px 6px',
                                  borderRadius: '5px',
                                  background: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                                  color: isDark ? '#60a5fa' : '#2563eb',
                                  border: `1px solid ${isDark ? '#1e3a8a' : '#bfdbfe'}`,
                                  fontSize: '12px',
                                  fontFamily: 'monospace',
                                  fontWeight: 500
                                }}
                              >
                                <Lock size={11} />
                                <span>{codeText}</span>
                              </span>
                            );
                          }

                          // If file reference (.py, .js, .ts, etc.)
                          if (/\.(py|js|jsx|ts|tsx|json|sh|html|css|sql|yaml|yml)$/i.test(codeText)) {
                            return (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '1px 6px',
                                  borderRadius: '5px',
                                  background: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
                                  color: isDark ? '#34d399' : '#059669',
                                  border: `1px solid ${isDark ? '#064e3b' : '#a7f3d0'}`,
                                  fontSize: '12px',
                                  fontFamily: 'monospace',
                                  fontWeight: 500
                                }}
                              >
                                <FileCode size={11} />
                                <span>{codeText}</span>
                              </span>
                            );
                          }

                          // Packages & terms
                          return (
                            <code
                              style={{
                                display: 'inline-block',
                                padding: '1px 6px',
                                borderRadius: '5px',
                                background: isDark ? '#27272a' : '#f1f5f9',
                                color: isDark ? '#e4e4e7' : '#1e293b',
                                border: `1px solid ${isDark ? '#3f3f46' : '#e2e8f0'}`,
                                fontSize: '12.5px',
                                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                fontWeight: 500
                              }}
                            >
                              {codeText}
                            </code>
                          );
                        }
                      }}
                    >
                      {typeof msg.content === 'string' ? msg.content.replace(/\|\s*\|/g, '|\n|') : msg.content}
                    </ReactMarkdown>
                    {msg.isStreaming && (
                      <span
                        style={{
                          display: 'inline-block',
                          width: '7px',
                          height: '14px',
                          background: isDark ? '#38bdf8' : '#0284c7',
                          marginLeft: '3px',
                          verticalAlign: 'middle',
                          animation: 'pulse 0.8s infinite'
                        }}
                      />
                    )}
                  </div>

                  {/* Action buttons bar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      marginTop: '4px',
                      color: isDark ? '#71717a' : '#9ca3af',
                      fontSize: '13px'
                    }}
                  >
                    <button
                      title="Thumbs Up"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      <ThumbsUp size={14} />
                    </button>
                    <button
                      title="Thumbs Down"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      <ThumbsDown size={14} />
                    </button>
                    <button
                      onClick={() => copyText(msg.content, idx)}
                      title="Copy"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      {copiedIdx === idx ? <Check size={14} color={isDark ? "#60a5fa" : "#2563eb"} /> : <Copy size={14} />}
                    </button>
                    <button
                      title="Git Branch / PR"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      <GitFork size={14} />
                    </button>
                    <button
                      title="Analytics & Stats"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      <BarChart2 size={14} />
                    </button>
                    <button
                      title="More"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', padding: '3px', display: 'flex' }}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Live Thinking Block */}
            {isThinking && (!messages.length || messages[messages.length - 1]?.type !== 'thought_block') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '820px', width: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12.5px',
                    color: isDark ? '#a1a1aa' : '#71717a',
                    fontWeight: 500
                  }}
                >
                  <Brain size={15} style={{ animation: 'pulse 1.2s infinite' }} />
                  <span>Thoughts</span>
                </div>
                <div
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                    borderLeft: `2px solid ${isDark ? '#38bdf8' : '#0284c7'}`,
                    fontSize: '12px',
                    color: isDark ? '#a1a1aa' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#0284c7', animation: 'ping 1s infinite' }} />
                  <span>Reasoning and planning execution...</span>
                </div>
              </div>
            )}

            {/* Minimal Blue Notice in Chat: direct user to right-sidebar HITL panel */}
            {(pendingHITL || (detectedPrompt?.hasQuestion && !isThinking)) && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: `1px solid ${isDark ? '#2563eb' : '#93c5fd'}`,
                  background: isDark ? 'rgba(37, 99, 235, 0.10)' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  maxWidth: '820px',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  color: isDark ? '#93c5fd' : '#1d4ed8'
                }}
              >
                <HelpCircle size={15} />
                <span>
                  {pendingHITL
                    ? 'Action requires your review in the Human In The Loop (HITL) panel on the right.'
                    : "Answer the bot's question in the Human In The Loop (HITL) panel on the right."}
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* ── Floating Bottom Input Card (Pinned to Bottom Center) ── */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '92%',
          maxWidth: '820px',
          zIndex: 40,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div
          style={{
            borderRadius: '14px',
            border: `1px solid ${isDark ? '#2d2d38' : '#e4e4e7'}`,
            background: isDark ? '#1c1c21' : '#ffffff',
            boxShadow: isDark ? '0 8px 30px rgba(0,0,0,0.5)' : '0 4px 20px rgba(0,0,0,0.08)',
            padding: '12px 16px 10px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* Tip Header: "Tip: Open Agent Sidebar (Ctrl+L)" */}
          <div
            style={{
              fontSize: '11px',
              color: isDark ? '#71717a' : '#8e8e93',
              userSelect: 'none',
              letterSpacing: '-0.01em'
            }}
          >
            Tip: Open Agent Sidebar (Ctrl+L)
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your task to Hyperflow..."
            rows={2}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              resize: 'none',
              fontSize: '13.5px',
              fontFamily: 'inherit',
              lineHeight: 1.5,
              color: isDark ? '#f4f4f5' : '#18181b',
              padding: 0
            }}
          />

          {/* Bottom Card Controls Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '4px'
            }}
          >
            {/* Left Controls: + , <> Code , SWE-2 Flash Medium */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                title="Add Attachment"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: isDark ? '#a1a1aa' : '#71717a',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '2px'
                }}
              >
                <Plus size={16} />
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12.5px',
                  color: isDark ? '#a1a1aa' : '#71717a',
                  cursor: 'pointer'
                }}
              >
                <Code2 size={15} />
                <span>Code</span>
              </div>

              {/* Model Selector Pill */}
              <div style={{ position: 'relative' }}>
                <div
                  onClick={() => setShowModelPicker(prev => !prev)}
                  style={{
                    fontSize: '12px',
                    color: isDark ? '#e4e4e7' : '#3f3f46',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 8px',
                    borderRadius: '5px',
                    background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'
                  }}
                >
                  <span>{selectedModel}</span>
                  <ChevronDown size={11} color={isDark ? '#a1a1aa' : '#71717a'} />
                </div>

                {showModelPicker && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '28px',
                      left: 0,
                      background: isDark ? '#26262d' : '#ffffff',
                      border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                      borderRadius: '8px',
                      padding: '4px',
                      boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
                      zIndex: 120,
                      minWidth: '200px'
                    }}
                  >
                    {AVAILABLE_MODELS.map(m => (
                      <div
                        key={m}
                        onClick={() => { setSelectedModel(m); setShowModelPicker(false); }}
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          background: selectedModel === m ? (isDark ? '#3b3b45' : '#f4f4f5') : 'transparent',
                          color: isDark ? '#f4f4f5' : '#18181b'
                        }}
                      >
                        {m}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sandbox Selector Pill */}
              <div
                onClick={() => setShowSandboxDetails(prev => !prev)}
                style={{
                  fontSize: '11.5px',
                  color: isDark ? '#38bdf8' : '#0284c7',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: isDark ? 'rgba(56, 189, 248, 0.12)' : '#e0f2fe',
                  border: `1px solid ${isDark ? '#0284c7' : '#bae6fd'}`
                }}
                title="Sandbox Isolation Mode"
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Box size={11} />
                  <span>{sandboxInfo.kind.toUpperCase()}</span>
                </span>
              </div>
            </div>

            {/* Right Controls: Triad Hyperflow Local badge, Mic, Send Arrow */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {isThinking && (
                <div style={{ animation: 'spin 1.2s linear infinite', display: 'flex' }}>
                  <Loader2 size={16} color={isDark ? '#38bdf8' : '#0284c7'} />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  color: isDark ? '#a1a1aa' : '#52525b',
                  fontWeight: 500
                }}
              >
                <HyperflowTriadIcon size={15} color={backendOnline ? (isDark ? '#60a5fa' : '#2563eb') : (isDark ? '#a1a1aa' : '#52525b')} />
                <span>Hyperflow Local</span>
              </div>

              <button
                title="Voice Input"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: isDark ? '#a1a1aa' : '#71717a',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '2px'
                }}
              >
                <Mic size={16} />
              </button>

              {/* Up-arrow send circular button */}
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                title="Send Task (Enter)"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: input.trim() ? (isDark ? '#ffffff' : '#18181b') : (isDark ? '#3f3f46' : '#d4d4d8'),
                  color: input.trim() ? (isDark ? '#18181b' : '#ffffff') : (isDark ? '#71717a' : '#a1a1aa'),
                  border: 'none',
                  cursor: input.trim() ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.15s, transform 0.1s'
                }}
              >
                <ArrowUp size={15} strokeWidth={2.4} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer: Matching Screenshot 3: Local & admin + Hyperflow Metadata */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11.5px',
            color: isDark ? '#71717a' : '#8e8e93',
            padding: '0 6px',
            userSelect: 'none',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Folder size={13} />
              <span>Local</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Folder size={13} />
              <span>admin</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', opacity: 0.9 }}>
            <span><strong>Agent:</strong> Hyperflow</span>
            <span>•</span>
            <span><strong>Dev:</strong> Kunal Patil</span>
            <span>•</span>
            <span><strong>Model:</strong> NVIDIA Nemotron</span>
          </div>
        </div>
      </div>
      </div>

        {/* ── RIGHT 30%: Dedicated Plan & Action Plans Progress Panel ── */}
        <div
          style={{
            flex: '0 0 30%',
            width: '30%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: isDark ? '#141417' : '#ffffff',
            borderLeft: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`,
            overflowY: 'auto',
            padding: '16px 18px',
            gap: '16px',
            boxSizing: 'border-box'
          }}
        >
          {/* 1. Header: Plan & Action Progress */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderBottom: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`, paddingBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', color: isDark ? '#ffffff' : '#000000' }}>
                <ListTodo size={17} color={isDark ? '#60a5fa' : '#2563eb'} />
                <span>Plan & Action Progress</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: isDark ? '#a1a1aa' : '#71717a', background: isDark ? '#27272a' : '#f4f4f5', padding: '3px 8px', borderRadius: '12px' }}>
                <Clock size={12} />
                <span>{currentPlan.elapsed || (thoughtTime ? `${Math.floor(thoughtTime / 60)}m ${String(thoughtTime % 60).padStart(2, '0')}s` : '0s')}</span>
              </div>
            </div>

            {/* Progress Metric & Bar */}
            {currentPlan.steps && currentPlan.steps.length > 0 ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: isDark ? '#a1a1aa' : '#71717a' }}>
                  <span>{completedSteps} of {totalSteps} Steps Complete</span>
                  <span style={{ fontWeight: 600, color: isDark ? '#60a5fa' : '#2563eb' }}>{progressPercent}%</span>
                </div>

                <div style={{ width: '100%', height: '6px', borderRadius: '3px', background: isDark ? '#27272a' : '#e5e7eb', overflow: 'hidden' }}>
                  <div style={{ width: `${progressPercent}%`, height: '100%', background: isDark ? '#3b82f6' : '#2563eb', transition: 'width 0.3s ease' }} />
                </div>
              </>
            ) : (
              <div style={{ fontSize: '11.5px', color: isDark ? '#71717a' : '#a1a1aa' }}>
                Dynamic multi-step plan updates live as actions execute.
              </div>
            )}
          </div>

          {/* 2. Current Focus Highlight Card */}
          {currentPlan.focus && (
            <div
              style={{
                borderRadius: '10px',
                padding: '12px 14px',
                background: isDark ? 'rgba(37, 99, 235, 0.08)' : '#eff6ff',
                border: `1px solid ${isDark ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: isDark ? '#60a5fa' : '#2563eb', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <span style={{ animation: 'pulse 1.2s infinite', fontSize: '13px' }}>⠿</span>
                <span>Current Focus</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: isDark ? '#ffffff' : '#000000', lineHeight: 1.4 }}>
                {currentPlan.focus}
              </div>
            </div>
          )}

          {/* 3. Action Plans Multi-Step Checklist */}
          {currentPlan.steps && currentPlan.steps.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: isDark ? '#71717a' : '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                Execution Checklist
              </div>

              {currentPlan.steps.map((step, idx) => {
                const isDone = step.status === 'done' || step.status === 'completed';
                const isInProgress = step.status === 'in_progress';

                return (
                  <div
                    key={step.id || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      padding: '9px 10px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      lineHeight: 1.4,
                      background: isInProgress
                        ? (isDark ? 'rgba(37, 99, 235, 0.1)' : '#eff6ff')
                        : 'transparent',
                      border: isInProgress
                        ? `1px solid ${isDark ? 'rgba(59, 130, 246, 0.4)' : '#bfdbfe'}`
                        : `1px solid ${isDark ? '#27272a' : '#f4f4f5'}`,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ marginTop: '2px', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                      {isDone ? (
                        <CheckCircle2 size={16} color={isDark ? '#60a5fa' : '#2563eb'} />
                      ) : isInProgress ? (
                        <span style={{ color: isDark ? '#60a5fa' : '#2563eb', fontWeight: 700, display: 'inline-block', animation: 'pulse 1.2s infinite', fontSize: '14px' }}>⠿</span>
                      ) : (
                        <Circle size={15} color={isDark ? '#52525b' : '#cbd5e1'} />
                      )}
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span
                        style={{
                          color: isDone
                            ? (isDark ? '#71717a' : '#94a3b8')
                            : isInProgress
                            ? (isDark ? '#ffffff' : '#000000')
                            : (isDark ? '#a1a1aa' : '#52525b'),
                          fontWeight: isInProgress ? 600 : (isDone ? 400 : 500),
                          textDecoration: isDone ? 'line-through' : 'none'
                        }}
                      >
                        {step.title}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                borderRadius: '10px',
                padding: '22px 14px',
                border: `1px dashed ${isDark ? '#27272a' : '#d4d4d8'}`,
                background: isDark ? 'rgba(255, 255, 255, 0.02)' : '#fafafa',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '8px'
              }}
            >
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isDark ? 'rgba(37, 99, 235, 0.12)' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ListTodo size={16} color={isDark ? '#60a5fa' : '#2563eb'} />
              </div>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: isDark ? '#ffffff' : '#000000' }}>
                Live Action Plan
              </div>
              <div style={{ fontSize: '11.5px', color: isDark ? '#71717a' : '#71717a', lineHeight: 1.4, maxWidth: '220px' }}>
                Assigned task steps, progress, and active focus will stream live here as Hyperflow executes.
              </div>
            </div>
          )}

          {/* 4. Human-In-The-Loop (HITL) Policy & Interactive Approval Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
            <div style={{ fontSize: '11px', fontWeight: 600, color: isDark ? '#71717a' : '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Human In The Loop (HITL)
            </div>

            {(() => {
              const isSecurityRisk = pendingHITL && ['DANGEROUS', 'HIGH', 'CRITICAL', 'SECURITY'].includes(String(pendingHITL.risk || '').toUpperCase());
              const isPermission = pendingHITL && (!pendingHITL.mode || pendingHITL.mode === 'permission');
              const hitlMode = pendingHITL?.mode || (pendingHITL ? 'permission' : (detectedPrompt?.options?.length ? 'options' : (detectedPrompt?.hasYesNo ? 'true_false' : 'input')));
              const activeOptions = pendingHITL?.options?.length ? pendingHITL.options.map((o, i) => typeof o === 'string' ? { id: i + 1, label: o, value: o } : o) : (detectedPrompt?.options || []);
              const activeQuestion = pendingHITL?.question || pendingHITL?.description || detectedPrompt?.questionText || (detectedPrompt?.hasQuestion ? 'Agent is awaiting your decision' : '');

              const submitHitlAnswer = (answerText) => {
                if (pendingHITL && pendingHITL.mode && pendingHITL.mode !== 'permission') {
                  fetch('http://localhost:5050/harness/approval', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      actionId: pendingHITL.actionId || pendingHITL.id || 'action_1',
                      decision: true,
                      alwaysAllow: false,
                      answer: answerText
                    })
                  }).catch(() => {});
                  setPendingHITL(null);
                }
                const formatted = activeQuestion ? `Q: ${activeQuestion}\nA: ${answerText}` : answerText;
                handleSend(formatted);
              };

              if (pendingHITL || (detectedPrompt?.hasQuestion && !isThinking)) {
                // Red box for Security Warning, Yellow box for Permission/Warning, Green box for HITL Question/Choice
                const boxBg = isSecurityRisk
                  ? (isDark ? 'rgba(239, 68, 68, 0.10)' : '#fef2f2')
                  : isPermission
                  ? (isDark ? 'rgba(245, 158, 11, 0.10)' : '#fffbeb')
                  : (isDark ? 'rgba(16, 185, 129, 0.10)' : '#ecfdf5');
                const boxBorder = isSecurityRisk
                  ? (isDark ? '#ef4444' : '#dc2626')
                  : isPermission
                  ? (isDark ? '#f59e0b' : '#d97706')
                  : (isDark ? '#10b981' : '#059669');
                const accentColor = isSecurityRisk
                  ? (isDark ? '#f87171' : '#dc2626')
                  : isPermission
                  ? (isDark ? '#fbbf24' : '#d97706')
                  : (isDark ? '#34d399' : '#059669');

                return (
                  <div
                    style={{
                      borderRadius: '10px',
                      padding: '12px 14px',
                      background: boxBg,
                      border: `1px solid ${boxBorder}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '12.5px', color: accentColor }}>
                        {isSecurityRisk ? <ShieldAlert size={16} /> : isPermission ? <Shield size={16} /> : <HelpCircle size={16} />}
                        <span>{isSecurityRisk ? 'Security Warning' : isPermission ? 'Permission Warning' : 'HITL Decision'}</span>
                      </div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 600,
                          padding: '2px 7px',
                          borderRadius: '10px',
                          background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.8)',
                          color: accentColor,
                          border: `1px solid ${boxBorder}`
                        }}
                      >
                        {pendingHITL?.risk || hitlMode.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: isDark ? '#e4e4e7' : '#1f2937', lineHeight: 1.45 }}>
                      {activeQuestion || `Agent requests permission to execute ${pendingHITL?.title || pendingHITL?.command}.`}
                    </div>

                    {pendingHITL && (pendingHITL.command || pendingHITL.title) && (
                      <div
                        style={{
                          padding: '6px 10px',
                          borderRadius: '5px',
                          background: isDark ? '#18181b' : '#ffffff',
                          border: `1px solid ${isDark ? '#27272a' : '#e5e7eb'}`,
                          fontFamily: 'monospace',
                          fontSize: '11px',
                          color: accentColor,
                          overflowX: 'auto',
                          whiteSpace: 'pre-wrap'
                        }}
                      >
                        {pendingHITL.command || pendingHITL.title}
                      </div>
                    )}

                    {/* Agent-decided HITL Mode Controls */}
                    {hitlMode === 'permission' && pendingHITL && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '2px' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => handleHITLDecision(false)}
                            style={{
                              flex: 1,
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`,
                              background: 'transparent',
                              color: isDark ? '#ffffff' : '#000000',
                              fontSize: '11.5px',
                              fontWeight: 500,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px'
                            }}
                          >
                            <X size={12} />
                            <span>Reject</span>
                          </button>
                          <button
                            onClick={() => handleHITLDecision(true, false)}
                            style={{
                              flex: 1.2,
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: 'none',
                              background: boxBorder,
                              color: '#ffffff',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px'
                            }}
                          >
                            <Check size={12} />
                            <span>Approve & Run</span>
                          </button>
                        </div>
                        <button
                          onClick={() => handleHITLDecision(true, true)}
                          style={{
                            width: '100%',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: `1px solid ${boxBorder}`,
                            background: 'transparent',
                            color: accentColor,
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px'
                          }}
                        >
                          <ShieldCheck size={13} />
                          <span>Always Allow (Session)</span>
                        </button>
                      </div>
                    )}

                    {hitlMode === 'options' && activeOptions.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                        {activeOptions.map((opt, i) => (
                          <button
                            key={opt.id || i}
                            onClick={() => submitHitlAnswer(opt.label || opt.value || String(opt))}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: `1px solid ${boxBorder}`,
                              background: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ffffff',
                              color: accentColor,
                              fontSize: '11.5px',
                              fontWeight: 500,
                              cursor: 'pointer',
                              textAlign: 'left'
                            }}
                          >
                            {opt.label || opt.value || String(opt)}
                          </button>
                        ))}
                      </div>
                    )}

                    {hitlMode === 'true_false' && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => submitHitlAnswer('True')}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#10b981',
                            color: '#ffffff',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px'
                          }}
                        >
                          <CheckCircle2 size={13} />
                          <span>True</span>
                        </button>
                        <button
                          onClick={() => submitHitlAnswer('False')}
                          style={{
                            flex: 1,
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: `1px solid ${isDark ? '#475569' : '#cbd5e1'}`,
                            background: 'transparent',
                            color: isDark ? '#e2e8f0' : '#334155',
                            fontSize: '11.5px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px'
                          }}
                        >
                          <XCircle size={13} />
                          <span>False</span>
                        </button>
                      </div>
                    )}

                    {hitlMode === 'input' && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          value={hitlInput}
                          onChange={(e) => setHitlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && hitlInput.trim()) {
                              e.preventDefault();
                              submitHitlAnswer(hitlInput.trim());
                            }
                          }}
                          placeholder="Enter response..."
                          style={{
                            flex: 1,
                            padding: '6px 8px',
                            borderRadius: '6px',
                            border: `1px solid ${boxBorder}`,
                            background: isDark ? '#0f172a' : '#ffffff',
                            color: isDark ? '#f8fafc' : '#0f172a',
                            fontSize: '11.5px',
                            outline: 'none'
                          }}
                        />
                        <button
                          onClick={() => hitlInput.trim() && submitHitlAnswer(hitlInput.trim())}
                          disabled={!hitlInput.trim()}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: 'none',
                            background: hitlInput.trim() ? boxBorder : (isDark ? '#334155' : '#cbd5e1'),
                            color: '#ffffff',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: hitlInput.trim() ? 'pointer' : 'not-allowed'
                          }}
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  style={{
                    borderRadius: '8px',
                    padding: '10px 12px',
                    background: isDark ? 'rgba(16, 185, 129, 0.08)' : '#ecfdf5',
                    border: `1px solid ${isDark ? '#059669' : '#10b981'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    color: isDark ? '#6ee7b7' : '#065f46'
                  }}
                >
                  <ShieldCheck size={15} color={isDark ? '#34d399' : '#059669'} />
                  <span>HITL Guard Active: Safe workspace operations auto-approved; prompts on dangerous actions or questions.</span>
                </div>
              );
            })()}
          </div>

          {/* 5. Subagents & Sandbox Diagnostics Footer */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto', paddingTop: '14px', borderTop: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`, fontSize: '11.5px', color: isDark ? '#71717a' : '#71717a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Box size={13} /> Sandbox Mode
              </span>
              <span style={{ fontWeight: 600, color: isDark ? '#60a5fa' : '#2563eb' }}>{sandboxInfo.kind.toUpperCase()} (Isolated)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Shield size={13} /> Permission Policy
              </span>
              <span style={{ fontWeight: 500, color: isDark ? '#ffffff' : '#000000' }}>Auto-approve safe writes</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}
