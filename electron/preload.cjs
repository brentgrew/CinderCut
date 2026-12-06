const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cinderElectron', {
  isElectron: true,
  getDesktopSources: (types) => ipcRenderer.invoke('get-desktop-sources', types),
});
