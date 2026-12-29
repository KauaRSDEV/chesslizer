const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld(
  'Mesa',
  {
    nucleo: 'nucleo://app/index.html',
    achados: f => { ipcRenderer.on('achado', (_, c) => f(c)); },
    baixou: f => { ipcRenderer.on('baixou', (_, c) => f(c)); },
    motor: {
      info: () => ipcRenderer.invoke('motor-info'),
      diz: (id, x) => ipcRenderer.send('motor', id, x),
      fecha: () => ipcRenderer.send('motor-fecha'),
      ouve: f => { ipcRenderer.on('motor', (_, m) => f(m)); }
    }
  }
);
