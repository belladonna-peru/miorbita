import { useEffect, useState } from 'react'

/** Rutas por "#": funcionan igual en la web, en el programa de escritorio y en Android. */
export type Ruta = 'resumen' | 'avisos' | 'cobros' | 'espacios' | 'inquilinos' | 'lecturas' | 'mantenimiento' | 'gastos' | 'reportes' | 'mas'
const RUTAS: Ruta[] = ['resumen', 'avisos', 'cobros', 'espacios', 'inquilinos', 'lecturas', 'mantenimiento', 'gastos', 'reportes', 'mas']

const leer = (): Ruta => {
  const r = window.location.hash.replace(/^#\/?/, '').split('?')[0] as Ruta
  return RUTAS.includes(r) ? r : 'resumen'
}

export function useRuta() {
  const [ruta, setRuta] = useState<Ruta>(leer)
  useEffect(() => {
    const f = () => { setRuta(leer()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return ruta
}
export const ir = (r: Ruta) => { window.location.hash = `/${r}` }
