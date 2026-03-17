// hud.js — Floating HUD injected into all pages
// Shows a minimal floating bar when recording is active

(function () {
  'use strict';

  if (document.getElementById('aruack-hud')) return; // prevent duplicate

  const LOGO = 'https://i.ibb.co/4nTMRsbn/aruack.png';
  const EXT_ID = chrome.runtime.id;

  // ── Build HUD DOM ──────────────────────────────────
  const hud = document.createElement('div');
  hud.id = 'aruack-hud';
  hud.innerHTML = `
    <div id="aruack-hud-logo">
      <img src="${LOGO}" alt="Aruack" id="aruack-hud-logo-img"
           onerror="this.style.display='none'" />
      <span id="aruack-hud-logo-text">ARUACK</span>
    </div>
    <div id="aruack-hud-timer-wrap">
      <span id="aruack-hud-rec-dot"></span>
      <span id="aruack-hud-timer">00:00:00</span>
      <span id="aruack-hud-status">REC</span>
    </div>
    <button id="aruack-hud-stop" title="Stop Recording">
      <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
        <rect x="2" y="2" width="12" height="12" rx="2"/>
      </svg>
      STOP
    </button>
    <button id="aruack-hud-expand" title="Open Recorder">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/>
        <line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>
      </svg>
    </button>
  `;
  document.body.appendChild(hud);

  // ── State ──────────────────────────────────────────
  let timerInterval = null;
  let startTime = 0;
  let pausedMs = 0;
  let pauseStart = 0;
  let isPaused = false;

  const timerEl  = document.getElementById('aruack-hud-timer');
  const statusEl = document.getElementById('aruack-hud-status');
  const stopBtn  = document.getElementById('aruack-hud-stop');
  const expandBtn = document.getElementById('aruack-hud-expand');

  function fmt(s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sc = Math.floor(s % 60);
    return [h, m, sc].map(v => String(v).padStart(2, '0')).join(':');
  }

  function tick() {
    if (isPaused) return;
    const elapsed = Math.floor((Date.now() - startTime - pausedMs) / 1000);
    timerEl.textContent = fmt(elapsed);
  }

  function showHUD() {
    hud.classList.add('visible');
  }

  function hideHUD() {
    hud.classList.remove('visible');
    clearInterval(timerInterval);
  }

  function startHUDTimer(st, pm) {
    startTime = st;
    pausedMs = pm || 0;
    isPaused = false;
    clearInterval(timerInterval);
    timerInterval = setInterval(tick, 500);
    tick();
    showHUD();
    hud.classList.remove('paused');
    statusEl.textContent = 'REC';
  }

  function pauseHUD() {
    isPaused = true;
    pauseStart = Date.now();
    hud.classList.add('paused');
    statusEl.textContent = 'PAUSED';
  }

  function resumeHUD(newPausedMs) {
    isPaused = false;
    pausedMs = newPausedMs || pausedMs;
    hud.classList.remove('paused');
    statusEl.textContent = 'REC';
  }

  // ── Messaging from popup ───────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.target !== 'hud') return;
    if (msg.action === 'startHUD') {
      startHUDTimer(msg.startTime, msg.pausedMs);
    } else if (msg.action === 'stopHUD') {
      hideHUD();
      timerEl.textContent = '00:00:00';
    } else if (msg.action === 'pauseHUD') {
      pauseHUD();
    } else if (msg.action === 'resumeHUD') {
      resumeHUD(msg.pausedMs);
    } else if (msg.action === 'syncTimer') {
      startTime = msg.startTime;
      pausedMs = msg.pausedMs;
      isPaused = msg.isPaused;
      if (msg.isRecording) showHUD();
      else hideHUD();
    }
  });

  // ── Stop from HUD ──────────────────────────────────
  stopBtn.addEventListener('click', () => {
    // Signal stop via session storage — popup listens for this flag
    chrome.storage.session.set({ hudStopRequested: true });
    // Also try direct message in case popup is open
    chrome.runtime.sendMessage({ action: 'hudStopRequest' }).catch(() => {});
    // Hide HUD immediately for instant feedback
    hideHUD();
    timerEl.textContent = '00:00:00';
  });

  expandBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'openPopup' });
  });

  // ── On load: sync state ─────────────────────────────
  chrome.storage.session.get(['recState'], result => {
    const s = result.recState;
    if (s && s.isRecording) {
      startHUDTimer(s.startTime, s.pausedMs);
      if (s.isPaused) pauseHUD();
    }
  });

  // ── Listen for storage changes ─────────────────────
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'session') return;
    if (changes.recState) {
      const s = changes.recState.newValue;
      if (!s || !s.isRecording) {
        hideHUD();
        timerEl.textContent = '00:00:00';
      } else {
        startHUDTimer(s.startTime, s.pausedMs);
        if (s.isPaused) pauseHUD();
      }
    }
  });

})();
