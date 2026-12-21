'use strict';
const { contextBridge, ipcRenderer } = require('electron');

// 事件订阅统一返回解绑函数；回调异常隔离，绝不让坏回调把 IPC 监听器打崩/泄漏
function subscribe(channel, cb) {
  if (typeof cb !== 'function') return () => { };
  const listener = (_e, payload) => {
    try { cb(payload); } catch (err) { console.error('[sky] listener error', channel, err); }
  };
  ipcRenderer.on(channel, listener);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld('sky', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:update', patch),
  fetchWeather: (lat, lon, name, code) => ipcRenderer.invoke('weather:get', { lat, lon, name, code }),
  fetchArchive: (lat, lon) => ipcRenderer.invoke('weather:archive', { lat, lon }),
  radarFrames: () => ipcRenderer.invoke('radar:frames'),
  cityCurrent: (lat, lon, name, code) => ipcRenderer.invoke('city:current', { lat, lon, name, code }),
  savePng: (dataURL) => ipcRenderer.invoke('png:save', dataURL),
  geoSearch: (q) => ipcRenderer.invoke('geo:search', q),
  geoReverse: (lat, lon, fallbackName) => ipcRenderer.invoke('geo:reverse', { lat, lon, fallbackName }),
  ipLocate: () => ipcRenderer.invoke('geo:iplocate'),
  winAction: (act, arg) => ipcRenderer.invoke('win:action', act, arg),
  winDrag: (sx, sy) => ipcRenderer.send('win:drag', sx, sy),
  winDragEnd: () => ipcRenderer.send('win:drag-end'),
  openExternal: (url) => ipcRenderer.invoke('ext:open', url),
  version: () => ipcRenderer.invoke('app:version'),
  updateCheck: () => ipcRenderer.invoke('update:check'),
  updateDownload: () => ipcRenderer.invoke('update:download'),
  updateInstall: () => ipcRenderer.invoke('update:install'),
  onUpdateState: (cb) => subscribe('update:state', cb),
  dockHover: (inside) => ipcRenderer.send('dock:hover', !!inside),
  onDockState: (cb) => subscribe('dock:state', cb),
  trayTemp: (dataURL) => ipcRenderer.send('tray:temp', dataURL),
  trayInfo: (text) => ipcRenderer.send('tray:info', String(text || '').slice(0, 120)),
  onTrayAction: (cb) => subscribe('tray:action', cb),
  copyPng: (dataURL) => ipcRenderer.invoke('png:copy', dataURL),
  notify: (title, body) => ipcRenderer.send('notify', { title, body })
});
