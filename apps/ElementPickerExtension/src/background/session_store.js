// src/background/session_store.js — Local storage for pick history & recorded intent trajectories

import { BrowserEnv } from '../shared/browser_env.js';

const MAX_HISTORY = 30;
const MAX_RECORDED = 250;

export class SessionStore {
  async saveLastPicked(item) {
    await BrowserEnv.storageSet({ last_picked_element: item });
    const { pick_history = [] } = await BrowserEnv.storageGet(['pick_history']);
    const entry = {
      timestamp: new Date().toLocaleTimeString(),
      selector: item.optimized?.selector || item.selector,
      tag: item.tagName || item.tag || 'element',
      url: item.metadata?.pageUrl || item.pageUrl || '',
      full: item
    };
    const next = [entry, ...pick_history].slice(0, MAX_HISTORY);
    await BrowserEnv.storageSet({ pick_history: next });
  }

  async addRecordedStep(step) {
    const { recorded_steps = [] } = await BrowserEnv.storageGet(['recorded_steps']);
    const next = [...recorded_steps, { ...step, recordedAt: step.timestamp || new Date().toISOString() }].slice(-MAX_RECORDED);
    await BrowserEnv.storageSet({ recorded_steps: next });
    return next.length;
  }

  async getRecordedSteps() {
    const { recorded_steps = [] } = await BrowserEnv.storageGet(['recorded_steps']);
    return recorded_steps;
  }

  async clearRecordedSteps() {
    await BrowserEnv.storageRemove(['recorded_steps']);
  }
}
