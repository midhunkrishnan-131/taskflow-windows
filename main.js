const { app, BrowserWindow, ipcMain, Notification, Tray, Menu, globalShortcut, nativeImage, screen } = require('electron');
const fs = require('fs');
const path = require('path');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  return;
}

let mainWindow = null;
let tray = null;
let isQuitting = false;

const dataFilePath = () => path.join(app.getPath('userData'), 'taskflow-data.json');
const boundsFilePath = () => path.join(app.getPath('userData'), 'window-state.json');

function isOnScreen(bounds) {
  if (typeof bounds.x !== 'number' || typeof bounds.y !== 'number') return true;
  return screen.getAllDisplays().some((display) => {
    const area = display.workArea;
    const margin = 80;
    return bounds.x + bounds.width > area.x + margin
      && bounds.x < area.x + area.width - margin
      && bounds.y + bounds.height > area.y + margin
      && bounds.y < area.y + area.height - margin;
  });
}

function loadBounds() {
  try {
    const raw = fs.readFileSync(boundsFilePath(), 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.width >= 800 && parsed.height >= 540 && isOnScreen(parsed)) return parsed;
  } catch (e) {}
  return { width: 1220, height: 800 };
}

function saveBounds(win) {
  if (!win || win.isMinimized() || win.isMaximized()) return;
  try {
    fs.writeFileSync(boundsFilePath(), JSON.stringify(win.getBounds()), 'utf-8');
  } catch (e) {}
}

function createWindow() {
  const bounds = loadBounds();
  const iconPath = path.join(__dirname, 'assets', 'icon.png');

  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: 820,
    minHeight: 560,
    title: 'Taskflow',
    icon: iconPath,
    autoHideMenuBar: true,
    backgroundColor: '#09090B',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.on('resize', () => saveBounds(mainWindow));
  mainWindow.on('move', () => saveBounds(mainWindow));

  mainWindow.on('close', (event) => {
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'icon.png');
  const trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(trayIcon);
  tray.setToolTip('Taskflow — To-Do & Focus Workspace');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Taskflow',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    {
      label: 'Quick Add Task (Ctrl+Shift+T)',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send('quick-add');
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit Taskflow',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  const showMainWindow = () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  };
  tray.on('click', showMainWindow);
  tray.on('double-click', showMainWindow);
}

// IPC Handlers
ipcMain.handle('load-state', async () => {
  try {
    if (fs.existsSync(dataFilePath())) {
      return JSON.parse(fs.readFileSync(dataFilePath(), 'utf-8'));
    }
  } catch (e) {}
  return null;
});

ipcMain.handle('save-state', async (_event, state) => {
  try {
    fs.writeFileSync(dataFilePath(), JSON.stringify(state, null, 2), 'utf-8');
    return true;
  } catch (e) {
    return false;
  }
});

ipcMain.on('notify', (_event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title: title || 'Taskflow', body: body || '' }).show();
  }
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.taskflow.desktop');
  createWindow();
  createTray();

  globalShortcut.register('CommandOrControl+Shift+T', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible() && mainWindow.isFocused()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('quick-add');
    }
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
