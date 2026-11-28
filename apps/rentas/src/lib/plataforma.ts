import { Capacitor } from '@capacitor/core'

/** Dónde corre la app: navegador, programa de escritorio (Electron) o Android. */
export const enAndroid = () => Capacitor.isNativePlatform()
export const enEscritorio = () => typeof window !== 'undefined' && 'miorbita' in window

/** Abre un enlace afuera (WhatsApp, llamada) sin perder la app. */
export function abrirAfuera(url: string) {
  if (url.startsWith('tel:')) { window.location.href = url; return }
  window.open(url, '_blank', 'noopener')
}

/** Guarda un archivo: descarga en web/escritorio; en Android lo comparte (Drive, WhatsApp, correo…). */
export async function guardarArchivo(nombre: string, contenido: string, tipo = 'application/json') {
  if (enAndroid()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const r = await Filesystem.writeFile({ path: nombre, data: contenido, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: nombre, files: [r.uri] })
    return
  }
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = document.createElement('a')
  a.href = url; a.download = nombre
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Dirección de MiÓrbita para el botón "Volver a MiÓrbita". */
export const URL_MIORBITA = (import.meta.env.VITE_MIORBITA_URL as string | undefined) ?? "http://localhost:3000/inicio"
