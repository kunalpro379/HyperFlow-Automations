import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crosshair,
  Eye,
  FlaskConical,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Target,
  Wand2,
  X,
} from 'lucide-react';

const DYNAMIC_ID_RE = /^(_r_[0-9a-zA-Z_-]*_?|:r[0-9a-z]+:|radix-|reach-|react-aria-|mui-|chakra-|headlessui-|css-|jsx-|rc_select|id[-_]?\d+|ember\d+)/i;

function isFragileStr(sel = '') {
  if (!sel) return false;
  const hasNth = /:nth-(?:of-type|child)\(/.test(sel);
  const idMatch = sel.match(/#([A-Za-z0-9_:-]+)/g) || [];
  const hasDynId = idMatch.some((m) => DYNAMIC_ID_RE.test(m.slice(1)));
  const divHops = (sel.match(/>\s*div(?:\b|:|\s|$)/gi) || []).length >= 2;
  return hasNth || hasDynId || divHops;
}

/**
 * Fallback parser so even a raw pasted selector (e.g. `#_r_pr_ > div:nth-of-type(2) > div`)
 * populates a structured interactive tree immediately before Inspect Live DOM runs.
 */
function parseSelectorToLevels(selector = '') {
  const s = (selector || '').trim();
  if (!s || s.startsWith('xpath=') || s.startsWith('//') || s.startsWith('role=')) {
    return [];
  }
  const parts = s.split(/\s*>\s*|\s+/).filter(Boolean);
  return parts.map((part, idx) => {
    const isTarget = idx === parts.length - 1;
    const tagM = part.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
    const idM = part.match(/#([A-Za-z0-9_:-]+)/);
    const nthM = part.match(/:nth-(?:of-type|child)\((\d+)\)/);
    const tidM = part.match(/\[data-testid="([^"]+)"\]/);
    const ariaM = part.match(/\[aria-label[*^$]?="([^"]+)"\]/);
    const phM = part.match(/\[placeholder[*^$]?="([^"]+)"\]/);
    const nameM = part.match(/\[name[*^$]?="([^"]+)"\]/);
    const roleM = part.match(/\[role="([^"]+)"\]/);
    const textM = part.match(/:has-text\("([^"]+)"\)/);
    const classes = (part.match(/\.[A-Za-z0-9_-]+/g) || []).map((c) => c.slice(1));
    const idVal = idM ? idM[1] : '';
    const idStable = Boolean(idVal && !DYNAMIC_ID_RE.test(idVal));

    return {
      level: idx,
      isTarget,
      include: isTarget || idStable || Boolean(tidM || ariaM || roleM),
      directChild: idx > 0 && s.includes(`> ${part}`),
      tag: tagM ? tagM[1].toLowerCase() : 'div',
      id: idVal,
      idStable,
      testId: tidM ? tidM[1] : '',
      role: roleM ? roleM[1] : '',
      ariaLabel: ariaM ? ariaM[1] : '',
      placeholder: phM ? phM[1] : '',
      name: nameM ? nameM[1] : '',
      type: '',
      title: '',
      href: '',
      text: textM ? textM[1] : '',
      classes,
      nthOfType: nthM ? parseInt(nthM[1], 10) : null,
      enabledAttrs: {
        tag: true,
        id: Boolean(idVal && idStable),
        testId: Boolean(tidM),
        role: Boolean(roleM),
        ariaLabel: Boolean(ariaM),
        placeholder: Boolean(phM),
        name: Boolean(nameM),
        text: Boolean(textM),
        classes: classes.length > 0,
        nthOfType: false,
      },
      ops: {},
    };
  });
}

function hierarchyToEditableLevels(hierarchy = []) {
  return (hierarchy || []).map((node, idx) => {
    const isTarget = Boolean(node.isTarget || idx === hierarchy.length - 1);
    const hasLandmark =
      Boolean(node.testId) ||
      Boolean(node.id && node.idStable) ||
      ['nav', 'header', 'main', 'form', 'footer', 'dialog'].includes(node.tag) ||
      ['navigation', 'banner', 'search', 'dialog', 'toolbar', 'main', 'form'].includes(node.role);

    const hasSemanticAttr = Boolean(
      node.testId ||
        (node.id && node.idStable) ||
        node.ariaLabel ||
        node.placeholder ||
        node.name ||
        node.title ||
        (isTarget && node.text) ||
        (isTarget && node.role)
    );

    return {
      level: idx,
      isTarget,
      include: isTarget || hasLandmark,
      directChild: false,
      tag: node.tag || 'div',
      id: node.id || '',
      idStable: Boolean(node.idStable),
      testId: node.testId || '',
      role: node.role || '',
      ariaLabel: node.ariaLabel || '',
      placeholder: node.placeholder || '',
      name: node.name || '',
      type: node.type || '',
      title: node.title || '',
      href: node.href || '',
      text: node.text || '',
      classes: Array.isArray(node.classes) ? node.classes : [],
      nthOfType: node.nthOfType || 1,
      siblingCount: node.siblingCount || 1,
      enabledAttrs: {
        tag: true,
        testId: Boolean(node.testId),
        id: Boolean(node.id && node.idStable),
        ariaLabel: Boolean(isTarget && node.ariaLabel),
        placeholder: Boolean(isTarget && node.placeholder),
        name: Boolean(isTarget && node.name),
        role: Boolean(node.role && (isTarget || !hasLandmark || node.tag === 'div')),
        type: Boolean(isTarget && node.tag === 'input' && node.type && !node.placeholder && !node.ariaLabel),
        title: Boolean(isTarget && node.title),
        href: false,
        text: Boolean(isTarget && node.text && node.text.length <= 40 && !node.ariaLabel && !node.placeholder),
        classes: Boolean(!hasSemanticAttr && node.classes?.length),
        nthOfType: false,
      },
      ops: {
        ariaLabel: '=',
        placeholder: '=',
        name: '=',
        title: '=',
        href: '*=',
      },
    };
  });
}

function compileLevelsToSelector(levels = []) {
  const active = levels.filter((lvl) => lvl.include);
  if (active.length === 0) return '';

  const segments = active.map((lvl, idx) => {
    const ea = lvl.enabledAttrs || {};
    const ops = lvl.ops || {};
    let part = ea.tag !== false ? lvl.tag || '*' : '';

    if (ea.id && lvl.id) {
      part = `${part === '*' ? '' : part}#${lvl.id}`;
    }
    if (ea.testId && lvl.testId) {
      part += `[data-testid="${lvl.testId.replace(/"/g, '\\"')}"]`;
    }
    if (ea.role && lvl.role) {
      part += `[role="${lvl.role}"]`;
    }
    if (ea.type && lvl.type) {
      part += `[type="${lvl.type}"]`;
    }
    if (ea.name && lvl.name) {
      const op = ops.name || '=';
      part += `[name${op}"${lvl.name.replace(/"/g, '\\"')}"]`;
    }
    if (ea.placeholder && lvl.placeholder) {
      const op = ops.placeholder || '=';
      part += `[placeholder${op}"${lvl.placeholder.replace(/"/g, '\\"')}"]`;
    }
    if (ea.ariaLabel && lvl.ariaLabel) {
      const op = ops.ariaLabel || '=';
      part += `[aria-label${op}"${lvl.ariaLabel.replace(/"/g, '\\"')}"]`;
    }
    if (ea.title && lvl.title) {
      const op = ops.title || '=';
      part += `[title${op}"${lvl.title.replace(/"/g, '\\"')}"]`;
    }
    if (ea.href && lvl.href) {
      const op = ops.href || '*=';
      part += `[href${op}"${lvl.href.replace(/"/g, '\\"')}"]`;
    }
    if (ea.classes && Array.isArray(lvl.classes) && lvl.classes.length > 0) {
      part += '.' + lvl.classes.slice(0, 2).join('.');
    }
    if (ea.nthOfType && lvl.nthOfType) {
      part += `:nth-of-type(${lvl.nthOfType})`;
    }
    if (ea.text && lvl.text) {
      part += `:has-text("${lvl.text.replace(/"/g, '\\"')}")`;
    }

    const prefix = idx > 0 ? (lvl.directChild ? ' > ' : ' ') : '';
    return prefix + (part || lvl.tag || '*');
  });

  return segments.join('').trim();
}

export default function SelectorEditorModal({
  isOpen,
  initialSelector = '',
  initialPrompt = '',
  initialHierarchy = [],
  initialCandidates = [],
  initialFingerprint = null,
  nodeId,
  tabId,
  onClose,
  onSave,
}) {
  const [levels, setLevels] = useState([]);
  const [selectedLevelIdx, setSelectedLevelIdx] = useState(0);
  const [manualOverride, setManualOverride] = useState(false);
  const [selectorText, setSelectorText] = useState(initialSelector || '');
  const [fingerprint, setFingerprint] = useState(initialFingerprint);
  const [trials, setTrials] = useState([]);
  const [candidates, setCandidates] = useState(initialCandidates || []);

  const [busyInspect, setBusyInspect] = useState(false);
  const [busyTrial, setBusyTrial] = useState(false);
  const [busyTest, setBusyTest] = useState(false);
  const [busyPick, setBusyPick] = useState(false);
  const [busyScan, setBusyScan] = useState(false);
  const [liveElements, setLiveElements] = useState([]);
  const [livePageInfo, setLivePageInfo] = useState(null);
  const [selectedEid, setSelectedEid] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const sseRef = useRef(null);
  const [isCompactModal, setIsCompactModal] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 940 : false
  );

  const closePickerStream = () => {
    if (sseRef.current) {
      try { sseRef.current.close(); } catch (_) {}
      sseRef.current = null;
    }
  };

  useEffect(() => () => closePickerStream(), []);

  useEffect(() => {
    const onResize = () => setIsCompactModal(window.innerWidth < 940);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Initialize from hierarchy or parse raw selector
  useEffect(() => {
    if (!isOpen) return;
    setSelectorText(initialSelector || '');
    setManualOverride(Boolean(initialSelector && (!initialHierarchy || initialHierarchy.length === 0)));
    setFingerprint(initialFingerprint || null);
    setCandidates(initialCandidates || []);
    setTrials([]);
    setTestResult(null);
    setStatusMsg('');

    if (Array.isArray(initialHierarchy) && initialHierarchy.length > 0) {
      const lvls = hierarchyToEditableLevels(initialHierarchy);
      setLevels(lvls);
      setSelectedLevelIdx(Math.max(0, lvls.length - 1));
    } else if (initialSelector) {
      const parsed = parseSelectorToLevels(initialSelector);
      setLevels(parsed);
      setSelectedLevelIdx(Math.max(0, parsed.length - 1));
    } else {
      setLevels([]);
      setSelectedLevelIdx(0);
      scanChromeTab();
    }
  }, [isOpen, initialSelector]);

  const applyPickedDetail = (detail) => {
    if (!detail) return;
    setBusyPick(false);
    closePickerStream();
    const hier = detail.fingerprint?.domContext?.structuralHierarchy || detail.metadata?.domContext?.structuralHierarchy || [];
    if (hier.length > 0) {
      const lvls = hierarchyToEditableLevels(hier);
      setLevels(lvls);
      setSelectedLevelIdx(Math.max(0, lvls.length - 1));
      setManualOverride(false);
    } else if (detail.selector) {
      const parsed = parseSelectorToLevels(detail.selector);
      setLevels(parsed);
      setSelectedLevelIdx(Math.max(0, parsed.length - 1));
      setManualOverride(true);
    }
    setFingerprint(detail.fingerprint || detail.metadata || null);
    setCandidates(detail.candidates || []);
    if (detail.selector) {
      setSelectorText(detail.selector);
      setStatusMsg(`Picked "${detail.label || detail.selector}" (${detail.optimized?.strategy || 'picked'})`);
    }
  };

  // Listen for global Pick Element event while modal is open
  useEffect(() => {
    if (!isOpen) {
      closePickerStream();
      setBusyPick(false);
      return;
    }
    const onPicked = (ev) => applyPickedDetail(ev?.detail);
    window.addEventListener('hf-browser-automation-picked', onPicked);
    return () => window.removeEventListener('hf-browser-automation-picked', onPicked);
  }, [isOpen]);

  // Keep compiled selector synced unless user manually typed expression
  const compiledSelector = useMemo(() => compileLevelsToSelector(levels), [levels]);
  useEffect(() => {
    if (!manualOverride && compiledSelector) {
      setSelectorText(compiledSelector);
    }
  }, [compiledSelector, manualOverride]);

  if (!isOpen) return null;

  const currentLevel = levels[selectedLevelIdx] || null;
  const fragile = isFragileStr(selectorText);

  const toggleLevelInclude = (idx) => {
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, include: !l.include } : l))
    );
  };

  const toggleLevelDirectChild = (idx) => {
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, directChild: !l.directChild } : l))
    );
  };

  const toggleAttr = (attrKey) => {
    if (!currentLevel) return;
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l, i) =>
        i === selectedLevelIdx
          ? {
              ...l,
              include: true,
              enabledAttrs: {
                ...(l.enabledAttrs || {}),
                [attrKey]: !l.enabledAttrs?.[attrKey],
              },
            }
          : l
      )
    );
  };

  const updateAttrValue = (attrKey, val) => {
    if (!currentLevel) return;
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l, i) => (i === selectedLevelIdx ? { ...l, [attrKey]: val } : l))
    );
  };

  const updateAttrOp = (attrKey, op) => {
    if (!currentLevel) return;
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l, i) =>
        i === selectedLevelIdx ? { ...l, ops: { ...(l.ops || {}), [attrKey]: op } } : l
      )
    );
  };

  const stripDynamicAndPositional = () => {
    setManualOverride(false);
    setLevels((prev) =>
      prev.map((l) => {
        const hasOther = Boolean(
          l.testId || (l.id && l.idStable) || l.ariaLabel || l.placeholder || l.name || l.text || l.role
        );
        return {
          ...l,
          include: l.isTarget || hasOther || ['nav', 'header', 'main', 'form'].includes(l.tag),
          directChild: false,
          enabledAttrs: {
            ...(l.enabledAttrs || {}),
            id: Boolean(l.id && l.idStable),
            nthOfType: false,
          },
        };
      })
    );
    setStatusMsg('Removed dynamic framework IDs & positional :nth-of-type indices.');
  };

  const scanChromeTab = async () => {
    setBusyScan(true);
    try {
      const tid = parseInt(tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: initialPrompt || selectorText.trim() || '',
          maxElements: 18,
          ...(Number.isFinite(tid) ? { tabId: tid } : {}),
        }),
      });
      const data = await res.json();
      if (data.success && data.snapshot) {
        setLiveElements(data.snapshot.elements || []);
        setLivePageInfo({
          url: data.snapshot.url || '',
          title: data.snapshot.title || 'Active Chrome Tab',
        });
      }
    } catch (_) {
    } finally {
      setBusyScan(false);
    }
  };

  const inspectLiveDom = async (overrideSel = null, overrideEid = '') => {
    const sel = (overrideSel ?? selectorText).trim();
    const useEid = overrideEid || selectedEid;
    if ((!sel && !initialPrompt && !useEid) || busyInspect) return;
    setBusyInspect(true);
    setStatusMsg('Inspecting live DOM hierarchy & highlighting in Chrome...');
    try {
      const tid = parseInt(tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/selector/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selector: sel,
          prompt: initialPrompt || '',
          ...(useEid ? { eid: useEid } : {}),
          ...(Number.isFinite(tid) ? { tabId: tid } : {}),
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.hierarchy) && data.hierarchy.length > 0) {
        const lvls = hierarchyToEditableLevels(data.hierarchy);
        setLevels(lvls);
        setSelectedLevelIdx(Math.max(0, lvls.length - 1));
        setFingerprint(data.fingerprint || null);
        setCandidates(data.candidates || []);
        setManualOverride(false);
        if (data.selector) setSelectorText(data.selector);
        setStatusMsg(`Highlighted & loaded ${lvls.length}-level DOM tree (${data.candidates?.length || 0} candidates).`);
      } else {
        setStatusMsg(data.error || 'Could not locate element on active Chrome tab. Try Pick Element or Scan Tab.');
      }
    } catch {
      setStatusMsg('Backend (:3000/:8000) unreachable for live DOM inspection.');
    } finally {
      setBusyInspect(false);
    }
  };

  const runPickElement = async () => {
    if (busyPick) {
      closePickerStream();
      setBusyPick(false);
      setStatusMsg('Element pick cancelled.');
      fetch('http://localhost:3000/api/deactivate-picker', { method: 'POST' }).catch(() => {});
      return;
    }

    setBusyPick(true);
    setStatusMsg('Extension active: switch to Chrome and click target element (click Pick again to cancel)...');
    closePickerStream();

    try {
      const es = new EventSource('http://localhost:3000/api/stream');
      sseRef.current = es;

      es.addEventListener('picker_status', (e) => {
        try {
          const d = JSON.parse(e.data);
          if (d.status === 'active') {
            setStatusMsg(`Chrome Picker ready${d.tabUrl ? ` (${d.tabUrl})` : ''} — click target element.`);
          } else if (d.status === 'error') {
            setBusyPick(false);
            closePickerStream();
            setStatusMsg(d.message || 'No website tab open in Chrome.');
          }
        } catch (_) {}
      });

      es.addEventListener('element_picked', (e) => {
        try {
          const d = JSON.parse(e.data);
          if (!nodeId || !d.nodeId || d.nodeId === nodeId) {
            applyPickedDetail(d);
            if (d.selector) runTestSelector(d.selector);
          }
        } catch (_) {}
      });
    } catch (_) {}

    try {
      await fetch('http://localhost:3000/api/activate-picker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: nodeId || null }),
      });
    } catch {
      closePickerStream();
      setBusyPick(false);
      setStatusMsg('Could not reach backend (:3000) to activate Chrome Extension picker.');
    }
  };

  const runTestSelector = async (overrideSel = null) => {
    const sel = (overrideSel ?? selectorText).trim();
    if (!sel || busyTest) return;
    setBusyTest(true);
    setStatusMsg(`Testing "${sel}" in active Chrome tab...`);
    try {
      const tid = parseInt(tabId, 10);
      const res = await fetch('http://localhost:3000/api/browser/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: 'TEST_SELECTOR',
          params: { selector: sel },
          ...(Number.isFinite(tid) ? { tabId: tid } : {}),
        }),
      });
      const out = await res.json();
      setTestResult(out);
      if (out.error) {
        setStatusMsg(`Test failed: ${out.error}`);
      } else {
        const q = out.count === 1 ? 'UNIQUE (1 match)' : `${out.count || 0} matches`;
        setStatusMsg(`${q} · visible=${Boolean(out.visible)} · enabled=${Boolean(out.enabled)}`);
      }
    } catch {
      setStatusMsg('Extension bridge (:3000) unreachable.');
    } finally {
      setBusyTest(false);
    }
  };

  const runTrialAndOptimize = async () => {
    if (busyTrial) return;
    setBusyTrial(true);
    setStatusMsg('Running multi-round Trial & Test optimization against live Chrome tab...');
    try {
      const tid = parseInt(tabId, 10);
      const rawHierarchy = levels.map((l) => ({
        level: l.level,
        isTarget: l.isTarget,
        tag: l.tag,
        id: l.id,
        idStable: l.idStable,
        testId: l.testId,
        role: l.role,
        ariaLabel: l.ariaLabel,
        placeholder: l.placeholder,
        name: l.name,
        type: l.type,
        title: l.title,
        href: l.href,
        text: l.text,
        classes: l.classes,
        nthOfType: l.nthOfType,
      }));
      const res = await fetch('http://localhost:3000/api/browser/automation/trial-optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selector: selectorText.trim(),
          prompt: initialPrompt || '',
          ...(selectedEid ? { eid: selectedEid } : {}),
          elementInfo: fingerprint || {},
          hierarchy: rawHierarchy.length > 0 ? rawHierarchy : initialHierarchy,
          ...(Number.isFinite(tid) ? { tabId: tid } : {}),
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.hierarchy) && data.hierarchy.length > 0 && levels.length === 0) {
        const lvls = hierarchyToEditableLevels(data.hierarchy);
        setLevels(lvls);
        setSelectedLevelIdx(Math.max(0, lvls.length - 1));
      }
      if (data.fingerprint) setFingerprint(data.fingerprint);
      if (Array.isArray(data.trials)) setTrials(data.trials);
      if (Array.isArray(data.candidates)) setCandidates(data.candidates);
      if (data.optimized?.selector) {
        setManualOverride(true);
        setSelectorText(data.optimized.selector);
        setStatusMsg(
          `Optimized (${data.rounds_run || 1} trial round${(data.rounds_run || 1) > 1 ? 's' : ''}): ${data.optimized.strategy} · score ${data.optimized.score}`
        );
      } else {
        setStatusMsg(data.error || 'Pick an element, select one from Scan Tab, or enter a prompt/selector first.');
      }
    } catch {
      setStatusMsg('Optimization service (:3000/:8000) unreachable.');
    } finally {
      setBusyTrial(false);
    }
  };

  const applyTrialOrCandidate = (sel) => {
    setManualOverride(true);
    setSelectorText(sel);
    runTestSelector(sel);
  };

  const attrRows = currentLevel
    ? [
        { key: 'tag', label: 'Tag', value: currentLevel.tag, editable: true, op: false },
        {
          key: 'testId',
          label: 'data-testid',
          value: currentLevel.testId,
          editable: true,
          op: false,
          badge: 'HIGHEST STABILITY',
        },
        {
          key: 'id',
          label: 'ID (#)',
          value: currentLevel.id,
          editable: true,
          op: false,
          warn: currentLevel.id && !currentLevel.idStable ? 'DYNAMIC ID' : null,
        },
        { key: 'role', label: 'ARIA Role', value: currentLevel.role, editable: true, op: false },
        { key: 'ariaLabel', label: 'aria-label', value: currentLevel.ariaLabel, editable: true, op: true },
        { key: 'placeholder', label: 'placeholder', value: currentLevel.placeholder, editable: true, op: true },
        { key: 'name', label: 'name', value: currentLevel.name, editable: true, op: true },
        { key: 'type', label: 'type', value: currentLevel.type, editable: true, op: false },
        { key: 'title', label: 'title', value: currentLevel.title, editable: true, op: true },
        { key: 'href', label: 'href', value: currentLevel.href, editable: true, op: true },
        { key: 'text', label: 'Text (:has-text)', value: currentLevel.text, editable: true, op: false },
        {
          key: 'classes',
          label: 'Stable Classes',
          value: (currentLevel.classes || []).join(' '),
          editable: false,
          op: false,
        },
        {
          key: 'nthOfType',
          label: 'Ordinal (:nth-of-type)',
          value: currentLevel.nthOfType ? String(currentLevel.nthOfType) : '',
          editable: false,
          op: false,
          warn: 'FRAGILE',
        },
      ]
    : [];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(9, 9, 11, 0.52)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10050,
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '1040px',
          maxWidth: '96vw',
          height: '680px',
          maxHeight: '92vh',
          background: '#ffffff',
          border: '1px solid #09090b',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          color: '#09090b',
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        }}
      >
        {/* ── Modal Header ──────────────────────────────────────────────── */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #e4e4e7',
            background: '#fafafa',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                background: '#09090b',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sliders size={14} />
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700 }}>
                Edit Selector · Structure & Trial Optimizer
              </div>
              <div style={{ fontSize: '10.5px', color: '#71717a' }}>
                Select DOM hierarchy levels, toggle stable attributes, test live in Chrome, or run
                Python trial-and-test optimization
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={runPickElement}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                background: busyPick ? '#09090b' : '#ffffff',
                border: `1px solid ${busyPick ? '#09090b' : '#d4d4d8'}`,
                color: busyPick ? '#ffffff' : '#09090b',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Crosshair size={12} />
              {busyPick ? 'Click in Chrome (Cancel)' : 'Pick Element'}
            </button>

            <button
              type="button"
              onClick={scanChromeTab}
              disabled={busyScan}
              title="Scan live elements from active Chrome tab"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                background: '#ffffff',
                border: '1px solid #d4d4d8',
                color: '#09090b',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={12} className={busyScan ? 'spin-anim' : ''} />
              {busyScan ? 'Scanning...' : 'Scan Tab'}
            </button>

            <button
              type="button"
              onClick={() => inspectLiveDom()}
              disabled={busyInspect || (!selectorText.trim() && !initialPrompt && !selectedEid)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 10px',
                background: '#ffffff',
                border: '1px solid #d4d4d8',
                color: '#09090b',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                opacity: !selectorText.trim() && !initialPrompt && !selectedEid ? 0.5 : 1,
              }}
            >
              <Eye size={12} />
              {busyInspect ? 'Inspecting...' : 'Inspect Live DOM'}
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: '1px solid #e4e4e7',
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#52525b',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── 3-Pane PowerAutomate Structure Workspace ──────────────────── */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: isCompactModal ? '1fr' : 'minmax(210px, 260px) minmax(260px, 1fr) minmax(240px, 320px)',
            overflowY: isCompactModal ? 'auto' : 'hidden',
          }}
        >
          {/* Left: DOM Structure Hierarchy */}
          <div
            style={{
              borderRight: isCompactModal ? 'none' : '1px solid #e4e4e7',
              borderBottom: isCompactModal ? '1px solid #e4e4e7' : 'none',
              display: 'flex',
              flexDirection: 'column',
              minHeight: isCompactModal ? '210px' : 0,
              background: '#fafafa',
            }}
          >
            <div
              style={{
                padding: '9px 12px',
                borderBottom: '1px solid #e4e4e7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#71717a',
                textTransform: 'uppercase',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Layers size={11} /> DOM Elements ({levels.length})
              </span>
              {levels.length > 0 && (
                <button
                  type="button"
                  onClick={stripDynamicAndPositional}
                  title="Strip dynamic IDs & positional nth indices"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #d4d4d8',
                    padding: '2px 6px',
                    fontSize: '9.5px',
                    fontWeight: 600,
                    color: '#09090b',
                    cursor: 'pointer',
                  }}
                >
                  Auto Clean
                </button>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
              {levels.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {livePageInfo && (
                    <div style={{ padding: '6px 8px', background: '#ffffff', border: '1px solid #e4e4e7', fontSize: '10px', color: '#52525b' }}>
                      <div style={{ fontWeight: 700, color: '#059669', marginBottom: '2px' }}>
                        Chrome Connected
                      </div>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={livePageInfo.url}>
                        {livePageInfo.title}
                      </div>
                    </div>
                  )}
                  {liveElements.length > 0 ? (
                    <>
                      <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#71717a', textTransform: 'uppercase', padding: '2px 2px 0' }}>
                        Live Tab Elements ({liveElements.length}) — Click to Inspect
                      </div>
                      {liveElements.map((el) => (
                        <div
                          key={el.eid}
                          onClick={() => {
                            setSelectedEid(el.eid);
                            if (el.bestSelector) setSelectorText(el.bestSelector);
                            inspectLiveDom(el.bestSelector || '', el.eid);
                          }}
                          style={{
                            padding: '6px 8px',
                            background: selectedEid === el.eid ? '#ffffff' : '#fafafa',
                            border: `1px solid ${selectedEid === el.eid ? '#09090b' : '#e4e4e7'}`,
                            cursor: 'pointer',
                            fontSize: '10.5px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontWeight: 700, color: '#09090b' }}>
                              {el.eid} · &lt;{el.tag}&gt;
                            </span>
                            <span style={{ fontSize: '9.5px', color: '#71717a' }}>{el.role || el.type || ''}</span>
                          </div>
                          <div style={{ color: '#52525b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>
                            {el.name || el.placeholder || el.text || el.bestSelector}
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div
                      style={{
                        padding: '24px 12px',
                        fontSize: '11.5px',
                        color: '#71717a',
                        textAlign: 'center',
                        lineHeight: 1.5,
                      }}
                    >
                      No structural tree loaded yet.
                      <br />
                      Click <strong>Pick Element</strong>, <strong>Scan Tab</strong>, or{' '}
                      <strong>Inspect Live DOM</strong>.
                    </div>
                  )}
                </div>
              ) : (
                levels.map((lvl, idx) => {
                  const isSel = selectedLevelIdx === idx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedLevelIdx(idx)}
                      style={{
                        padding: '8px 9px',
                        marginBottom: '5px',
                        border: `1px solid ${isSel ? '#09090b' : '#e4e4e7'}`,
                        background: isSel ? '#ffffff' : '#fafafa',
                        cursor: 'pointer',
                        marginLeft: `${Math.min(idx, 5) * 6}px`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <input
                          type="checkbox"
                          checked={lvl.include}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleLevelInclude(idx);
                          }}
                          style={{ accentColor: '#09090b', cursor: 'pointer' }}
                        />
                        <code style={{ fontSize: '11.5px', fontWeight: 700, color: '#09090b' }}>
                          &lt;{lvl.tag}&gt;
                        </code>
                        {lvl.isTarget && (
                          <span
                            style={{
                              fontSize: '9px',
                              fontWeight: 700,
                              padding: '1px 5px',
                              background: '#09090b',
                              color: '#ffffff',
                            }}
                          >
                            TARGET
                          </span>
                        )}
                        {!lvl.isTarget && (lvl.idStable || lvl.testId) && (
                          <span
                            style={{
                              fontSize: '9px',
                              fontWeight: 700,
                              padding: '1px 5px',
                              border: '1px solid #059669',
                              color: '#059669',
                            }}
                          >
                            ANCHOR
                          </span>
                        )}
                        {lvl.id && !lvl.idStable && (
                          <span
                            style={{
                              fontSize: '9px',
                              fontWeight: 700,
                              padding: '1px 5px',
                              border: '1px solid #dc2626',
                              color: '#dc2626',
                            }}
                          >
                            DYN ID
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: '10px',
                          color: '#71717a',
                          marginTop: '3px',
                          paddingLeft: '20px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {lvl.testId
                          ? `[data-testid="${lvl.testId}"]`
                          : lvl.id
                          ? `#${lvl.id}`
                          : lvl.ariaLabel
                          ? `aria="${lvl.ariaLabel}"`
                          : lvl.placeholder
                          ? `placeholder="${lvl.placeholder}"`
                          : lvl.text
                          ? `"${lvl.text}"`
                          : lvl.role
                          ? `role=${lvl.role}`
                          : lvl.classes?.[0]
                          ? `.${lvl.classes[0]}`
                          : `nth=${lvl.nthOfType || 1}`}
                      </div>

                      {idx > 0 && lvl.include && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLevelDirectChild(idx);
                          }}
                          style={{
                            marginTop: '4px',
                            paddingLeft: '20px',
                            fontSize: '9.5px',
                            color: '#52525b',
                          }}
                        >
                          Combinator:{' '}
                          <strong style={{ textDecoration: 'underline' }}>
                            {lvl.directChild ? '> Direct Child' : 'Descendant (space)'}
                          </strong>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Center: Attributes & Match Operators */}
          <div
            style={{
              borderRight: '1px solid #e4e4e7',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              background: '#ffffff',
            }}
          >
            <div
              style={{
                padding: '9px 14px',
                borderBottom: '1px solid #e4e4e7',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#71717a',
                textTransform: 'uppercase',
              }}
            >
              {currentLevel
                ? `Attributes · Level ${currentLevel.level + 1} <${currentLevel.tag}>`
                : 'Attributes'}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
              {!currentLevel ? (
                <div style={{ fontSize: '12px', color: '#a1a1aa', paddingTop: '24px' }}>
                  Select a DOM level on the left or inspect a live element to edit attributes.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {attrRows.map((row) => {
                    const checked = Boolean(currentLevel.enabledAttrs?.[row.key]);
                    const hasVal = Boolean(row.value);
                    return (
                      <div
                        key={row.key}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '20px 118px 66px 1fr',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 8px',
                          border: `1px solid ${checked ? '#09090b' : '#e4e4e7'}`,
                          background: checked ? '#ffffff' : '#fafafa',
                          opacity: hasVal || checked ? 1 : 0.65,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAttr(row.key)}
                          style={{ accentColor: '#09090b', cursor: 'pointer' }}
                        />
                        <div style={{ fontSize: '11px', fontWeight: 600, color: '#09090b' }}>
                          {row.label}
                          {row.warn && (
                            <span
                              style={{
                                display: 'block',
                                fontSize: '8.5px',
                                color: '#dc2626',
                                fontWeight: 700,
                              }}
                            >
                              {row.warn}
                            </span>
                          )}
                          {row.badge && (
                            <span
                              style={{
                                display: 'block',
                                fontSize: '8.5px',
                                color: '#059669',
                                fontWeight: 700,
                              }}
                            >
                              {row.badge}
                            </span>
                          )}
                        </div>

                        {row.op ? (
                          <select
                            value={currentLevel.ops?.[row.key] || '='}
                            onChange={(e) => updateAttrOp(row.key, e.target.value)}
                            style={{
                              padding: '3px 4px',
                              border: '1px solid #d4d4d8',
                              background: '#ffffff',
                              fontSize: '10.5px',
                              fontFamily: 'monospace',
                            }}
                          >
                            <option value="=">=</option>
                            <option value="*=">*=</option>
                            <option value="^=">^=</option>
                            <option value="$=">$=</option>
                          </select>
                        ) : (
                          <span style={{ fontSize: '10px', color: '#a1a1aa', textAlign: 'center' }}>
                            =
                          </span>
                        )}

                        <input
                          type="text"
                          value={row.value}
                          disabled={!row.editable}
                          onChange={(e) => updateAttrValue(row.key, e.target.value)}
                          placeholder="(empty)"
                          style={{
                            padding: '4px 7px',
                            border: '1px solid #e4e4e7',
                            background: row.editable ? '#ffffff' : '#f4f4f5',
                            fontFamily: 'ui-monospace, Menlo, monospace',
                            fontSize: '11px',
                            color: '#09090b',
                            minWidth: 0,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Trial & Test Optimizer */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              background: '#fafafa',
            }}
          >
            <div
              style={{
                padding: '9px 12px',
                borderBottom: '1px solid #e4e4e7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#71717a',
                textTransform: 'uppercase',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FlaskConical size={11} /> Trial & Test Engine
              </span>
            </div>

            <div style={{ padding: '10px 12px', display: 'flex', gap: '6px', borderBottom: '1px solid #e4e4e7' }}>
              <button
                type="button"
                onClick={runTrialAndOptimize}
                disabled={busyTrial}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  background: '#09090b',
                  color: '#ffffff',
                  border: '1px solid #09090b',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: busyTrial ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                }}
              >
                <Wand2 size={12} />
                {busyTrial ? 'Running Trials...' : 'Run Trial & Optimize'}
              </button>

              <button
                type="button"
                onClick={() => runTestSelector()}
                disabled={busyTest || !selectorText.trim()}
                style={{
                  padding: '8px 10px',
                  background: '#ffffff',
                  color: '#09090b',
                  border: '1px solid #d4d4d8',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Target size={12} />
                {busyTest ? '...' : 'Test'}
              </button>
            </div>

            {statusMsg && (
              <div
                style={{
                  padding: '8px 12px',
                  borderBottom: '1px solid #e4e4e7',
                  background: '#ffffff',
                  fontSize: '11px',
                  fontFamily: 'ui-monospace, Menlo, monospace',
                  color: testResult?.count === 1 && !fragile ? '#059669' : '#09090b',
                  wordBreak: 'break-word',
                }}
              >
                {statusMsg}
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {trials.length > 0 ? (
                <>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#71717a', textTransform: 'uppercase' }}>
                    Live Trial Results ({trials.length})
                  </div>
                  {trials.map((t, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#ffffff',
                        border: `1px solid ${t.approved && !t.fragile ? '#059669' : '#e4e4e7'}`,
                        padding: '7px 9px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: t.approved && !t.fragile ? '#059669' : '#09090b' }}>
                          R{t.round} · {t.strategy} · {t.score}
                        </span>
                        <span style={{ fontSize: '9.5px', fontWeight: 600, color: t.count === 1 ? '#059669' : '#dc2626' }}>
                          {t.count} match{t.count === 1 ? '' : 'es'}
                          {t.fragile ? ' · FRAGILE' : ''}
                        </span>
                      </div>
                      <code style={{ fontSize: '10px', color: '#52525b', wordBreak: 'break-all' }}>
                        {t.selector}
                      </code>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => applyTrialOrCandidate(t.selector)}
                          style={{
                            padding: '2px 8px',
                            background: '#09090b',
                            color: '#ffffff',
                            border: 'none',
                            fontSize: '9.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Use & Test
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              ) : candidates.length > 0 ? (
                <>
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#71717a', textTransform: 'uppercase' }}>
                    Ranked Candidates ({candidates.length})
                  </div>
                  {candidates.map((c, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e4e4e7',
                        padding: '7px 9px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700 }}>
                        <span>{c.strategy} ({c.score})</span>
                        {c.fragile && <span style={{ color: '#dc2626' }}>FRAGILE</span>}
                      </div>
                      <code style={{ fontSize: '10px', color: '#52525b', wordBreak: 'break-all' }}>
                        {c.selector}
                      </code>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => applyTrialOrCandidate(c.selector)}
                          style={{
                            padding: '2px 8px',
                            background: '#09090b',
                            color: '#ffffff',
                            border: 'none',
                            fontSize: '9.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Use & Test
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <div style={{ fontSize: '11px', color: '#a1a1aa', paddingTop: '24px', textAlign: 'center', lineHeight: 1.5 }}>
                  Click <strong>Run Trial & Optimize</strong> to test non-fragile strategies
                  round-by-round against the active Chrome tab and eliminate brittle{' '}
                  <code>div:nth-of-type</code> paths.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Bottom Live Expression Preview & Save Bar ─────────────────── */}
        <div
          style={{
            borderTop: '1px solid #e4e4e7',
            background: '#ffffff',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontWeight: 700 }}>
              <span>Generated Selector Expression</span>
              {selectorText.trim() && (
                fragile ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#dc2626', fontSize: '10.5px' }}>
                    <AlertTriangle size={12} /> Fragile (contains dynamic ID or positional nth-of-type)
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#059669', fontSize: '10.5px' }}>
                    <ShieldCheck size={12} /> Resilient Selector
                  </span>
                )
              )}
            </div>

            {manualOverride && compiledSelector && (
              <button
                type="button"
                onClick={() => {
                  setManualOverride(false);
                  setSelectorText(compiledSelector);
                }}
                style={{
                  background: 'none',
                  border: '1px solid #d4d4d8',
                  padding: '2px 8px',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Sync From Tree
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              value={selectorText}
              onChange={(e) => {
                setManualOverride(true);
                setSelectorText(e.target.value);
              }}
              placeholder="Built CSS / Playwright / XPath selector expression..."
              style={{
                flex: 1,
                padding: '8px 10px',
                border: '1px solid #09090b',
                background: '#fafafa',
                fontFamily: 'ui-monospace, Menlo, monospace',
                fontSize: '12px',
                color: '#09090b',
                outline: 'none',
              }}
            />

            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 14px',
                background: '#ffffff',
                border: '1px solid #d4d4d8',
                color: '#09090b',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() =>
                onSave &&
                onSave({
                  selector: selectorText.trim(),
                  candidates,
                  hierarchy: levels,
                  fingerprint,
                  strategy: fragile ? 'custom-structural' : 'selector-builder',
                })
              }
              disabled={!selectorText.trim()}
              style={{
                padding: '8px 18px',
                background: '#09090b',
                border: '1px solid #09090b',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                opacity: !selectorText.trim() ? 0.5 : 1,
              }}
            >
              <Check size={13} />
              Save Selector
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
