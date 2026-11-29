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
  Send,
  Pencil,
  Camera,
  AlertTriangle,
  Info,
  Braces
} from 'lucide-react';
import {
  BrowserStepCard, BrowserToolkit, browserSnapshot, browserHealStep,
  browserResolveSelector, queryToSelector, createEventDeduper,
  browserStepToAction, commitStepsToNode, stepsToContextText,
} from './chat';

// Hyperflow Graph DAG icon (crisp monochrome/black workflow graph mark)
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
    <path
      d="M8 9H15C17.2 9 18 11 18 13V19C18 21 18.8 23 21 23H24M8 9L14 16L8 23M18 16H24"
      stroke={color}
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="7" cy="9" r="3" fill={color} />
    <circle cx="7" cy="23" r="3" fill={color} />
    <circle cx="25" cy="16" r="3" fill={color} />
    <circle cx="25" cy="23" r="2.6" fill={color} />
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

export function stripMarkdownFormatting(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\*\*/g, '')
    .trim();
}

export function truncateMarkdownSafe(text, maxPlainLength = 42) {
  if (!text || typeof text !== 'string') return '';
  const plain = stripMarkdownFormatting(text);
  if (plain.length <= maxPlainLength) return text.trim();

  const limit = Math.max(1, maxPlainLength - 3);
  let out = '';
  let visible = 0;
  let i = 0;
  let boldMarker = null;
  let inCode = false;

  while (i < text.length && visible < limit) {
    if (!inCode && (text.startsWith('**', i) || text.startsWith('__', i))) {
      const marker = text.slice(i, i + 2);
      out += marker;
      boldMarker = boldMarker === marker ? null : (boldMarker || marker);
      i += 2;
      continue;
    }
    if (text[i] === '`') {
      out += '`';
      inCode = !inCode;
      i += 1;
      continue;
    }
    out += text[i];
    visible += 1;
    i += 1;
  }

  out = out.replace(/[*_`]+$/, (tail) => (inCode || boldMarker ? '' : tail));

  if (inCode) out += '`';
  if (boldMarker) out += boldMarker;
  return out.trimEnd() + '...';
}

export function InlineMarkdownText({ text, isDark }) {
  if (!text) return null;
  // Escape leading list markers so buttons/inline spans render phrasing content instead of <ol>/<ul>
  const normalized = String(text)
    .replace(/^(\s*\d+)\.(\s+)/, '$1\\.$2')
    .replace(/^(\s*[-*+])(\s+)/, '\\$1$2');

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <>{children}</>,
        strong: ({ children }) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
        em: ({ children }) => <em style={{ fontStyle: 'italic' }}>{children}</em>,
        a: ({ children }) => <span>{children}</span>,
        code: ({ children }) => (
          <code
            style={{
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              fontSize: '0.9em',
              padding: '0 4px',
              borderRadius: '4px',
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'
            }}
          >
            {children}
          </code>
        )
      }}
    >
      {normalized}
    </ReactMarkdown>
  );
}

export function HitlMarkdown({ text, isDark }) {
  if (!text) return null;
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <p style={{ margin: '0.2em 0', lineHeight: 1.45 }}>{children}</p>,
        strong: ({ children }) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
        em: ({ children }) => <em style={{ fontStyle: 'italic' }}>{children}</em>,
        ul: ({ children }) => <ul style={{ listStyleType: 'disc', paddingLeft: '18px', margin: '0.25em 0' }}>{children}</ul>,
        ol: ({ children }) => <ol style={{ listStyleType: 'decimal', paddingLeft: '18px', margin: '0.25em 0' }}>{children}</ol>,
        li: ({ children }) => <li style={{ margin: '0.15em 0' }}>{children}</li>,
        code: ({ children }) => (
          <code
            style={{
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              fontSize: '0.9em',
              padding: '1px 5px',
              borderRadius: '4px',
              background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
            }}
          >
            {children}
          </code>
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
        )
      }}
    >
      {String(text)}
    </ReactMarkdown>
  );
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
    const match = line.match(/^(\d+)[\t.\s\-\)]\s*([^\t\n\r|]{3,90})/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= 1 && num <= 20) {
        const rawLabel = match[2].trim().replace(/\s*-\s*.*$/, '');
        const label = truncateMarkdownSafe(rawLabel, 42);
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
  const nonListQuestionLines = questionLines.filter(l => !/^\s*[-*•]\s+/.test(l) && !/^\s*\d+[.)]\s+/.test(l));
  const rawQuestion = nonListQuestionLines.length > 0
    ? nonListQuestionLines[nonListQuestionLines.length - 1]
    : (questionLines[questionLines.length - 1] || '');
  const questionText = rawQuestion.trim().replace(/^[-*•]\s+/, '');

  return {
    hasQuestion: true,
    questionText,
    options: options.slice(0, 10),
    hasYesNo
  };
}

export function PlanDotGridIcon({ size = 14, color = '#18181b' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'inline-block', flexShrink: 0, animation: 'pulse 1.4s ease-in-out infinite' }}
    >
      <circle cx="5" cy="5" r="1.65" fill={color} />
      <circle cx="11" cy="5" r="1.65" fill={color} />
      <circle cx="5" cy="11" r="1.65" fill={color} />
      <circle cx="11" cy="11" r="1.65" fill={color} />
    </svg>
  );
}

export function StatusTickIcon({ status, isDark = false, size = 15, variant = 'agent' }) {
  const s = String(status || '').toLowerCase();
  if (s === 'done' || s === 'completed') {
    return (
      <span
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          background: '#16a34a',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        <Check size={Math.max(9, size - 5)} strokeWidth={3} color="#ffffff" />
      </span>
    );
  }
  if (s === 'in_progress' || s === 'working' || s === 'executing') {
    if (variant === 'plan') {
      return <PlanDotGridIcon size={size} color={isDark ? '#f4f4f5' : '#18181b'} />;
    }
    return (
      <span
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          border: `1.75px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
          borderTopColor: isDark ? '#e4e4e7' : '#52525b',
          animation: 'spin 0.9s linear infinite',
          display: 'inline-block',
          flexShrink: 0
        }}
      />
    );
  }
  if (s === 'handoff') {
    return (
      <span style={{ color: isDark ? '#a1a1aa' : '#52525b', display: 'inline-flex', flexShrink: 0 }}>
        <GitFork size={size - 1} />
      </span>
    );
  }
  if (s === 'failed' || s === 'cancelled') {
    return (
      <span style={{ color: isDark ? '#a1a1aa' : '#71717a', display: 'inline-flex', flexShrink: 0 }}>
        <XCircle size={size} />
      </span>
    );
  }
  return (
    <span
      style={{
        width: `${size - 2}px`,
        height: `${size - 2}px`,
        borderRadius: '50%',
        border: `1.5px solid ${isDark ? '#52525b' : '#d4d4d8'}`,
        display: 'inline-block',
        flexShrink: 0
      }}
    />
  );
}

const AVAILABLE_MODELS = [
  'NVIDIA Nemotron 3.5 Super',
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
  const [isRunning, setIsRunning] = useState(false);
  const [thoughtTime, setThoughtTime] = useState(1);
  const [runElapsedSec, setRunElapsedSec] = useState(0);
  const [selectedModel, setSelectedModel] = useState('NVIDIA Nemotron 3.5 Super');
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [backendOnline, setBackendOnline] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [copiedCmdIdx, setCopiedCmdIdx] = useState(null);
  const [pendingHITL, setPendingHITL] = useState(null);
  const [hitlInput, setHitlInput] = useState('');
  const [collapsedThoughts, setCollapsedThoughts] = useState({});
  const [collapsedCommands, setCollapsedCommands] = useState({});
  const [collapsedSubagents, setCollapsedSubagents] = useState({});
  const [collapsedBg, setCollapsedBg] = useState({});
  const [expandedAgentDetails, setExpandedAgentDetails] = useState({});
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
  const [showAdaptModal, setShowAdaptModal] = useState(false);
  const [adaptTab, setAdaptTab] = useState('adapt');
  const [adaptStatus, setAdaptStatus] = useState({
    activeVersion: 'v0',
    versions: [],
    editableFiles: [],
    isAdapting: false,
    lastAdaptResult: null,
    ledger: [],
    autoSweepEnabled: true,
    adaptEvery: 2,
    autoPromote: true,
    adaptMode: 'parallel',
    adaptK: 1,
    chatsSinceLastSweep: 0
  });
  const [adaptLibrary, setAdaptLibrary] = useState([]);
  const [adaptTaskInput, setAdaptTaskInput] = useState('');
  const [adaptMode, setAdaptMode] = useState('parallel');
  const [adaptAutoPromote, setAdaptAutoPromote] = useState(true);
  const [adaptNotice, setAdaptNotice] = useState('');
  const [skillsData, setSkillsData] = useState({ installed: [], sources: [], skills_dir: '' });
  const [skillQuery, setSkillQuery] = useState('');
  const [skillSearching, setSkillSearching] = useState(false);
  const [skillSearchRes, setSkillSearchRes] = useState(null);
  const [customSkillSource, setCustomSkillSource] = useState('');
  const [installingSkill, setInstallingSkill] = useState('');
  const [runtimeCfg, setRuntimeCfg] = useState(null);
  const [rosterMap, setRosterMap] = useState({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [newAgentKey, setNewAgentKey] = useState('');
  const [newAgentRole, setNewAgentRole] = useState('');
  const [newAgentDesc, setNewAgentDesc] = useState('');
  const [newAgentSkills, setNewAgentSkills] = useState('');
  const [editingUser, setEditingUser] = useState(null); // {idx, text}
  const [toolStatus, setToolStatus] = useState('');
  const [busyStepId, setBusyStepId] = useState(null);
  const [snapOpen, setSnapOpen] = useState({});
  const [resultOpen, setResultOpen] = useState({});
  const seenEventsRef = useRef(createEventDeduper());
  const [committedSteps, setCommittedSteps] = useState([]);
  const contextStepsRef = useRef([]);

  const refreshAdaptAndSkills = async () => {
    try {
      const [stRes, libRes, skRes, cfgRes] = await Promise.all([
        fetch('http://localhost:5050/harness/adapt/status'),
        fetch('http://localhost:5050/harness/adapt/library'),
        fetch('http://localhost:5050/harness/skills'),
        fetch('http://localhost:5050/harness/config')
      ]);
      if (stRes.ok) {
        const st = await stRes.json();
        if (st?.success) {
          setAdaptStatus(st);
          if (st.adaptMode) setAdaptMode(st.adaptMode);
          if (typeof st.autoPromote === 'boolean') setAdaptAutoPromote(st.autoPromote);
        }
      }
      if (libRes.ok) {
        const lib = await libRes.json();
        if (lib?.success && Array.isArray(lib.entries)) setAdaptLibrary(lib.entries);
      }
      if (skRes.ok) {
        const sk = await skRes.json();
        if (sk?.success) setSkillsData(sk);
      }
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg?.success) {
          if (cfg.runtime) setRuntimeCfg(cfg.runtime);
          if (cfg.roster) setRosterMap(cfg.roster);
        }
      }
    } catch {}
  };

  const patchRuntimeConfig = async (updates, noticeText = 'Configuration saved.') => {
    setSavingConfig(true);
    try {
      const res = await fetch('http://localhost:5050/harness/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'global', updates })
      });
      const data = await res.json();
      if (data?.success && data.runtime) {
        setRuntimeCfg(data.runtime);
        setAdaptNotice(noticeText);
        refreshAdaptAndSkills();
      } else {
        setAdaptNotice(data?.error || 'Failed to update config.');
      }
    } catch (err) {
      setAdaptNotice(`Config error: ${err.message}`);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleAutoSweep = () => {
    const next = !adaptStatus.autoSweepEnabled;
    setAdaptStatus(prev => ({ ...prev, autoSweepEnabled: next }));
    patchRuntimeConfig(
      { adaptation: { auto_sweep_enabled: next } },
      `Background Auto-Sweep ${next ? 'enabled' : 'disabled'}.`
    );
  };

  const handleSaveRoster = async (nextRoster) => {
    setSavingConfig(true);
    try {
      const res = await fetch('http://localhost:5050/harness/config/roster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'global', roster: nextRoster })
      });
      const data = await res.json();
      if (data?.success) {
        setRosterMap(data.roster || nextRoster);
        setAdaptNotice('Subagent roster updated.');
      } else {
        setAdaptNotice(data?.error || 'Failed to save roster.');
      }
    } catch (err) {
      setAdaptNotice(`Roster error: ${err.message}`);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleStartAdaptSweep = async () => {
    setAdaptNotice('Starting Harness² Propose-Probe-Compose sweep...');
    try {
      const res = await fetch('http://localhost:5050/harness/adapt/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: adaptMode,
          k: 1,
          maxTasks: 1,
          autoPromote: adaptAutoPromote,
          task: adaptTaskInput.trim()
        })
      });
      const data = await res.json();
      setAdaptNotice(data?.success ? 'Sweep started in background.' : (data?.error || 'Failed to start sweep.'));
      refreshAdaptAndSkills();
    } catch (err) {
      setAdaptNotice(`Sweep error: ${err.message}`);
    }
  };

  const handlePromoteCandidate = async (candidateDir) => {
    setAdaptNotice('Promoting candidate harness to .agents/...');
    try {
      const res = await fetch('http://localhost:5050/harness/adapt/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateDir, reason: 'dashboard_promote', notes: 'Promoted from UI' })
      });
      const data = await res.json();
      setAdaptNotice(
        data?.success
          ? `Promoted to ${data.version} (${(data.promoted_files || []).length} files).`
          : (data?.error || 'Promotion blocked.')
      );
      refreshAdaptAndSkills();
    } catch (err) {
      setAdaptNotice(`Promote failed: ${err.message}`);
    }
  };

  const handleRollbackVersion = async (version) => {
    setAdaptNotice(`Rolling back to ${version || 'previous version'}...`);
    try {
      const res = await fetch('http://localhost:5050/harness/adapt/rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: version || null })
      });
      const data = await res.json();
      setAdaptNotice(
        data?.success ? `Rolled back to ${data.version}.` : (data?.error || 'Rollback failed.')
      );
      refreshAdaptAndSkills();
    } catch (err) {
      setAdaptNotice(`Rollback failed: ${err.message}`);
    }
  };

  const handleFindSkills = async () => {
    setSkillSearching(true);
    try {
      const res = await fetch('http://localhost:5050/harness/skills/find', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: skillQuery.trim(), includeRemote: true })
      });
      const data = await res.json();
      if (data?.success) setSkillSearchRes(data);
    } catch {} finally {
      setSkillSearching(false);
    }
  };

  const handleInstallSkill = async (source, skillName = '') => {
    const key = `${source}:${skillName}`;
    setInstallingSkill(key);
    try {
      const res = await fetch('http://localhost:5050/harness/skills/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, skillName })
      });
      const data = await res.json();
      setAdaptNotice(
        data?.success
          ? `Installed skill "${data.skill || skillName || source}" into .agents/skills/`
          : (data?.error || 'Skill install failed.')
      );
      refreshAdaptAndSkills();
    } catch (err) {
      setAdaptNotice(`Install error: ${err.message}`);
    } finally {
      setInstallingSkill('');
    }
  };

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const sseRef = useRef(null);
  const thinkingTimerRef = useRef(null);
  const runTimerRef = useRef(null);
  const runStartRef = useRef(0);

  const isDark = theme === 'dark';

  const formatDuration = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
  };

  // Live timer for thought and run duration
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

  useEffect(() => {
    if (isRunning) {
      if (!runStartRef.current) runStartRef.current = Date.now();
      runTimerRef.current = setInterval(() => {
        const secs = Math.max(0, Math.floor((Date.now() - runStartRef.current) / 1000));
        setRunElapsedSec(secs);
        const formatted = formatDuration(secs);
        setCurrentPlan(prev => ({ ...prev, elapsed: formatted }));
      }, 1000);
    } else {
      if (runTimerRef.current) clearInterval(runTimerRef.current);
      runStartRef.current = 0;
    }
    return () => {
      if (runTimerRef.current) clearInterval(runTimerRef.current);
    };
  }, [isRunning]);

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
          if (typeof data.isRunning === 'boolean') {
            setIsRunning(data.isRunning);
            if (!data.isRunning) setIsThinking(false);
          }
          if (Array.isArray(data.pendingHitl) && data.pendingHitl.length > 0) {
            setPendingHITL(prev => prev || data.pendingHitl[0]);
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
    refreshAdaptAndSkills();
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
    if (seenEventsRef.current(event)) return; // same event arrives via chat stream + global bus
    const payload = event.data && typeof event.data === 'object' ? { ...event.data, ...event } : event;
    const type = event.type;

    if (type === 'task_start') {
      if (payload.is_subagent) return;
      setIsRunning(true);
      setIsThinking(true);
      if (!runStartRef.current) runStartRef.current = Date.now();
    } else if (type === 'sandbox_status') {
      if (payload.is_subagent) return;
      setSandboxInfo(prev => ({ ...prev, ...payload }));
    } else if (type === 'adapt_started') {
      setAdaptStatus(prev => ({ ...prev, isAdapting: true }));
      setAdaptNotice('Harness² sweep running in background...');
    } else if (type === 'adapt_completed') {
      setAdaptNotice(
        payload?.success === false && payload?.error
          ? `Sweep error: ${payload.error}`
          : 'Harness² adaptation sweep completed.'
      );
      refreshAdaptAndSkills();
    } else if (type === 'subagent_event') {
      setMessages(prev => {
        const lastUserIdx = prev.findLastIndex ? prev.findLastIndex(m => m.role === 'user') : -1;
        const rawTitle = payload.title || payload.prompt || payload.role || 'Subagent Task';
        const cleanTitle = String(rawTitle).replace(/^Subagent:\s*/i, '').slice(0, 90);
        const taskItem = {
          id: payload.id || `agent_${Date.now()}`,
          title: cleanTitle,
          role: payload.role || 'Specialist',
          orchestrator: payload.orchestrator || 'delegate',
          prompt: payload.prompt || '',
          status: payload.status || 'in_progress',
          detail: payload.detail || '',
          result: payload.result || '',
          elapsed: payload.elapsed || '',
          background: Boolean(payload.background),
          depth: payload.depth || 0
        };
        let existingIdx = prev.findLastIndex
          ? prev.findLastIndex(m => m.type === 'subagents_block' && (m.tasks || []).some(t => t.id === taskItem.id))
          : -1;
        if (existingIdx === -1) {
          const turnIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'subagents_block') : -1;
          if (turnIdx > lastUserIdx) existingIdx = turnIdx;
        }
        if (existingIdx !== -1) {
          const updated = [...prev];
          const curr = updated[existingIdx];
          const tIdx = curr.tasks.findIndex(t => t.id === taskItem.id);
          let newTasks = [...curr.tasks];
          if (tIdx !== -1) {
            const prevTask = newTasks[tIdx];
            newTasks[tIdx] = {
              ...prevTask,
              ...taskItem,
              title: payload.title ? cleanTitle : prevTask.title,
              prompt: payload.prompt || prevTask.prompt,
              detail: payload.detail !== undefined ? payload.detail : prevTask.detail,
              result: payload.result || prevTask.result
            };
          } else {
            newTasks.push(taskItem);
          }
          updated[existingIdx] = {
            ...curr,
            tasks: newTasks,
            focus: cleanTitle ? `Subagent: ${cleanTitle}` : curr.focus,
            completed: newTasks.filter(t => t.status === 'done' || t.status === 'completed').length,
            total: newTasks.length
          };
          return updated;
        }
        return [
          ...prev,
          {
            role: 'assistant',
            type: 'subagents_block',
            focus: `Subagent: ${cleanTitle}`,
            tasks: [taskItem],
            completed: (taskItem.status === 'done' || taskItem.status === 'completed') ? 1 : 0,
            total: 1
          }
        ];
      });
    } else if (type === 'background_task') {
      const taskItem = {
        id: payload.task_id || payload.id || `bg_${Date.now()}`,
        kind: payload.kind || 'tool',
        name: payload.title || payload.name || payload.tool_name || 'task',
        role: payload.role || '',
        status: payload.status || 'queued',
        depth: payload.depth || 0,
        result_preview: payload.result_preview || ''
      };
      setMessages(prev => {
        const lastUserIdx = prev.findLastIndex ? prev.findLastIndex(m => m.role === 'user') : -1;
        let updated = [...prev];
        if (taskItem.kind === 'tool' && (taskItem.status === 'completed' || taskItem.status === 'failed' || taskItem.status === 'cancelled')) {
          updated = updated.map(m => {
            if (m.type === 'command' && m.task_id === taskItem.id) {
              return {
                ...m,
                status: taskItem.status === 'completed' ? 'Done' : (taskItem.status === 'failed' ? 'Error' : 'Canceled'),
                output: taskItem.result_preview || m.output
              };
            }
            return m;
          });
        }
        let existingIdx = updated.findLastIndex
          ? updated.findLastIndex(m => m.type === 'background_tasks' && (m.tasks || []).some(t => t.id === taskItem.id))
          : -1;
        if (existingIdx === -1) {
          const turnIdx = updated.findLastIndex ? updated.findLastIndex(m => m.type === 'background_tasks') : -1;
          if (turnIdx > lastUserIdx) existingIdx = turnIdx;
        }
        if (existingIdx === -1) {
          return [
            ...updated,
            { role: 'assistant', type: 'background_tasks', tasks: [taskItem] }
          ];
        }
        const curr = updated[existingIdx];
        const tIdx = curr.tasks.findIndex(t => t.id === taskItem.id);
        const newTasks = tIdx === -1
          ? [...curr.tasks, taskItem]
          : curr.tasks.map((t, i) => (i === tIdx ? { ...t, ...taskItem } : t));
        updated[existingIdx] = { ...curr, tasks: newTasks };
        return updated;
      });
    } else if (type === 'background_wait') {
      const n = (payload.tasks || []).length;
      setCurrentPlan(prev => ({
        ...prev,
        focus: `Waiting for ${n} background task(s) to finish...`
      }));
    } else if (type === 'background_wait_done') {
      setCurrentPlan(prev => ({
        ...prev,
        focus: payload.idle
          ? 'Background tasks settled — collecting results'
          : 'Some background tasks are still running'
      }));
    } else if (type === 'multiagent_event') {
      const kind = payload.kind || '';
      const orch = payload.orchestrator || 'agent';
      setMessages(prev => {
        const lastUserIdx = prev.findLastIndex ? prev.findLastIndex(m => m.role === 'user') : -1;
        const turnIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'subsystems') : -1;
        const existingIdx = turnIdx > lastUserIdx ? turnIdx : -1;
        const curr = existingIdx !== -1 ? prev[existingIdx] : { role: 'assistant', type: 'subsystems', nodes: [], edges: [], handoffs: [], summary: {} };
        let nextNodes = [...(curr.nodes || [])];
        let nextEdges = [...(curr.edges || [])];
        let nextHandoffs = [...(curr.handoffs || [])];
        let nextSummary = { ...(curr.summary || {}) };

        if (kind === 'plan') {
          if (Array.isArray(payload.nodes)) {
            payload.nodes.forEach(pn => {
              const nid = pn.node_id || pn.id || 'node';
              const fullId = `${orch}:${nid}`;
              const idxN = nextNodes.findIndex(n => n.id === fullId);
              const item = {
                id: fullId,
                orchestrator: orch,
                node_id: nid,
                name: pn.name || pn.title || nid,
                status: pn.status || 'pending',
                detail: pn.title || '',
                result_preview: ''
              };
              if (idxN === -1) nextNodes.push(item);
              else nextNodes[idxN] = { ...nextNodes[idxN], ...item };
            });
          }
          if (Array.isArray(payload.edges)) {
            nextEdges = payload.edges;
          }
          if (payload.focus) {
            nextSummary.focus = payload.focus;
          }
        } else if (kind === 'result' || kind === 'error') {
          nextSummary = {
            ...nextSummary,
            status: payload.status || kind,
            completed: payload.completed,
            failed: payload.failed,
            execution_time: payload.execution_time,
            errorMessage: payload.message || ''
          };
        } else if (kind === 'handoff') {
          const fromNode = payload.from_node || '';
          const toNode = payload.to_node || payload.node_id || '';
          nextHandoffs.push({ from: fromNode, to: toNode, message: payload.message || '' });
          if (toNode) {
            const fullId = `${orch}:${toNode}`;
            const idxN = nextNodes.findIndex(n => n.id === fullId);
            if (idxN !== -1) {
              nextNodes[idxN] = { ...nextNodes[idxN], status: 'handoff', detail: payload.message || nextNodes[idxN].detail };
            }
          }
        } else {
          const nodeId = payload.node_id || payload.to_node || payload.id || 'node';
          const nodeItem = {
            id: `${orch}:${nodeId}`,
            orchestrator: orch,
            node_id: nodeId,
            name: payload.name || nodeId,
            status: payload.status || 'pending',
            detail: payload.detail || payload.message || '',
            result_preview: payload.result_preview || '',
            execution_time: payload.execution_time
          };
          const nIdx = nextNodes.findIndex(n => n.id === nodeItem.id);
          if (nIdx === -1) nextNodes.push(nodeItem);
          else nextNodes[nIdx] = { ...nextNodes[nIdx], ...nodeItem };
        }

        const updatedEntry = {
          ...curr,
          role: 'assistant',
          type: 'subsystems',
          nodes: nextNodes,
          edges: nextEdges,
          handoffs: nextHandoffs,
          summary: nextSummary
        };
        if (existingIdx === -1) return [...prev, updatedEntry];
        const updated = [...prev];
        updated[existingIdx] = updatedEntry;
        return updated;
      });
      if (orch === 'swarm' && kind === 'handoff') {
        setCurrentPlan(prev => ({ ...prev, focus: `Swarm handoff -> ${payload.to_node || ''}` }));
      } else if (kind === 'plan' && payload.focus) {
        setCurrentPlan(prev => ({ ...prev, focus: payload.focus }));
      }
    } else if (type === 'thought') {
      setIsThinking(true);
      setThoughtTime(payload.duration || 1);
    } else if (type === 'file_read') {
      if (payload.is_subagent) return;
      setCurrentPlan(prev => ({
        ...prev,
        focus: payload.file ? `Inspecting ${payload.file}` : prev.focus,
        elapsed: formatDuration(runElapsedSec || thoughtTime)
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
      if (payload.is_subagent) return;
      const cmdName = payload.command || 'ls';
      setCurrentPlan(prev => ({
        ...prev,
        focus: cmdName ? `Executing: ${cmdName.split('\n')[0].slice(0, 45)}` : prev.focus,
        elapsed: formatDuration(runElapsedSec || thoughtTime)
      }));
      setMessages(prev => {
        let existingIdx = -1;
        if (payload.call_id) {
          existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'command' && m.call_id === payload.call_id) : -1;
        }
        if (existingIdx === -1 && payload.task_id) {
          existingIdx = prev.findLastIndex ? prev.findLastIndex(m => m.type === 'command' && m.task_id === payload.task_id) : -1;
        }
        if (existingIdx === -1) {
          existingIdx = prev.findLastIndex
            ? prev.findLastIndex(
                m => m.type === 'command' && m.command === cmdName && ['Executing..', 'Queued (Background)', 'Running', 'Analyzing..'].includes(m.status)
              )
            : -1;
        }
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            call_id: payload.call_id || updated[existingIdx].call_id,
            task_id: payload.task_id || updated[existingIdx].task_id,
            background: payload.background !== undefined ? Boolean(payload.background) : updated[existingIdx].background,
            output: payload.output !== undefined && payload.output !== '' ? payload.output : updated[existingIdx].output,
            status: payload.status || 'Done',
            sandbox: payload.sandbox || updated[existingIdx].sandbox || sandboxInfo.kind
          };
          return updated;
        }
        return [
          ...prev,
          {
            role: 'assistant',
            type: 'command',
            call_id: payload.call_id || '',
            task_id: payload.task_id || '',
            background: Boolean(payload.background),
            command: cmdName,
            cwd: payload.cwd || '...\\Hyperflow',
            output: payload.output || '',
            status: payload.status || 'Executing..',
            sandbox: payload.sandbox || sandboxInfo.kind
          }
        ];
      });
    } else if (type === 'hitl_request' || type === 'hitl') {
      setIsThinking(false);
      setPendingHITL(payload);
    } else if (type === 'hitl_resolved') {
      setPendingHITL(prev => {
        if (!prev) return null;
        const pid = prev.actionId || prev.id;
        if (!payload.actionId || pid === payload.actionId) return null;
        return prev;
      });
    } else if (type === 'checklist_update' || type === 'tasks') {
      if (payload.is_subagent) return;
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
        elapsed: payload.elapsed || formatDuration(runElapsedSec || thoughtTime),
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
      if (payload.is_subagent) return;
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
      if (payload.is_subagent) return;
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
      if (payload.is_subagent) return;
      setIsThinking(false);
      setIsRunning(false);
      const terminalOk = !payload.status || payload.status === 'done' || payload.status === 'completed';
      const text = (payload.text || payload.content || '').trim();
      setCurrentPlan(prev => {
        const hasSteps = prev.steps && prev.steps.length > 0;
        if (!terminalOk) {
          return {
            ...prev,
            focus: payload.status ? `Ended: ${payload.status}` : prev.focus
          };
        }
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
    } else if (type === 'error') {
      setIsThinking(false);
      setIsRunning(false);
      const errText = payload.message || 'Execution error';
      setMessages(prev => [...prev, { role: 'assistant', type: 'text', content: `Error: ${errText}`, isStreaming: false }]);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, pendingHITL]);

  // Persist conversation thread to backend
  useEffect(() => {
    if (!isRunning && !isThinking && messages.length > 0 && backendOnline) {
      const timer = setTimeout(() => {
        fetch(`http://localhost:5050/harness/history/${encodeURIComponent(sessionId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages, title: activeTabTitle })
        }).catch(() => {});
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [messages, isRunning, isThinking, sessionId, activeTabTitle, backendOnline]);

  const switchSession = async (targetSid) => {
    setSessionId(targetSid);
    setShowSessionPicker(false);
    setPendingHITL(null);
    setIsThinking(false);
    setIsRunning(false);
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
  const detectedPrompt = !pendingHITL && !isRunning && !isThinking && lastAssistantMsg
    ? parseAiQuestionOptions(lastAssistantMsg.content)
    : null;

  // ── Browser automation step handlers (toolkit cards) ──
  const browserSteps = messages.filter(m => m.type === 'browser_step').map(m => m.step || {});
  const lastFailedStep = [...browserSteps].reverse().find(s => s.ok === false || s.error) || null;
  const patchStep = (idx, patch) => {
    setMessages(p => p.map((m, i) => (i === idx && m.type === 'browser_step') ? { ...m, step: { ...m.step, ...patch } } : m));
  };
  const findStepIdx = (s) => messages.findIndex(m => m.type === 'browser_step' && (m.step?.id === s.id || m.step === s));
  const getSnap = async () => {
    const res = await browserSnapshot({ maxElements: 25 });
    const d = await res.json().catch(() => ({}));
    return d.snapshot || d.llm_context || {};
  };
  const stepResult = (title, kind, body) => setMessages(p => [...p, { role: 'assistant', type: 'browser_result', kind, title, body }]);

  // ── Commit chat steps → Action Space (finetuned deterministic actions) ──
  const commitNodeId = (nodes || []).find(n => ['browser_agent', 'browser_automation'].includes(n.data?.type || n.type))?.id || null;
  const isCommittedStep = (s) => committedSteps.some(c => c === s || (s?.id && c?.id === s.id));
  const commitSteps = async (steps) => {
    const list = (steps || []).filter(s => s && !isCommittedStep(s));
    if (!list.length) return;
    setToolStatus(`Resolving ${list.length} step(s) for Action Space…`);
    const actions = [];
    for (let i = 0; i < list.length; i++) {
      try {
        actions.push(await browserStepToAction(list[i], i));
      } catch {
        actions.push({
          action: list[i].action || 'click', prompt: list[i].label || '',
          selector: list[i].selector || '', value: list[i].value || '',
          autoHeal: true, source: 'chat',
        });
      }
    }
    commitStepsToNode(commitNodeId, list, actions);
    setCommittedSteps(p => [...p, ...list]);
    contextStepsRef.current = [...contextStepsRef.current, ...list].slice(-30);
    setMessages(p => [...p, {
      role: 'system', type: 'text',
      content: `[Committed ${actions.length} step(s) to Action Space — deterministic run, self-heals only on failure]`,
    }]);
    setToolStatus('');
  };

  const stepHandlers = {
    onSave: (idx, newStep) => patchStep(idx, newStep),
    onRun: async (s) => {
      setBusyStepId(s.id || 'run');
      try {
        const q = s.label || s.target || s.action || '';
        const res = await queryToSelector({ query: q, actionFilter: s.action || 'click' });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        if (d.success && d.selector) {
          if (mi !== -1) patchStep(mi, { selector: d.selector, eid: d.eid || s.eid, validated: true, ok: true, label: `Validated → ${d.eid || d.selector}` });
          stepResult('Step validated', 'info', `Selector: ${d.selector}\nStrategy: ${d.strategy || '-'} · Score: ${d.score ?? '-'}\nValidated: ${d.validated}`);
        } else stepResult('Step validation failed', 'error', d.error || 'Could not resolve target on live tab.');
      } catch (e) { stepResult('Run failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onHeal: async (s) => {
      setBusyStepId(s.id || 'heal');
      try {
        const snapshot = await getSnap();
        const res = await browserHealStep({ failedStep: s, error: s.error || '', fingerprint: s.fingerprint || {}, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), ok: true, healed: true, error: '', label: `Healed → ${newEid}`, reasoning: d.reasoning || '' });
        } else stepResult('Heal failed', 'error', d.reasoning || d.error || 'No replacement element found.');
      } catch (e) { stepResult('Heal failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onResolve: async (s) => {
      setBusyStepId(s.id || 'res');
      try {
        const snapshot = await getSnap();
        const q = s.label && s.label !== s.target ? `${s.label} (${s.target || ''})` : (s.target || '');
        const res = await browserResolveSelector({ query: q, snapshot });
        const d = await res.json().catch(() => ({}));
        const mi = findStepIdx(s);
        const newEid = d.element_id || d.selector || d.replacement_eid || d.new_eid;
        if (newEid && mi !== -1) {
          patchStep(mi, { target: newEid, eid: /^E\d+$/i.test(String(newEid)) ? String(newEid).toUpperCase() : s.eid, selector: d.selector || (/^E\d+$/i.test(String(newEid)) ? s.selector : newEid), action: d.action || s.action, ok: true, label: d.reasoning || s.label, confidence: d.confidence });
        } else stepResult('Resolve failed', d.need_more_context ? 'info' : 'error', d.reasoning || d.error || 'No matching element in the current snapshot.');
      } catch (e) { stepResult('Resolve failed', 'error', String(e?.message || e)); }
      finally { setBusyStepId(null); }
    },
    onCommit: (s) => commitSteps([s]),
    isCommitted: isCommittedStep,
  };

  const handleEditUser = (idx, newText) => {
    if (!newText) { setEditingUser(null); return; }
    setMessages(prev => prev.slice(0, idx));
    setEditingUser(null);
    setTimeout(() => handleSend(newText), 0);
  };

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
    runStartRef.current = Date.now();
    setRunElapsedSec(0);
    setIsRunning(true);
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

    // Feed committed/recorded browser actions back as agent context (memory)
    const ctxText = stepsToContextText(contextStepsRef.current);
    const contextPayload = {
      message: ctxText ? `${ctxText}\n\n${text}` : text,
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
        setIsRunning(false);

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
      setIsRunning(false);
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

    if (!approved) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          type: 'command',
          command: action?.command || action?.arguments?.command || action?.toolName || 'command',
          cwd: '...\\Hyperflow',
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

  const submitHitlAnswer = (answerText, activeQuestion) => {
    if (pendingHITL) {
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
      setMessages(prev => [
        ...prev,
        {
          role: 'user',
          type: 'text',
          content: activeQuestion ? `HITL Answer: ${answerText}` : answerText
        }
      ]);
      setHitlInput('');
      setPendingHITL(null);
      return;
    }
    const formatted = activeQuestion ? `Q: ${activeQuestion}\nA: ${answerText}` : answerText;
    setHitlInput('');
    handleSend(formatted);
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
              background: isDark ? '#27272a' : '#f4f4f5',
              color: isDark ? '#e4e4e7' : '#3f3f46',
              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`
            }}
            title="Sandbox Environment Isolation"
          >
            <Box size={13} />
            <span>Sandbox: {sandboxInfo.kind.toUpperCase()}</span>
            <ChevronDown size={12} />
          </div>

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
              background: isDark ? '#27272a' : '#f4f4f5',
              color: isDark ? '#e4e4e7' : '#3f3f46',
              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`
            }}
            title="Human-In-The-Loop Approval Policy"
          >
            <ShieldCheck size={13} color="#16a34a" />
            <span>HITL Active</span>
          </div>

          <div
            onClick={() => {
              const next = !showAdaptModal;
              setShowAdaptModal(next);
              if (next) {
                setShowSandboxDetails(false);
                setShowPermsModal(false);
                refreshAdaptAndSkills();
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '6px',
              cursor: 'pointer',
              background: showAdaptModal
                ? (isDark ? '#312e81' : '#eef2ff')
                : (isDark ? '#27272a' : '#f4f4f5'),
              color: isDark ? '#e4e4e7' : '#3f3f46',
              border: `1px solid ${showAdaptModal ? '#6366f1' : (isDark ? '#3f3f46' : '#e4e4e7')}`
            }}
            title="Harness² Recursive Self-Improvement & Dynamic Skills Hub"
          >
            {adaptStatus.isAdapting ? (
              <Loader2 size={13} color="#a78bfa" className="animate-spin" />
            ) : (
              <Sparkles size={13} color="#a78bfa" />
            )}
            <span>Harness²</span>
            <span
              style={{
                fontSize: '10px',
                padding: '1px 5px',
                borderRadius: '4px',
                background: isDark ? '#18181b' : '#ffffff',
                color: isDark ? '#a78bfa' : '#4f46e5',
                border: `1px solid ${isDark ? '#3f3f46' : '#e0e7ff'}`
              }}
            >
              {adaptStatus.activeVersion || 'v0'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleAutoSweep}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11.5px',
              fontWeight: 600,
              padding: '4px 9px',
              borderRadius: '6px',
              cursor: 'pointer',
              background: adaptStatus.autoSweepEnabled
                ? (isDark ? 'rgba(22,163,74,0.16)' : '#dcfce7')
                : (isDark ? '#27272a' : '#f4f4f5'),
              color: adaptStatus.autoSweepEnabled
                ? (isDark ? '#4ade80' : '#15803d')
                : (isDark ? '#a1a1aa' : '#52525b'),
              border: `1px solid ${adaptStatus.autoSweepEnabled ? (isDark ? 'rgba(74,222,128,0.35)' : '#86efac') : (isDark ? '#3f3f46' : '#e4e4e7')}`
            }}
            title="Toggle automated background Harness² self-improvement sweeps (skills, scripts & guardrails)"
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: adaptStatus.autoSweepEnabled ? '#22c55e' : '#71717a'
              }}
            />
            <span>Auto Sweep: {adaptStatus.autoSweepEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              color: backendOnline ? (isDark ? '#4ade80' : '#15803d') : '#71717a',
              marginRight: '6px'
            }}
            title={backendOnline ? 'Connected to Harness Backend (Port 5050)' : 'Harness Backend Offline'}
          >
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: backendOnline ? '#16a34a' : '#a1a1aa', display: 'inline-block' }} />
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

      {/* Harness² & Dynamic Skills Drawer Modal */}
      {showAdaptModal && (
        <div
          style={{
            position: 'absolute',
            top: '46px',
            right: '16px',
            width: '480px',
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '78vh',
            overflowY: 'auto',
            padding: '14px',
            borderRadius: '10px',
            background: isDark ? '#1e1e24' : '#ffffff',
            border: `1px solid ${isDark ? '#3b3b48' : '#e2e8f0'}`,
            boxShadow: '0 10px 34px rgba(0,0,0,0.34)',
            zIndex: 110,
            fontSize: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
              <Sparkles size={14} color="#a78bfa" />
              <span>Harness² Self-Improvement & Skills</span>
              <span
                style={{
                  fontSize: '10px',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: isDark ? '#27272a' : '#f4f4f5',
                  color: isDark ? '#a78bfa' : '#4f46e5'
                }}
              >
                {adaptStatus.activeVersion || 'v0'}
              </span>
            </div>
            <button
              onClick={() => setShowAdaptModal(false)}
              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px', borderBottom: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`, paddingBottom: '8px' }}>
            {[
              { id: 'adapt', label: `Harness² Adapt (${adaptLibrary.length})` },
              { id: 'skills', label: `Skills Hub (${(skillsData.installed || []).length})` },
              { id: 'config', label: 'Config & Roster' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setAdaptTab(tab.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: `1px solid ${adaptTab === tab.id ? '#6366f1' : (isDark ? '#3f3f46' : '#e4e4e7')}`,
                  background: adaptTab === tab.id ? (isDark ? '#312e81' : '#eef2ff') : 'transparent',
                  color: isDark ? '#e4e4e7' : '#27272a',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
            <button
              onClick={refreshAdaptAndSkills}
              style={{
                marginLeft: 'auto',
                padding: '4px 8px',
                borderRadius: '6px',
                border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                background: 'transparent',
                color: isDark ? '#cbd5e1' : '#475569',
                fontSize: '11px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Refresh Harness² status and skills"
            >
              <RotateCcw size={11} />
              <span>Refresh</span>
            </button>
          </div>

          {adaptNotice && (
            <div
              style={{
                padding: '6px 8px',
                borderRadius: '6px',
                background: isDark ? '#27272a' : '#f4f4f5',
                color: isDark ? '#cbd5e1' : '#334155',
                fontSize: '11px'
              }}
            >
              {adaptNotice}
            </div>
          )}

          {adaptTab === 'adapt' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {/* Automated Background Sweep Card */}
              <div
                style={{
                  padding: '9px 10px',
                  borderRadius: '6px',
                  background: isDark ? '#18181b' : '#f8fafc',
                  border: `1px solid ${adaptStatus.autoSweepEnabled ? (isDark ? 'rgba(74,222,128,0.35)' : '#86efac') : (isDark ? '#2e2e3a' : '#e2e8f0')}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Automated Background Self-Improvement</div>
                    <div style={{ fontSize: '10.5px', color: isDark ? '#a1a1aa' : '#64748b' }}>
                      Generates reusable skills, scripts & guardrails from live conversations
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAutoSweep}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      border: 'none',
                      background: adaptStatus.autoSweepEnabled ? '#16a34a' : (isDark ? '#3f3f46' : '#cbd5e1'),
                      color: adaptStatus.autoSweepEnabled ? '#ffffff' : (isDark ? '#e4e4e7' : '#334155'),
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    {adaptStatus.autoSweepEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '11px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span>Every</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={adaptStatus.adaptEvery ?? 2}
                      onChange={e => {
                        const val = Math.max(1, Number(e.target.value || 1));
                        setAdaptStatus(prev => ({ ...prev, adaptEvery: val }));
                        patchRuntimeConfig({ adaptation: { adapt_every: val } }, `Auto-sweep every ${val} chat(s).`);
                      }}
                      style={{
                        width: '44px',
                        padding: '2px 4px',
                        borderRadius: '4px',
                        border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                        background: isDark ? '#111114' : '#ffffff',
                        color: 'inherit',
                        fontSize: '11px'
                      }}
                    />
                    <span>chats ({adaptStatus.chatsSinceLastSweep || 0}/{adaptStatus.adaptEvery ?? 2})</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', marginLeft: 'auto' }}>
                    <input
                      type="checkbox"
                      checked={!!adaptAutoPromote}
                      onChange={e => {
                        const checked = e.target.checked;
                        setAdaptAutoPromote(checked);
                        patchRuntimeConfig({ adaptation: { auto_promote: checked } }, `Auto-promote ${checked ? 'enabled' : 'disabled'}.`);
                      }}
                    />
                    <span>Auto-promote</span>
                  </label>
                </div>
              </div>
              <div
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  background: isDark ? '#18181b' : '#f8fafc',
                  border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
                  <span>Live .agents/ Tree ({(adaptStatus.editableFiles || []).length} editable files)</span>
                  {(adaptStatus.versions || []).length > 0 && (
                    <button
                      onClick={() => handleRollbackVersion(adaptStatus.versions[adaptStatus.versions.length - 1]?.version)}
                      style={{
                        padding: '2px 7px',
                        borderRadius: '4px',
                        border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                        background: 'transparent',
                        color: isDark ? '#fbbf24' : '#b45309',
                        fontSize: '10.5px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <RotateCcw size={10} />
                      <span>Rollback</span>
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {(adaptStatus.editableFiles || []).slice(0, 10).map(fp => (
                    <span
                      key={fp}
                      style={{
                        fontSize: '10px',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: isDark ? '#27272a' : '#e2e8f0',
                        color: isDark ? '#d4d4d8' : '#334155'
                      }}
                    >
                      {fp}
                    </span>
                  ))}
                  {(adaptStatus.editableFiles || []).length > 10 && (
                    <span style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>
                      +{(adaptStatus.editableFiles || []).length - 10} more
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  background: isDark ? '#18181b' : '#f8fafc',
                  border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ fontWeight: 600 }}>Run Propose–Probe–Compose Sweep</div>
                <input
                  type="text"
                  value={adaptTaskInput}
                  onChange={e => setAdaptTaskInput(e.target.value)}
                  placeholder="Optional target task instruction (blank uses recent runs.jsonl)"
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '5px',
                    border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                    background: isDark ? '#111114' : '#ffffff',
                    color: 'inherit',
                    fontSize: '11.5px',
                    boxSizing: 'border-box'
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <select
                    value={adaptMode}
                    onChange={e => setAdaptMode(e.target.value)}
                    style={{
                      padding: '4px 6px',
                      borderRadius: '5px',
                      border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                      background: isDark ? '#111114' : '#ffffff',
                      color: 'inherit',
                      fontSize: '11px'
                    }}
                  >
                    <option value="parallel">Parallel (INV + DOM → AGG)</option>
                    <option value="sequential">Sequential (c* → COMPOSE)</option>
                  </select>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={adaptAutoPromote}
                      onChange={e => setAdaptAutoPromote(e.target.checked)}
                    />
                    <span>Auto-promote</span>
                  </label>
                  <button
                    onClick={handleStartAdaptSweep}
                    disabled={adaptStatus.isAdapting}
                    style={{
                      marginLeft: 'auto',
                      padding: '5px 10px',
                      borderRadius: '5px',
                      border: 'none',
                      background: adaptStatus.isAdapting ? '#52525b' : '#6366f1',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: adaptStatus.isAdapting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <PlayCircle size={12} />
                    <span>{adaptStatus.isAdapting ? 'Running Sweep...' : 'Run PPC Sweep'}</span>
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ fontWeight: 600 }}>Experience Library ({adaptLibrary.length})</div>
                {adaptLibrary.length === 0 ? (
                  <div style={{ fontSize: '11px', color: isDark ? '#a1a1aa' : '#64748b' }}>
                    No promoted candidate harnesses yet. Run a PPC sweep to evolve .agents/.
                  </div>
                ) : (
                  adaptLibrary.map((entry, idx) => (
                    <div
                      key={`${entry.taskId}_${idx}`}
                      style={{
                        padding: '7px 8px',
                        borderRadius: '6px',
                        background: isDark ? '#18181b' : '#f8fafc',
                        border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 600 }}>{entry.domain} · {entry.taskId}</span>
                        <button
                          onClick={() => handlePromoteCandidate(entry.candidateDir)}
                          style={{
                            padding: '2px 8px',
                            borderRadius: '4px',
                            border: 'none',
                            background: '#16a34a',
                            color: '#ffffff',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Promote → .agents/
                        </button>
                      </div>
                      {entry.notes && (
                        <div style={{ fontSize: '10.5px', color: isDark ? '#cbd5e1' : '#475569', whiteSpace: 'pre-wrap' }}>
                          {entry.notes.slice(0, 180)}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {(adaptStatus.ledger || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ fontWeight: 600 }}>Recent Run Ledger ({adaptStatus.ledger.length})</div>
                  {adaptStatus.ledger.slice(-6).reverse().map((row, idx) => (
                    <div
                      key={`${row.task_id}_${row.label}_${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '10.5px',
                        padding: '4px 6px',
                        borderRadius: '4px',
                        background: isDark ? '#18181b' : '#f8fafc'
                      }}
                    >
                      <span>{row.task_id} · {row.kind || row.stage} ({row.label})</span>
                      <span style={{ color: row.status === 'ok' ? '#4ade80' : '#fbbf24' }}>
                        {row.status} · {Math.round(row.duration_ms || 0)}ms
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : adaptTab === 'skills' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={skillQuery}
                  onChange={e => setSkillQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleFindSkills(); }}
                  placeholder="Search skills.sh & local skills (e.g. playwright, react)..."
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: '5px',
                    border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                    background: isDark ? '#111114' : '#ffffff',
                    color: 'inherit',
                    fontSize: '11.5px'
                  }}
                />
                <button
                  onClick={handleFindSkills}
                  disabled={skillSearching}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '5px',
                    border: 'none',
                    background: '#6366f1',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {skillSearching ? 'Searching...' : 'Find Skills'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  value={customSkillSource}
                  onChange={e => setCustomSkillSource(e.target.value)}
                  placeholder="Install repo/skill (e.g. vercel-labs/skills@find-skills)"
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: '5px',
                    border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                    background: isDark ? '#111114' : '#ffffff',
                    color: 'inherit',
                    fontSize: '11.5px'
                  }}
                />
                <button
                  onClick={() => {
                    const raw = customSkillSource.trim();
                    if (!raw) return;
                    const [src, name] = raw.includes('@') ? raw.split('@', 2) : [raw, ''];
                    handleInstallSkill(src, name);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '5px',
                    border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                    background: 'transparent',
                    color: 'inherit',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Plus size={11} />
                  <span>Install</span>
                </button>
              </div>

              {skillSearchRes && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div style={{ fontWeight: 600 }}>Search Results</div>
                  {[...(skillSearchRes.skills_sh_results || []), ...(skillSearchRes.curated_registries || [])].slice(0, 8).map((item, idx) => {
                    const src = item.source || item.repo || '';
                    const nm = item.name || item.skill || '';
                    const key = `${src}:${nm}`;
                    return (
                      <div
                        key={`${key}_${idx}`}
                        style={{
                          padding: '6px 8px',
                          borderRadius: '6px',
                          background: isDark ? '#18181b' : '#f8fafc',
                          border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>{nm || src}</div>
                          <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.description || src}
                          </div>
                        </div>
                        {src && (
                          <button
                            onClick={() => handleInstallSkill(src, nm)}
                            disabled={installingSkill === key}
                            style={{
                              padding: '3px 8px',
                              borderRadius: '4px',
                              border: 'none',
                              background: '#16a34a',
                              color: '#ffffff',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              flexShrink: 0
                            }}
                          >
                            {installingSkill === key ? 'Installing...' : 'Install'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ fontWeight: 600 }}>Installed Skills ({(skillsData.installed || []).length})</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {(skillsData.installed || []).map(sk => (
                    <span
                      key={sk.name}
                      title={sk.description || sk.path}
                      style={{
                        fontSize: '11px',
                        padding: '3px 7px',
                        borderRadius: '5px',
                        background: isDark ? '#18181b' : '#f1f5f9',
                        border: `1px solid ${isDark ? '#2e2e3a' : '#cbd5e1'}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Check size={10} color="#4ade80" />
                      <span>{sk.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {!runtimeCfg ? (
                <div style={{ fontSize: '11px', color: isDark ? '#a1a1aa' : '#64748b' }}>
                  Loading runtime configuration...
                </div>
              ) : (
                <>
                  <div
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      background: isDark ? '#18181b' : '#f8fafc',
                      border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px'
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>Model & Execution Config (runtime.json)</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Provider</div>
                        <input
                          value={runtimeCfg.default_provider || ''}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, default_provider: e.target.value }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Preset</div>
                        <select
                          value={runtimeCfg.agent?.preset || 'full'}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, preset: e.target.value } }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                        >
                          <option value="full">full</option>
                          <option value="minimal">minimal</option>
                          <option value="small-model">small-model</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Default Model ID</div>
                      <input
                        value={runtimeCfg.default_model || ''}
                        onChange={e => setRuntimeCfg(prev => ({ ...prev, default_model: e.target.value }))}
                        style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Sandbox</div>
                        <select
                          value={runtimeCfg.agent?.sandbox || 'local'}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, sandbox: e.target.value } }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                        >
                          <option value="local">local</option>
                          <option value="docker">docker</option>
                        </select>
                      </div>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Max Steps (blank=∞)</div>
                        <input
                          type="number"
                          placeholder="Unlimited"
                          value={runtimeCfg.agent?.max_steps ?? ''}
                          onChange={e => {
                            const raw = e.target.value.trim();
                            setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, max_steps: raw ? Number(raw) : null } }));
                          }}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Context Budget</div>
                        <input
                          type="number"
                          value={runtimeCfg.agent?.context_budget ?? 64000}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, context_budget: Number(e.target.value || 12000) } }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>Auto-Approve Policy</div>
                        <select
                          value={runtimeCfg.agent?.auto_approve || 'workspace_write'}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, auto_approve: e.target.value } }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                        >
                          <option value="read">read</option>
                          <option value="workspace_write">workspace_write</option>
                          <option value="external">external</option>
                        </select>
                      </div>
                      <div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>BG Concurrency</div>
                        <input
                          type="number"
                          min={1}
                          max={16}
                          value={runtimeCfg.agent?.background_max_concurrency ?? 4}
                          onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, background_max_concurrency: Math.max(1, Number(e.target.value || 1)) } }))}
                          style={{ width: '100%', padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '11px' }}>
                      {[
                        ['memory', 'Long-term Memory'],
                        ['allow_delegate', 'Allow Delegation'],
                        ['multi_agent', 'Multi-Agent']
                      ].map(([key, label]) => (
                        <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={!!runtimeCfg.agent?.[key]}
                            onChange={e => setRuntimeCfg(prev => ({ ...prev, agent: { ...prev.agent, [key]: e.target.checked } }))}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={savingConfig}
                      onClick={() => patchRuntimeConfig({
                        default_provider: runtimeCfg.default_provider,
                        default_model: runtimeCfg.default_model,
                        agent: runtimeCfg.agent,
                        adaptation: runtimeCfg.adaptation
                      }, 'Runtime configuration saved.')}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '5px',
                        border: 'none',
                        background: '#6366f1',
                        color: '#ffffff',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {savingConfig ? 'Saving...' : 'Save Runtime Config'}
                    </button>
                  </div>

                  {/* Dynamic Subagent Roster Editor */}
                  <div
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      background: isDark ? '#18181b' : '#f8fafc',
                      border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
                      <span>Subagent Roster ({Object.keys(rosterMap || {}).length})</span>
                      <button
                        type="button"
                        onClick={() => handleSaveRoster(rosterMap)}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: 'none',
                          background: '#16a34a',
                          color: '#ffffff',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Save Roster
                      </button>
                    </div>

                    {Object.entries(rosterMap || {}).map(([key, spec]) => (
                      <div
                        key={key}
                        style={{
                          padding: '6px',
                          borderRadius: '5px',
                          background: isDark ? '#111114' : '#ffffff',
                          border: `1px solid ${isDark ? '#2e2e3a' : '#e2e8f0'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 600 }}>{key} · {spec.role}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = { ...rosterMap };
                              delete next[key];
                              setRosterMap(next);
                            }}
                            style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '10.5px', cursor: 'pointer' }}
                          >
                            Remove
                          </button>
                        </div>
                        <div style={{ fontSize: '10px', color: isDark ? '#a1a1aa' : '#64748b' }}>
                          {spec.description} · skills: {(spec.skills || []).join(', ')}
                        </div>
                      </div>
                    ))}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px', marginTop: '2px' }}>
                      <input
                        placeholder="key (e.g. tester)"
                        value={newAgentKey}
                        onChange={e => setNewAgentKey(e.target.value)}
                        style={{ padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                      />
                      <input
                        placeholder="Role (e.g. QA Engineer)"
                        value={newAgentRole}
                        onChange={e => setNewAgentRole(e.target.value)}
                        style={{ padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <input
                        placeholder="Description / skills (comma-sep)"
                        value={newAgentDesc}
                        onChange={e => setNewAgentDesc(e.target.value)}
                        style={{ flex: 1, padding: '4px 6px', borderRadius: '4px', border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`, background: isDark ? '#111114' : '#ffffff', color: 'inherit', fontSize: '11px' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const k = newAgentKey.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
                          if (!k || !newAgentRole.trim()) return;
                          const next = {
                            ...rosterMap,
                            [k]: {
                              role: newAgentRole.trim(),
                              description: newAgentDesc.trim() || `${newAgentRole.trim()} specialist`,
                              skills: (newAgentSkills || 'search,read_file').split(',').map(s => s.trim()).filter(Boolean)
                            }
                          };
                          setRosterMap(next);
                          handleSaveRoster(next);
                          setNewAgentKey('');
                          setNewAgentRole('');
                          setNewAgentDesc('');
                        }}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          border: `1px solid ${isDark ? '#3f3f46' : '#cbd5e1'}`,
                          background: 'transparent',
                          color: 'inherit',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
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
              // User message bubble (Screenshot 2: With attached file badge) — editable
              if (msg.role === 'user') {
                if (editingUser && editingUser.idx === idx) {
                  return (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div style={{ width: '88%', maxWidth: '720px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <textarea
                          value={editingUser.text}
                          onChange={(e) => setEditingUser({ ...editingUser, text: e.target.value })}
                          rows={2}
                          autoFocus
                          style={{
                            width: '100%', resize: 'none', fontSize: '13.5px', lineHeight: 1.5,
                            borderRadius: '14px', padding: '10px 16px', outline: 'none', fontFamily: 'inherit',
                            border: `1px solid ${isDark ? '#38bdf8' : '#0284c7'}`,
                            background: isDark ? '#26262d' : '#f0f0f2', color: isDark ? '#f4f4f5' : '#18181b',
                          }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                          <button onClick={() => setEditingUser(null)} style={{ padding: '5px 12px', fontSize: '11.5px', borderRadius: '7px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: 'transparent', color: isDark ? '#d4d4d8' : '#3f3f46', cursor: 'pointer' }}>Cancel</button>
                          <button onClick={() => handleEditUser(idx, editingUser.text)} disabled={!editingUser.text.trim()} style={{ padding: '5px 12px', fontSize: '11.5px', fontWeight: 600, borderRadius: '7px', border: 'none', background: isDark ? '#ffffff' : '#18181b', color: isDark ? '#18181b' : '#ffffff', cursor: 'pointer', opacity: editingUser.text.trim() ? 1 : 0.5 }}>Save & Resend</button>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'flex-start',
                      gap: '8px',
                      marginTop: '6px'
                    }}
                  >
                    <button
                      onClick={() => setEditingUser({ idx, text: msg.content || '' })}
                      title="Edit message"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isDark ? '#71717a' : '#9ca3af', padding: '6px 4px', display: 'flex', opacity: 0.65 }}
                    >
                      <Pencil size={13} />
                    </button>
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

              // ── Browser automation step card (editable) ──
              if (msg.type === 'browser_step') {
                const s = msg.step || msg;
                return (
                  <div key={idx} style={{ maxWidth: '720px', width: '100%' }}>
                    <BrowserStepCard
                      step={s}
                      index={s.step || idx + 1}
                      isDark={isDark}
                      busy={busyStepId === (s.id || idx)}
                      onSave={stepHandlers.onSave ? (ns) => stepHandlers.onSave(idx, ns) : undefined}
                      onRun={stepHandlers.onRun ? () => stepHandlers.onRun(s) : undefined}
                      onHeal={stepHandlers.onHeal ? () => stepHandlers.onHeal(s) : undefined}
                      onResolve={stepHandlers.onResolve ? () => stepHandlers.onResolve(s) : undefined}
                      onCommit={stepHandlers.onCommit ? () => stepHandlers.onCommit(s) : undefined}
                      committed={!!(s.committed || stepHandlers.isCommitted?.(s))}
                    />
                  </div>
                );
              }

              // ── Browser element snapshot card ──
              if (msg.type === 'browser_snapshot') {
                const isOpen = snapOpen[idx];
                const elements = msg.elements || [];
                return (
                  <div key={idx} style={{ maxWidth: '720px', width: '100%', borderRadius: '10px', border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`, background: isDark ? '#18181c' : '#fafafa', padding: '10px 14px' }}>
                    <div onClick={() => setSnapOpen(prev => ({ ...prev, [idx]: !prev[idx] }))} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
                      <Camera size={14} color={isDark ? '#38bdf8' : '#0284c7'} />
                      <span style={{ fontSize: '12px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {msg.title || 'Element Snapshot'}
                      </span>
                      <span style={{ fontSize: '10.5px', color: isDark ? '#a1a1aa' : '#71717a' }}>{msg.count ?? elements.length} elements</span>
                      {isOpen ? <ChevronUp size={13} color={isDark ? '#71717a' : '#9ca3af'} /> : <ChevronDown size={13} color={isDark ? '#71717a' : '#9ca3af'} />}
                    </div>
                    {msg.url && <div style={{ fontSize: '10.5px', color: isDark ? '#71717a' : '#a1a1aa', marginTop: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{msg.url}</div>}
                    {isOpen && (
                      <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                        {elements.map((e, i) => (
                          <div key={i} style={{ display: 'flex', gap: '8px', fontSize: '11px', fontFamily: 'monospace', color: isDark ? '#cbd5e1' : '#475569' }}>
                            <span style={{ color: isDark ? '#38bdf8' : '#0284c7', fontWeight: 700, minWidth: 28 }}>{e.eid}</span>
                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.label || e.action || e.tag || ''}</span>
                            {e.action && <span style={{ color: isDark ? '#71717a' : '#a1a1aa' }}>{e.action}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              // ── Browser toolkit result card ──
              if (msg.type === 'browser_result') {
                const isOpen = resultOpen[idx];
                const meta = { info: { icon: Info, c: '#0284c7' }, error: { icon: AlertTriangle, c: '#dc2626' }, dsl: { icon: Braces, c: '#7c3aed' }, code: { icon: FileCode, c: '#059669' }, optimize: { icon: Sparkles, c: '#d97706' } }[msg.kind] || { icon: Info, c: '#0284c7' };
                const RIcon = meta.icon;
                return (
                  <div key={idx} style={{ maxWidth: '720px', width: '100%', borderRadius: '10px', border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`, background: isDark ? '#18181c' : '#fafafa', padding: '10px 14px' }}>
                    <div onClick={() => msg.body && setResultOpen(prev => ({ ...prev, [idx]: !prev[idx] }))} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: msg.body ? 'pointer' : 'default', userSelect: 'none' }}>
                      <RIcon size={14} color={meta.c} />
                      <span style={{ fontSize: '12px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {msg.title || 'Browser result'}
                      </span>
                    </div>
                    {msg.body && !isOpen && (
                      <div style={{ fontSize: '11.5px', color: isDark ? '#a1a1aa' : '#52525b', marginTop: '6px', whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: '64px', overflow: 'hidden', lineHeight: 1.5 }}>
                        {String(msg.body).slice(0, 240)}
                      </div>
                    )}
                    {isOpen && msg.body && (
                      <pre style={{
                        margin: '10px 0 0', padding: '10px', borderRadius: '6px', fontSize: '11px',
                        background: isDark ? '#09090b' : '#ffffff', border: `1px solid ${isDark ? '#27272a' : '#e5e7eb'}`,
                        color: isDark ? '#cbd5e1' : '#334155', overflowX: 'auto', whiteSpace: 'pre-wrap',
                        fontFamily: (msg.kind === 'code' || msg.kind === 'dsl') ? 'monospace' : 'inherit', maxHeight: '280px', overflowY: 'auto',
                      }}>
                        {String(msg.body)}
                      </pre>
                    )}
                  </div>
                );
              }

              if (msg.type === 'background_tasks') {
                const isCollapsed = collapsedBg[idx];
                const bgTasks = msg.tasks || [];
                const running = bgTasks.filter(t => t.status === 'queued' || t.status === 'working').length;
                const doneCount = bgTasks.filter(t => t.status === 'completed').length;
                const failedCount = bgTasks.filter(t => t.status === 'failed').length;
                const statusMeta = (st) => {
                  switch (st) {
                    case 'working': return { color: isDark ? '#eab308' : '#a16207', label: 'running' };
                    case 'completed': return { color: isDark ? '#4ade80' : '#16a34a', label: 'done' };
                    case 'failed': return { color: isDark ? '#a1a1aa' : '#71717a', label: 'failed' };
                    case 'cancelled': return { color: isDark ? '#a1a1aa' : '#71717a', label: 'cancelled' };
                    default: return { color: isDark ? '#71717a' : '#71717a', label: 'queued' };
                  }
                };
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '820px', width: '100%' }}>
                    <div
                      style={{
                        borderRadius: '10px',
                        border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                        background: isDark ? '#18181c' : '#fafafa',
                        padding: '10px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div
                        onClick={() => setCollapsedBg(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <StatusTickIcon status={running > 0 ? 'working' : 'completed'} isDark={isDark} size={14} />
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a' }}>
                            Background Workers
                          </span>
                          {running > 0 && (
                            <span style={{
                              fontSize: '11px',
                              padding: '1px 8px',
                              borderRadius: '10px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                              color: isDark ? '#d4d4d8' : '#52525b',
                              fontWeight: 500
                            }}>
                              {running} running
                            </span>
                          )}
                          {doneCount > 0 && (
                            <span style={{
                              fontSize: '11px',
                              padding: '1px 8px',
                              borderRadius: '10px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                              color: isDark ? '#4ade80' : '#15803d',
                              fontWeight: 500
                            }}>
                              {doneCount} done
                            </span>
                          )}
                          {failedCount > 0 && (
                            <span style={{
                              fontSize: '11px',
                              padding: '1px 8px',
                              borderRadius: '10px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              color: isDark ? '#a1a1aa' : '#52525b',
                              fontWeight: 500
                            }}>
                              {failedCount} failed
                            </span>
                          )}
                        </div>
                        <span style={{ color: isDark ? '#a1a1aa' : '#71717a', display: 'flex' }}>
                          {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                        </span>
                      </div>

                      {!isCollapsed && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {bgTasks.map((t, tIdx) => {
                            const meta = statusMeta(t.status);
                            const isSub = t.kind === 'subagent';
                            const detailKey = `bg_${idx}_${t.id}`;
                            const isExpanded = expandedAgentDetails[detailKey];
                            return (
                              <div
                                key={tIdx}
                                onClick={() => t.result_preview && setExpandedAgentDetails(prev => ({ ...prev, [detailKey]: !prev[detailKey] }))}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '4px',
                                  padding: '6px 10px',
                                  borderRadius: '7px',
                                  background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
                                  border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                                  fontSize: '12.5px',
                                  cursor: t.result_preview ? 'pointer' : 'default'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                                    <StatusTickIcon status={t.status} isDark={isDark} size={15} />
                                    <span style={{
                                      fontSize: '11px',
                                      fontWeight: 500,
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      background: isDark ? '#27272a' : '#f4f4f5',
                                      color: isDark ? '#d4d4d8' : '#52525b',
                                      border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`
                                    }}>
                                      {isSub ? <Bot size={11} /> : <Terminal size={11} />}
                                      {isSub ? 'subagent' : 'worker'}
                                    </span>
                                    {t.depth > 1 && (
                                      <span style={{
                                        fontSize: '10px',
                                        fontWeight: 600,
                                        padding: '1px 5px',
                                        borderRadius: '4px',
                                        background: isDark ? '#27272a' : '#f4f4f5',
                                        color: isDark ? '#a1a1aa' : '#52525b'
                                      }}>
                                        L{t.depth}
                                      </span>
                                    )}
                                    <span style={{
                                      color: isDark ? '#e4e4e7' : '#27272a',
                                      fontWeight: 500,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      {t.name}
                                    </span>
                                    {t.role && t.role !== t.name && (
                                      <span style={{
                                        fontSize: '10.5px',
                                        fontWeight: 500,
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        background: isDark ? '#27272a' : '#f4f4f5',
                                        border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                        color: isDark ? '#a1a1aa' : '#52525b',
                                        flexShrink: 0
                                      }}>
                                        {t.role}
                                      </span>
                                    )}
                                    <span style={{ fontSize: '11px', color: isDark ? '#71717a' : '#9ca3af', fontFamily: 'monospace', flexShrink: 0 }}>
                                      {String(t.id).slice(0, 8)}
                                    </span>
                                  </div>
                                  <span style={{ fontSize: '11px', color: meta.color, fontWeight: 500, flexShrink: 0 }}>
                                    {meta.label}
                                  </span>
                                </div>
                                {isExpanded && t.result_preview && (
                                  <div style={{ fontSize: '11.5px', color: isDark ? '#a1a1aa' : '#52525b', paddingLeft: '23px', whiteSpace: 'pre-wrap' }}>
                                    {t.result_preview}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (msg.type === 'subsystems') {
                const isCollapsed = collapsedBg[idx];
                const subsystemNodes = msg.nodes || [];
                const edges = msg.edges || [];
                const handoffs = msg.handoffs || [];
                const orchLabel = { swarm: 'Swarm', graph: 'Agent Graph', deep_agents: 'DeepAgents', a2a: 'A2A Network' };
                const nodeMeta = (st) => {
                  switch (st) {
                    case 'executing':
                    case 'working': return { color: isDark ? '#eab308' : '#a16207', label: 'running' };
                    case 'completed': return { color: isDark ? '#4ade80' : '#16a34a', label: 'done' };
                    case 'failed': return { color: isDark ? '#a1a1aa' : '#71717a', label: 'failed' };
                    case 'handoff': return { color: isDark ? '#eab308' : '#a16207', label: 'handoff' };
                    default: return { color: isDark ? '#71717a' : '#71717a', label: 'pending' };
                  }
                };
                const orchs = [...new Set(subsystemNodes.map(n => n.orchestrator))];
                const anyActive = subsystemNodes.some(n => n.status === 'executing' || n.status === 'working' || n.status === 'handoff' || n.status === 'pending');
                const doneNodes = subsystemNodes.filter(n => n.status === 'completed').length;
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '820px', width: '100%' }}>
                    <div
                      style={{
                        borderRadius: '10px',
                        border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                        background: isDark ? '#18181c' : '#fafafa',
                        padding: '10px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div
                        onClick={() => setCollapsedBg(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <StatusTickIcon status={anyActive ? 'executing' : 'completed'} isDark={isDark} size={14} />
                          <span style={{ fontSize: '12.5px', fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a' }}>
                            Agent Subsystems
                          </span>
                          {orchs.map(o => (
                            <span key={o} style={{
                              fontSize: '11px',
                              padding: '1px 8px',
                              borderRadius: '10px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                              color: isDark ? '#d4d4d8' : '#52525b',
                              fontWeight: 500
                            }}>
                              {orchLabel[o] || o}
                            </span>
                          ))}
                          <span style={{
                            fontSize: '11px',
                            padding: '1px 8px',
                            borderRadius: '10px',
                            background: isDark ? '#27272a' : '#f4f4f5',
                            border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                            color: (!anyActive && doneNodes === subsystemNodes.length) ? (isDark ? '#4ade80' : '#15803d') : (isDark ? '#d4d4d8' : '#52525b'),
                            fontWeight: 500
                          }}>
                            {doneNodes}/{subsystemNodes.length} done
                          </span>
                          {msg.summary?.execution_time !== undefined && (
                            <span style={{ fontSize: '11px', color: isDark ? '#71717a' : '#71717a' }}>
                              ({msg.summary.execution_time}s)
                            </span>
                          )}
                        </div>
                        <span style={{ color: isDark ? '#a1a1aa' : '#71717a', display: 'flex' }}>
                          {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                        </span>
                      </div>
                      {!isCollapsed && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {edges.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center', fontSize: '11px', color: isDark ? '#a1a1aa' : '#52525b' }}>
                              <span style={{ fontWeight: 600 }}>Graph Flow:</span>
                              {edges.map((ed, eIdx) => (
                                <span
                                  key={eIdx}
                                  style={{
                                    padding: '1px 7px',
                                    borderRadius: '6px',
                                    background: isDark ? '#27272a' : '#f4f4f5',
                                    border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                    fontFamily: 'monospace'
                                  }}
                                >
                                  {ed.from} → {ed.to}{ed.condition ? ` (${ed.condition})` : ''}
                                </span>
                              ))}
                            </div>
                          )}
                          {handoffs.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center', fontSize: '11px', color: isDark ? '#a1a1aa' : '#52525b' }}>
                              <span style={{ fontWeight: 600 }}>Handoffs:</span>
                              {handoffs.map((h, hIdx) => (
                                <span
                                  key={hIdx}
                                  style={{
                                    padding: '1px 7px',
                                    borderRadius: '6px',
                                    background: isDark ? '#27272a' : '#f4f4f5',
                                    border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                    fontFamily: 'monospace'
                                  }}
                                >
                                  {h.from} → {h.to}
                                </span>
                              ))}
                            </div>
                          )}
                          {subsystemNodes.map((n, nIdx) => {
                            const meta = nodeMeta(n.status);
                            const detailKey = `subsys_${idx}_${n.id}`;
                            const isExpanded = expandedAgentDetails[detailKey];
                            return (
                              <div
                                key={nIdx}
                                onClick={() => (n.result_preview || n.detail) && setExpandedAgentDetails(prev => ({ ...prev, [detailKey]: !prev[detailKey] }))}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '4px',
                                  padding: '6px 10px',
                                  borderRadius: '7px',
                                  background: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
                                  border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                                  fontSize: '12.5px',
                                  cursor: (n.result_preview || n.detail) ? 'pointer' : 'default'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                                    <StatusTickIcon status={n.status} isDark={isDark} size={15} />
                                    <span style={{
                                      fontSize: '11px',
                                      fontWeight: 500,
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: isDark ? '#27272a' : '#f4f4f5',
                                      border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                      color: isDark ? '#d4d4d8' : '#52525b'
                                    }}>
                                      {orchLabel[n.orchestrator] || n.orchestrator}
                                    </span>
                                    <span style={{
                                      color: isDark ? '#e4e4e7' : '#27272a',
                                      fontWeight: 500,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap'
                                    }}>
                                      {n.name}
                                    </span>
                                    <span style={{ fontSize: '11px', color: isDark ? '#71717a' : '#9ca3af', fontFamily: 'monospace', flexShrink: 0 }}>
                                      {n.node_id}
                                    </span>
                                  </div>
                                  <span style={{ fontSize: '11px', color: meta.color, fontWeight: 500, flexShrink: 0 }}>
                                    {meta.label}
                                  </span>
                                </div>
                                {isExpanded && (n.result_preview || n.detail) && (
                                  <div style={{ fontSize: '11.5px', color: isDark ? '#a1a1aa' : '#52525b', paddingLeft: '23px', whiteSpace: 'pre-wrap' }}>
                                    {n.result_preview || n.detail}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (msg.type === 'subagents_block') {
                const isCollapsed = collapsedSubagents[idx];
                const tasks = msg.tasks || [];
                const doneCount = tasks.filter(t => t.status === 'done' || t.status === 'completed').length;
                const runningCount = tasks.filter(t => t.status === 'in_progress' || t.status === 'working' || t.status === 'executing').length;
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '820px', width: '100%' }}>
                    {tasks.length > 1 && (
                      <div
                        onClick={() => setCollapsedSubagents(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '3px 6px',
                          cursor: 'pointer',
                          userSelect: 'none'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 500, color: isDark ? '#a1a1aa' : '#71717a' }}>
                            Subagents
                          </span>
                          {runningCount > 0 && (
                            <span style={{
                              fontSize: '10.5px',
                              padding: '1px 7px',
                              borderRadius: '10px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                              color: isDark ? '#d4d4d8' : '#52525b',
                              fontWeight: 500
                            }}>
                              {runningCount} running
                            </span>
                          )}
                          <span style={{
                            fontSize: '10.5px',
                            padding: '1px 7px',
                            borderRadius: '10px',
                            background: isDark ? '#27272a' : '#f4f4f5',
                            border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                            color: doneCount === tasks.length ? (isDark ? '#4ade80' : '#15803d') : (isDark ? '#a1a1aa' : '#52525b'),
                            fontWeight: 500
                          }}>
                            {doneCount}/{tasks.length} done
                          </span>
                        </div>
                        <span style={{ color: isDark ? '#71717a' : '#9ca3af', display: 'flex' }}>
                          {isCollapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
                        </span>
                      </div>
                    )}

                    {!isCollapsed && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingLeft: '2px' }}>
                        {tasks.map((t, tIdx) => {
                          const detailKey = `sub_${idx}_${t.id}`;
                          const isExpanded = expandedAgentDetails[detailKey];
                          const isDone = t.status === 'done' || t.status === 'completed';
                          return (
                            <div key={tIdx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <div
                                onClick={() => (t.result || t.prompt) && setExpandedAgentDetails(prev => ({ ...prev, [detailKey]: !prev[detailKey] }))}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '10px',
                                  padding: '5px 8px',
                                  borderRadius: '7px',
                                  background: isDark ? 'rgba(255,255,255,0.02)' : 'transparent',
                                  cursor: (t.result || t.prompt) ? 'pointer' : 'default',
                                  fontSize: '13px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                                  <StatusTickIcon status={t.status} isDark={isDark} size={16} />
                                  <span style={{
                                    fontSize: '10.5px',
                                    fontWeight: 600,
                                    padding: '1px 6px',
                                    borderRadius: '4px',
                                    background: isDark ? '#27272a' : '#f4f4f5',
                                    border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                    color: isDark ? '#d4d4d8' : '#52525b',
                                    flexShrink: 0
                                  }}>
                                    {t.orchestrator === 'deep_agents' ? 'DeepAgent' : (t.background ? 'BG Subagent' : 'Subagent')}
                                  </span>
                                  <span style={{ color: isDark ? '#f4f4f5' : '#27272a', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {t.title}
                                  </span>
                                  {t.role && (
                                    <span style={{
                                      fontSize: '11px',
                                      fontWeight: 500,
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: isDark ? '#27272a' : '#f4f4f5',
                                      border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                      color: isDark ? '#a1a1aa' : '#52525b',
                                      flexShrink: 0
                                    }}>
                                      {t.role}
                                    </span>
                                  )}
                                  {!isDone && t.detail && (
                                    <span style={{ fontSize: '11px', color: isDark ? '#a1a1aa' : '#71717a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {t.detail}
                                    </span>
                                  )}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                  {t.elapsed && (
                                    <span style={{ fontSize: '11px', color: isDone ? (isDark ? '#4ade80' : '#15803d') : (isDark ? '#a1a1aa' : '#9ca3af') }}>
                                      {t.elapsed}
                                    </span>
                                  )}
                                  {(t.result || t.prompt) && (
                                    <span style={{ color: isDark ? '#71717a' : '#9ca3af', display: 'flex' }}>
                                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isExpanded && (t.result || t.prompt) && (
                                <div
                                  style={{
                                    marginLeft: '26px',
                                    padding: '7px 10px',
                                    borderRadius: '6px',
                                    background: isDark ? '#18181c' : '#fafafa',
                                    border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                                    fontSize: '12px',
                                    color: isDark ? '#d4d4d8' : '#3f3f46',
                                    whiteSpace: 'pre-wrap',
                                    lineHeight: 1.5
                                  }}
                                >
                                  {t.result || t.prompt}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              if (msg.type === 'checklist') {
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxWidth: '820px', width: '100%' }}>
                    <div
                      style={{
                        borderRadius: '10px',
                        border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                        background: isDark ? '#18181c' : '#ffffff',
                        padding: '14px 18px',
                        boxShadow: isDark ? '0 1px 6px rgba(0,0,0,0.2)' : '0 1px 2px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                        {(msg.steps || []).map((step, sIdx) => {
                          const isDone = step.status === 'done' || step.status === 'completed';
                          const isInProgress = step.status === 'in_progress';
                          return (
                            <div
                              key={sIdx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '11px',
                                fontSize: '13.5px',
                                lineHeight: '1.4'
                              }}
                            >
                              <StatusTickIcon status={step.status} isDark={isDark} size={15} variant="plan" />

                              <span
                                style={{
                                  color: isDone
                                    ? (isDark ? '#71717a' : '#71717a')
                                    : isInProgress
                                    ? (isDark ? '#f4f4f5' : '#18181b')
                                    : (isDark ? '#a1a1aa' : '#52525b'),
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', color: isDark ? '#a1a1aa' : '#71717a', fontWeight: 500 }}>
                        <Brain size={15} style={{ color: isDark ? '#a1a1aa' : '#71717a', animation: (msg.isStreaming || isThinking) ? 'pulse 1.2s infinite' : 'none' }} />
                        <span>Thoughts {msg.duration ? `(${msg.duration}s)` : '(1s)'}</span>
                        {msg.isStreaming && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: isDark ? '#eab308' : '#a16207', marginLeft: '4px' }}>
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
                            {copiedIdx === `thought_${idx}` ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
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
                          borderLeft: `2.5px solid ${isDark ? '#52525b' : '#d4d4d8'}`,
                          fontSize: '12.5px',
                          color: isDark ? '#cbd5e1' : '#52525b',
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

              if (msg.type === 'read_action') {
                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: isDark ? '#a1a1aa' : '#71717a', fontWeight: 500 }}>
                      <Brain size={15} style={{ color: isDark ? '#a1a1aa' : '#71717a', animation: isThinking ? 'pulse 1.2s infinite' : 'none' }} />
                      <span>Thoughts {msg.duration ? `(${msg.duration}s)` : ''}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: isDark ? '#a1a1aa' : '#52525b', paddingLeft: '2px' }}>
                      <Folder size={14} color={isDark ? '#71717a' : '#9ca3af'} />
                      <span>Read</span>
                      <span
                        style={{
                          background: isDark ? '#27272a' : '#f4f4f5',
                          color: isDark ? '#e4e4e7' : '#3f3f46',
                          border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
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
                const rawStatus = String(msg.status || '');
                const isQueuedBg = rawStatus === 'Queued (Background)' || rawStatus.toLowerCase().includes('background');
                const isActiveCmd = isQueuedBg || rawStatus === 'Executing..' || rawStatus === 'Running' || rawStatus === 'Analyzing..';
                const isCmdErr = rawStatus === 'Error' || isRejected || isCancelled;
                const tickState = isCmdErr ? 'failed' : (isActiveCmd ? 'working' : 'completed');
                const footerLabel = isQueuedBg
                  ? 'Running in background...'
                  : (rawStatus === 'Executing..' || rawStatus === 'Running' || rawStatus === 'Analyzing..')
                  ? 'Running...'
                  : (rawStatus === 'Error' ? 'Step failed' : 'Step done');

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
                      <Brain size={15} style={{ color: isDark ? '#a1a1aa' : '#71717a', animation: isThinking ? 'pulse 1.2s infinite' : 'none' }} />
                      <span>Thoughts {msg.duration ? `(${msg.duration}s)` : ''}</span>
                    </div>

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
                          <span>Command {getHeaderCmdName(msg.command)} in {msg.cwd || '...\\Hyperflow'}</span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              background: isDark ? '#27272a' : '#f4f4f5',
                              color: isDark ? '#d4d4d8' : '#52525b',
                              border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                              fontWeight: 500
                            }}
                          >
                            Sandbox: {msg.sandbox || sandboxInfo.kind}
                          </span>
                          {msg.background && (
                            <span
                              style={{
                                fontSize: '10.5px',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: isDark ? '#27272a' : '#f4f4f5',
                                color: isActiveCmd ? (isDark ? '#eab308' : '#a16207') : (isDark ? '#4ade80' : '#15803d'),
                                border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                                fontWeight: 500
                              }}
                            >
                              {isActiveCmd ? 'Background Worker' : 'Background Done'}
                            </span>
                          )}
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
                          {copiedCmdIdx === idx ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                        </button>
                      </div>

                      {/* Command Line with Status Indicator */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          marginBottom: msg.output ? '10px' : '4px'
                        }}
                      >
                        <StatusTickIcon status={tickState} isDark={isDark} size={14} />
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
                            paddingLeft: '24px'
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
                      <div style={{ fontSize: '12px', color: isActiveCmd ? (isDark ? '#eab308' : '#a16207') : (isDark ? '#4ade80' : '#16a34a'), fontWeight: 500, paddingLeft: '4px' }}>
                        {footerLabel}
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
                    background: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa',
                    borderLeft: `2px solid ${isDark ? '#a1a1aa' : '#d4d4d8'}`,
                    fontSize: '12px',
                    color: isDark ? '#a1a1aa' : '#52525b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#eab308', animation: 'ping 1s infinite' }} />
                  <span>Reasoning and planning execution...</span>
                </div>
              </div>
            )}

            {(pendingHITL || (detectedPrompt?.hasQuestion && !isRunning && !isThinking)) && (() => {
              const inlineMode = pendingHITL?.mode || (pendingHITL ? 'permission' : (detectedPrompt?.options?.length ? 'options' : (detectedPrompt?.hasYesNo ? 'true_false' : 'input')));
              const inlineOptions = pendingHITL?.options?.length ? pendingHITL.options.map((o, i) => typeof o === 'string' ? { id: i + 1, label: o, value: o } : o) : (detectedPrompt?.options || []);
              const inlineQuestion = pendingHITL?.question || pendingHITL?.description || detectedPrompt?.questionText || 'Agent is awaiting your confirmation.';
              return (
                <div
                  style={{
                    marginTop: '8px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                    background: isDark ? '#18181c' : '#fafafa',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    maxWidth: '820px',
                    fontSize: '12.5px',
                    color: isDark ? '#e4e4e7' : '#18181b'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 600 }}>
                      <Shield size={14} color={isDark ? '#eab308' : '#a16207'} />
                      <span>Human In The Loop (HITL) — Action Required</span>
                    </div>
                    <span style={{
                      fontSize: '10.5px',
                      fontWeight: 600,
                      padding: '1px 7px',
                      borderRadius: '10px',
                      background: isDark ? '#27272a' : '#f4f4f5',
                      border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                      color: isDark ? '#eab308' : '#a16207'
                    }}>
                      {pendingHITL?.risk || inlineMode.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: '12.5px', lineHeight: 1.45, color: isDark ? '#d4d4d8' : '#3f3f46' }}>
                    <HitlMarkdown text={inlineQuestion} isDark={isDark} />
                  </div>
                  {pendingHITL?.command && (
                    <div style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      background: isDark ? '#111114' : '#ffffff',
                      border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                      fontFamily: 'monospace',
                      fontSize: '11.5px',
                      color: isDark ? '#e4e4e7' : '#27272a',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {pendingHITL.command}
                    </div>
                  )}
                  {inlineMode === 'permission' && pendingHITL && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <button
                        onClick={() => handleHITLDecision(false)}
                        style={{ padding: '5px 12px', borderRadius: '6px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: 'transparent', color: isDark ? '#e4e4e7' : '#27272a', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleHITLDecision(true, false)}
                        style={{ padding: '5px 12px', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Approve & Run
                      </button>
                      <button
                        onClick={() => handleHITLDecision(true, true)}
                        style={{ padding: '5px 12px', borderRadius: '6px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: isDark ? '#27272a' : '#ffffff', color: isDark ? '#4ade80' : '#15803d', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}
                      >
                        Always Allow
                      </button>
                    </div>
                  )}
                  {inlineMode === 'true_false' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => submitHitlAnswer('True', inlineQuestion)} style={{ padding: '5px 12px', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>True</button>
                      <button onClick={() => submitHitlAnswer('False', inlineQuestion)} style={{ padding: '5px 12px', borderRadius: '6px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: 'transparent', color: isDark ? '#e4e4e7' : '#27272a', fontSize: '12px', fontWeight: 500, cursor: 'pointer' }}>False</button>
                    </div>
                  )}
                  {inlineMode === 'options' && inlineOptions.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {inlineOptions.map((opt, oIdx) => {
                        const rawOptText = opt.label || opt.value || String(opt);
                        return (
                          <button
                            key={opt.id || oIdx}
                            onClick={() => submitHitlAnswer(stripMarkdownFormatting(rawOptText), stripMarkdownFormatting(inlineQuestion))}
                            style={{ padding: '5px 10px', borderRadius: '6px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: isDark ? '#27272a' : '#ffffff', color: isDark ? '#e4e4e7' : '#18181b', fontSize: '12px', fontWeight: 500, cursor: 'pointer', textAlign: 'left' }}
                          >
                            <InlineMarkdownText text={rawOptText} isDark={isDark} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {inlineMode === 'input' && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="text"
                        value={hitlInput}
                        onChange={(e) => setHitlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && hitlInput.trim()) {
                            e.preventDefault();
                            submitHitlAnswer(hitlInput.trim(), inlineQuestion);
                          }
                        }}
                        placeholder="Enter HITL response..."
                        style={{ flex: 1, padding: '6px 9px', borderRadius: '6px', border: `1px solid ${isDark ? '#3f3f46' : '#d4d4d8'}`, background: isDark ? '#111114' : '#ffffff', color: isDark ? '#f4f4f5' : '#18181b', fontSize: '12px', outline: 'none' }}
                      />
                      <button
                        onClick={() => hitlInput.trim() && submitHitlAnswer(hitlInput.trim(), inlineQuestion)}
                        disabled={!hitlInput.trim()}
                        style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: hitlInput.trim() ? '#16a34a' : (isDark ? '#3f3f46' : '#d4d4d8'), color: '#ffffff', fontSize: '12px', fontWeight: 600, cursor: hitlInput.trim() ? 'pointer' : 'not-allowed' }}
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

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
        {/* ── Browser Automation Toolkit strip ── */}
        <div
          style={{
            borderRadius: '12px',
            border: `1px solid ${isDark ? '#2d2d38' : '#e4e4e7'}`,
            background: isDark ? '#1c1c21' : '#ffffff',
            boxShadow: isDark ? '0 6px 24px rgba(0,0,0,0.45)' : '0 3px 14px rgba(0,0,0,0.08)',
            overflow: 'hidden'
          }}
        >
          <BrowserToolkit
            isDark={isDark}
            disabled={isRunning || isThinking}
            steps={browserSteps}
            lastFailedStep={lastFailedStep ? { ...lastFailedStep, step: lastFailedStep } : null}
            onPostCard={(card) => setMessages(p => [...p, card])}
            onStatus={setToolStatus}
            onCommitAll={(pending) => commitSteps(pending)}
            committedSteps={committedSteps}
          />
        </div>
        {toolStatus && (
          <div
            style={{
              alignSelf: 'center',
              fontSize: '10px',
              color: isDark ? '#71717a' : '#a1a1aa',
              background: isDark ? '#1c1c21' : '#ffffff',
              padding: '2px 10px',
              borderRadius: '8px',
              border: `1px solid ${isDark ? '#2d2d38' : '#e4e4e7'}`
            }}
          >
            {toolStatus}
          </div>
        )}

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

              <div
                onClick={() => setShowSandboxDetails(prev => !prev)}
                style={{
                  fontSize: '11.5px',
                  color: isDark ? '#d4d4d8' : '#52525b',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '3px 8px',
                  borderRadius: '5px',
                  background: isDark ? '#27272a' : '#f4f4f5',
                  border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`
                }}
                title="Sandbox Isolation Mode"
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Box size={11} />
                  <span>{sandboxInfo.kind.toUpperCase()}</span>
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {(isRunning || isThinking) && (
                <div style={{ animation: 'spin 1.2s linear infinite', display: 'flex' }}>
                  <Loader2 size={16} color={isDark ? '#eab308' : '#71717a'} />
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
                <HyperflowTriadIcon size={15} color={isDark ? '#e4e4e7' : '#000000'} />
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderBottom: `1px solid ${isDark ? '#27272a' : '#e4e4e7'}`, paddingBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', color: isDark ? '#ffffff' : '#18181b' }}>
                <ListTodo size={17} color={isDark ? '#a1a1aa' : '#52525b'} />
                <span>Plan & Action Progress</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: isDark ? '#a1a1aa' : '#71717a', background: isDark ? '#27272a' : '#f4f4f5', padding: '3px 8px', borderRadius: '12px' }}>
                <Clock size={12} />
                <span>{currentPlan.elapsed || (isRunning ? formatDuration(runElapsedSec) : (thoughtTime ? formatDuration(thoughtTime) : '0s'))}</span>
              </div>
            </div>

            {currentPlan.steps && currentPlan.steps.length > 0 ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: isDark ? '#a1a1aa' : '#71717a' }}>
                  <span>{completedSteps} of {totalSteps} Steps Complete</span>
                  <span style={{ fontWeight: 600, color: completedSteps === totalSteps ? '#16a34a' : (isDark ? '#e4e4e7' : '#18181b') }}>{progressPercent}%</span>
                </div>

                <div style={{ width: '100%', height: '5px', borderRadius: '3px', background: isDark ? '#27272a' : '#f4f4f5', overflow: 'hidden' }}>
                  <div style={{ width: `${progressPercent}%`, height: '100%', background: completedSteps === totalSteps ? '#16a34a' : (isDark ? '#e4e4e7' : '#27272a'), transition: 'width 0.3s ease' }} />
                </div>
              </>
            ) : (
              <div style={{ fontSize: '11.5px', color: isDark ? '#71717a' : '#a1a1aa' }}>
                Dynamic multi-step plan updates live as actions execute.
              </div>
            )}
          </div>

          {currentPlan.focus && (
            <div
              style={{
                borderRadius: '10px',
                padding: '11px 14px',
                background: isDark ? '#18181c' : '#fafafa',
                border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11px', fontWeight: 600, color: isDark ? '#a1a1aa' : '#71717a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <PlanDotGridIcon size={12} color={isDark ? '#e4e4e7' : '#3f3f46'} />
                <span>Current Focus</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 500, color: isDark ? '#f4f4f5' : '#18181b', lineHeight: 1.4 }}>
                {currentPlan.focus}
              </div>
            </div>
          )}

          {currentPlan.steps && currentPlan.steps.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>
                Execution Checklist
              </div>

              <div
                style={{
                  borderRadius: '10px',
                  border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                  background: isDark ? '#18181c' : '#ffffff',
                  padding: '8px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px'
                }}
              >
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
                        padding: '7px 8px',
                        borderRadius: '7px',
                        fontSize: '12.5px',
                        lineHeight: 1.4,
                        background: isInProgress
                          ? (isDark ? 'rgba(255,255,255,0.04)' : '#fafafa')
                          : 'transparent',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ marginTop: '2px', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                        <StatusTickIcon status={step.status} isDark={isDark} size={15} variant="plan" />
                      </div>

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span
                          style={{
                            color: isDone
                              ? (isDark ? '#71717a' : '#71717a')
                              : isInProgress
                              ? (isDark ? '#ffffff' : '#18181b')
                              : (isDark ? '#a1a1aa' : '#52525b'),
                            fontWeight: isInProgress ? 500 : 400
                          }}
                        >
                          {step.title}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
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
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: isDark ? '#27272a' : '#f4f4f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ListTodo size={16} color={isDark ? '#a1a1aa' : '#52525b'} />
              </div>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: isDark ? '#ffffff' : '#18181b' }}>
                Live Action Plan
              </div>
              <div style={{ fontSize: '11.5px', color: '#71717a', lineHeight: 1.4, maxWidth: '220px' }}>
                Assigned task steps, progress, and active focus will stream live here as Hyperflow executes.
              </div>
            </div>
          )}

          {(() => {
            const subagentTasks = messages.filter(m => m.type === 'subagents_block').flatMap(m => m.tasks || []);
            const bgTasks = messages.filter(m => m.type === 'background_tasks').flatMap(m => m.tasks || []);
            const sysNodes = messages.filter(m => m.type === 'subsystems').flatMap(m => m.nodes || []);
            const allItems = [
              ...subagentTasks.map(t => ({
                id: t.id,
                kind: t.orchestrator === 'deep_agents' ? 'DeepAgent' : (t.background ? 'BG Subagent' : 'Subagent'),
                label: t.title,
                detail: t.detail || '',
                status: t.status
              })),
              ...bgTasks.map(t => ({
                id: t.id,
                kind: t.kind === 'subagent' ? 'BG Subagent' : 'Worker',
                label: t.name,
                detail: t.result_preview || '',
                status: t.status
              })),
              ...sysNodes.map(n => ({
                id: n.id,
                kind: n.orchestrator.toUpperCase(),
                label: n.name,
                detail: n.detail || '',
                status: n.status
              }))
            ];
            if (!allItems.length) return null;
            const doneTotal = allItems.filter(i => i.status === 'done' || i.status === 'completed').length;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Workers, Subagents & Subsystems
                  </span>
                  <span style={{
                    fontSize: '10.5px',
                    padding: '1px 7px',
                    borderRadius: '10px',
                    background: isDark ? '#27272a' : '#f4f4f5',
                    border: `1px solid ${isDark ? '#3f3f46' : '#e4e4e7'}`,
                    color: doneTotal === allItems.length
                      ? (isDark ? '#4ade80' : '#15803d')
                      : (isDark ? '#a1a1aa' : '#52525b'),
                    fontWeight: 600
                  }}>
                    {doneTotal}/{allItems.length}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {allItems.slice(-10).map((item, iIdx) => (
                    <div
                      key={`${item.id}_${iIdx}`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        padding: '6px 9px',
                        borderRadius: '7px',
                        background: isDark ? '#18181c' : '#fafafa',
                        border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                        fontSize: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <StatusTickIcon status={item.status} isDark={isDark} size={14} />
                        <span style={{
                          fontSize: '10px',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          background: isDark ? '#27272a' : '#f4f4f5',
                          color: isDark ? '#a1a1aa' : '#52525b',
                          fontWeight: 500,
                          flexShrink: 0
                        }}>
                          {item.kind}
                        </span>
                        <span style={{ color: isDark ? '#e4e4e7' : '#27272a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.label}
                        </span>
                      </div>
                      {item.detail && item.status !== 'done' && item.status !== 'completed' && (
                        <div style={{ fontSize: '11px', color: isDark ? '#71717a' : '#71717a', paddingLeft: '21px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.detail}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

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

              if (pendingHITL || (detectedPrompt?.hasQuestion && !isRunning && !isThinking)) {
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
                      <HitlMarkdown
                        text={activeQuestion || `Agent requests permission to execute ${pendingHITL?.title || pendingHITL?.command}.`}
                        isDark={isDark}
                      />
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
                        {activeOptions.map((opt, i) => {
                          const rawOptText = opt.label || opt.value || String(opt);
                          return (
                            <button
                              key={opt.id || i}
                              onClick={() => submitHitlAnswer(stripMarkdownFormatting(rawOptText), stripMarkdownFormatting(activeQuestion))}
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
                              <InlineMarkdownText text={rawOptText} isDark={isDark} />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {hitlMode === 'true_false' && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          onClick={() => submitHitlAnswer('True', activeQuestion)}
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
                          onClick={() => submitHitlAnswer('False', activeQuestion)}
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
                              submitHitlAnswer(hitlInput.trim(), activeQuestion);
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
                          onClick={() => hitlInput.trim() && submitHitlAnswer(hitlInput.trim(), activeQuestion)}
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
                    background: isDark ? '#18181c' : '#fafafa',
                    border: `1px solid ${isDark ? '#27272e' : '#e5e7eb'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    color: isDark ? '#a1a1aa' : '#52525b'
                  }}
                >
                  <ShieldCheck size={15} color="#16a34a" />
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
              <span style={{ fontWeight: 600, color: isDark ? '#e4e4e7' : '#27272a' }}>{sandboxInfo.kind.toUpperCase()} (Isolated)</span>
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
