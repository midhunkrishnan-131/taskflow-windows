const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskflowDesktop', {
  loadState: () => ipcRenderer.invoke('load-state'),
  saveState: (state) => ipcRenderer.invoke('save-state', state),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  onQuickAdd: (callback) => ipcRenderer.on('quick-add', () => callback())
});
