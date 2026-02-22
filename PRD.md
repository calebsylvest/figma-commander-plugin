---
created: 2026-02-20
updated: 2026-02-20
type: prd
project: figma-voice-plugin
tags: [#side-project]
---

# PRD: Figma Commander (Voice + Command Plugin)

**Version:** 1.0
**Status:** Ready for development
**Platform:** Figma Plugin
**Author:** Caleb Sylvest
**Prepared by:** Claude Code

---

## Handoff Instructions (Read First)

### How to start a Claude Code session

1. Create an empty directory called `figma-commander/` wherever you keep projects
2. Open Claude Code in that directory
3. Paste this prompt:

```
Implement the Figma plugin described in PRD.md. Create exactly three files:
manifest.json, code.js, and ui.html. Use the code in the PRD as the implementation
— do not deviate unless something is technically incorrect. Do not add any build
tools, npm packages, TypeScript, or bundlers. After creating the files, summarize
any changes you made from the spec and why.
```

4. Attach or paste the contents of this PRD.md

### Build Constraints (enforce strictly)

This plugin is intentionally **vanilla JS with zero build step**. Claude Code will instinctively reach for npm, TypeScript, and a bundler — do not allow it.

- No `package.json`
- No `node_modules`
- No TypeScript (`.ts` files)
- No webpack, vite, rollup, or esbuild
- No external dependencies of any kind

The three files run directly in Figma Desktop with no compilation.

---

## 1. Overview

A Figma plugin panel that executes layout commands via typed text or voice. The user keeps the panel open while working, speaks or types commands, and the plugin applies them to the current Figma selection — without mousing to any control panel.

**Primary user:** Caleb Sylvest (potential public release on Figma Community)
**Goal:** Zero mouse-to-panel time for common layout property adjustments

---

## 2. Why Voice Works (Technical Context)

Figma plugins run in a sandboxed iframe. When you click the Figma canvas, the plugin iframe loses keyboard focus — which means keyboard shortcut interception is unreliable. However, the Web Speech API (`webkitSpeechRecognition`) operates at the browser audio layer. It captures microphone input regardless of which DOM element has focus. Once started, it keeps listening even while the user works in the Figma canvas.

This makes voice the best UX for truly hands-free control. Typed commands remain available as a reliable fallback (when the user clicks the plugin's text field).

---

## 3. Architecture

```
Figma Desktop App
└── Plugin (single iframe plugin — no external services needed)
    ├── manifest.json          ← Figma plugin manifest
    ├── code.js                ← Main thread: Figma API access, executes commands
    └── ui.html                ← UI thread: command input, voice, display, history
        ├── SpeechRecognition  ← Browser-level audio capture
        ├── command parser     ← Text → structured command object
        └── postMessage ──────▶ code.js (apply to selection)
```

**Data flow:**
1. User speaks or types a command in the plugin panel
2. UI thread parses the raw text → structured command `{ command: 'gap', value: 8 }`
3. UI thread sends command to main thread via `parent.postMessage()`
4. Main thread receives command, validates selection, applies via Figma Plugin API
5. Main thread sends result back to UI (`{ type: 'command-result', success: true, message: 'Gap set to 8px' }`)
6. UI displays feedback, adds command to history

---

## 4. File Structure

```
figma-commander/
├── manifest.json
├── code.js
└── ui.html
```

This is intentionally minimal — a single-file-per-context Figma plugin requires no build tooling.

---

## 5. Plugin Manifest (manifest.json)

```json
{
  "name": "Figma Commander",
  "id": "figma-commander-plugin",
  "api": "1.0.0",
  "main": "code.js",
  "ui": "ui.html",
  "editorType": ["figma"],
  "documentAccess": "dynamic-page"
}
```

> **Note on plugin ID:** `"figma-commander-plugin"` is a dev placeholder. When you load the plugin in Figma Desktop for the first time (Plugins → Development → New Plugin → Link existing plugin), Figma will prompt you to register it and will replace this ID with a real one. You don't need to change it manually.

---

## 6. UI Thread (ui.html)

The UI handles: command input, voice recognition, command parsing, history display, and messaging to the main thread.

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: -apple-system, sans-serif;
      font-size: 12px;
      color: #1a1a1a;
      background: #fff;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Header */
    .header {
      padding: 10px 12px 8px;
      border-bottom: 1px solid #eee;
    }
    .header h2 {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #666;
    }
    #selectionInfo {
      font-size: 11px;
      color: #999;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Command input area */
    .input-area {
      padding: 10px 12px;
      border-bottom: 1px solid #eee;
    }
    .input-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    #commandInput {
      flex: 1;
      padding: 7px 10px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 13px;
      font-family: monospace;
      outline: none;
      transition: border-color 0.15s;
    }
    #commandInput:focus { border-color: #18a0fb; }
    #commandInput.error { border-color: #e53e3e; }
    #commandInput::placeholder { color: #bbb; font-family: -apple-system, sans-serif; }

    /* Mic button */
    #micBtn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1.5px solid #ddd;
      background: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.15s;
      font-size: 14px;
    }
    #micBtn:hover { border-color: #999; }
    #micBtn.listening {
      background: #e53e3e;
      border-color: #e53e3e;
      animation: pulse 1.5s ease-in-out infinite;
    }
    #micBtn.listening .mic-icon { filter: brightness(10); }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(229, 62, 62, 0.4); }
      50% { box-shadow: 0 0 0 6px rgba(229, 62, 62, 0); }
    }

    /* Interim transcript */
    #interimText {
      margin-top: 6px;
      font-size: 11px;
      color: #999;
      font-style: italic;
      min-height: 16px;
    }

    /* Feedback */
    #feedback {
      padding: 6px 12px;
      font-size: 11px;
      min-height: 28px;
      display: flex;
      align-items: center;
    }
    #feedback.success { color: #276749; background: #f0fff4; }
    #feedback.error { color: #c53030; background: #fff5f5; }
    #feedback.info { color: #2b6cb0; background: #ebf8ff; }

    /* Voice mode toggle */
    .mode-row {
      padding: 6px 12px;
      display: flex;
      gap: 6px;
      border-bottom: 1px solid #eee;
    }
    .mode-btn {
      flex: 1;
      padding: 5px;
      font-size: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      background: #fff;
      cursor: pointer;
      text-align: center;
      color: #666;
    }
    .mode-btn.active {
      background: #1a1a1a;
      border-color: #1a1a1a;
      color: #fff;
    }

    /* History */
    .history-label {
      padding: 8px 12px 4px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #bbb;
    }
    #history {
      flex: 1;
      overflow-y: auto;
      padding: 0 12px 12px;
    }
    .history-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 8px;
      margin-bottom: 2px;
      border-radius: 4px;
      cursor: pointer;
      font-family: monospace;
      font-size: 11px;
    }
    .history-item:hover { background: #f5f5f5; }
    .history-item .cmd { color: #1a1a1a; }
    .history-item .status { font-size: 10px; }
    .history-item .status.ok { color: #276749; }
    .history-item .status.fail { color: #c53030; }

    /* Help */
    .help-section {
      padding: 0 12px 12px;
      display: none;
    }
    .help-section.visible { display: block; }
    .help-toggle {
      padding: 4px 12px;
      font-size: 10px;
      color: #999;
      cursor: pointer;
      text-decoration: underline;
    }
    .help-table {
      width: 100%;
      font-size: 10px;
      border-collapse: collapse;
    }
    .help-table td { padding: 2px 4px; vertical-align: top; }
    .help-table td:first-child { font-family: monospace; color: #18a0fb; white-space: nowrap; }
  </style>
</head>
<body>

  <div class="header">
    <h2>Commander</h2>
    <div id="selectionInfo">No selection</div>
  </div>

  <div class="input-area">
    <div class="input-row">
      <input
        type="text"
        id="commandInput"
        placeholder="gap 8 / padding 16 / opacity 50…"
        autocomplete="off"
        spellcheck="false"
      />
      <button id="micBtn" title="Toggle voice (click) or push-to-talk (hold)">
        <span class="mic-icon">🎤</span>
      </button>
    </div>
    <div id="interimText"></div>
  </div>

  <div id="feedback"></div>

  <div class="mode-row">
    <button class="mode-btn active" data-mode="toggle">Toggle</button>
    <button class="mode-btn" data-mode="push">Push-to-Talk</button>
  </div>

  <div class="history-label">Recent Commands</div>
  <div id="history"></div>

  <div class="help-toggle" onclick="toggleHelp()">? show commands</div>
  <div class="help-section" id="helpSection">
    <table class="help-table">
      <tr><td>gap [n]</td><td>Auto layout gap</td></tr>
      <tr><td>padding [n]</td><td>All sides padding</td></tr>
      <tr><td>padding [t r b l]</td><td>Individual padding</td></tr>
      <tr><td>padding-top [n]</td><td>Top padding</td></tr>
      <tr><td>width [n|fill|hug]</td><td>Set width</td></tr>
      <tr><td>height [n|fill|hug]</td><td>Set height</td></tr>
      <tr><td>size [n]</td><td>Font size</td></tr>
      <tr><td>weight [bold|regular…]</td><td>Font weight</td></tr>
      <tr><td>opacity [0-100]</td><td>Opacity percent</td></tr>
      <tr><td>radius [n]</td><td>Corner radius</td></tr>
      <tr><td>auto-layout</td><td>Apply auto layout</td></tr>
      <tr><td>direction [row|column]</td><td>Layout direction</td></tr>
    </table>
  </div>

  <script>
    // ─── State ───────────────────────────────────────────────────────────────

    let voiceMode = 'toggle'; // 'toggle' | 'push'
    let isListening = false;
    let recognition = null;
    let commandHistory = []; // most recent first
    const MAX_HISTORY = 20;

    // ─── DOM refs ─────────────────────────────────────────────────────────────

    const commandInput = document.getElementById('commandInput');
    const micBtn = document.getElementById('micBtn');
    const feedback = document.getElementById('feedback');
    const interimText = document.getElementById('interimText');
    const historyEl = document.getElementById('history');
    const selectionInfo = document.getElementById('selectionInfo');

    // ─── Command Input ────────────────────────────────────────────────────────

    commandInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const raw = commandInput.value.trim();
        if (raw) {
          executeCommand(raw);
          commandInput.value = '';
        }
      }
    });

    // ─── Voice Recognition ────────────────────────────────────────────────────

    function initSpeechRecognition() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        micBtn.title = 'Voice not supported in this browser';
        micBtn.style.opacity = '0.4';
        micBtn.disabled = true;
        return null;
      }

      const r = new SR();
      r.continuous = true;
      r.interimResults = true;
      r.lang = 'en-US';
      r.maxAlternatives = 1;

      r.onresult = (event) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }

        interimText.textContent = interim || '';

        if (final.trim()) {
          interimText.textContent = '';
          const normalized = normalizeVoiceInput(final.trim());
          executeCommand(normalized);

          // In push-to-talk mode, stop after each utterance
          if (voiceMode === 'push') {
            stopListening();
          }
        }
      };

      r.onerror = (event) => {
        if (event.error !== 'aborted') {
          setFeedback(`Voice error: ${event.error}`, 'error');
        }
        stopListening();
      };

      r.onend = () => {
        // In toggle mode, restart if we're supposed to still be listening
        // (recognition stops automatically after silence)
        if (isListening && voiceMode === 'toggle') {
          try { r.start(); } catch(e) {}
        } else {
          stopListening();
        }
      };

      return r;
    }

    function startListening() {
      if (!recognition) recognition = initSpeechRecognition();
      if (!recognition) return;

      try {
        recognition.start();
        isListening = true;
        micBtn.classList.add('listening');
        setFeedback('Listening…', 'info');
      } catch (e) {
        // Already started — ignore
      }
    }

    function stopListening() {
      isListening = false;
      micBtn.classList.remove('listening');
      if (recognition) {
        try { recognition.stop(); } catch(e) {}
      }
      interimText.textContent = '';
      if (feedback.className === 'info') {
        clearFeedback();
      }
    }

    // Mic button behavior: click = toggle, mousedown/up = push-to-talk
    micBtn.addEventListener('click', (e) => {
      if (voiceMode === 'toggle') {
        isListening ? stopListening() : startListening();
      }
    });

    micBtn.addEventListener('mousedown', (e) => {
      if (voiceMode === 'push') {
        startListening();
      }
    });

    micBtn.addEventListener('mouseup', (e) => {
      if (voiceMode === 'push') {
        // Small delay to capture final result before stopping
        setTimeout(stopListening, 500);
      }
    });

    // ─── Voice Mode Toggle ───────────────────────────────────────────────────

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        stopListening();
        voiceMode = btn.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        micBtn.title = voiceMode === 'toggle'
          ? 'Click to start/stop listening'
          : 'Hold to speak, release when done';
      });
    });

    // ─── Voice Normalization ─────────────────────────────────────────────────

    const NUMBER_WORDS = {
      'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
      'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
      'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
      'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20,
      'twenty-four': 24, 'twenty-five': 25, 'thirty': 30, 'thirty-two': 32,
      'forty': 40, 'forty-eight': 48, 'fifty': 50, 'sixty': 60,
      'sixty-four': 64, 'seventy': 70, 'seventy-two': 72, 'eighty': 80,
      'ninety': 90, 'hundred': 100, 'one hundred': 100
    };

    const COMMAND_SYNONYMS = {
      'set gap to': 'gap', 'make gap': 'gap', 'gap to': 'gap',
      'set padding to': 'padding', 'set opacity to': 'opacity', 'make opacity': 'opacity',
      'set radius to': 'radius', 'corner radius': 'radius',
      'set width to': 'width', 'set height to': 'height',
      'font size': 'size', 'set font size to': 'size', 'font size to': 'size',
      'font weight': 'weight', 'set weight to': 'weight',
      'auto layout': 'auto-layout',
    };

    function normalizeVoiceInput(raw) {
      let text = raw.toLowerCase().trim();

      // Remove filler words
      text = text.replace(/\b(please|um|uh|like|the|a|an|pixels?|px|percent|%)\b/g, ' ');

      // Replace synonym phrases
      for (const [phrase, cmd] of Object.entries(COMMAND_SYNONYMS)) {
        text = text.replace(new RegExp(`\\b${phrase}\\b`, 'gi'), cmd);
      }

      // Replace number words with digits
      for (const [word, num] of Object.entries(NUMBER_WORDS)) {
        text = text.replace(new RegExp(`\\b${word}\\b`, 'gi'), num);
      }

      // Collapse whitespace
      return text.replace(/\s+/g, ' ').trim();
    }

    // ─── Command Parsing ─────────────────────────────────────────────────────

    function parseCommand(raw) {
      const text = raw.toLowerCase().trim();
      const parts = text.split(/\s+/);
      const cmd = parts[0];
      const args = parts.slice(1);

      // Parse numeric value (integer or float)
      const numVal = (s) => {
        const n = parseFloat(s);
        return isNaN(n) ? null : n;
      };

      switch (cmd) {
        case 'gap':
          return { command: 'gap', value: numVal(args[0]) };

        case 'padding':
          if (args.length === 1) {
            return { command: 'padding', top: numVal(args[0]), right: numVal(args[0]), bottom: numVal(args[0]), left: numVal(args[0]) };
          } else if (args.length === 4) {
            return { command: 'padding', top: numVal(args[0]), right: numVal(args[1]), bottom: numVal(args[2]), left: numVal(args[3]) };
          } else if (args.length === 2) {
            // top/bottom, left/right
            return { command: 'padding', top: numVal(args[0]), right: numVal(args[1]), bottom: numVal(args[0]), left: numVal(args[1]) };
          }
          return null;

        case 'padding-top':    return { command: 'padding-side', side: 'top', value: numVal(args[0]) };
        case 'padding-right':  return { command: 'padding-side', side: 'right', value: numVal(args[0]) };
        case 'padding-bottom': return { command: 'padding-side', side: 'bottom', value: numVal(args[0]) };
        case 'padding-left':   return { command: 'padding-side', side: 'left', value: numVal(args[0]) };

        case 'direction':
          if (['row', 'horizontal'].includes(args[0])) return { command: 'direction', value: 'HORIZONTAL' };
          if (['column', 'vertical'].includes(args[0])) return { command: 'direction', value: 'VERTICAL' };
          return null;

        case 'auto-layout':
          return { command: 'auto-layout' };

        case 'width': case 'w': {
          const v = args[0];
          if (v === 'fill') return { command: 'width', sizing: 'FILL' };
          if (v === 'hug')  return { command: 'width', sizing: 'HUG' };
          return { command: 'width', value: numVal(v) };
        }

        case 'height': case 'h': {
          const v = args[0];
          if (v === 'fill') return { command: 'height', sizing: 'FILL' };
          if (v === 'hug')  return { command: 'height', sizing: 'HUG' };
          return { command: 'height', value: numVal(v) };
        }

        case 'size': case 'font-size':
          return { command: 'font-size', value: numVal(args[0]) };

        case 'weight': case 'font-weight': {
          const weightMap = {
            'thin': 'Thin', 'extralight': 'ExtraLight', 'light': 'Light',
            'regular': 'Regular', 'medium': 'Medium', 'semibold': 'SemiBold',
            'bold': 'Bold', 'extrabold': 'ExtraBold', 'black': 'Black'
          };
          const w = weightMap[args[0]] || null;
          return { command: 'font-weight', value: w };
        }

        case 'line-height':
          return { command: 'line-height', value: numVal(args[0]) };

        case 'letter-spacing':
          return { command: 'letter-spacing', value: numVal(args[0]) };

        case 'opacity':
          return { command: 'opacity', value: numVal(args[0]) };

        case 'radius': case 'corner-radius':
          return { command: 'radius', value: numVal(args[0]) };

        default:
          return null;
      }
    }

    // ─── Execute Command ─────────────────────────────────────────────────────

    function executeCommand(raw) {
      const parsed = parseCommand(raw);

      if (!parsed) {
        addToHistory(raw, false);
        setFeedback(`Unrecognized: "${raw}"`, 'error');
        commandInput.classList.add('error');
        setTimeout(() => commandInput.classList.remove('error'), 1000);
        return;
      }

      // Send to main thread
      parent.postMessage({ pluginMessage: { type: 'execute', parsed, raw } }, '*');
    }

    // ─── History ─────────────────────────────────────────────────────────────

    function addToHistory(raw, success) {
      commandHistory.unshift({ raw, success });
      if (commandHistory.length > MAX_HISTORY) commandHistory.pop();
      renderHistory();
    }

    function renderHistory() {
      historyEl.innerHTML = commandHistory.map((item, i) => `
        <div class="history-item" onclick="rerun(${i})">
          <span class="cmd">${escapeHtml(item.raw)}</span>
          <span class="status ${item.success ? 'ok' : 'fail'}">${item.success ? '✓' : '✗'}</span>
        </div>
      `).join('');
    }

    function rerun(index) {
      executeCommand(commandHistory[index].raw);
    }

    // ─── Feedback ────────────────────────────────────────────────────────────

    let feedbackTimer = null;

    function setFeedback(text, type) {
      feedback.textContent = text;
      feedback.className = type;
      clearTimeout(feedbackTimer);
      if (type !== 'info') {
        feedbackTimer = setTimeout(clearFeedback, 3000);
      }
    }

    function clearFeedback() {
      feedback.textContent = '';
      feedback.className = '';
    }

    // ─── Help Toggle ──────────────────────────────────────────────────────────

    function toggleHelp() {
      const h = document.getElementById('helpSection');
      h.classList.toggle('visible');
    }

    // ─── Message Handler (from main thread) ──────────────────────────────────

    window.onmessage = (event) => {
      const msg = event.data.pluginMessage;
      if (!msg) return;

      if (msg.type === 'command-result') {
        addToHistory(msg.raw, msg.success);
        setFeedback(msg.message, msg.success ? 'success' : 'error');
      } else if (msg.type === 'selection-changed') {
        updateSelectionInfo(msg.selection);
      }
    };

    function updateSelectionInfo(info) {
      selectionInfo.textContent = info || 'No selection';
    }

    // ─── Utilities ───────────────────────────────────────────────────────────

    function escapeHtml(s) {
      return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    // ─── Init ────────────────────────────────────────────────────────────────

    recognition = initSpeechRecognition();

  </script>
</body>
</html>
```

---

## 7. Main Thread (code.js)

The main thread receives parsed commands from the UI and applies them to the Figma selection via the Plugin API.

```javascript
// code.js

figma.showUI(__html__, {
  width: 260,
  height: 480,
  title: 'Commander',
  themeColors: true
});

// Notify UI of selection changes
figma.on('selectionchange', () => {
  const info = getSelectionInfo();
  figma.ui.postMessage({ type: 'selection-changed', selection: info });
});

// Initial selection state
figma.ui.postMessage({ type: 'selection-changed', selection: getSelectionInfo() });

// ─── Message handler ─────────────────────────────────────────────────────────

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'execute') {
    const result = await executeCommand(msg.parsed, msg.raw);
    figma.ui.postMessage({ type: 'command-result', ...result, raw: msg.raw });
  }
};

// ─── Selection info ───────────────────────────────────────────────────────────

function getSelectionInfo() {
  const sel = figma.currentPage.selection;
  if (sel.length === 0) return 'No selection';
  if (sel.length === 1) return `${sel[0].name} (${sel[0].type.toLowerCase()})`;
  return `${sel.length} nodes selected`;
}

// ─── Command executor ─────────────────────────────────────────────────────────

async function executeCommand(parsed, raw) {
  const selection = figma.currentPage.selection;

  if (selection.length === 0) {
    return { success: false, message: 'Nothing selected' };
  }

  try {
    switch (parsed.command) {
      case 'gap':
        return applyToAll(selection, node => setGap(node, parsed.value));

      case 'padding':
        return applyToAll(selection, node => setPadding(node, parsed.top, parsed.right, parsed.bottom, parsed.left));

      case 'padding-side':
        return applyToAll(selection, node => setPaddingSide(node, parsed.side, parsed.value));

      case 'direction':
        return applyToAll(selection, node => setDirection(node, parsed.value));

      case 'auto-layout':
        return applyToAll(selection, node => applyAutoLayout(node));

      case 'width':
        return applyToAll(selection, node => setSize(node, 'width', parsed.value, parsed.sizing));

      case 'height':
        return applyToAll(selection, node => setSize(node, 'height', parsed.value, parsed.sizing));

      case 'font-size':
        return await applyToAllAsync(selection, node => setFontSize(node, parsed.value));

      case 'font-weight':
        return await applyToAllAsync(selection, node => setFontWeight(node, parsed.value));

      case 'line-height':
        return await applyToAllAsync(selection, node => setLineHeight(node, parsed.value));

      case 'letter-spacing':
        return await applyToAllAsync(selection, node => setLetterSpacing(node, parsed.value));

      case 'opacity':
        return applyToAll(selection, node => setOpacity(node, parsed.value));

      case 'radius':
        return applyToAll(selection, node => setRadius(node, parsed.value));

      default:
        return { success: false, message: `Unknown command: ${parsed.command}` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ─── Apply helpers ────────────────────────────────────────────────────────────

function applyToAll(nodes, fn) {
  let applied = 0;
  let errors = [];

  for (const node of nodes) {
    const result = fn(node);
    if (result.success) applied++;
    else errors.push(result.message);
  }

  if (applied === 0 && errors.length > 0) {
    return { success: false, message: errors[0] };
  }

  const noun = nodes.length === 1 ? 'node' : 'nodes';
  return { success: true, message: `Applied to ${applied}/${nodes.length} ${noun}` };
}

async function applyToAllAsync(nodes, fn) {
  let applied = 0;
  let errors = [];

  for (const node of nodes) {
    const result = await fn(node);
    if (result.success) applied++;
    else errors.push(result.message);
  }

  if (applied === 0 && errors.length > 0) {
    return { success: false, message: errors[0] };
  }

  return { success: true, message: `Applied to ${applied}/${nodes.length} node${nodes.length !== 1 ? 's' : ''}` };
}

// ─── Individual command implementations ───────────────────────────────────────

function requiresAutoLayout(node) {
  return node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'INSTANCE';
}

function setGap(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support gap` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first (try: auto-layout)` };
  node.itemSpacing = value;
  return { success: true };
}

function setPadding(node, top, right, bottom, left) {
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support padding` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first` };
  if (top !== null) node.paddingTop = top;
  if (right !== null) node.paddingRight = right;
  if (bottom !== null) node.paddingBottom = bottom;
  if (left !== null) node.paddingLeft = left;
  return { success: true };
}

function setPaddingSide(node, side, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support padding` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first` };
  const propMap = { top: 'paddingTop', right: 'paddingRight', bottom: 'paddingBottom', left: 'paddingLeft' };
  node[propMap[side]] = value;
  return { success: true };
}

function setDirection(node, value) {
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support direction` };
  node.layoutMode = value; // 'HORIZONTAL' | 'VERTICAL'
  return { success: true };
}

function applyAutoLayout(node) {
  if (!requiresAutoLayout(node)) return { success: false, message: `Cannot apply auto layout to ${node.type}` };
  if (node.layoutMode !== 'NONE') return { success: true }; // already has it
  node.layoutMode = 'HORIZONTAL';
  return { success: true };
}

function setSize(node, dimension, value, sizing) {
  if ('layoutSizingHorizontal' in node && sizing) {
    // Use layout sizing for auto layout children
    if (dimension === 'width') {
      node.layoutSizingHorizontal = sizing; // 'FILL' | 'HUG' | 'FIXED'
    } else {
      node.layoutSizingVertical = sizing;
    }
    return { success: true };
  }

  if (value === null || value === undefined) return { success: false, message: 'Missing value' };

  if (dimension === 'width') {
    node.resize(value, node.height);
  } else {
    node.resize(node.width, value);
  }
  return { success: true };
}

async function setFontSize(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };

  // Find text nodes (direct or nested)
  const textNodes = findTextNodes(node);
  if (textNodes.length === 0) return { success: false, message: 'No text layers in selection' };

  for (const textNode of textNodes) {
    await figma.loadFontAsync(textNode.fontName);
    textNode.fontSize = value;
  }
  return { success: true };
}

async function setFontWeight(node, value) {
  if (!value) return { success: false, message: 'Unknown weight' };

  const textNodes = findTextNodes(node);
  if (textNodes.length === 0) return { success: false, message: 'No text layers in selection' };

  for (const textNode of textNodes) {
    const currentFont = textNode.fontName;
    if (typeof currentFont === 'symbol') continue; // mixed fonts — skip
    await figma.loadFontAsync({ family: currentFont.family, style: value });
    textNode.fontName = { family: currentFont.family, style: value };
  }
  return { success: true };
}

async function setLineHeight(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  const textNodes = findTextNodes(node);
  for (const t of textNodes) {
    await figma.loadFontAsync(t.fontName);
    t.lineHeight = { value, unit: value < 5 ? 'PERCENT' : 'PIXELS' };
  }
  return textNodes.length > 0 ? { success: true } : { success: false, message: 'No text layers' };
}

async function setLetterSpacing(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  const textNodes = findTextNodes(node);
  for (const t of textNodes) {
    await figma.loadFontAsync(t.fontName);
    t.letterSpacing = { value, unit: 'PIXELS' };
  }
  return textNodes.length > 0 ? { success: true } : { success: false, message: 'No text layers' };
}

function setOpacity(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  node.opacity = Math.max(0, Math.min(100, value)) / 100;
  return { success: true };
}

function setRadius(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  if (!('cornerRadius' in node)) return { success: false, message: `${node.type} doesn't support corner radius` };
  node.cornerRadius = value;
  return { success: true };
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function findTextNodes(node) {
  if (node.type === 'TEXT') return [node];
  if ('children' in node) {
    return node.children.flatMap(findTextNodes);
  }
  return [];
}
```

---

## 8. Command Reference (Complete)

| Command | Syntax | Example | Applies to |
|---|---|---|---|
| Gap | `gap [n]` | `gap 8` | Auto layout frames |
| Padding (all) | `padding [n]` | `padding 16` | Auto layout frames |
| Padding (shorthand) | `padding [t] [r] [b] [l]` | `padding 8 16 8 16` | Auto layout frames |
| Padding side | `padding-top/right/bottom/left [n]` | `padding-top 24` | Auto layout frames |
| Direction | `direction [row\|column]` | `direction row` | Frames |
| Apply auto layout | `auto-layout` | `auto-layout` | Frames |
| Width | `width [n\|fill\|hug]` | `width 320` | Any node |
| Height | `height [n\|fill\|hug]` | `height fill` | Any node |
| Font size | `size [n]` or `font-size [n]` | `size 16` | Text nodes |
| Font weight | `weight [style]` | `weight bold` | Text nodes |
| Line height | `line-height [n]` | `line-height 1.5` | Text nodes |
| Letter spacing | `letter-spacing [n]` | `letter-spacing 0.5` | Text nodes |
| Opacity | `opacity [0-100]` | `opacity 50` | Any node |
| Corner radius | `radius [n]` or `corner-radius [n]` | `radius 8` | Rectangles, frames |

### Voice command examples

These spoken phrases normalize to the correct commands:

| Spoken | Parsed as |
|---|---|
| "gap eight" | `gap 8` |
| "set gap to sixteen" | `gap 16` |
| "padding twenty four" | `padding 24` |
| "make opacity fifty" | `opacity 50` |
| "corner radius four" | `radius 4` |
| "font size twenty" | `size 20` |
| "weight bold" | `weight Bold` |
| "direction column" | `direction column` |
| "auto layout" | `auto-layout` |
| "width fill" | `width fill` |

---

## 9. Known Limitations

| Issue | Impact | Mitigation |
|---|---|---|
| Voice recognition only works in Chrome/Chromium | Firefox/Safari users can't use voice | Typed commands work everywhere; voice is progressive enhancement |
| Figma plugin iframe loses keyboard focus when canvas is active | Typed commands require clicking back into plugin text field | Voice sidesteps this — microphone keeps running regardless of focus |
| Mixed font names in text nodes (multiple styles in one text layer) | `setFontWeight` skips mixed-font nodes | Set font to single style first, then use weight command |
| `layoutSizingHorizontal`/`layoutSizingVertical` requires node to be inside auto layout | Fill/Hug sizing only works on children of auto layout frames | Clear error message instructs user |
| SpeechRecognition may time out after silence | Continuous mode restarts automatically on `onend` in toggle mode | Implemented in `r.onend` handler |

---

## 10. Install & Run Instructions

### Development Setup

```bash
# No build step needed — vanilla JS/HTML
# Create the three files: manifest.json, code.js, ui.html

# In Figma Desktop:
# Menu → Plugins → Development → New Plugin
# Link existing plugin → select manifest.json
# Run: Plugins → Development → Figma Commander
```

### Permissions Required

None beyond standard Figma plugin access. Voice requires browser microphone permission (user will be prompted by Chrome on first use).

---

## 11. Implementation Order (Suggested)

1. **Create plugin scaffold** — manifest.json, empty code.js, basic ui.html
2. **Build command input UI** — text field, Enter to execute, basic styling
3. **Implement command parser** — all commands in parseCommand()
4. **Build main thread executor** — implement each command function (start with gap, padding, opacity, radius — most common)
5. **Test sync commands end-to-end** — type → execute → verify in canvas
6. **Add command history** — array + render
7. **Add feedback display** — success/error messages
8. **Add selection info** — header shows what's selected
9. **Implement voice recognition** — add SpeechRecognition to UI
10. **Test voice toggle mode** — mic on/off → speak command → apply
11. **Add push-to-talk** — mousedown/up on mic button
12. **Add voice normalization** — word-to-number, synonym map
13. **Add remaining text commands** — font-size, weight, line-height, letter-spacing
14. **Polish** — error states, empty states, animations
15. **(Optional) Build step** — add TypeScript if desired for Figma API types

---

*PRD written: 2026-02-20*
*For use with Claude Code to implement*
