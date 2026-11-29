// commit.js — turn chat browser_step cards into finetuned Action Space entries.
//
// Committed steps land in `node.data.actions` and execute through
// execute_action_sequence -> execute_prompt_step: selector-pinned = deterministic
// (no AI), and _attempt_self_heal only fires when a step FAILS.

import { queryToSelector } from './client';

const EID_RE = /^E\d+$/i;

export const isEidTarget = (t) => EID_RE.test(String(t || '').trim());

const VALID_ACTIONS = new Set([
  'auto', 'navigate', 'go_back', 'go_forward', 'reload',
  'click', 'double_click', 'right_click', 'hover',
  'fill', 'clear_fill', 'select', 'check', 'uncheck',
  'extract_text', 'wait_visible', 'scroll', 'screenshot',
  'press', 'key_combination', 'extract_html', 'wait', 'wait_for_url',
  'get_attribute', 'drag_drop', 'submit_form', 'file_upload', 'type_slowly',
]);

export const normalizeCommitAction = (a) => {
  const clean = String(a || 'click').trim().toLowerCase();
  return VALID_ACTIONS.has(clean) ? clean : 'click';
};

/**
 * Resolve a chat step into an Action Space item.
 * E-id / bare-prompt targets go through query-to-selector once so the stored
 * action carries a pinned CSS selector (+ candidates) — deterministic at run time.
 */
export async function browserStepToAction(step, idx = 0) {
  const action = normalizeCommitAction(step.action);
  let selector = (step.selector || '').trim();
  const target = String(step.target || '').trim();
  const eid = String(step.eid || '').trim();
  const isEid = isEidTarget(target) || isEidTarget(eid);

  // Already has a real CSS selector -> use directly.
  if (!selector && target && !isEidTarget(target)) selector = target;

  // E-id or prompt-only target -> resolve to a pinned selector (one LLM call,
  // then the stored selector makes every future run deterministic).
  if (!selector) {
    const query = step.label || step.prompt || target || eid || action;
    try {
      const res = await queryToSelector({
        query,
        actionFilter: action === 'auto' ? '' : action,
      });
      const d = await res.json().catch(() => ({}));
      if (d.success && d.selector) {
        selector = d.selector;
        return {
          id: `act_chat_${Date.now()}_${idx}`,
          action,
          prompt: step.label || query,
          selector,
          eid: d.eid || eid || '',
          value: step.value || '',
          inVar: '',
          outVar: `step_${idx + 1}_result`,
          candidates: d.candidate_selectors || d.candidates || [],
          selectorStrategy: d.strategy || '',
          timeout: step.timeout || 8000,
          autoHeal: true,
          source: 'chat',
        };
      }
    } catch {}
  }

  return {
    id: `act_chat_${Date.now()}_${idx}`,
    action,
    prompt: step.label || step.prompt || (isEid ? `element ${eid || target}` : target) || '',
    selector,
    eid: isEid ? (eid || target) : '',
    value: step.value || '',
    inVar: '',
    outVar: `step_${idx + 1}_result`,
    candidates: step.candidates || [],
    selectorStrategy: step.selectorStrategy || '',
    timeout: step.timeout || 8000,
    autoHeal: true,
    source: 'chat',
  };
}

/**
 * Dispatch commit to the dashboard shell. App.jsx listens and appends the
 * converted actions to the target node's data.actions (Action Space).
 */
export function commitStepsToNode(nodeId, steps, actions = null) {
  if (!steps?.length) return;
  try {
    window.dispatchEvent(new CustomEvent('hf-commit-browser-steps', {
      detail: { nodeId: nodeId || null, steps, actions },
    }));
  } catch {}
}

/** Compact text summary fed back into harness chat as agent context/memory. */
export function stepsToContextText(steps, max = 15) {
  const lines = (steps || []).slice(-max).map((s, i) => {
    const a = normalizeCommitAction(s.action);
    const tgt = s.selector || s.target || s.eid || '';
    const val = s.value ? ` = "${String(s.value).slice(0, 40)}"` : '';
    const lbl = s.label ? ` "${String(s.label).slice(0, 50)}"` : '';
    return `${i + 1}. ${a} -> ${tgt || '(page)'}${val}${lbl}`;
  });
  return lines.length
    ? `[Finetuned browser actions committed to Action Space — run deterministically, heal only on failure]\n${lines.join('\n')}`
    : '';
}
