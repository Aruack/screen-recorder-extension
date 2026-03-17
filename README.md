<div align="center">

<img src="https://i.ibb.co/4nTMRsbn/aruack.png" width="100" height="100" alt="Aruack Logo" style="border-radius: 20px;" />

# 🎬 Aruack Screen Recorder

**A professional Chrome Extension for screen recording — with auto-minimize, floating HUD timer, quality controls, and instant save.**

<br/>

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/aruack)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-00d4ff?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Made By ARUACK](https://img.shields.io/badge/Made%20By-ARUACK-00ff9d?style=for-the-badge)](https://github.com/aruack)
[![License](https://img.shields.io/badge/License-MIT-ff3d5a?style=for-the-badge)](LICENSE)

<br/>

> **Record your screen. Minimize automatically. Never miss a moment.**

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔴 **Screen Recording** | Capture full screen, window, or tab with one click |
| ⚡ **Auto-Minimize** | Panel collapses automatically when recording starts |
| 🎯 **Floating HUD** | Live timer bar stays visible on every tab while recording |
| ⏱ **Live Timer** | Real-time `HH:MM:SS` counter with animated ring progress |
| ⏹ **Stop Button** | Stop from the popup or directly from the floating HUD |
| ⏸ **Pause / Resume** | Pause mid-recording — timer freezes, footage is preserved |
| 🎥 **Quality Selector** | 720p · 1080p · 1440p · 4K |
| 📐 **Screen Size** | 16:9 · Full · 4:3 · Auto aspect ratio |
| 🎞 **Frame Rate** | 24fps · 30fps · 60fps |
| 💾 **Auto-Save** | Recordings download automatically as `.webm` or `.mp4` |
| ⌨️ **Keyboard Shortcuts** | `Space` to pause/resume · `Esc` to stop |

---

## 📸 Preview

<div align="center">

```
┌─────────────────────────────────────────┐
│  🔵 ARUACK    SCREEN RECORDER    ● REC  │   ← Popup Panel
│─────────────────────────────────────────│
│           ┌──────────────┐              │
│           │  ● REC       │              │
│           │  00:04:32    │              │   ← Live Timer Ring
│           │  RECORDING   │              │
│           └──────────────┘              │
│  QUALITY:  720p [1080p] 1440p  4K       │
│  SCREEN:   16:9 [FULL]  4:3   AUTO     │
│  FPS:      24fps [30fps] 60fps          │
│  ┌─────────────────┐ ┌────────────────┐ │
│  │  ■  STOP        │ │  ⏸  PAUSE     │ │   ← Controls
│  └─────────────────┘ └────────────────┘ │
│  ℹ Panel auto-minimized — HUD active   │
│─────────────────────────────────────────│
│  Made By ARUACK                  v2.0   │
└─────────────────────────────────────────┘

         ┌─────────────────────────────────────┐
         │ 🔵 ARUACK  ● 00:04:32  REC  ■ STOP │  ← Floating HUD
         └─────────────────────────────────────┘
                              (top-right of every tab)
```

</div>

---

## 🚀 Installation

### Option 1 — Load Unpacked (Developer Mode)

1. **Download** this repository as a ZIP and extract it
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer Mode** using the toggle in the top-right corner
4. Click **"Load unpacked"**
5. Select the extracted `screen-recorder-extension` folder
6. The **Aruack** icon appears in your Chrome toolbar — click to open!

### Option 2 — Clone via Git

```bash
git clone https://github.com/aruack/screen-recorder-extension.git
```
Then follow steps 2–6 above.

---

## 📁 Project Structure

```
screen-recorder-extension/
│
├── 📄 manifest.json        — Extension config (Manifest V3)
├── 📄 popup.html           — Main popup UI
├── 📄 popup.css            — Dark tactical theme styles
├── 📄 popup.js             — Recording logic, auto-minimize, save
├── 📄 hud.js               — Floating HUD content script
├── 📄 hud.css              — HUD pill bar styles
├── 📄 background.js        — Service worker
│
└── 📁 icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

---

## 🎮 How to Use

### Starting a Recording

1. Click the **Aruack** icon in your toolbar
2. Select your desired **Quality**, **Screen Size**, and **FPS**
3. Click **START RECORDING**
4. Choose your screen, window, or tab in the browser prompt
5. The panel **auto-minimizes** — a floating HUD appears in the top-right corner of your tab

### While Recording

- The **floating HUD** shows your live timer and a **STOP** button
- You can reopen the popup anytime — it will show the active recording state
- Press **PAUSE** to freeze the recording (timer stops, footage is kept)
- Press **RESUME** to continue

### Stopping & Saving

- Click **STOP** in the popup **or** the floating HUD
- The recording **automatically downloads** to your computer as a `.webm` file
- Filename format: `aruack_YYYY-MM-DD_HH-MM-SS.webm`

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Pause / Resume recording |
| `Esc` | Stop recording |

---

## 🔑 Permissions

| Permission | Why it's needed |
|---|---|
| `storage` | Save your quality/fps/size preferences between sessions |
| `tabs` | Broadcast the live timer to the floating HUD on all open tabs |
| `activeTab` | Access the current tab to inject the HUD |
| `scripting` | Inject the floating HUD content script |
| `downloads` | Auto-download your finished recordings |

> ℹ️ This extension does **not** collect or transmit any data. All recordings stay on your device.

---

## 🎨 Design

Built with a **dark tactical / cyber blue** aesthetic:

- **Font:** Rajdhani (headers) + JetBrains Mono (timer/code)
- **Primary accent:** `#00d4ff` — electric cyan
- **Secondary accent:** `#00ff9d` — mint green
- **Danger:** `#ff3d5a` — recording red
- **Background:** Deep navy `#060a12` with scanline overlay

---

## 🛠 Tech Stack

- **Manifest V3** — Latest Chrome extension standard
- **MediaRecorder API** — Native browser screen capture
- **`getDisplayMedia()`** — Screen/window/tab selection
- **WebM / VP9+Opus** — High-quality video codec with audio
- **`chrome.storage.session`** — Cross-tab HUD state sync
- **Content Scripts** — HUD injected into every page
- **CSS Animations** — Pure CSS timer ring, pulse effects, shimmer

---

## 🐛 Known Limitations

- Screen recording requires **HTTPS** pages or `localhost` (browser security requirement)
- The popup must remain open (or be reopened) to trigger the file save after clicking STOP from the HUD
- Audio capture includes **system audio + microphone** — close other apps to reduce echo
- 4K recording at 60fps may cause high CPU usage depending on hardware

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork this repository
2. Create a new branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a **Pull Request**

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

<img src="https://i.ibb.co/4nTMRsbn/aruack.png" width="48" height="48" alt="Aruack" style="border-radius: 10px;" />

**Made By [ARUACK](https://github.com/aruack)**

*If you find this useful, please consider giving it a ⭐ star on GitHub!*

</div>
