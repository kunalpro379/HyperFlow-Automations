// popup.js — Toggle-based element picker UI

const toggleBtn    = document.getElementById('toggle-btn');
const statusDot    = document.getElementById('status-dot');
const statusText   = document.getElementById('status-text');
const resultBox    = document.getElementById('result-box');
const resultSelector = document.getElementById('result-selector');
const resultName   = document.getElementById('result-name');

let isActive = false;
let activeTabId = null;

function setStatus(state, text) {
  statusDot.className = 'dot ' + state;
  statusText.textContent = text;
}

// Listen for confirmation from content script via background
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'ELEMENT_PICKED_CONFIRM') {
    // Deactivate after successful pick
    isActive = false;
    activeTabId = null;
    toggleBtn.textContent = 'Activate Picker';
    toggleBtn.className = 'btn-toggle idle';
    setStatus('done', 'Captured — Dashboard updated');
    resultSelector.textContent = msg.selector;
    resultName.textContent = msg.label ? 'Element: ' + msg.label : '';
    resultBox.classList.add('show');
  }
});

// Listen for cancel (ESC) from content script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'PICKER_CANCELLED') {
    isActive = false;
    activeTabId = null;
    toggleBtn.textContent = 'Activate Picker';
    toggleBtn.className = 'btn-toggle idle';
    setStatus('', 'Cancelled — ready to activate again');
  }
});

toggleBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    setStatus('', 'Cannot run on browser pages. Navigate to a website first.');
    return;
  }

  if (!isActive) {
    // ACTIVATE
    isActive = true;
    activeTabId = tab.id;
    resultBox.classList.remove('show');
    toggleBtn.textContent = 'Deactivate Picker';
    toggleBtn.className = 'btn-toggle active';
    setStatus('waiting', 'Hover and click any element on the page...');

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    });

    // Close popup so user can interact with page freely
    window.close();
  } else {
    // DEACTIVATE — send cancel signal to active tab
    isActive = false;
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { type: 'CANCEL_PICKER' });
    }
    activeTabId = null;
    toggleBtn.textContent = 'Activate Picker';
    toggleBtn.className = 'btn-toggle idle';
    setStatus('', 'Deactivated — ready to activate again');
  }
});
