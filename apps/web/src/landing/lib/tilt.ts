/**
 * Inclinación del celular, compartida por Orbi 3D y Orbi SVG.
 * x: costados (-1 izquierda … 1 derecha) · y: adelante/atrás (-1 … 1), relativo a cómo lo sostienes al empezar.
 */
export const tilt = { x: 0, y: 0, active: false, last: 0 }

type DOE = { requestPermission?: () => Promise<'granted' | 'denied'> }
const getDOE = () => (window as unknown as { DeviceOrientationEvent?: DOE }).DeviceOrientationEvent

let listening = false
let baseBeta: number | null = null

function onOrient(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return
  if (baseBeta === null) baseBeta = Math.max(10, Math.min(80, e.beta))
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  tilt.x = clamp(e.gamma / 30)
  tilt.y = clamp((e.beta - baseBeta) / 30)
  tilt.active = true
  tilt.last = performance.now()
}

function listen() {
  if (listening) return
  listening = true
  window.addEventListener('deviceorientation', onOrient)
}

/** iPhone pide permiso con un toque; Android no. */
export const needsPermission = () => typeof getDOE()?.requestPermission === 'function'
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

/** Empieza a escuchar sin pedir nada (Android y navegadores que lo permiten). */
export function startTilt() {
  if (!getDOE() || needsPermission()) return
  listen()
}

/** Pide permiso (iPhone) desde un toque del usuario y espera la primera lectura. */
export async function requestTilt(): Promise<'ok' | 'denied' | 'blocked'> {
  const DOE = getDOE()
  if (!DOE) return 'blocked'
  try {
    if (needsPermission() && (await DOE.requestPermission!()) !== 'granted') return 'denied'
  } catch { return 'denied' }
  baseBeta = null
  listen()
  return waitForReading()
}

/** Confirma que llegan datos: dentro de un iframe sin permiso de sensores nunca llegan. */
export function waitForReading(ms = 1500): Promise<'ok' | 'blocked'> {
  const t0 = performance.now()
  return new Promise((res) => {
    const check = () => {
      if (tilt.last > t0 - 50 && tilt.active) return res('ok')
      if (performance.now() - t0 > ms) return res('blocked')
      setTimeout(check, 100)
    }
    check()
  })
}

/** ¿Se movió el celular hace poco? */
export const tiltFresh = () => tilt.active && performance.now() - tilt.last < 1200
