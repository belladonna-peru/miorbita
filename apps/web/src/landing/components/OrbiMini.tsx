import { useEffect, useId, useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import type { Mood } from '../data/content'
import { tilt, tiltFresh } from '../lib/tilt'
import { useA11y } from '../lib/a11y'

type Props = { size?: number; mood?: Mood; follow?: boolean; className?: string; label?: string }

/** Ojos de luz según el ánimo (centrados en 0,0; se dibujan a cada lado del visor). */
function Eye({ mood, side }: { mood: Mood; side: 'L' | 'R' }) {
  const glow = '#c8f7ff'
  switch (mood) {
    case 'celebra': return <path d="M-9 4 Q0 -9 9 4" fill="none" stroke={glow} strokeWidth="5" strokeLinecap="round" />
    case 'sorpresa': return <circle r="8.5" fill={glow} />
    case 'dormido': return <rect x="-9" y="1" width="18" height="4.5" rx="2.25" fill={glow} />
    case 'guino': return side === 'R' ? <rect x="-9" y="-2" width="18" height="4.5" rx="2.25" fill={glow} /> : <rect x="-5" y="-11" width="10" height="22" rx="5" fill={glow} />
    case 'preocupado': return <rect x="-5" y="-8" width="10" height="17" rx="5" fill={glow} transform={`rotate(${side === 'L' ? -24 : 24})`} />
    default: return <rect x="-5" y="-11" width="10" height="22" rx="5" fill={glow} />
  }
}

/** Orbi en SVG: planeta con visor de cristal, ojos de luz y anillo que gira (trazo animado). */
export function OrbiMini({ size = 120, mood = 'feliz', follow = false, className, label = 'Orbi, el asistente de MiÓrbita' }: Props) {
  const id = useId().replace(/:/g, '')
  const ref = useRef<SVGSVGElement>(null)
  const { motionOK } = useA11y()
  const lx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 })
  const ly = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 })

  const lean = useSpring(useMotionValue(0), { stiffness: 120, damping: 14 })
  const lastPtr = useRef(-1e9)

  useEffect(() => {
    if (!follow) return
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      lastPtr.current = performance.now()
      lx.set(Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2))) * 7)
      ly.set(Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2))) * 4)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [follow, lx, ly])

  // Movimiento propio + inclinación del celular: mira a los lados, se ladea y sigue el giro del teléfono.
  useEffect(() => {
    if (!motionOK) return
    let nextGlance = 0
    const id = window.setInterval(() => {
      const now = performance.now()
      if (tiltFresh()) {
        lx.set(tilt.x * 7); ly.set(tilt.y * 4); lean.set(tilt.x * 12)
        return
      }
      lean.set(Math.sin(now / 1300) * 6 + Math.sin(now / 470) * 1.5)
      if (now - lastPtr.current < 2500) return
      if (now > nextGlance) {
        lx.set((Math.random() * 2 - 1) * 8); ly.set((Math.random() * 2 - 1) * 4)
        nextGlance = now + 1500 + Math.random() * 2500
      }
    }, 120)
    return () => clearInterval(id)
  }, [motionOK, lx, ly, lean])

  const spin = motionOK ? { strokeDashoffset: [0, -132] } : {}
  const spinT = { duration: mood === 'celebra' ? 1.4 : mood === 'dormido' ? 14 : 5, repeat: Infinity, ease: 'linear' as const }

  return (
    <motion.svg ref={ref} viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label} className={className}
      style={{ overflow: 'visible', rotate: lean }}
      animate={motionOK ? (mood === 'celebra' ? { y: [0, -12, 0] } : { y: [0, -4, 0] }) : {}}
      transition={{ duration: mood === 'celebra' ? 1.1 : 4.5, repeat: Infinity, ease: 'easeInOut' }}>
      <defs>
        <radialGradient id={`b${id}`} cx="32%" cy="26%" r="85%">
          <stop offset="0" stopColor="#a5b4fc" />
          <stop offset=".3" stopColor="#6366f1" />
          <stop offset=".7" stopColor="#3730a3" />
          <stop offset="1" stopColor="#1e1b4b" />
        </radialGradient>
        <linearGradient id={`v${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1b3a" />
          <stop offset="1" stopColor="#05050f" />
        </linearGradient>
        <filter id={`g${id}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" /></filter>
        <clipPath id={`f${id}`}><rect x="0" y="108" width="200" height="100" /></clipPath>
        <clipPath id={`k${id}`}><rect x="0" y="0" width="200" height="108" /></clipPath>
      </defs>

      {/* anillo trasero */}
      <g transform="rotate(-16 100 108)" clipPath={`url(#k${id})`}>
        <ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fbbf24" strokeOpacity=".35" strokeWidth="3" />
        <motion.ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fde68a" strokeWidth="2" strokeDasharray="2 9" animate={spin} transition={spinT} opacity=".7" />
      </g>

      <circle cx="100" cy="100" r="64" fill="#818cf8" opacity=".18" filter={`url(#g${id})`} />
      <circle cx="100" cy="100" r="60" fill={`url(#b${id})`} />
      <path d="M58 70 A60 60 0 0 1 104 41" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />

      {/* visor */}
      <rect x="52" y="78" width="96" height="44" rx="22" fill={`url(#v${id})`} />
      <rect x="56" y="80" width="88" height="10" rx="5" fill="#fff" opacity=".06" />
      <motion.g style={{ x: lx, y: ly, originY: '100px' }}
        animate={motionOK && mood !== 'dormido' && mood !== 'celebra' ? { scaleY: [1, 1, 0.1, 1] } : {}}
        transition={{ duration: 4.4, times: [0, 0.93, 0.965, 1], repeat: Infinity }}>
        <g filter={`url(#g${id})`} opacity=".9">
          <g transform="translate(80 100)"><Eye mood={mood} side="L" /></g>
          <g transform="translate(120 100)"><Eye mood={mood} side="R" /></g>
        </g>
        <g transform="translate(80 100)"><Eye mood={mood} side="L" /></g>
        <g transform="translate(120 100)"><Eye mood={mood} side="R" /></g>
      </motion.g>

      {/* anillo delantero */}
      <g transform="rotate(-16 100 108)" clipPath={`url(#f${id})`}>
        <ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fbbf24" strokeWidth="4.5" />
        <motion.ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fef3c7" strokeWidth="2.2" strokeDasharray="2 9" animate={spin} transition={spinT} />
      </g>
      {mood === 'dormido' && <text x="152" y="44" fontFamily="var(--font-display)" fontWeight="700" fontSize="18" fill="#a5b4fc">z z</text>}
    </motion.svg>
  )
}
