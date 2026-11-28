# Taskflow (Windows Desktop)

To-Do + Focus Timer + Expense Tracker — an Electron desktop app for Windows 10/11.

Tasks, projects, a kanban board, Pomodoro-style focus sessions, and a local expense dashboard in one dark-themed workspace. Data stays on your machine; no cloud account required.

## Live demo & downloads

| | |
|---|---|
| **Live demo** (browser) | [https://midhunkrishnan-131.github.io/taskflow-windows/](https://midhunkrishnan-131.github.io/taskflow-windows/) |
| **Try the app UI** | [https://midhunkrishnan-131.github.io/taskflow-windows/app/](https://midhunkrishnan-131.github.io/taskflow-windows/app/) |
| **Windows installer** | [Latest Release](https://github.com/midhunkrishnan-131/taskflow-windows/releases/latest) |

The browser demo runs the same HTML/JS UI with `localStorage` persistence. Desktop-only features (system tray, global shortcut, AppData sync, native toasts) need the Windows build.

## Features

- **Tasks & projects** — create, organize, prioritize, and track work with subtasks
- **Kanban board** — drag-and-drop list/board views for workflow status
- **Focus timer** — Pomodoro-style focus/break sessions tied to a selected task
- **Expense tracker** — dashboard for income, expenses, budgets, and charts
- **Dark theme** — graphite UI tuned for long desktop sessions
- **System tray** — minimize to tray; reopen from the tray icon
- **Global shortcut** — `Ctrl+Shift+T` for Quick Add from anywhere
- **Native notifications** — Windows toasts when a focus or break timer completes
- **Export / import** — backup or restore your data as JSON
- **Local persistence** — autosave to AppData (survives app updates)

## Screenshots

_Add screenshots here after capturing the app UI (tasks, board, focus timer, expenses)._

## Prerequisites

- [Node.js LTS](https://nodejs.org/) (v18 or newer recommended)
- Windows 10 or Windows 11

## Quick start

```bash
npm install
npm start
```

Or double-click **`run-dev.bat`** (installs dependencies if needed, then launches Electron).

## Build for Windows

```bash
npm run build:win
```

Or double-click **`build-windows.bat`**.

Outputs land in **`dist/`**:

| Artifact | Description |
|---|---|
| `Taskflow Setup 1.0.0.exe` | NSIS installer (desktop + Start Menu shortcuts) |
| `Taskflow 1.0.0.exe` | Portable executable (no install) |

You can also build only the portable target:

```bash
npm run build:portable
```

## Install (end users)

1. Download or build **`Taskflow Setup *.exe`**.
2. Run the installer and choose an install folder if prompted.
3. Launch Taskflow from the Desktop or Start Menu shortcut.
4. Optional: pin Taskflow to the taskbar for one-click access.

Your data is stored separately from the program files, so reinstalling or updating the app does not wipe tasks or expenses.

See `Taskflow-Install-Guide.html` for a plain-language walkthrough.

## Project structure

```
taskflow-windows-app/
├── main.js                 # Electron main process (window, tray, IPC, persistence)
├── preload.js              # Secure bridge to the renderer
├── package.json            # App metadata + electron-builder config
├── run-dev.bat             # Dev launcher for Windows
├── build-windows.bat       # One-click Windows build
├── assets/                 # App icons (.ico / .png)
├── docs/                   # GitHub Pages site (landing + browser demo)
├── scripts/                # Dev helpers (Electron path fix, theme tools)
└── src/
    ├── index.html          # App UI (HTML + Tailwind + vanilla JS)
    ├── expense-dashboard.js
    └── vendor/             # Bundled Chart.js, Lucide, Tailwind, confetti
```

## Tech stack

- **Electron** — desktop shell
- **HTML / Tailwind CSS / vanilla JS** — UI and app logic
- **Chart.js** — expense charts
- **Lucide** — icons
- **electron-builder** — Windows NSIS + portable builds

## Data storage

Taskflow writes local JSON under your Windows user profile (Electron `userData`), typically:

```text
%APPDATA%\Taskflow\taskflow-data.json
```

Window size/position may also be saved alongside it. Nothing is uploaded to a cloud service.

## License

[MIT](LICENSE)
