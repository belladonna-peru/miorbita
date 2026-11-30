import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Crea el hook useDatos de una app: lee datos y los vuelve a leer cuando la base avisa un cambio.
 * Mientras recarga conserva el resultado anterior (sin parpadeos).
 */
export function hacerUseDatos(suscribir: (f: () => void) => () => void) {
  return function useDatos<T>(leer: () => Promise<T>, deps: unknown[] = []) {
    const [datos, setDatos] = useState<T | undefined>(undefined)
    const [error, setError] = useState<Error | null>(null)
    const fn = useRef(leer)
    fn.current = leer
    const cargar = useCallback(() => {
      let vivo = true
      fn.current().then((d) => { if (vivo) { setDatos(d); setError(null) } }).catch((e) => { if (vivo) setError(e) })
      return () => { vivo = false }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)
    useEffect(() => {
      let cancelar = cargar()
      const quitar = suscribir(() => { cancelar(); cancelar = cargar() })
      return () => { cancelar(); quitar() }
    }, [cargar])
    return { datos, error, cargando: datos === undefined && !error }
  }
}

/** Avisador de cambios: cada app tiene el suyo. */
export function crearAvisador() {
  const oyentes = new Set<() => void>()
  return {
    suscribir: (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } },
    avisar: () => oyentes.forEach((f) => f()),
  }
}
