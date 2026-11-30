import { useEffect, useState } from 'react'

/** Rutas por "#": funcionan igual en la web, en el programa de escritorio y en Android. */
export function hacerRutas<R extends string>(rutas: readonly R[], inicio: R) {
  const leer = (): R => {
    const r = window.location.hash.replace(/^#\/?/, '').split('?')[0] as R
    return rutas.includes(r) ? r : inicio
  }
  function useRuta() {
    const [ruta, setRuta] = useState<R>(leer)
    useEffect(() => {
      const f = () => { setRuta(leer()); window.scrollTo({ top: 0 }) }
      window.addEventListener('hashchange', f)
      return () => window.removeEventListener('hashchange', f)
    }, [])
    return ruta
  }
  const ir = (r: R) => { window.location.hash = `/${r}` }
  return { useRuta, ir }
}
