// Ventana de inicio: abre cada app en su ventana y muestra el estado de las actualizaciones.
const h = new Date().getHours()
document.getElementById('hola').textContent = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'

document.querySelectorAll('button[data-app]').forEach((b) => b.addEventListener('click', () => window.miorbita?.abrir(b.dataset.app)))

const TEXTOS = {
  'buscando': ['Buscando actualizaciones…', ''],
  'al-dia': ['Tienes la última versión ✓', 'ok'],
  'sin-internet': ['Sin internet: todo sigue funcionando', ''],
  'desarrollo': ['Modo desarrollo', ''],
}
function mostrar(a) {
  const el = document.getElementById('actualizacion')
  if (!a) return
  if (a.estado === 'descargando') { el.textContent = `Descargando versión nueva${a.progreso != null ? ` (${a.progreso}%)` : ''}…`; el.className = 'nueva'; return }
  if (a.estado === 'lista') { el.textContent = `Versión ${a.version} lista: se instala al cerrar`; el.className = 'nueva'; return }
  const [t, c] = TEXTOS[a.estado] ?? ['', '']
  el.textContent = t; el.className = c
}

if (window.miorbita) {
  window.miorbita.estado().then((e) => { document.getElementById('version').textContent = `MiÓrbita ${e.version}`; mostrar(e.actualizacion) })
  window.miorbita.alActualizar(mostrar)
}
