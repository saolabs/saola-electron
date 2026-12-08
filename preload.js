'use strict';
// The only thing the page may call: three functions that keep the login tokens in the main process.
// @saolabs/client finds `window.saolaSecureStorage` (ElectronSafeStorage) and uses it for the bearer session.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('saolaSecureStorage', {
    get: key => ipcRenderer.invoke('saola:secure-get', key),
    set: (key, value) => ipcRenderer.invoke('saola:secure-set', key, value),
    delete: key => ipcRenderer.invoke('saola:secure-delete', key),
});
