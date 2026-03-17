// background.js — Aruack Screen Recorder Service Worker

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'openPopup') {
    chrome.action.openPopup?.().catch(() => {});
  }
  if (msg.action === 'saveRecording') {
    // Recording save handled in popup, just acknowledge
    sendResponse({ ok: true });
  }
  return true;
});
