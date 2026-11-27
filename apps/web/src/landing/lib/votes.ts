import { useCallback, useState } from 'react'

const KEY = 'orbita-votos'
function read(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

/** Votos por la próxima app (se guardan solo en este navegador; en producción van a la API). */
export function useVotes() {
  const [mine, setMine] = useState<string[]>(read)
  const toggle = useCallback((id: string) => {
    setMine((m) => {
      const next = m.includes(id) ? m.filter((x) => x !== id) : [...m, id]
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* sin almacenamiento */ }
      return next
    })
  }, [])
  return { mine, toggle, voted: (id: string) => mine.includes(id) }
}
