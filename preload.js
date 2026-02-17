const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  getFilesInFolder: (path) => ipcRenderer.invoke('get-files-in-folder', path),
  getFilesWithMetadata: (path) => ipcRenderer.invoke('get-files-with-metadata', path),
  getCover: (filePath) => ipcRenderer.invoke('get-cover', filePath),
  closeWindow: () => ipcRenderer.send('window-close'),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
});
