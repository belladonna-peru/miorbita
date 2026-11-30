import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export type Animo = 'feliz' | 'celebra' | 'sorpresa' | 'guino' | 'preocupado' | 'dormido'

function Ojo({ animo, lado }: { animo: Animo; lado: 'I' | 'D' }) {
  const luz = '#c8f7ff'
  switch (animo) {
    case 'celebra': return <path d="M-9 4 Q0 -9 9 4" fill="none" stroke={luz} strokeWidth="5" strokeLinecap="round" />
    case 'sorpresa': return <circle r="8.5" fill={luz} />
    case 'dormido': return <rect x="-9" y="1" width="18" height="4.5" rx="2.25" fill={luz} />
    case 'guino': return lado === 'D' ? <rect x="-9" y="-2" width="18" height="4.5" rx="2.25" fill={luz} /> : <rect x="-5" y="-11" width="10" height="22" rx="5" fill={luz} />
    case 'preocupado': return <rect x="-5" y="-8" width="10" height="17" rx="5" fill={luz} transform={`rotate(${lado === 'I' ? -24 : 24})`} />
    default: return <rect x="-5" y="-11" width="10" height="22" rx="5" fill={luz} />
  }
}

/** Orbi, el mismo de MiÓrbita: planeta con visor, ojos de luz y anillo que gira. */
export function Orbi({ size = 64, animo = 'feliz', className }: { size?: number; animo?: Animo; className?: string }) {
  const id = useId().replace(/:/g, '')
  const quieto = useReducedMotion()
  const giro = quieto ? {} : { strokeDashoffset: [0, -132] }
  const t = { duration: animo === 'celebra' ? 1.4 : 5, repeat: Infinity, ease: 'linear' as const }
  return (
    <motion.svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="Orbi" style={{ overflow: 'visible' }}
      animate={quieto ? {} : animo === 'celebra' ? { y: [0, -10, 0] } : { y: [0, -4, 0], rotate: [0, 3, 0, -3, 0] }}
      transition={{ duration: animo === 'celebra' ? 1.1 : 5, repeat: Infinity, ease: 'easeInOut' }}>
      <defs>
        <radialGradient id={`b${id}`} cx="32%" cy="26%" r="85%">
          <stop offset="0" stopColor="#a5b4fc" /><stop offset=".3" stopColor="#6366f1" /><stop offset=".7" stopColor="#3730a3" /><stop offset="1" stopColor="#1e1b4b" />
        </radialGradient>
        <linearGradient id={`v${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b1b3a" /><stop offset="1" stopColor="#05050f" /></linearGradient>
        <clipPath id={`f${id}`}><rect x="0" y="108" width="200" height="100" /></clipPath>
        <clipPath id={`k${id}`}><rect x="0" y="0" width="200" height="108" /></clipPath>
      </defs>
      <g transform="rotate(-16 100 108)" clipPath={`url(#k${id})`}>
        <ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fbbf24" strokeOpacity=".35" strokeWidth="3" />
      </g>
      <circle cx="100" cy="100" r="60" fill={`url(#b${id})`} />
      <path d="M58 70 A60 60 0 0 1 104 41" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
      <rect x="52" y="78" width="96" height="44" rx="22" fill={`url(#v${id})`} />
      <motion.g style={{ originY: '100px' }} animate={quieto || animo === 'dormido' ? {} : { scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4.4, times: [0, 0.93, 0.965, 1], repeat: Infinity }}>
        <g transform="translate(80 100)"><Ojo animo={animo} lado="I" /></g>
        <g transform="translate(120 100)"><Ojo animo={animo} lado="D" /></g>
      </motion.g>
      <g transform="rotate(-16 100 108)" clipPath={`url(#f${id})`}>
        <ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fbbf24" strokeWidth="4.5" />
        <motion.ellipse cx="100" cy="108" rx="94" ry="22" fill="none" stroke="#fef3c7" strokeWidth="2.2" strokeDasharray="2 9" animate={giro} transition={t} />
      </g>
    </motion.svg>
  )
}
