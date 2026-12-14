/* ---------- Tokens ---------- */
/* White is the default. Dark mode is switched on in Settings (data-theme="dark" on <html>). */
:root {
  color-scheme: light;

  --bg: #ffffff;
  --surface: #ffffff;
  --text: #18202b;
  --muted: #556274;
  --border: #d5dbe4;
  --hover: rgba(24, 32, 43, 0.06);

  --accent: #2a5db0;
  --accent-ink: #ffffff;
  --good: #2c7a58;
  --good-ink: #ffffff;
  --danger: #c23b30;
  --danger-ink: #ffffff;
  --warn: #a8680f;

  /* Sidebar */
  --side-bg: #f6f7f9;
  --side-text: #1f2937;
  --side-strong: #0f1722;
  --side-muted: #5b677a;
  --side-hover: rgba(24, 32, 43, 0.06);
  --side-active: #e3e9f2;
  --side-line: rgba(24, 32, 43, 0.12);
  --side-focus: #2a5db0;

  /* The index card itself stays paper-white in both themes */
  --paper: #fbfcfe;
  --paper-ink: #1a2230;
  --paper-muted: #667487;
  --paper-border: #d3d9e2;
  --rule-red: #d4453b;
  --rule-blue: #cfe0f1;
  --line: 2rem;

  --shadow: 0 1px 2px rgba(15, 25, 40, 0.14), 0 6px 16px rgba(15, 25, 40, 0.08);
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

:root[data-theme="dark"] {
  color-scheme: dark;

  --bg: #11161d;
  --surface: #1a212b;
  --text: #e6ebf2;
  --muted: #9aa7b8;
  --border: #2a3441;
  --hover: rgba(255, 255, 255, 0.07);

  --accent: #7fa8ee;
  --accent-ink: #0b1a33;
  --good: #6cc59a;
  --good-ink: #06251a;
  --danger: #ef8478;
  --danger-ink: #2d0b07;
  --warn: #e3b45c;

  --side-bg: #0c1218;
  --side-text: #dfe6ee;
  --side-strong: #ffffff;
  --side-muted: #93a3b6;
  --side-hover: rgba(255, 255, 255, 0.07);
  --side-active: #1d2a3a;
  --side-line: rgba(255, 255, 255, 0.14);
  --side-focus: #9bbcf2;

  --shadow: 0 1px 2px rgba(0, 0, 0, 0.5), 0 10px 24px rgba(0, 0, 0, 0.4);
}

/* ---------- Base ---------- */
* { box-sizing: border-box; }

html, body { height: 100%; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--sans);
  line-height: 1.5;
}

.hidden { display: none !important; }

button, select, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }

svg {
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.sidebar :focus-visible { outline-color: var(--side-focus); }

/* ---------- Buttons ---------- */
.btn {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 8px 14px;
  line-height: 1.3;
}
.btn:hover { border-color: var(--accent); }
.btn.small { padding: 5px 10px; font-size: 0.85rem; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
.btn.good { background: var(--good); border-color: var(--good); color: var(--good-ink); }
.btn.danger { color: var(--danger); border-color: var(--danger); }
.btn.danger-solid { background: var(--danger); border-color: var(--danger); color: var(--danger-ink); }

.icon-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background: none;
  border: 0;
  border-radius: 6px;
  color: var(--muted);
}
.icon-btn:hover { background: var(--hover); color: var(--text); }

/* ---------- Layout ---------- */
.app {
  display: grid;
  grid-template-columns: var(--side-w, 280px) minmax(0, 1fr);
  min-height: 100vh;
}

.content { min-width: 0; }

.page {
  max-width: 740px;
  margin: 0 auto;
  padding: 0 32px 56px;
}

/* ---------- Sidebar ---------- */
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--side-bg);
  color: var(--side-text);
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 18px 14px 12px 18px;
}

.sidebar-head h1 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--side-strong);
}

.sidebar .btn {
  background: transparent;
  border-color: var(--side-line);
  color: var(--side-text);
}
.sidebar .btn:hover { background: var(--side-hover); border-color: var(--side-muted); }

.tree {
  flex: 1;
  overflow-y: auto;
  padding: 4px 10px 14px;
}

.tree-empty {
  margin: 8px;
  color: var(--side-muted);
  font-size: 0.9rem;
}

.folder { margin-bottom: 2px; }

.row {
  position: relative;
  display: flex;
  align-items: center;
  border-radius: 6px;
}
.row:hover, .row:focus-within { background: var(--side-hover); }

.row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  background: none;
  border: 0;
  border-radius: 6px;
  color: inherit;
  text-align: left;
}

.row-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-count {
  font-size: 0.78rem;
  color: var(--side-muted);
  font-variant-numeric: tabular-nums;
}

.row-actions { display: none; padding-right: 4px; }
.row:hover .row-actions, .row:focus-within .row-actions { display: flex; }
.row:hover .row-count, .row:focus-within .row-count { display: none; }

.row-actions .icon-btn { color: var(--side-muted); width: 26px; height: 26px; }
.row-actions .icon-btn:hover { background: var(--side-line); color: var(--side-strong); }

@media (hover: none) {
  .row-actions { display: flex; }
  .row-count { display: none; }
}

.folder-row .row-main { font-weight: 600; }
.chev, .folder-ico { display: grid; place-items: center; color: var(--side-muted); }
.chev { transition: transform 0.15s ease; }
.folder-row.open .chev { transform: rotate(90deg); }

.deck-list {
  margin: 2px 0 8px 17px;
  padding-left: 8px;
  border-left: 1px solid var(--side-line);
}

.deck-row .row-main { padding: 6px 8px; font-size: 0.95rem; }
.deck-row.active { background: var(--side-active); box-shadow: inset 3px 0 0 var(--rule-red); }
.deck-row.active .row-main { color: var(--side-strong); font-weight: 600; }

.add-deck {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 5px 8px;
  background: none;
  border: 0;
  border-radius: 6px;
  color: var(--side-muted);
  font-size: 0.85rem;
  text-align: left;
}
.add-deck:hover { background: var(--side-hover); color: var(--side-text); }

.sidebar-foot {
  padding: 12px 14px 14px;
  border-top: 1px solid var(--side-line);
}
.foot-buttons { display: flex; gap: 8px; }
.foot-buttons .btn { flex: 1; }
.foot-hint { margin: 10px 0 0; font-size: 0.78rem; line-height: 1.4; color: var(--side-muted); }

/* ---------- Top bar ---------- */
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 0 14px;
}

.menu-btn { display: none; color: var(--text); }

.deck-title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.move { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 0.88rem; }

select {
  max-width: 200px;
  padding: 6px 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
}

/* ---------- Empty state ---------- */
.empty { padding: 40px 0; max-width: 420px; }
.empty h3 { margin: 0 0 6px; font-size: 1.25rem; }
.empty p { margin: 0 0 18px; color: var(--muted); }

/* ---------- Study ---------- */
.study-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.check { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 0.9rem; }
.check input { accent-color: var(--accent); }

.progress-text { min-height: 1.4em; color: var(--muted); font-size: 0.88rem; }

.bar {
  height: 4px;
  margin: 6px 0 16px;
  background: var(--border);
  border-radius: 99px;
  overflow: hidden;
}
.bar > div { width: 0; height: 100%; background: var(--accent); transition: width 0.25s ease; }

/* The index card: red header rule, blue ruled lines */
.card {
  display: flex;
  flex-direction: column;
  min-height: 320px;
  background: var(--paper);
  color: var(--paper-ink);
  border-radius: 6px;
  box-shadow: var(--shadow);
  cursor: pointer;
  overflow: hidden;
}
.card:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }

.card-head {
  min-height: 2.6rem;
  padding: 10px 22px 8px;
  border-bottom: 2px solid var(--rule-red);
  color: var(--paper-muted);
  font-size: 0.88rem;
}

.card-body {
  flex: 1;
  padding: 0 22px;
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(var(--line) - 1px),
    var(--rule-blue) calc(var(--line) - 1px),
    var(--rule-blue) var(--line)
  );
}

.card-text {
  font-size: 1.3rem;
  font-weight: 500;
  line-height: var(--line);
  text-align: left;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.study-buttons { display: flex; gap: 10px; margin-top: 22px; }
.study-buttons .btn { flex: 1; padding: 13px; font-size: 1rem; }

.hint { margin: 14px 0 0; color: var(--muted); font-size: 0.84rem; }

/* ---------- Edit view ---------- */
.edit-btn { flex: none; }

.edit-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 0 0 14px;
}

.edit-count { margin: 0; font-size: 1rem; font-weight: 600; }

/* The folder label stays visible here, even on phones */
.edit-bar .move span { display: inline; }

.edit-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; }

.edit-card {
  padding: 12px 14px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.edit-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 0.88rem;
  font-weight: 600;
}

.edit-sides { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }

.edit-field label { display: block; margin: 0 0 4px; color: var(--muted); font-size: 0.85rem; }

textarea {
  width: 100%;
  padding: 9px 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
}

.edit-field textarea {
  min-height: 3.6rem;
  background: var(--bg);
  overflow: hidden;
  resize: none;
}

.edit-warn { margin: 8px 0 0; color: var(--danger); font-size: 0.88rem; }

.add-card-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 12px;
  padding: 14px;
  background: transparent;
  border: 1.5px dashed var(--border);
  border-radius: 8px;
  color: var(--muted);
  font-weight: 500;
}
.add-card-btn:hover { border-color: var(--accent); color: var(--accent); }

@media (max-width: 760px) {
  .edit-sides { grid-template-columns: minmax(0, 1fr); }
}

/* ---------- Dialog ---------- */
dialog {
  width: min(92vw, 400px);
  padding: 22px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: var(--shadow), 0 24px 60px rgba(0, 0, 0, 0.25);
}
dialog::backdrop { background: rgba(10, 16, 24, 0.5); }
dialog h3 { margin: 0 0 8px; font-size: 1.15rem; }
dialog p { margin: 0 0 14px; color: var(--muted); }

dialog input[type="text"] {
  width: 100%;
  margin: 6px 0 16px;
  padding: 9px 10px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
}

.dialog-buttons { display: flex; justify-content: flex-end; gap: 8px; }

/* ---------- Mobile: sidebar becomes a drawer ---------- */
.scrim { display: none; }

@media (max-width: 760px) {
  .app { grid-template-columns: minmax(0, 1fr); }

  .sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    width: min(84vw, 320px);
    height: 100vh;
    height: 100dvh;
    transform: translateX(-100%);
    visibility: hidden;
    transition: transform 0.2s ease, visibility 0s linear 0.2s;
  }
  .sidebar.open {
    transform: none;
    visibility: visible;
    transition: transform 0.2s ease;
    box-shadow: var(--shadow);
  }

  .scrim.show {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 15;
    background: rgba(10, 16, 24, 0.5);
  }

  .menu-btn { display: grid; }
  .page { padding: 0 16px 40px; }
  .topbar { padding-top: 14px; }
  .deck-title { font-size: 1.4rem; }
  .move span { display: none; }
  select { max-width: 140px; }
  .card { min-height: 260px; }
  .card-text { font-size: 1.2rem; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}

/* ---------- Resizable sidebar ---------- */
.resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  right: -4px;
  width: 9px;
  z-index: 5;
  cursor: col-resize;
  touch-action: none;
}

.resizer::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 4px;
  width: 2px;
  background: transparent;
  transition: background 0.15s ease;
}

.resizer:hover::after,
.resizer:focus-visible::after,
body.resizing .resizer::after { background: var(--accent); }

.resizer:focus-visible { outline: none; }

body.resizing { cursor: col-resize; user-select: none; }

.sidebar-head { flex-wrap: wrap; }

/* ---------- Review times ---------- */
.interval-wrap { margin-top: 22px; }

.interval-label { margin: 0 0 8px; color: var(--muted); font-size: 0.9rem; }

.intervals {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.interval-btn {
  padding: 12px 6px;
  font-weight: 600;
  border-top: 3px solid var(--tint);
}
.interval-btn:hover { border-top-color: var(--tint); }
.interval-btn:nth-child(1) { --tint: var(--danger); }
.interval-btn:nth-child(2) { --tint: var(--warn); }
.interval-btn:nth-child(3) { --tint: var(--accent); }
.interval-btn:nth-child(4) { --tint: var(--good); }

@media (max-width: 760px) {
  .resizer { display: none; }
}

@media (max-width: 520px) {
  .intervals { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* ---------- Settings ---------- */
.content { position: relative; container-type: inline-size; }

.settings-btn {
  position: absolute;
  top: 25px;
  right: 16px;
  z-index: 2;
  width: 32px;
  height: 32px;
}
.settings-btn svg { width: 18px; height: 18px; }

/* Keep the gear clear of the folder menu when the page is narrow */
@container (max-width: 790px) {
  .topbar { padding-right: 28px; }
}

#settingsDialog { width: min(92vw, 440px); }

dialog h4 { margin: 18px 0 4px; font-size: 1rem; }

.time-rows { display: grid; gap: 10px; margin: 12px 0; }

.time-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 84px 104px;
  gap: 8px;
  align-items: center;
}
.time-row:nth-child(1) { --tint: var(--danger); }
.time-row:nth-child(2) { --tint: var(--warn); }
.time-row:nth-child(3) { --tint: var(--accent); }
.time-row:nth-child(4) { --tint: var(--good); }

.time-row label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-weight: 500;
}
.time-row label::before {
  content: "";
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--tint);
}

.time-row input,
.time-row select {
  width: 100%;
  max-width: none;
  padding: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
}

.form-error { margin: 0 0 10px; color: var(--danger); font-size: 0.9rem; }

.settings-section + .dialog-buttons { margin-top: 22px; }

@media (max-width: 760px) {
  .settings-btn { top: 14px; right: 10px; }
  .topbar { padding-right: 38px; }
}

/* Keep the sidebar's drag handle above the page content that sits next to it */
@media (min-width: 761px) {
  .sidebar { z-index: 3; }
}

/* ---------- Midnight reset switch ---------- */
.switch-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-top: 12px;
}

.switch-text { flex: 1; min-width: 0; }
.switch-text label { display: block; margin: 0 0 2px; font-weight: 500; }
.switch-help { margin: 0; color: var(--muted); font-size: 0.9rem; }

.switch { position: relative; flex: none; width: 44px; height: 26px; margin-top: 2px; }

.switch input {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.switch-ui {
  position: absolute;
  inset: 0;
  border-radius: 99px;
  background: #8b97a8;
  transition: background 0.15s ease;
}

.switch-ui::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  transition: transform 0.15s ease;
}

:root[data-theme="dark"] .switch-ui { background: #566275; }

.switch input:checked + .switch-ui { background: var(--accent); }
.switch input:checked + .switch-ui::after { background: var(--accent-ink); transform: translateX(18px); }
.switch input:focus-visible + .switch-ui { outline: 2px solid var(--accent); outline-offset: 2px; }

/* ---------- White theme details ---------- */
.sidebar { border-right: 1px solid var(--side-line); }
.card { border: 1px solid var(--paper-border); }

/* ---------- Hide the sidebar completely (wide screens) ---------- */
.head-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
.collapse-btn { margin-left: -6px; flex: none; color: var(--side-muted); }
.collapse-btn:hover { background: var(--side-line); color: var(--side-strong); }
.expand-btn { display: none; }

@media (min-width: 761px) {
  .app.animating { transition: grid-template-columns 0.2s ease; }
  :root[data-side="hidden"] .app { grid-template-columns: 0 minmax(0, 1fr); }
  :root[data-side="hidden"] .sidebar {
    visibility: hidden;
    overflow: hidden;
    border-right: 0;
    transition: visibility 0s linear 0.2s;
  }
  :root[data-side="hidden"] .expand-btn {
    display: grid;
    place-items: center;
    position: fixed;
    top: 18px;
    left: 0;
    z-index: 4;
    width: 24px;
    height: 44px;
    padding: 0;
    background: var(--side-bg);
    color: var(--side-muted);
    border: 1px solid var(--side-line);
    border-left: 0;
    border-radius: 0 10px 10px 0;
    cursor: pointer;
  }
  :root[data-side="hidden"] .expand-btn:hover { color: var(--side-strong); background: var(--side-hover); }
  :root[data-side="hidden"] .expand-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .expand-btn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
}

/* On phones the sidebar is already a drawer opened from the top bar */
@media (max-width: 760px) {
  .collapse-btn { display: none; }
}

.expand-btn[hidden] { display: none !important; }

/* ---------- Undo button ---------- */
.study-left { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.undo-btn { display: inline-flex; align-items: center; gap: 6px; }
.undo-btn svg { flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.undo-btn:disabled { opacity: 0.45; cursor: default; }
.undo-btn:disabled:hover { border-color: var(--line); }
