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

/** Número peruano de 9 dígitos → 51XXXXXXXXX. Si ya trae código de país, se respeta. */
export function numeroWhatsApp(celular?: string | null) {
  const d = (celular ?? '').replace(/\D/g, '')
  if (d.length === 9 && d.startsWith('9')) return '51' + d
  if (d.length >= 11) return d
  return null
}
export function enlaceWhatsApp(celular: string | null | undefined, mensaje: string) {
  const n = numeroWhatsApp(celular)
  const texto = encodeURIComponent(mensaje)
  return n ? `https://wa.me/${n}?text=${texto}` : `https://wa.me/?text=${texto}`
}

/** Copia texto al portapapeles (true si se pudo). */
export async function copiar(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true } catch { return false }
}
