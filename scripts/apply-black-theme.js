/**
 * One-shot transform: apply global black/graphite design tokens to index.html
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'index.html');
let html = fs.readFileSync(file, 'utf8');

const NEW_HEAD_INJECT = `
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: { sans: ['Segoe UI', 'Inter', 'system-ui', 'sans-serif'] },
          colors: {
            tf: {
              bg: 'var(--tf-bg)',
              surface: 'var(--tf-surface)',
              sidebar: 'var(--tf-sidebar)',
              secondary: 'var(--tf-secondary)',
              elevated: 'var(--tf-elevated)',
              hover: 'var(--tf-hover)',
              input: 'var(--tf-input)',
              border: 'var(--tf-border)',
              subtle: 'var(--tf-border-subtle)',
              text: 'var(--tf-text)',
              muted: 'var(--tf-muted)',
              faint: 'var(--tf-faint)',
              accent: 'var(--tf-accent)',
              'accent-hover': 'var(--tf-accent-hover)',
              success: 'var(--tf-success)',
              warning: 'var(--tf-warning)',
              error: 'var(--tf-error)',
              info: 'var(--tf-info)'
            }
          },
          boxShadow: {
            tf: 'var(--tf-shadow)',
            'tf-sm': 'var(--tf-shadow-sm)'
          },
          transitionTimingFunction: {
            tf: 'var(--tf-ease)'
          }
        }
      }
    };
  </script>
  <style>
    /* ===== Taskflow global design tokens (premium black / graphite) ===== */
    :root, html.dark {
      --tf-bg: #09090B;
      --tf-surface: #101014;
      --tf-sidebar: #0C0C0F;
      --tf-secondary: #141418;
      --tf-elevated: #18181D;
      --tf-hover: #1E1E24;
      --tf-input: #111115;
      --tf-border: #27272A;
      --tf-border-subtle: #202024;
      --tf-text: #F4F4F5;
      --tf-muted: #A1A1AA;
      --tf-faint: #71717A;
      --tf-accent: #8B5CF6;
      --tf-accent-hover: #7C3AED;
      --tf-accent-soft: rgba(139, 92, 246, 0.14);
      --tf-accent-ring: rgba(139, 92, 246, 0.35);
      --tf-success: #34D399;
      --tf-warning: #FBBF24;
      --tf-error: #F87171;
      --tf-info: #60A5FA;
      --tf-radius: 0.75rem;
      --tf-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
      --tf-shadow-sm: 0 4px 16px rgba(0, 0, 0, 0.28);
      --tf-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --tf-overlay: rgba(0, 0, 0, 0.62);
      color-scheme: dark;
    }

    /* Polished light fallback (theme toggle) */
    html:not(.dark) {
      --tf-bg: #F4F4F5;
      --tf-surface: #FFFFFF;
      --tf-sidebar: #FAFAFA;
      --tf-secondary: #F4F4F5;
      --tf-elevated: #FFFFFF;
      --tf-hover: #E4E4E7;
      --tf-input: #FFFFFF;
      --tf-border: #E4E4E7;
      --tf-border-subtle: #EFEFF1;
      --tf-text: #18181B;
      --tf-muted: #71717A;
      --tf-faint: #A1A1AA;
      --tf-accent: #7C3AED;
      --tf-accent-hover: #6D28D9;
      --tf-accent-soft: rgba(124, 58, 237, 0.1);
      --tf-accent-ring: rgba(124, 58, 237, 0.28);
      --tf-shadow: 0 18px 48px rgba(24, 24, 27, 0.12);
      --tf-shadow-sm: 0 4px 14px rgba(24, 24, 27, 0.08);
      --tf-overlay: rgba(24, 24, 27, 0.45);
      color-scheme: light;
    }

    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body {
      font-family: 'Segoe UI', 'Inter', system-ui, sans-serif;
      background: var(--tf-bg);
      color: var(--tf-text);
      transition: background-color 0.2s var(--tf-ease), color 0.2s var(--tf-ease);
    }

    .custom-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
    .custom-scroll::-webkit-scrollbar-track { background: transparent; }
    .custom-scroll::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--tf-faint) 55%, transparent); border-radius: 999px; }
    .kanban-col.drag-over { outline: 2px dashed var(--tf-accent); outline-offset: -4px; }
    .task-card.dragging { opacity: 0.45; }

    /* Shared control primitives */
    .tf-input {
      background: var(--tf-input);
      border: 1px solid var(--tf-border);
      color: var(--tf-text);
      border-radius: 0.55rem;
      outline: none;
      transition: border-color 0.15s var(--tf-ease), box-shadow 0.15s var(--tf-ease), background 0.15s var(--tf-ease);
    }
    .tf-input:focus {
      border-color: color-mix(in srgb, var(--tf-accent) 70%, var(--tf-border));
      box-shadow: 0 0 0 2px var(--tf-accent-ring);
    }
    .tf-input:disabled { opacity: 0.45; cursor: not-allowed; }
    .tf-btn-primary {
      background: var(--tf-accent);
      color: #fff;
      border: 1px solid transparent;
      border-radius: 0.55rem;
      font-weight: 600;
      transition: background 0.15s var(--tf-ease), filter 0.15s var(--tf-ease);
    }
    .tf-btn-primary:hover { background: var(--tf-accent-hover); }
    .tf-btn-secondary {
      background: var(--tf-elevated);
      color: var(--tf-text);
      border: 1px solid var(--tf-border);
      border-radius: 0.55rem;
      transition: background 0.15s var(--tf-ease);
    }
    .tf-btn-secondary:hover { background: var(--tf-hover); }
    .tf-icon-btn {
      color: var(--tf-muted);
      border-radius: 0.5rem;
      transition: background 0.15s var(--tf-ease), color 0.15s var(--tf-ease);
    }
    .tf-icon-btn:hover { background: var(--tf-hover); color: var(--tf-text); }
    .tf-nav-active {
      background: var(--tf-accent-soft);
      color: #C4B5FD;
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tf-accent) 28%, transparent);
    }
    html:not(.dark) .tf-nav-active { color: var(--tf-accent); }
    .tf-nav-idle { color: var(--tf-muted); }
    .tf-nav-idle:hover { background: var(--tf-hover); color: var(--tf-text); }
    .tf-card {
      background: var(--tf-surface);
      border: 1px solid var(--tf-border);
      border-radius: 0.9rem;
    }
    .tf-modal-panel {
      background: var(--tf-surface);
      border: 1px solid var(--tf-border);
      border-radius: 1rem;
      box-shadow: var(--tf-shadow);
      color: var(--tf-text);
    }
    .tf-overlay { background: var(--tf-overlay); }
    input[type="date"]::-webkit-calendar-picker-indicator {
      filter: invert(0.75);
      opacity: 0.7;
      cursor: pointer;
    }
    html:not(.dark) input[type="date"]::-webkit-calendar-picker-indicator { filter: none; opacity: 0.55; }
    select.tf-input, select.ex-input, select {
      color-scheme: inherit;
    }

    /* Expense Tracker — inherits global tokens */
    #expenses-view {
      --ex-bg: var(--tf-bg);
      --ex-sidebar: var(--tf-sidebar);
      --ex-card: var(--tf-surface);
      --ex-elevated: var(--tf-elevated);
      --ex-input: var(--tf-input);
      --ex-border: var(--tf-border);
      --ex-text: var(--tf-text);
      --ex-muted: var(--tf-muted);
      --ex-faint: var(--tf-faint);
      --ex-accent: var(--tf-accent);
      --ex-income: var(--tf-success);
      --ex-expense: var(--tf-error);
      --ex-warn: var(--tf-warning);
      margin: -1rem;
      padding: 1rem;
      min-height: calc(100% + 2rem);
      background:
        radial-gradient(ellipse 80% 50% at 10% -20%, rgba(139, 92, 246, 0.1), transparent 50%),
        radial-gradient(ellipse 60% 40% at 90% 0%, rgba(52, 211, 153, 0.05), transparent 45%),
        var(--ex-bg);
      color: var(--ex-text);
    }
    #expense-dashboard { color: var(--ex-text); }
    .ex-dash { display: flex; flex-direction: column; gap: 1rem; }
    .ex-dash-top {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;
      padding: 0.65rem 0.75rem; border-radius: 0.85rem; background: var(--ex-sidebar); border: 1px solid var(--ex-border);
    }
    .ex-tabs { display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .ex-tab {
      display: inline-flex; align-items: center; gap: 0.4rem; border-radius: 0.55rem; border: 1px solid transparent;
      background: transparent; color: var(--ex-muted); padding: 0.45rem 0.7rem; font-size: 0.72rem; font-weight: 600; cursor: pointer; transition: 0.15s ease;
    }
    .ex-tab i, .ex-tab svg { width: 0.9rem; height: 0.9rem; }
    .ex-tab:hover { color: var(--ex-text); background: var(--ex-elevated); }
    .ex-tab.active { color: var(--ex-text); background: var(--ex-elevated); border-color: var(--ex-border); box-shadow: inset 0 0 0 1px rgba(139, 92, 246, 0.25); }
    .ex-top-actions { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .ex-currency-label { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.7rem; color: var(--ex-muted); font-weight: 600; }
    .ex-input {
      background: var(--ex-input); border: 1px solid var(--ex-border); color: var(--ex-text); border-radius: 0.55rem;
      padding: 0.45rem 0.65rem; font-size: 0.75rem; outline: none; min-width: 0;
    }
    .ex-input:focus { border-color: rgba(139, 92, 246, 0.55); box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.15); }
    .ex-input:disabled { opacity: 0.45; }
    .ex-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; border-radius: 0.55rem;
      border: 1px solid var(--ex-border); background: var(--ex-elevated); color: var(--ex-text);
      padding: 0.45rem 0.75rem; font-size: 0.72rem; font-weight: 600; cursor: pointer; transition: 0.15s ease;
    }
    .ex-btn:hover { background: var(--tf-hover); }
    .ex-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .ex-btn i, .ex-btn svg, .ex-icon-btn i, .ex-icon-btn svg { width: 0.85rem; height: 0.85rem; }
    .ex-btn-primary { background: var(--ex-accent); border-color: transparent; color: #fff; }
    .ex-btn-primary:hover { background: var(--tf-accent-hover); filter: none; }
    .ex-link { background: none; border: none; color: var(--ex-accent); font-size: 0.72rem; font-weight: 600; cursor: pointer; }
    .ex-card {
      background: var(--ex-card); border: 1px solid var(--ex-border); border-radius: 0.9rem; padding: 0.9rem 1rem;
    }
    .ex-card-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; }
    .ex-card-head h3 { margin: 0; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.01em; }
    .ex-muted { color: var(--ex-muted); font-size: 0.7rem; }
    .ex-faint { color: var(--ex-faint); }
    .ex-income { color: var(--ex-income) !important; }
    .ex-expense { color: var(--ex-expense) !important; }
    .ex-warn { color: var(--ex-warn) !important; }
    .ex-accent { color: var(--ex-accent) !important; }
    .ex-grid-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
    .ex-grid-stats-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (min-width: 900px) {
      .ex-grid-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .ex-grid-stats-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    .ex-stat-card {
      background: linear-gradient(180deg, var(--ex-elevated), var(--ex-card));
      border: 1px solid var(--ex-border); border-radius: 0.9rem; padding: 0.85rem 0.95rem;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .ex-stat-card:hover { border-color: color-mix(in srgb, var(--ex-border) 40%, #52525B); transform: translateY(-1px); }
    .ex-stat-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem; }
    .ex-stat-label { font-size: 0.68rem; font-weight: 600; color: var(--ex-muted); }
    .ex-stat-icon {
      display: inline-flex; align-items: center; justify-content: center; width: 1.6rem; height: 1.6rem;
      border-radius: 0.45rem; background: rgba(139, 92, 246, 0.12); color: var(--ex-accent);
    }
    .ex-stat-icon i, .ex-stat-icon svg { width: 0.85rem; height: 0.85rem; }
    .ex-stat-value { margin: 0; font-size: 1.15rem; font-weight: 750; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    .ex-stat-sub { margin: 0.25rem 0 0; font-size: 0.65rem; color: var(--ex-faint); }
    .ex-grid-charts { display: grid; grid-template-columns: 1fr; gap: 0.75rem; margin-top: 0.75rem; }
    @media (min-width: 960px) {
      .ex-grid-charts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ex-grid-charts .ex-card:first-child { grid-column: 1 / -1; }
    }
    .ex-chart-wrap { position: relative; height: 220px; }
    .ex-chart-donut { height: 240px; }
    .ex-toolbar { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.75rem; }
    .ex-filters { display: flex; flex-wrap: wrap; gap: 0.4rem; flex: 1; }
    .ex-table-wrap { overflow-x: auto; border-radius: 0.75rem; border: 1px solid var(--ex-border); }
    .ex-table { width: 100%; border-collapse: collapse; font-size: 0.75rem; }
    .ex-table th {
      text-align: left; padding: 0.65rem 0.75rem; background: var(--ex-sidebar); color: var(--ex-muted);
      font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700; border-bottom: 1px solid var(--ex-border); white-space: nowrap;
    }
    .ex-table td { padding: 0.7rem 0.75rem; border-bottom: 1px solid var(--ex-border); vertical-align: top; color: var(--ex-text); }
    .ex-table tbody tr:hover td { background: rgba(255,255,255,0.02); }
    .ex-td-title { font-weight: 600; }
    .ex-td-sub { color: var(--ex-faint); font-size: 0.68rem; margin-top: 0.15rem; }
    .ex-tags { display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.3rem; }
    .ex-tags span { font-size: 0.6rem; padding: 0.1rem 0.35rem; border-radius: 999px; background: var(--ex-elevated); color: var(--ex-muted); border: 1px solid var(--ex-border); }
    .ex-pill {
      display: inline-flex; align-items: center; border-radius: 999px; padding: 0.15rem 0.5rem; font-size: 0.65rem; font-weight: 600;
      background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c);
    }
    .ex-type-badge { text-transform: capitalize; font-size: 0.65rem; font-weight: 700; padding: 0.15rem 0.45rem; border-radius: 0.35rem; }
    .ex-type-badge.income { background: rgba(52,211,153,0.12); color: var(--ex-income); }
    .ex-type-badge.expense { background: rgba(248,113,113,0.12); color: var(--ex-expense); }
    .ex-actions { display: inline-flex; gap: 0.25rem; }
    .ex-icon-btn {
      display: inline-flex; align-items: center; justify-content: center; width: 1.75rem; height: 1.75rem;
      border-radius: 0.45rem; border: 1px solid transparent; background: transparent; color: var(--ex-muted); cursor: pointer;
    }
    .ex-icon-btn:hover { background: var(--ex-elevated); color: var(--ex-text); border-color: var(--ex-border); }
    .ex-icon-btn.danger:hover { color: var(--ex-expense); background: rgba(248,113,113,0.1); }
    .ex-pagination { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.75rem; }
    .ex-empty {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 2rem 1rem; text-align: center; color: var(--ex-muted); font-size: 0.8rem; border: 1px dashed var(--ex-border); border-radius: 0.85rem;
    }
    .ex-empty i, .ex-empty svg { width: 1.25rem; height: 1.25rem; opacity: 0.7; }
    .ex-mini-list { display: flex; flex-direction: column; gap: 0.45rem; }
    .ex-mini-row {
      display: flex; align-items: center; gap: 0.65rem; padding: 0.55rem 0.65rem; border-radius: 0.65rem;
      background: var(--ex-elevated); border: 1px solid var(--ex-border);
    }
    .ex-cat-dot { width: 0.45rem; height: 0.45rem; border-radius: 999px; flex-shrink: 0; }
    .ex-mini-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.1rem; }
    .ex-mini-main strong { font-size: 0.78rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ex-mini-main span { font-size: 0.65rem; color: var(--ex-faint); }
    .tabular { font-variant-numeric: tabular-nums; }
    .ex-insight-row { display: grid; grid-template-columns: 1fr; gap: 0.75rem; margin: 0.75rem 0; }
    @media (min-width: 800px) { .ex-insight-row { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .ex-insight { display: flex; flex-direction: column; gap: 0.35rem; }
    .ex-insight strong { font-size: 0.85rem; }
    .ex-budget-edit-row, .ex-inline-form, .ex-recurring-form { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-bottom: 0.75rem; }
    .ex-budget-list, .ex-recurring-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .ex-budget-item { display: grid; grid-template-columns: 1fr auto; gap: 0.5rem; align-items: start; padding-bottom: 0.75rem; border-bottom: 1px solid var(--ex-border); }
    .ex-progress-block { display: flex; flex-direction: column; gap: 0.4rem; }
    .ex-progress-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.78rem; }
    .ex-progress-track { height: 0.45rem; border-radius: 999px; background: var(--tf-secondary); overflow: hidden; }
    .ex-progress-fill { height: 100%; border-radius: 999px; background: var(--ex-accent); transition: width 0.3s ease; }
    .ex-progress-fill.warn { background: var(--ex-warn); }
    .ex-progress-fill.crit { background: #fb923c; }
    .ex-progress-fill.over { background: var(--ex-expense); }
    .ex-progress-meta { display: flex; flex-wrap: wrap; gap: 0.75rem; font-size: 0.65rem; color: var(--ex-muted); }
    .ex-budget-badge { font-size: 0.62rem; font-weight: 700; padding: 0.12rem 0.4rem; border-radius: 999px; background: rgba(139,92,246,0.15); color: var(--ex-accent); }
    .ex-budget-badge.warn { background: rgba(251,191,36,0.15); color: var(--ex-warn); }
    .ex-budget-badge.crit { background: rgba(251,146,60,0.15); color: #fb923c; }
    .ex-budget-badge.over { background: rgba(248,113,113,0.15); color: var(--ex-expense); }
    .ex-recurring-row {
      display: grid; grid-template-columns: 1fr auto auto; gap: 0.75rem; align-items: center;
      padding: 0.65rem 0.75rem; border-radius: 0.65rem; background: var(--ex-elevated); border: 1px solid var(--ex-border);
    }
    .ex-recurring-row strong { display: block; font-size: 0.8rem; }
    .ex-cal-nav { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem; }
    .ex-cal-nav h3 { margin: 0; flex: 1; text-align: center; font-size: 0.95rem; }
    .ex-cal-grid-head, .ex-cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.35rem; }
    .ex-cal-grid-head { margin-bottom: 0.35rem; }
    .ex-cal-grid-head span { text-align: center; font-size: 0.65rem; color: var(--ex-faint); font-weight: 600; }
    .ex-cal-cell {
      min-height: 4.2rem; border-radius: 0.55rem; border: 1px solid var(--ex-border); background: var(--ex-card);
      color: var(--ex-text); padding: 0.35rem; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 0.2rem;
      background-image: linear-gradient(180deg, rgba(248,113,113, calc(var(--heat, 0) * 0.28)), transparent 70%);
      transition: border-color 0.15s ease;
    }
    .ex-cal-cell.empty { background: transparent; border-color: transparent; cursor: default; min-height: 0; }
    .ex-cal-cell.today { box-shadow: inset 0 0 0 1px rgba(139, 92, 246, 0.55); }
    .ex-cal-cell.selected { border-color: var(--ex-accent); }
    .ex-cal-cell:not(.empty):hover { border-color: color-mix(in srgb, var(--ex-border) 40%, #52525B); }
    .ex-cal-num { font-size: 0.72rem; font-weight: 700; }
    .ex-cal-amt { font-size: 0.58rem; color: var(--ex-expense); font-variant-numeric: tabular-nums; }
    .ex-cal-day-actions { margin-top: 0.75rem; }
    .ex-hist-table { overflow-x: auto; }
    .ex-modal-panel {
      width: 100%; max-width: 28rem; border-radius: 1rem; border: 1px solid var(--ex-border);
      background: var(--ex-card); color: var(--ex-text); padding: 1rem; box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    }
    .ex-modal-panel h3 { margin: 0; font-size: 0.9rem; font-weight: 700; }
    .ex-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; margin-top: 0.85rem; }
    .ex-form-grid .full { grid-column: 1 / -1; }
    .ex-form-grid label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.68rem; font-weight: 600; color: var(--ex-muted); }
    .ex-modal-actions { display: flex; justify-content: flex-end; gap: 0.45rem; margin-top: 1rem; }
    @media (max-width: 640px) {
      .ex-form-grid { grid-template-columns: 1fr; }
      .ex-tab span { display: none; }
      .ex-recurring-row { grid-template-columns: 1fr; }
      .ex-cal-cell { min-height: 3.2rem; }
    }
  </style>
`.trim();

// Replace from tailwind.config script through </style>
html = html.replace(
  /<script>\s*tailwind\.config[\s\S]*?<\/style>/,
  NEW_HEAD_INJECT
);

// Ensure html starts with dark class (FOUC-safe default)
html = html.replace(
  '<html lang="en" class="h-full">',
  '<html lang="en" class="h-full dark">'
);

// --- Static markup class replacements (order matters: longer patterns first) ---
const replacements = [
  // Body
  [
    'h-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased overflow-x-hidden',
    'h-full bg-tf-bg text-tf-text antialiased overflow-x-hidden'
  ],
  // Backdrop
  ['fixed inset-0 z-30 hidden bg-slate-900/40 backdrop-blur-sm lg:hidden', 'fixed inset-0 z-30 hidden tf-overlay backdrop-blur-sm lg:hidden'],
  // Sidebar
  [
    'fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 shrink-0',
    'fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-tf-border bg-tf-sidebar transition-transform duration-200 lg:static lg:translate-x-0 shrink-0'
  ],
  ['flex items-center justify-between px-4 py-4 border-b border-slate-100 dark:border-slate-800', 'flex items-center justify-between px-4 py-4 border-b border-tf-subtle'],
  ['flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm', 'flex h-8 w-8 items-center justify-center rounded-lg bg-tf-accent text-white shadow-tf-sm'],
  ['text-[11px] text-slate-500 dark:text-slate-400', 'text-[11px] text-tf-muted'],
  ['rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden', 'rounded-lg p-1.5 text-tf-muted tf-icon-btn lg:hidden'],
  ['px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400', 'px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-tf-faint'],
  ['text-[11px] font-semibold uppercase tracking-wider text-slate-400', 'text-[11px] font-semibold uppercase tracking-wider text-tf-faint'],
  ['rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800', 'rounded p-0.5 text-tf-faint hover:bg-tf-hover hover:text-tf-accent'],
  // Timer widget
  [
    'rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60',
    'rounded-xl border border-tf-border bg-tf-secondary p-3'
  ],
  ['flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200', 'flex items-center gap-1.5 text-xs font-semibold text-tf-text'],
  ['h-3.5 w-3.5 text-indigo-500', 'h-3.5 w-3.5 text-tf-accent'],
  ['text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400', 'text-[11px] font-medium text-tf-accent hover:underline'],
  [
    'flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition',
    'flex-1 inline-flex items-center justify-center gap-1 rounded-lg tf-btn-primary px-2.5 py-1.5 text-xs font-medium transition'
  ],
  [
    'rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    'rounded-lg border border-tf-border bg-tf-elevated p-1.5 text-tf-muted hover:bg-tf-hover'
  ],
  // Sidebar footer
  ['border-t border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between gap-2', 'border-t border-tf-subtle p-3 flex items-center justify-between gap-2'],
  [
    'inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    'inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-tf-muted hover:bg-tf-hover hover:text-tf-text'
  ],
  [
    'cursor-pointer inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    'cursor-pointer inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-tf-muted hover:bg-tf-hover hover:text-tf-text'
  ],
  [
    'rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    'rounded-lg p-1.5 text-tf-muted tf-icon-btn'
  ],
  // Header
  [
    'flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900',
    'flex flex-wrap items-center justify-between gap-3 border-b border-tf-border bg-tf-surface px-4 py-3'
  ],
  [
    'w-40 sm:w-56 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900',
    'w-40 sm:w-56 rounded-lg tf-input pl-8 pr-3 py-1.5 text-xs'
  ],
  [
    'inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800',
    'inline-flex rounded-lg border border-tf-border bg-tf-secondary p-0.5'
  ],
  [
    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white',
    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium bg-tf-elevated text-tf-text shadow-tf-sm'
  ],
  [
    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300',
    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-tf-muted hover:text-tf-text'
  ],
  // Stat cards
  [
    'rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900',
    'rounded-xl border border-tf-border bg-tf-surface p-3'
  ],
  ['text-[11px] font-medium text-slate-500 dark:text-slate-400', 'text-[11px] font-medium text-tf-muted'],
  ['mt-0.5 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400', 'mt-0.5 text-xl font-bold tabular-nums text-tf-success'],
  ['mt-0.5 text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400', 'mt-0.5 text-xl font-bold tabular-nums text-tf-error'],
  ['text-[11px] font-semibold tabular-nums text-indigo-600 dark:text-indigo-400', 'text-[11px] font-semibold tabular-nums text-tf-accent'],
  ['mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden', 'mt-2 h-2 w-full rounded-full bg-tf-secondary overflow-hidden'],
  ['h-full rounded-full bg-indigo-600 transition-all duration-300', 'h-full rounded-full bg-tf-accent transition-all duration-300'],
  // Quick add
  [
    'rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900',
    'rounded-xl border border-tf-border bg-tf-surface p-3 shadow-tf-sm'
  ],
  [
    'flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-950',
    'flex-1 rounded-lg tf-input px-3 py-2 text-sm'
  ],
  [
    'rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800',
    'rounded-lg tf-input px-2.5 py-2 text-xs font-medium'
  ],
  [
    'rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800',
    'rounded-lg tf-input px-2.5 py-1.5 text-xs'
  ],
  [
    'inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition shrink-0',
    'inline-flex items-center gap-1.5 rounded-lg tf-btn-primary px-3.5 py-2 text-xs font-semibold transition shrink-0'
  ],
  // Filters
  ['filter-pill rounded-full px-3 py-1 text-xs font-medium bg-indigo-600 text-white', 'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-tf-accent text-white'],
  [
    'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300',
    'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-tf-surface border border-tf-border text-tf-muted hover:bg-tf-hover'
  ],
  [
    'rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
    'rounded-lg tf-input px-2.5 py-1 text-xs font-medium text-tf-text'
  ],
  [
    'rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/40',
    'rounded-lg border border-tf-border bg-tf-surface px-2.5 py-1 text-xs font-medium text-tf-muted hover:bg-rose-950/40 hover:text-tf-error hover:border-tf-error/40'
  ],
  // Task modal
  [
    'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm',
    'fixed inset-0 z-50 hidden items-center justify-center tf-overlay p-4 backdrop-blur-sm'
  ],
  [
    'w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 overflow-hidden',
    'w-full max-w-lg tf-modal-panel overflow-hidden'
  ],
  ['flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800', 'flex items-center justify-between border-b border-tf-subtle px-5 py-3.5'],
  ['rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800', 'rounded-lg p-1 text-tf-faint tf-icon-btn'],
  ['block text-xs font-medium text-slate-500 mb-1', 'block text-xs font-medium text-tf-muted mb-1'],
  ['block text-[11px] font-medium text-slate-500 mb-1', 'block text-[11px] font-medium text-tf-muted mb-1'],
  [
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800',
    'w-full rounded-lg tf-input px-3 py-2 text-sm font-medium'
  ],
  [
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800',
    'w-full rounded-lg tf-input px-3 py-2 text-xs'
  ],
  [
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800',
    'w-full rounded-lg tf-input px-2 py-1.5 text-xs'
  ],
  [
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800',
    'w-full rounded-lg tf-input px-3 py-1.5 text-xs'
  ],
  ['text-xs font-medium text-slate-500 mb-1.5', 'text-xs font-medium text-tf-muted mb-1.5'],
  [
    'flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800',
    'flex-1 rounded-lg tf-input px-3 py-1.5 text-xs'
  ],
  [
    'rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-100',
    'rounded-lg tf-btn-secondary px-3 py-1.5 text-xs font-medium'
  ],
  ['flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800', 'flex items-center justify-between border-t border-tf-subtle px-5 py-3'],
  [
    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40',
    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-tf-error hover:bg-rose-950/40'
  ],
  [
    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40',
    'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-tf-accent hover:bg-tf-accent-soft'
  ],
  [
    'rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700',
    'rounded-lg tf-btn-primary px-4 py-1.5 text-xs font-semibold'
  ],
  // Project modal
  [
    'w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 space-y-4',
    'w-full max-w-sm tf-modal-panel p-5 space-y-4'
  ],
  ['rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800', 'rounded-lg p-1 text-tf-faint tf-icon-btn'],
  [
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800',
    'w-full rounded-lg tf-input px-3 py-2 text-sm'
  ],
  [
    'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    'rounded-lg px-3 py-1.5 text-xs font-medium text-tf-muted hover:bg-tf-hover'
  ],
  // Toast — stay elevated dark in both modes for readability
  [
    'fixed bottom-4 right-4 z-50 hidden items-center gap-3 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900',
    'fixed bottom-4 right-4 z-50 hidden items-center gap-3 rounded-xl bg-tf-elevated border border-tf-border px-4 py-2.5 text-xs font-medium text-tf-text shadow-tf'
  ],
  [
    'hidden font-bold text-indigo-400 hover:underline dark:text-indigo-600',
    'hidden font-bold text-tf-accent hover:underline'
  ],
];

for (const [from, to] of replacements) {
  if (!html.includes(from)) {
    console.warn('MISSING pattern:', from.slice(0, 80));
  } else {
    html = html.split(from).join(to);
  }
}

// Expense modals: remove hardcoded inline CSS vars (inherit from global)
html = html.replace(
  /class="ex-modal-panel" style="--ex-[^"]*"/g,
  'class="ex-modal-panel"'
);
html = html.replace(
  /class="ex-modal-panel" style="--ex-card:[^"]*"/g,
  'class="ex-modal-panel"'
);

// JS: default theme dark + one-time migration
html = html.replace("theme: 'light',", "theme: 'dark',");

// loadState migration after merge
html = html.replace(
  `if (!CURRENCIES.includes(merged.currency)) merged.currency = 'INR';
              if (typeof window.TaskflowExpenseDashboard === 'function') {`,
  `if (!CURRENCIES.includes(merged.currency)) merged.currency = 'INR';
              // One-time migrate existing installs to black theme default
              if (!merged.themeBlackV1) {
                merged.theme = 'dark';
                merged.themeBlackV1 = true;
              }
              if (merged.theme !== 'light' && merged.theme !== 'dark') merged.theme = 'dark';
              if (typeof window.TaskflowExpenseDashboard === 'function') {`
);

// applyTheme: keep dark class synced; also set color-scheme
html = html.replace(
  `function applyTheme() {
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
        const icon = document.getElementById('theme-icon');
        if (icon) icon.setAttribute('data-lucide', state.theme === 'dark' ? 'sun' : 'moon');
      }`,
  `function applyTheme() {
        const isDark = state.theme !== 'light';
        state.theme = isDark ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
        const icon = document.getElementById('theme-icon');
        if (icon) icon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
      }`
);

// Dynamic JS class strings
const jsReplacements = [
  [
    "${active ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}",
    "${active ? 'tf-nav-active' : 'tf-nav-idle'}"
  ],
  [
    "${active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400'}",
    "${active ? 'text-tf-accent' : 'text-tf-faint'}"
  ],
  [
    "const activeCls = ['bg-white', 'text-slate-900', 'shadow-sm', 'dark:bg-slate-700', 'dark:text-white'];\n        const idleCls = ['text-slate-600', 'dark:text-slate-300'];",
    "const activeCls = ['bg-tf-elevated', 'text-tf-text', 'shadow-tf-sm'];\n        const idleCls = ['text-tf-muted'];"
  ],
  [
    "? 'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-indigo-600 text-white'\n            : 'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300';",
    "? 'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-tf-accent text-white'\n            : 'filter-pill rounded-full px-3 py-1 text-xs font-medium bg-tf-surface border border-tf-border text-tf-muted hover:bg-tf-hover';"
  ],
  [
    "if (p === 'high') return '<span class=\"rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300\">High</span>';\n        if (p === 'medium') return '<span class=\"rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/70 dark:text-amber-300\">Medium</span>';\n        return '<span class=\"rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300\">Low</span>';",
    "if (p === 'high') return '<span class=\"rounded-md bg-rose-950/70 px-1.5 py-0.5 text-[10px] font-semibold text-tf-error\">High</span>';\n        if (p === 'medium') return '<span class=\"rounded-md bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-semibold text-tf-warning\">Medium</span>';\n        return '<span class=\"rounded-md bg-tf-elevated px-1.5 py-0.5 text-[10px] font-semibold text-tf-muted\">Low</span>';"
  ],
  [
    "const tagsHtml = (task.tags || []).slice(0, 3).map(tag => `<span class=\"rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300\">#${escapeHtml(tag)}</span>`).join('');",
    "const tagsHtml = (task.tags || []).slice(0, 3).map(tag => `<span class=\"rounded bg-tf-elevated px-1.5 py-0.5 text-[10px] text-tf-muted\">#${escapeHtml(tag)}</span>`).join('');"
  ],
  [
    'return `<article draggable="${isBoard ? \'true\' : \'false\'}" data-id="${task.id}" class="task-card group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 ${done ? \'opacity-65\' : \'\'}">',
    'return `<article draggable="${isBoard ? \'true\' : \'false\'}" data-id="${task.id}" class="task-card group flex items-start gap-3 rounded-xl border border-tf-border bg-tf-surface p-3 transition hover:border-tf-accent/50 hover:shadow-tf-sm ${done ? \'opacity-65\' : \'\'}">'
  ],
  [
    "${done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 hover:border-indigo-500 dark:border-slate-600'}",
    "${done ? 'border-tf-success bg-tf-success text-white' : 'border-tf-border hover:border-tf-accent'}"
  ],
  [
    "${task.notes ? `<p class=\"mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1\">${escapeHtml(task.notes)}</p>` : ''}",
    "${task.notes ? `<p class=\"mt-0.5 text-xs text-tf-muted line-clamp-1\">${escapeHtml(task.notes)}</p>` : ''}"
  ],
  [
    '<div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">',
    '<div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-tf-muted">'
  ],
  [
    "${task.dueDate ? `<span class=\"inline-flex items-center gap-1 ${over ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}\"><i data-lucide=\"calendar\" class=\"h-3 w-3\"></i>${task.dueDate === todayStr() ? 'Today' : task.dueDate}${over ? ' (Overdue)' : ''}</span>` : ''}",
    "${task.dueDate ? `<span class=\"inline-flex items-center gap-1 ${over ? 'font-semibold text-tf-error' : ''}\"><i data-lucide=\"calendar\" class=\"h-3 w-3\"></i>${task.dueDate === todayStr() ? 'Today' : task.dueDate}${over ? ' (Overdue)' : ''}</span>` : ''}"
  ],
  [
    'class="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60"',
    'class="rounded-lg p-1.5 text-tf-faint hover:bg-tf-accent-soft hover:text-tf-accent"'
  ],
  [
    'class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"',
    'class="rounded-lg p-1.5 text-tf-faint hover:bg-tf-hover hover:text-tf-text"'
  ],
  [
    'container.innerHTML = `<div class="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">\n              <p class="text-sm font-semibold text-slate-600 dark:text-slate-300">No tasks match this view</p>\n              <p class="mt-1 text-xs text-slate-400">Add a task above or adjust your filters.</p>\n            </div>`;',
    'container.innerHTML = `<div class="rounded-2xl border border-dashed border-tf-border p-10 text-center">\n              <p class="text-sm font-semibold text-tf-muted">No tasks match this view</p>\n              <p class="mt-1 text-xs text-tf-faint">Add a task above or adjust your filters.</p>\n            </div>`;'
  ],
  [
    "{ id: 'todo', title: 'To Do', dot: '#64748b' },\n            { id: 'in_progress', title: 'In Progress', dot: '#6366f1' },\n            { id: 'done', title: 'Done', dot: '#10b981' }",
    "{ id: 'todo', title: 'To Do', dot: '#71717A' },\n            { id: 'in_progress', title: 'In Progress', dot: '#8B5CF6' },\n            { id: 'done', title: 'Done', dot: '#34D399' }"
  ],
  [
    'return `<div class="kanban-col flex flex-col rounded-xl bg-slate-100/80 p-3 dark:bg-slate-900/60 min-h-[260px]" data-status="${col.id}">\n              <div class="flex items-center justify-between mb-3 px-1">\n                <span class="flex items-center gap-2 text-xs font-bold"><span class="h-2 w-2 rounded-full" style="background:${col.dot}"></span>${col.title}</span>\n                <span class="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-300">${colTasks.length}</span>\n              </div>\n              <div class="space-y-2 flex-1">\n                ${colTasks.length ? colTasks.map(t => renderTaskCard(t, true)).join(\'\') : \'<p class="py-8 text-center text-xs text-slate-400">Drop tasks here</p>\'}\n              </div>\n            </div>`;',
    'return `<div class="kanban-col flex flex-col rounded-xl bg-tf-secondary p-3 min-h-[260px]" data-status="${col.id}">\n              <div class="flex items-center justify-between mb-3 px-1">\n                <span class="flex items-center gap-2 text-xs font-bold"><span class="h-2 w-2 rounded-full" style="background:${col.dot}"></span>${col.title}</span>\n                <span class="rounded-full bg-tf-elevated px-2 py-0.5 text-[11px] font-semibold tabular-nums text-tf-muted">${colTasks.length}</span>\n              </div>\n              <div class="space-y-2 flex-1">\n                ${colTasks.length ? colTasks.map(t => renderTaskCard(t, true)).join(\'\') : \'<p class="py-8 text-center text-xs text-tf-faint">Drop tasks here</p>\'}\n              </div>\n            </div>`;'
  ],
  [
    "list.innerHTML = '<p class=\"text-xs text-slate-400\">No subtasks yet.</p>';",
    "list.innerHTML = '<p class=\"text-xs text-tf-faint\">No subtasks yet.</p>';"
  ],
  [
    `<div class="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/80">
            <label class="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
              <input type="checkbox" data-sub-toggle="\${s.id}" \${s.done ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600">`,
    `<div class="flex items-center justify-between gap-2 rounded-lg bg-tf-elevated px-2.5 py-1.5">
            <label class="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
              <input type="checkbox" data-sub-toggle="\${s.id}" \${s.done ? 'checked' : ''} class="rounded border-tf-border text-tf-accent">`
  ],
];

for (const [from, to] of jsReplacements) {
  if (!html.includes(from)) {
    console.warn('MISSING JS pattern:', from.slice(0, 100).replace(/\n/g, ' '));
  } else {
    html = html.split(from).join(to);
  }
}

// Remaining leftover light/dark duals (catch-all cleanup for common leftovers)
const leftovers = [
  [/hover:bg-slate-100 dark:hover:bg-slate-800/g, 'hover:bg-tf-hover'],
  [/text-slate-500 dark:text-slate-400/g, 'text-tf-muted'],
  [/text-slate-600 dark:text-slate-300/g, 'text-tf-muted'],
  [/border-slate-200 dark:border-slate-800/g, 'border-tf-border'],
  [/border-slate-200 dark:border-slate-700/g, 'border-tf-border'],
  [/bg-white dark:bg-slate-900/g, 'bg-tf-surface'],
  [/bg-slate-50 dark:bg-slate-800/g, 'bg-tf-input'],
  [/text-indigo-600 dark:text-indigo-400/g, 'text-tf-accent'],
  [/pointer-events-none absolute left-2\.5 top-1\/2 -translate-y-1\/2 h-3\.5 w-3\.5 text-slate-400/g, 'pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-tf-faint'],
];

for (const [re, to] of leftovers) {
  html = html.replace(re, to);
}

// Project swatches: lean into accent family a bit
html = html.replace(
  "const PROJECT_SWATCHES = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];",
  "const PROJECT_SWATCHES = ['#8B5CF6', '#34D399', '#FBBF24', '#F472B6', '#60A5FA', '#A78BFA'];"
);

fs.writeFileSync(file, html);
console.log('Wrote', file);
console.log('Remaining bg-white:', (html.match(/bg-white/g) || []).length);
console.log('Remaining dark:', (html.match(/dark:/g) || []).length);
console.log('tf- classes sample count:', (html.match(/tf-/g) || []).length);
