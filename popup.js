/* ═══════════════════════════════════════════
   ARUACK SCREEN RECORDER v2 — POPUP LOGIC
   Auto-minimize to floating HUD on recording
═══════════════════════════════════════════ */
'use strict';

// ── DOM ──────────────────────────────────────
const $ = id => document.getElementById(id);

const btnStart       = $('btnStart');
const btnStop        = $('btnStop');
const btnPause       = $('btnPause');
const recordingBtns  = $('recordingBtns');
const timerDigits    = $('timerDigits');
const timerState     = $('timerState');
const recTag         = $('recTag');
const statusDot      = $('statusDot');
const statusTxt      = $('statusTxt');
const ringFill       = $('ringFill');
const pauseIcon      = $('pauseIcon');
const pauseTxt       = $('pauseTxt');
const minimizeHint   = $('minimizeHint');
const settings       = document.querySelector('.settings');
const toast          = $('toast');

// ── STATE ─────────────────────────────────────
let S = {
  isRecording: false,
  isPaused: false,
  mediaRecorder: null,
  stream: null,
  chunks: [],
  startTime: 0,
  pausedMs: 0,
  pauseStart: 0,
  timerTick: null,
  quality: '1080p',
  screenSize: 'full',
  fps: '30'
};

const RING_CIRC = 351.9;
const RING_MAX  = 3600; // 1 hr

const QUALITY_MAP = {
  '720p':  { w: 1280, h: 720 },
  '1080p': { w: 1920, h: 1080 },
  '1440p': { w: 2560, h: 1440 },
  '4K':    { w: 3840, h: 2160 }
};

// ── TIMER ─────────────────────────────────────
function fmt(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = Math.floor(s % 60);
  return [h, m, sc].map(v => String(v).padStart(2,'0')).join(':');
}

function elapsed() {
  if (!S.startTime) return 0;
  return Math.floor((Date.now() - S.startTime - S.pausedMs) / 1000);
}

function tickTimer() {
  if (S.isPaused) return;
  const e = elapsed();
  timerDigits.textContent = fmt(e);
  const prog = Math.min(e / RING_MAX, 1);
  ringFill.style.strokeDashoffset = RING_CIRC - prog * RING_CIRC;
}

function startTick() {
  clearInterval(S.timerTick);
  S.timerTick = setInterval(tickTimer, 500);
  tickTimer();
}

function stopTick() {
  clearInterval(S.timerTick);
  S.timerTick = null;
}

// ── SESSION STORAGE ───────────────────────────
function saveSession() {
  chrome.storage.session.set({
    recState: {
      isRecording: S.isRecording,
      isPaused: S.isPaused,
      startTime: S.startTime,
      pausedMs: S.pausedMs
    }
  });
}

function clearSession() {
  chrome.storage.session.remove('recState');
}

// ── BROADCAST TO HUD ──────────────────────────
async function broadcastToHUD(msg) {
  try {
    const tabs = await chrome.tabs.query({ active: true });
    for (const tab of tabs) {
      if (tab.id && tab.url && !tab.url.startsWith('chrome://')) {
        chrome.tabs.sendMessage(tab.id, { target: 'hud', ...msg }).catch(() => {});
      }
    }
    // Also broadcast to all tabs so HUD stays in sync
    const allTabs = await chrome.tabs.query({});
    for (const tab of allTabs) {
      if (tab.id && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
        chrome.tabs.sendMessage(tab.id, { target: 'hud', ...msg }).catch(() => {});
      }
    }
  } catch (e) { /* silent */ }
}

// ── AUTO-MINIMIZE ─────────────────────────────
// Chrome extensions can't programmatically close their own popup,
// but we simulate "minimize" by collapsing the UI and showing the hint.
// The popup will close naturally when the user clicks away.
function enterMinimizedState() {
  settings.classList.add('locked');
  minimizeHint.style.display = 'flex';
}

function exitMinimizedState() {
  settings.classList.remove('locked');
  minimizeHint.style.display = 'none';
}

// ── UI: RECORDING STATE ───────────────────────
function setUIRecording() {
  btnStart.classList.add('hidden');
  recordingBtns.classList.remove('hidden');
  recTag.classList.add('on');
  timerDigits.classList.add('live');
  timerState.textContent = 'RECORDING';
  statusDot.className = 'status-dot rec';
  statusTxt.textContent = 'REC';
  enterMinimizedState();
}

function setUIIdle() {
  btnStart.classList.remove('hidden');
  recordingBtns.classList.add('hidden');
  recTag.classList.remove('on');
  timerDigits.classList.remove('live');
  timerDigits.textContent = '00:00:00';
  timerState.textContent = 'READY';
  statusDot.className = 'status-dot idle';
  statusTxt.textContent = 'IDLE';
  ringFill.style.strokeDashoffset = RING_CIRC;
  exitMinimizedState();
}

function setUIPaused() {
  timerDigits.classList.remove('live');
  timerState.textContent = 'PAUSED';
  statusDot.className = 'status-dot pause';
  statusTxt.textContent = 'PAUSED';
  pauseTxt.textContent = 'RESUME';
  pauseIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3"/>`;
}

function setUIResumed() {
  timerDigits.classList.add('live');
  timerState.textContent = 'RECORDING';
  statusDot.className = 'status-dot rec';
  statusTxt.textContent = 'REC';
  pauseTxt.textContent = 'PAUSE';
  pauseIcon.innerHTML = `<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`;
}

// ── TOAST ─────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'inf') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ── CODEC ─────────────────────────────────────
function getBestCodec() {
  const types = ['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'];
  return types.find(t => MediaRecorder.isTypeSupported(t)) || '';
}

// ── START ─────────────────────────────────────
async function startRecording() {
  try {
    const q = QUALITY_MAP[S.quality];
    const videoConstr = {
      frameRate: +S.fps,
      ...(q ? { width: { ideal: q.w }, height: { ideal: q.h } } : {})
    };

    timerState.textContent = 'SELECTING...';

    S.stream = await navigator.mediaDevices.getDisplayMedia({
      video: videoConstr,
      audio: { echoCancellation: true, noiseSuppression: true }
    });

    S.chunks      = [];
    S.startTime   = Date.now();
    S.pausedMs    = 0;
    S.isRecording = true;
    S.isPaused    = false;
    S._savedMime  = '';   // will be set once recorder starts

    const mime = getBestCodec();
    S._savedMime = mime || 'video/webm';

    const recOptions = mime ? { mimeType: mime } : {};
    S.mediaRecorder = new MediaRecorder(S.stream, recOptions);

    S.mediaRecorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) S.chunks.push(e.data);
    };

    // onstop fires AFTER all data is flushed — safe to save here
    S.mediaRecorder.onstop = () => {
      _doSaveRecording(S._finalDuration, S._savedMime, [...S.chunks]);
      S.chunks = [];
    };

    S.stream.getTracks().forEach(t => {
      t.onended = () => { if (S.isRecording) stopRecording(); };
    });

    S.mediaRecorder.start(200); // 200 ms timeslice — more frequent chunks
    setUIRecording();
    startTick();
    saveSession();

    await broadcastToHUD({ action: 'startHUD', startTime: S.startTime, pausedMs: 0 });
    showToast('🔴 Recording started — panel minimized', 'ok');

  } catch (err) {
    const msg = err.name === 'NotAllowedError'
      ? 'Permission denied — allow screen access'
      : 'Could not start: ' + err.message;
    showToast(msg, 'err');
    timerState.textContent = 'READY';
    setUIIdle();
  }
}

// ── STOP ──────────────────────────────────────
function stopRecording() {
  if (!S.isRecording) return;

  // Capture duration BEFORE stopping anything
  S._finalDuration = elapsed();

  S.isRecording = false;
  S.isPaused    = false;
  stopTick();

  // Request final data flush then stop — onstop will fire after all chunks arrive
  if (S.mediaRecorder && S.mediaRecorder.state !== 'inactive') {
    S.mediaRecorder.requestData(); // flush any buffered data immediately
    S.mediaRecorder.stop();        // triggers onstop after data is flushed
  }

  // Stop all tracks so the browser recording indicator disappears
  if (S.stream) {
    S.stream.getTracks().forEach(t => t.stop());
    S.stream = null;
  }

  setUIIdle();
  clearSession();
  broadcastToHUD({ action: 'stopHUD' });
  // Toast shown after save in _doSaveRecording
}

// ── PAUSE / RESUME ────────────────────────────
function togglePause() {
  if (!S.isRecording) return;
  if (!S.isPaused) {
    S.isPaused = true;
    S.pauseStart = Date.now();
    if (S.mediaRecorder && S.mediaRecorder.state === 'recording') {
      S.mediaRecorder.pause();
    }
    stopTick();
    setUIPaused();
    saveSession();
    broadcastToHUD({ action: 'pauseHUD' });
    showToast('⏸ Paused', 'inf');
  } else {
    S.isPaused = false;
    S.pausedMs += Date.now() - S.pauseStart;
    if (S.mediaRecorder && S.mediaRecorder.state === 'paused') {
      S.mediaRecorder.resume();
    }
    startTick();
    setUIResumed();
    saveSession();
    broadcastToHUD({ action: 'resumeHUD', pausedMs: S.pausedMs });
    showToast('▶ Resumed', 'inf');
  }
}

// ── SAVE RECORDING ────────────────────────────
function _doSaveRecording(duration, mime, chunks) {
  if (!chunks || chunks.length === 0) {
    showToast('No data recorded', 'err');
    return;
  }

  try {
    const safeMime = mime || 'video/webm';
    const ext  = safeMime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: safeMime });

    if (blob.size === 0) {
      showToast('Recording was empty', 'err');
      return;
    }

    const url  = URL.createObjectURL(blob);
    const now  = new Date();
    const ts   = now.toISOString().replace('T','_').replace(/:/g,'-').split('.')[0];
    const name = `aruack_${ts}.${ext}`;

    // Must append to document for Firefox/Chrome extension compatibility
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Revoke after short delay to let download begin
    setTimeout(() => URL.revokeObjectURL(url), 5000);

    const durStr = duration ? fmt(duration) : '??:??:??';
    const sizeStr = blob.size > 1024*1024
      ? (blob.size/(1024*1024)).toFixed(1) + ' MB'
      : (blob.size/1024).toFixed(0) + ' KB';

    showToast(`✓ Saved: ${name} (${sizeStr} · ${durStr})`, 'ok');
  } catch (err) {
    showToast('Save failed: ' + err.message, 'err');
    console.error('Save error:', err);
  }
}

// ── SETTINGS ──────────────────────────────────
document.querySelectorAll('.pill-group').forEach(g => {
  g.querySelectorAll('.pill').forEach(b => {
    b.addEventListener('click', () => {
      if (S.isRecording) return;
      g.querySelectorAll('.pill').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
      const v = b.dataset.v;
      if (g.id === 'qualityGroup') S.quality = v;
      else if (g.id === 'sizeGroup') S.screenSize = v;
      else if (g.id === 'fpsGroup') S.fps = v;
      chrome.storage.local.set({ settings: { quality: S.quality, screenSize: S.screenSize, fps: S.fps } });
    });
  });
});

function loadSettings() {
  chrome.storage.local.get(['settings'], r => {
    if (!r.settings) return;
    const { quality, screenSize, fps } = r.settings;
    [['qualityGroup', quality, 'quality'], ['sizeGroup', screenSize, 'screenSize'], ['fpsGroup', fps, 'fps']].forEach(([gid, val, key]) => {
      if (!val) return;
      S[key] = val;
      document.querySelectorAll(`#${gid} .pill`).forEach(b => b.classList.toggle('on', b.dataset.v === val));
    });
  });
}

// ── LISTEN FOR HUD STOP ───────────────────────
// Via direct message (popup is open)
chrome.runtime.onMessage.addListener(msg => {
  if (msg.action === 'hudStopRequest') stopRecording();
});

// Via session storage (popup was closed, HUD button written the flag)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.hudStopRequested?.newValue === true) {
    chrome.storage.session.remove('hudStopRequested');
    stopRecording();
  }
});

// ── BUTTON EVENTS ─────────────────────────────
btnStart.addEventListener('click', startRecording);
btnStop.addEventListener('click', stopRecording);
btnPause.addEventListener('click', togglePause);

// Keyboard
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.isRecording) stopRecording();
  if (e.key === ' ' && S.isRecording) { e.preventDefault(); togglePause(); }
});

// ── INIT ──────────────────────────────────────
async function init() {
  loadSettings();

  // Restore recording state if popup was reopened mid-recording
  chrome.storage.session.get(['recState'], r => {
    const rs = r.recState;
    if (rs?.isRecording) {
      // Recording is active in background — show the UI state
      S.isRecording = true;
      S.isPaused    = rs.isPaused || false;
      S.startTime   = rs.startTime || Date.now();
      S.pausedMs    = rs.pausedMs || 0;
      setUIRecording();
      if (S.isPaused) setUIPaused();
      startTick();
      showToast('Recording in progress', 'inf');
    }
  });
}

init();
