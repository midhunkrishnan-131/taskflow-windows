# Taskflow architecture

Taskflow is an Electron desktop app. The main process owns the window, tray, global shortcut, and JSON files on disk. The renderer is a static HTML page with vanilla JavaScript. A preload script is the only bridge between those two sides. A separate copy of the UI under `docs/` runs in a normal browser and keeps its data in `localStorage`.

This document describes behaviour that is present in the repository source.

## Process split

```mermaid
flowchart LR
  subgraph mainProc ["Main process"]
    mainJs["main.js"]
    tray["Tray and window"]
    shortcut["globalShortcut CommandOrControl+Shift+T"]
    ipc["ipcMain handlers"]
    disk["userData JSON files"]
  end

  subgraph preloadProc ["Preload"]
    preloadJs["preload.js"]
    api["window.taskflowDesktop"]
  end

  subgraph rendererProc ["Renderer"]
    html["src/index.html"]
    expense["src/expense-dashboard.js"]
    vendor["src/vendor scripts"]
    ls["localStorage taskflow_state_v1"]
  end

  mainJs --> tray
  mainJs --> shortcut
  mainJs --> ipc
  ipc --> disk
  mainJs -->|"loadFile src/index.html"| html
  mainJs -->|"webPreferences.preload"| preloadJs
  preloadJs --> api
  api -->|"contextBridge"| html
  html --> expense
  html --> vendor
  html --> ls
  html -->|"loadState / saveState / notify / onQuickAdd"| api
  api -->|"ipcRenderer"| ipc
  shortcut -->|"quick-add"| html
```

| Layer | File | Role |
|---|---|---|
| Main | `main.js` | Creates the window and tray, registers the shortcut, handles IPC, reads and writes JSON under Electron `userData` |
| Preload | `preload.js` | Exposes `window.taskflowDesktop` with `contextBridge` |
| Renderer | `src/index.html` | UI, in-memory state, `localStorage`, and the desktop sync script |
| Expense UI | `src/expense-dashboard.js` | Factory `window.TaskflowExpenseDashboard` used by the renderer |
| Vendored UI libs | `src/vendor/` | Tailwind, Lucide, Chart.js, and canvas-confetti copied into the tree |
| Browser demo | `docs/` | Landing page plus a browser copy of the UI that persists with `localStorage` |

`package.json` sets `"main": "main.js"`. The packaged file list is `main.js`, `preload.js`, `src/**/*`, and `assets/**/*`.

## Main process (`main.js`)

On startup the process requests a single-instance lock with `app.requestSingleInstanceLock()`. If the lock is not granted, it calls `app.quit()` and returns. A later `second-instance` event restores, shows, and focuses the existing window.

When Electron is ready, `main.js`:

1. Sets the app user model id to `com.taskflow.desktop`.
2. Creates the browser window.
3. Creates the tray.
4. Registers the global shortcut `CommandOrControl+Shift+T`.

On `will-quit` it calls `globalShortcut.unregisterAll()`. On `window-all-closed`, it quits when `process.platform` is not `darwin`.

### Window

`createWindow()` loads bounds from `window-state.json`, then opens a `BrowserWindow` with:

- restored `width`, `height`, `x`, and `y` when those values are usable
- `minWidth` 820 and `minHeight` 560
- title `Taskflow`
- icon `assets/icon.png`
- `autoHideMenuBar: true`
- `backgroundColor: '#09090B'`
- `preload` pointing at `preload.js`
- `contextIsolation: true`
- `nodeIntegration: false`

The window loads `src/index.html` with `loadFile`.

`loadBounds()` reads `window-state.json` from `userData`. It accepts the saved bounds only when `width >= 800`, `height >= 540`, and `isOnScreen()` is true. Otherwise it returns `{ width: 1220, height: 800 }`. `isOnScreen()` treats missing `x` or `y` as on-screen. When coordinates exist, it requires the window to overlap a display work area with an 80-pixel margin.

`saveBounds()` writes `win.getBounds()` to `window-state.json` on `resize` and `move`. It skips the write when the window is minimized or maximized.

Closing the window is intercepted. If `isQuitting` is false and a tray exists, the close event is cancelled and the window is hidden.

### Tray

`createTray()` builds a 16×16 tray icon from `assets/icon.png` and sets the tooltip `Taskflow — To-Do & Focus Workspace`.

The context menu has:

- **Open Taskflow** — show and focus the window
- **Quick Add Task (Ctrl+Shift+T)** — show and focus the window, then send `quick-add` to the renderer
- **Quit Taskflow** — set `isQuitting` and call `app.quit()`

A click or double-click on the tray icon restores the window if it is minimized, then shows and focuses it.

### Global shortcut

`CommandOrControl+Shift+T` toggles the window:

- If the window is visible and focused, it is hidden.
- Otherwise the window is shown and focused, and the main process sends `quick-add` to the renderer.

The tray menu label names this shortcut `Ctrl+Shift+T`.

### IPC and files

Two JSON paths are built from `app.getPath('userData')`:

| File | Purpose |
|---|---|
| `taskflow-data.json` | Application state written by the `save-state` handler |
| `window-state.json` | Window bounds written by `saveBounds()` |

The renderer comment and the README describe the Windows location of the state file as `%APPDATA%\Taskflow\taskflow-data.json`. The main process itself always joins the filename onto `app.getPath('userData')`.

IPC handlers:

| Channel | Direction | Behaviour |
|---|---|---|
| `load-state` | `ipcMain.handle` | If `taskflow-data.json` exists, parse and return it. On a missing file or parse error, return `null`. |
| `save-state` | `ipcMain.handle` | Write the received state with `JSON.stringify(state, null, 2)`. Return `true` on success and `false` on failure. |
| `notify` | `ipcMain.on` | If `Notification.isSupported()`, show a notification. Title defaults to `Taskflow`; body defaults to an empty string. |
| `quick-add` | main → renderer | Sent with `webContents.send` from the tray Quick Add item and from the global shortcut when the window is shown. |

## Preload bridge (`preload.js`)

`preload.js` uses `contextBridge.exposeInMainWorld('taskflowDesktop', …)` and exposes four functions:

| API | Implementation |
|---|---|
| `loadState()` | `ipcRenderer.invoke('load-state')` |
| `saveState(state)` | `ipcRenderer.invoke('save-state', state)` |
| `notify(title, body)` | `ipcRenderer.send('notify', { title, body })` |
| `onQuickAdd(callback)` | `ipcRenderer.on('quick-add', () => callback())` |

The renderer talks to the main process only through this object. With `contextIsolation` enabled and `nodeIntegration` disabled, page scripts do not receive Node or Electron APIs directly.

## Renderer (`src/`)

`src/index.html` is a single page: markup, CSS custom properties, Tailwind configuration, and the application script. It loads these files from `src/`:

- `vendor/tailwind.3.4.17.js`
- `vendor/lucide.min.js`
- `vendor/chart.umd.js`
- `expense-dashboard.js`

The page holds one in-memory `state` object. Views include task lists, a kanban board, projects, a focus timer, and an expenses workspace. Theme, layout, filters, search, and sort live on the same state object.

### Local state

The storage key is `taskflow_state_v1`.

`loadState()` reads that key from `localStorage`. A valid payload must have `tasks` and `projects` arrays. The loader merges the payload onto `defaultState`, then keeps the saved expenses, budgets, recurring items, monthly budget, and expense UI. It also runs a one-time dark-theme migration when `themeBlackV1` is not `true`, and calls `TaskflowExpenseDashboard.migrate` when that factory is present.

If nothing valid is stored, the page starts from a deep copy of `defaultState`, which includes sample projects, tasks, and expenses.

`saveState()` stamps `state.updatedAt` and writes the whole state object to `localStorage`.

On load, if `normalizeBulletNotesToSubtasks(state)` changes any task, the page saves immediately. That helper turns bullet-like notes into subtasks when a task has no subtasks yet.

### Desktop sync script

A second script at the bottom of `src/index.html` runs only when `window.taskflowDesktop` exists.

1. It calls `api.loadState()`.
2. It compares the file payload with the current `localStorage` payload. A payload is usable when it has `tasks` and `projects` arrays.
3. If the file payload is usable and is newer than `localStorage` (or `localStorage` is unusable), it may apply the dark-theme migration, write the file payload into `localStorage`, and reload the page.
4. If the file payload is unusable and `localStorage` is usable, it calls `api.saveState` with the local payload.
5. If the local payload already has `themeBlackV1 === true` and the file payload does not, it writes the local payload back through `api.saveState`.

After that startup sync, the script replaces `Storage.prototype.setItem`. When the key is `taskflow_state_v1`, it still writes `localStorage`, then parses the value and calls `api.saveState`.

The same script watches `#toast-msg` with a `MutationObserver`. When the toast text includes `Focus session complete` or `Break finished`, it calls `api.notify('Taskflow Focus Timer', text)`.

`api.onQuickAdd` focuses the task quick-add field. If the expenses view is visible, it focuses the transaction title when that modal is open, or clicks `#expense-dashboard [data-ex-add-tx]`.

### Expense dashboard

`src/expense-dashboard.js` assigns `window.TaskflowExpenseDashboard`. The renderer constructs the dashboard with accessors for state, `saveState`, toast, money formatting, and dates. Chart.js is used through `global.Chart` when a canvas is present. Lucide icons are refreshed with `lucide.createIcons()` after dashboard renders.

`TaskflowExpenseDashboard.migrate` normalizes expenses, budgets, and related fields on the shared state object. Expense edits call the same `saveState` used by the task UI, so they follow the same `localStorage` path and, in the desktop app, the same AppData sync.

## Vendored libraries

Libraries are committed as static files. The desktop page and the browser demo each have their own `vendor/` folder. Matching files in `src/vendor/` and `docs/app/vendor/` are byte-identical.

| File | What the file header or name records | Loaded by `src/index.html` | Loaded by `docs/app/index.html` |
|---|---|---|---|
| `tailwind.3.4.17.js` | Filename identifies Tailwind 3.4.17 | Yes | Yes |
| `lucide.min.js` | `lucide v0.460.0` | Yes | Yes |
| `chart.umd.js` | `Chart.js v4.4.7` | Yes | Yes |
| `confetti.browser.min.js` | `canvas-confetti@1.9.3` | File is present in `src/vendor/`; `src/index.html` does not load it | Yes |

`src/index.html` configures Tailwind with `darkMode: 'class'` and maps `tf` colors to the `--tf-*` CSS variables defined in the page.

## Browser demo (`docs/`)

`docs/index.html` is a static landing page. It links to `app/` for the live UI.

`docs/app/index.html` is a browser copy of the workspace UI. It shows a banner that says the demo saves data in the browser only. It loads Tailwind, Lucide, canvas-confetti, Chart.js, and `docs/app/expense-dashboard.js`. `docs/app/expense-dashboard.js` matches `src/expense-dashboard.js`.

The demo uses the same `taskflow_state_v1` key and the same `loadState` / `saveState` `localStorage` flow. The desktop bridge script is still in the page, and it returns immediately when `window.taskflowDesktop` is missing. In a normal browser that object is absent, so the demo never calls the Electron IPC handlers and never writes `taskflow-data.json`.

`docs/app/index.html` and `src/index.html` are separate files. The desktop page renders subtasks on task cards and can convert bullet-like notes into subtasks. The demo page loads confetti and calls it when a kanban drop marks a task done, and when a high-priority task is toggled to done.

The repository root also contains `index.html`. `main.js` loads `src/index.html`, and the electron-builder file list does not include the root `index.html`.

## Persistence summary

```mermaid
flowchart TD
  ui["Renderer state object"]
  ls["localStorage key taskflow_state_v1"]
  bridge["taskflowDesktop.saveState / loadState"]
  file["userData/taskflow-data.json"]
  bounds["userData/window-state.json"]

  ui -->|"saveState"| ls
  ls -->|"setItem hook in desktop app"| bridge
  bridge --> file
  file -->|"startup loadState"| bridge
  bridge -->|"newer file payload"| ls
  mainWin["main.js window resize/move"] --> bounds
```

| Runtime | Working copy | Durable copy |
|---|---|---|
| Desktop app | In-memory `state`, mirrored to `localStorage` | `taskflow-data.json` under Electron `userData`, plus `window-state.json` for bounds |
| Browser demo | In-memory `state` | `localStorage` only |

Export and import in the renderer read and write a JSON backup through the page’s download and file-input controls. That path is separate from the AppData autosave.

## Scripts

### `scripts/fix-electron-path.js`

`package.json` runs this file as `postinstall`. It looks under `node_modules/electron`. If `path.txt` exists, it rewrites the file with carriage returns and newlines removed. If `index.js` still contains the original `readFileSync(pathFile, 'utf-8')` line, it replaces that line with a version that also strips `\r` and `\n` and trims the result.

`run-dev.bat` also runs `node scripts\fix-electron-path.js` before `npm start`.

### `scripts/verify-theme-cdp.js` and `scripts/verify-modal-cdp.js`

These scripts talk to the Chrome DevTools Protocol. Each one:

1. Requires the `ws` and `http` modules.
2. GETs `http://127.0.0.1:9222/json`.
3. Opens the first target whose `type` is `page`.
4. Enables `Runtime` and `Page`.
5. Evaluates page JavaScript and writes PNG screenshots under `dist/`.

`verify-theme-cdp.js` creates `dist/` if needed. It reads computed theme values, checks whether `document.documentElement` has the `dark` class, reads `theme` from `localStorage` key `taskflow_state_v1`, counts near-white backgrounds, then captures the all-tasks view, the task modal, the board layout, the expenses view, and the project modal.

`verify-modal-cdp.js` opens the All Tasks view, finds the first task id in `localStorage` key `taskflow_state_v1`, opens that task’s edit control, records whether `#task-modal` is visible, and writes `dist/theme-verify-modal.png`.

Neither script is listed in `package.json` `scripts`. `package.json` also does not declare a `ws` dependency. The repository does not record the command used to start Electron with a debugger on port 9222.

### Other helpers

`scripts/apply-black-theme.js` is a one-shot transform that rewrites `src/index.html` design tokens and related class names. It is not part of app startup.

`package.json` scripts that do start or package the app:

| Script | Command |
|---|---|
| `start` | `electron .` |
| `build:win` | `electron-builder --win` |
| `build:portable` | `electron-builder --win portable` |

Windows builds are configured for NSIS and portable x64 targets, with output in `dist/`.
