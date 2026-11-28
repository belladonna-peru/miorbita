import { useEffect, useRef, useState, useCallback } from 'react'
import { suscribir } from '../db/datos'

/**
 * Lee datos y los vuelve a leer cuando algo cambia en la base.
 * Mientras recarga conserva el resultado anterior (sin parpadeos).
 */
export function useDatos<T>(leer: () => Promise<T>, deps: unknown[] = []) {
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
