/**
 * MiÓrbita para Windows — proceso principal (Electron).
 *
 * - Una ventana de inicio con tus apps; cada app se abre en su propia ventana.
 * - Las apps se sirven desde el propio programa con la dirección miorbita://<app>/,
 *   así funcionan SIN INTERNET y cada una guarda sus datos aparte (en tu carpeta de usuario).
 * - Con internet, busca versiones nuevas en GitHub, las descarga en segundo plano y avisa.
 */
const { app, BrowserWindow, protocol, shell, ipcMain, dialog, Menu, net } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')

const ESQUEMA = 'miorbita'
const APPS = {
  rentas: { titulo: 'Orbi Rentas', ancho: 1280, alto: 840, color: '#fffaf5' },
  finanzas: { titulo: 'Orbi Finanzas', ancho: 1280, alto: 840, color: '#f7fbf8' },
}

// Carpeta fija para los datos (C:\\Users\\<tú>\\AppData\\Roaming\\MiOrbita). No cambia entre versiones,
// así las actualizaciones nunca tocan tus datos.
app.setName('MiÓrbita')
app.setPath('userData', path.join(app.getPath('appData'), 'MiOrbita'))

// Una sola copia del programa abierta a la vez.
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0) }

protocol.registerSchemesAsPrivileged([{
  scheme: ESQUEMA,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}])

// Dónde están las apps: junto al programa instalado, o en la carpeta del proyecto al desarrollar.
const CARPETA_APPS = app.isPackaged ? path.join(process.resourcesPath, 'apps-web') : path.join(__dirname, '..', 'apps-web')

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.wasm': 'application/wasm', '.data': 'application/octet-stream', '.txt': 'text/plain',
}

function servir() {
  protocol.handle(ESQUEMA, async (peticion) => {
    const url = new URL(peticion.url)
    const raiz = path.join(CARPETA_APPS, url.hostname)
    let archivo = path.normalize(path.join(raiz, decodeURIComponent(url.pathname)))
    // Nadie puede pedir archivos fuera de la carpeta de su app.
    if (!archivo.startsWith(raiz)) return new Response('No permitido', { status: 403 })
    if (!fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) archivo = path.join(raiz, 'index.html')
    if (!fs.existsSync(archivo)) return new Response('No encontrado', { status: 404 })
    const r = await net.fetch(pathToFileURL(archivo).toString())
    const tipo = TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream'
    return new Response(r.body, { status: 200, headers: { 'content-type': tipo, 'cache-control': 'no-cache' } })
  })
}

const ventanas = new Map()
let inicio = null

function proteger(win) {
  // Enlaces externos (WhatsApp, llamadas, webs) se abren fuera del programa.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|tel:|mailto:)/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(`${ESQUEMA}://`)) { e.preventDefault(); if (/^(https?:|tel:|mailto:)/.test(url)) shell.openExternal(url) }
  })
}

function crearInicio() {
  inicio = new BrowserWindow({
    width: 1100, height: 720, minWidth: 380, minHeight: 560, title: 'MiÓrbita', backgroundColor: '#090918', show: false,
    icon: path.join(__dirname, '..', 'recursos', 'icono.png'),
    webPreferences: { preload: path.join(__dirname, 'puente.cjs'), contextIsolation: true, sandbox: true },
  })
  proteger(inicio)
  inicio.once('ready-to-show', () => inicio.show())
  inicio.on('closed', () => { inicio = null })
  inicio.loadURL(`${ESQUEMA}://inicio/index.html`)
}

function abrirApp(id) {
  const conf = APPS[id]
  if (!conf) return
  const abierta = ventanas.get(id)
  if (abierta && !abierta.isDestroyed()) { if (abierta.isMinimized()) abierta.restore(); abierta.focus(); return }
  const win = new BrowserWindow({
    width: conf.ancho, height: conf.alto, minWidth: 380, minHeight: 560, title: conf.titulo, backgroundColor: conf.color, show: false,
    icon: path.join(__dirname, '..', 'recursos', 'icono.png'),
    webPreferences: { preload: path.join(__dirname, 'puente.cjs'), contextIsolation: true, sandbox: true },
  })
  proteger(win)
  win.once('ready-to-show', () => win.show())
  win.on('closed', () => ventanas.delete(id))
  ventanas.set(id, win)
  win.loadURL(`${ESQUEMA}://${id}/index.html`)
}

// ── Actualizaciones automáticas ─────────────────────────────────────────────
let estadoActualizacion = { estado: 'sin-revisar' }
function avisarActualizacion(e) {
  estadoActualizacion = e
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('miorbita:actualizacion', e)
}

function buscarActualizaciones() {
  if (!app.isPackaged) { avisarActualizacion({ estado: 'desarrollo' }); return }
  const { autoUpdater } = require('electron-updater')
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('checking-for-update', () => avisarActualizacion({ estado: 'buscando' }))
  autoUpdater.on('update-not-available', () => avisarActualizacion({ estado: 'al-dia' }))
  autoUpdater.on('update-available', (i) => avisarActualizacion({ estado: 'descargando', version: i.version }))
  autoUpdater.on('download-progress', (p) => avisarActualizacion({ estado: 'descargando', progreso: Math.round(p.percent) }))
  autoUpdater.on('error', () => avisarActualizacion({ estado: 'sin-internet' })) // sin conexión no pasa nada: sigue funcionando
  autoUpdater.on('update-downloaded', async (i) => {
    avisarActualizacion({ estado: 'lista', version: i.version })
    const { response } = await dialog.showMessageBox({
      type: 'info', buttons: ['Reiniciar ahora', 'Más tarde'], defaultId: 0, cancelId: 1,
      title: 'MiÓrbita', message: `La versión ${i.version} está lista`,
      detail: 'Se instala al reiniciar. Tus datos no se tocan. Si eliges «Más tarde», se instalará al cerrar el programa.',
    })
    if (response === 0) autoUpdater.quitAndInstall()
  })
  autoUpdater.checkForUpdates().catch(() => avisarActualizacion({ estado: 'sin-internet' }))
  // Vuelve a revisar cada 4 horas mientras está abierto.
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 4 * 60 * 60 * 1000)
}

ipcMain.handle('miorbita:abrir', (_e, id) => abrirApp(String(id)))
ipcMain.handle('miorbita:estado', () => ({ version: app.getVersion(), actualizacion: estadoActualizacion, apps: Object.keys(APPS) }))
ipcMain.handle('miorbita:inicio', () => { if (inicio) { inicio.show(); inicio.focus() } else crearInicio() })

app.on('second-instance', () => { if (inicio) { if (inicio.isMinimized()) inicio.restore(); inicio.focus() } else crearInicio() })
app.on('window-all-closed', () => app.quit())

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  servir()
  crearInicio()
  setTimeout(buscarActualizaciones, 3000)
  // Para pruebas: MIORBITA_ABRIR=rentas abre esa app al iniciar.
  if (process.env.MIORBITA_ABRIR) abrirApp(process.env.MIORBITA_ABRIR)
})
