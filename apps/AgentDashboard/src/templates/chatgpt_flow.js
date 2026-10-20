// ChatGPT Browser Automation Template
// Built entirely from standard Playwright action nodes — no hardcoded logic.
// All selectors/values are fully editable in the Properties Panel.
// Uses a shared session "chatgpt_session" so Chrome stays open across all steps.

export const CHATGPT_TEMPLATE = {
  nodes: [
    {
      id: 'tpl_1',
      type: 'customNode',
      position: { x: 60, y: 210 },
      data: {
        label: 'Webhook Trigger',
        type: 'trigger',
        icon: 'Webhook',
        color: '#111827',
        desc: 'POST /webhook/trigger  →  { "prompt": "Your question here" }',
        outputVar: 'trigger_input'
      }
    },

    // Step 1: Open ChatGPT
    {
      id: 'tpl_2',
      type: 'customNode',
      position: { x: 340, y: 60 },
      data: {
        label: 'Open ChatGPT',
        type: 'browser_navigate',
        icon: 'Globe',
        color: '#111827',
        desc: 'Navigates to ChatGPT in your real Chrome window',
        url: 'https://chat.openai.com/',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'nav_done'
      }
    },

    // Step 2: Wait for editor
    {
      id: 'tpl_3',
      type: 'customNode',
      position: { x: 640, y: 60 },
      data: {
        label: 'Wait: Input Ready',
        type: 'browser_wait',
        icon: 'Timer',
        color: '#111827',
        desc: 'Waits for the ChatGPT textarea to appear',
        url: '',
        selector: '#prompt-textarea, p[data-placeholder="Ask ChatGPT"], [contenteditable="true"], textarea, div[role="textbox"]',
        timeout: '30000',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'editor_ready'
      }
    },

    // Step 3: Type prompt from webhook
    {
      id: 'tpl_4',
      type: 'customNode',
      position: { x: 940, y: 60 },
      data: {
        label: 'Type Prompt',
        type: 'browser_fill',
        icon: 'Type',
        color: '#111827',
        desc: 'Types the webhook payload into the ChatGPT input',
        url: '',
        selector: '#prompt-textarea, p[data-placeholder="Ask ChatGPT"], [contenteditable="true"], textarea, div[role="textbox"]',
        value: '[trigger_input]',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'prompt_typed'
      }
    },

    // Step 4: Click send
    {
      id: 'tpl_5',
      type: 'customNode',
      position: { x: 1240, y: 60 },
      data: {
        label: 'Press Enter',
        type: 'browser_press',
        icon: 'MousePointer',
        color: '#111827',
        desc: 'Presses the Enter key to submit',
        url: '',
        key: 'Enter',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'sent'
      }
    },

    // Step 5: Wait for response to appear
    {
      id: 'tpl_6',
      type: 'customNode',
      position: { x: 940, y: 360 },
      data: {
        label: 'Wait: Response Ready',
        type: 'browser_wait',
        icon: 'Timer',
        color: '#111827',
        desc: 'Waits up to 45s for the AI to finish generating',
        url: '',
        selector: '.markdown.prose',
        timeout: '45000',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'response_ready'
      }
    },

    // Step 6: Extract the text
    {
      id: 'tpl_7',
      type: 'customNode',
      position: { x: 640, y: 360 },
      data: {
        label: 'Extract Response',
        type: 'browser_extract_text',
        icon: 'AlignLeft',
        color: '#111827',
        desc: 'Extracts all text from the ChatGPT response block',
        url: '',
        selector: '.markdown.prose',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'chatgpt_response'
      }
    },

    // Step 7: Screenshot (optional evidence)
    {
      id: 'tpl_8',
      type: 'customNode',
      position: { x: 1240, y: 360 },
      data: {
        label: 'Screenshot (Optional)',
        type: 'browser_screenshot',
        icon: 'Camera',
        color: '#111827',
        desc: 'Captures a screenshot of the current page',
        url: '',
        savePath: 'chatgpt_result.png',
        sessionId: 'chatgpt_session',
        channel: 'chrome',
        outputVar: 'screenshot'
      }
    },

    // Step 8: Display output
    {
      id: 'tpl_9',
      type: 'customNode',
      position: { x: 340, y: 360 },
      data: {
        label: 'Display Result',
        type: 'display',
        icon: 'MonitorPlay',
        color: '#111827',
        desc: 'Shows the extracted ChatGPT response',
        displayVar: '[chatgpt_response]',
        title: 'ChatGPT Response',
        formatType: 'text',
        outputVar: 'final_output'
      }
    }
  ],
  edges: [
    { id: 'e1-2',  source: 'tpl_1', target: 'tpl_2', type: 'smoothstep' },
    { id: 'e2-3',  source: 'tpl_2', target: 'tpl_3', type: 'smoothstep' },
    { id: 'e3-4',  source: 'tpl_3', target: 'tpl_4', type: 'smoothstep' },
    { id: 'e4-5',  source: 'tpl_4', target: 'tpl_5', type: 'smoothstep' },
    { id: 'e5-6',  source: 'tpl_5', target: 'tpl_6', type: 'smoothstep' },
    { id: 'e6-7',  source: 'tpl_6', target: 'tpl_7', type: 'smoothstep' },
    { id: 'e5-8',  source: 'tpl_5', target: 'tpl_8', type: 'smoothstep' },
    { id: 'e7-9',  source: 'tpl_7', target: 'tpl_9', type: 'smoothstep' },
  ]
};
