// Puente seguro entre el programa y las páginas: solo expone estas funciones.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('miorbita', {
  plataforma: 'escritorio',
  abrir: (id) => ipcRenderer.invoke('miorbita:abrir', id),
  irAlInicio: () => ipcRenderer.invoke('miorbita:inicio'),
  estado: () => ipcRenderer.invoke('miorbita:estado'),
  alActualizar: (fn) => {
    const f = (_e, datos) => fn(datos)
    ipcRenderer.on('miorbita:actualizacion', f)
    return () => ipcRenderer.removeListener('miorbita:actualizacion', f)
  },
})
