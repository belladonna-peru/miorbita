import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { gsap } from 'gsap'
import { useA11y } from '../lib/a11y'

/** Botón magnético: se acerca al puntero con física de resorte. */
export function Magnetic({ children, className = '', onClick, strength = 0.35, bg, ...rest }: {
  children: ReactNode; className?: string; onClick?: () => void; strength?: number; bg?: string; 'aria-label'?: string
}) {
  const { motionOK } = useA11y()
  const x = useSpring(0, { stiffness: 260, damping: 16 })
  const y = useSpring(0, { stiffness: 260, damping: 16 })
  const move = (e: MouseEvent<HTMLButtonElement>) => {
    if (!motionOK) return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left - r.width / 2) * strength)
    y.set((e.clientY - r.top - r.height / 2) * strength)
  }
  return (
    <motion.button
      data-cursor="grow"
      onMouseMove={move}
      onMouseLeave={() => { x.set(0); y.set(0) }}
      whileTap={{ scale: 0.94 }}
      style={{ x, y, background: bg }}
      onClick={onClick}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

/** Cursor propio (solo con mouse): punto + aro con retraso de resorte que crece sobre elementos interactivos. */
export function Cursor() {
  const { motionOK } = useA11y()
  const [fine, setFine] = useState(false)
  const [grow, setGrow] = useState(false)
  const x = useMotionValue(-100), y = useMotionValue(-100)
  const rx = useSpring(x, { stiffness: 350, damping: 30 }), ry = useSpring(y, { stiffness: 350, damping: 30 })
  useEffect(() => {
    const mq = matchMedia('(pointer: fine)')
    setFine(mq.matches)
    const move = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY)
      const t = e.target as HTMLElement | null
      setGrow(!!t?.closest('button, a, [data-cursor="grow"], input'))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [x, y])
  if (!fine || !motionOK) return null
  return (
    <>
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold" style={{ x, y }} />
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold/70 mix-blend-difference"
        style={{ x: rx, y: ry }} animate={{ width: grow ? 56 : 30, height: grow ? 56 : 30, opacity: grow ? 1 : 0.6 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} />
    </>
  )
}

/** Tipografía cinética: cada palabra sube con desenfoque y escalonado (GSAP). */
export function SplitWords({ text, className = '', accent = [] as number[], accentClass = 'text-gold', delay = 0 }: {
  text: string; className?: string; accent?: number[]; accentClass?: string; delay?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const { motionOK } = useA11y()
  useLayoutEffect(() => {
    if (!motionOK || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-w]', { yPercent: 110, rotate: 4, opacity: 0, filter: 'blur(8px)', duration: 1, ease: 'expo.out', stagger: 0.07, delay })
    }, ref)
    return () => ctx.revert()
  }, [motionOK, delay])
  return (
    <span ref={ref} className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span data-w className={`inline-block ${accent.includes(i) ? accentClass : ''}`}>{w}&nbsp;</span>
        </span>
      ))}
    </span>
  )
}

/** Número que cuenta con resorte cuando cambia (precios, totales). */
export function AnimatedNumber({ value, decimals = 2, prefix = 'S/ ' }: { value: number; decimals?: number; prefix?: string }) {
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) => prefix + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    const c = animate(mv, value, { type: 'spring', stiffness: 90, damping: 18 })
    return () => c.stop()
  }, [value, mv])
  return <motion.span aria-live="polite">{text}</motion.span>
}

/** Luz que sigue al puntero dentro de una tarjeta, sin re-render (escribe variables CSS). */
export function spotlight(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/** Inclinación 3D según la posición del puntero. */
export function useTilt(max = 10) {
  const rx = useSpring(0, { stiffness: 180, damping: 16 })
  const ry = useSpring(0, { stiffness: 180, damping: 16 })
  const { motionOK } = useA11y()
  return {
    style: { rotateX: rx, rotateY: ry, transformPerspective: 900 },
    onMouseMove: (e: MouseEvent<HTMLElement>) => {
      if (!motionOK) return
      const r = e.currentTarget.getBoundingClientRect()
      ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2)
      rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2)
    },
    onMouseLeave: () => { rx.set(0); ry.set(0) },
  }
}

export function Icon({ d, size = 22, className = '' }: { d: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={className}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const ICONS = {
  fin: 'M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 14h2',
  ren: 'M4 21V5l8-2v18M12 21V9l8 3v9M8 8v.01M8 12v.01M8 16v.01',
  com: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  fam: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  a11y: 'M12 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5 8l7 1.5L19 8M12 9.5V14m0 0l-3 7m3-7l3 7',
  speaker: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  check: 'M5 12l5 5L20 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
}
