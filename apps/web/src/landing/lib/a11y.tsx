import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

type Flags = { big: boolean; contrast: boolean; simple: boolean }
type Ctx = Flags & {
  toggle: (k: keyof Flags) => void
  /** true cuando se pueden usar animaciones pesadas (scroll suave, 3D, pin) */
  motionOK: boolean
  speak: (text: string) => void
}

const A11yCtx = createContext<Ctx | null>(null)

function readStored(): Flags {
  try {
    const raw = localStorage.getItem('orbita-a11y')
    if (raw) return { big: false, contrast: false, simple: false, ...JSON.parse(raw) }
  } catch { /* almacenamiento no disponible */ }
  return { big: false, contrast: false, simple: false }
}

export function A11yProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<Flags>(readStored)
  const [prefersReduced, setPrefersReduced] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setPrefersReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('a11y-big', flags.big)
    el.classList.toggle('a11y-contrast', flags.contrast)
    el.classList.toggle('a11y-simple', flags.simple)
    try { localStorage.setItem('orbita-a11y', JSON.stringify(flags)) } catch { /* nada */ }
  }, [flags])

  const toggle = useCallback((k: keyof Flags) => setFlags((f) => ({ ...f, [k]: !f[k] })), [])

  const speak = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'es-PE'
    u.rate = 0.95
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
  }, [])

  const value = useMemo(
    () => ({ ...flags, toggle, speak, motionOK: !flags.simple && !prefersReduced }),
    [flags, toggle, speak, prefersReduced],
  )
  return <A11yCtx.Provider value={value}>{children}</A11yCtx.Provider>
}

export function useA11y() {
  const ctx = useContext(A11yCtx)
  if (!ctx) throw new Error('useA11y fuera de A11yProvider')
  return ctx
}
