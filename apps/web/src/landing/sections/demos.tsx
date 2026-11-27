import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AnimatedNumber, Icon, ICONS, useTilt } from '../components/ui'

const card = 'rounded-[28px] bg-white p-5 text-ink shadow-[0_30px_80px_rgba(20,20,43,.18)] ring-1 ring-black/5'
const spring = { type: 'spring', stiffness: 380, damping: 26 } as const

/* ---------- Finanzas: registrar por voz o por toque ---------- */
const GASTOS = [
  { n: 'Mercado', c: 'Comida', a: 48.5, said: '“Gasté 48.50 en el mercado”' },
  { n: 'Pasaje', c: 'Transporte', a: 3.5, said: '“3.50 de pasaje”' },
  { n: 'Luz', c: 'Servicios', a: 86.2, said: '“Pagué la luz, 86.20”' },
  { n: 'Menú', c: 'Comida', a: 12, said: '“Menú, 12 soles”' },
]
const CAT: Record<string, string> = { Comida: '#10b981', Transporte: '#fbbf24', Servicios: '#38bdf8' }

export function FinDemo() {
  const [n, setN] = useState(0)
  const [listening, setListening] = useState(false)
  const items = GASTOS.slice(0, n)
  const total = items.reduce((s, g) => s + g.a, 0)
  const done = n >= GASTOS.length
  const add = () => {
    if (done) { setN(0); return }
    setListening(true)
    setTimeout(() => { setListening(false); setN((v) => v + 1) }, 1100)
  }
  return (
    <div className={`${card} w-full max-w-[440px]`}>
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-semibold text-muted">Este mes ya sabes a dónde fue</p>
          <p className="font-display text-4xl font-bold tracking-tight text-fin-ink"><AnimatedNumber value={total} /></p></div>
        <span className="rounded-full bg-fin-tint px-3 py-1 text-xs font-bold text-fin-ink">{n}/4</span>
      </div>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-paper">
        {Object.keys(CAT).map((c) => {
          const v = items.filter((g) => g.c === c).reduce((s, g) => s + g.a, 0)
          return <motion.span key={c} title={c} animate={{ width: total ? `${(v / total) * 100}%` : '0%' }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} style={{ background: CAT[c] }} />
        })}
      </div>
      <ul className="mt-4 flex min-h-[188px] flex-col gap-2" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.slice().reverse().map((g) => (
            <motion.li key={g.n} layout initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={spring}
              className="flex items-center justify-between rounded-2xl bg-paper px-3 py-2.5 text-sm">
              <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CAT[g.c] }} /><b>{g.n}</b><span className="text-muted">{g.c}</span></span>
              <b>S/ {g.a.toFixed(2)}</b>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <button onClick={add} disabled={listening}
        className={`relative mt-3 flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl px-4 py-3.5 text-sm font-extrabold transition-colors ${done ? 'bg-paper text-ink' : 'bg-fin-ink text-white'}`}>
        {listening ? (
          <span className="flex items-center gap-3"><Wave /> {GASTOS[n].said}</span>
        ) : done ? 'Empezar de nuevo' : (<><MicIcon /> Dile a Orbi tu gasto</>)}
      </button>
    </div>
  )
}
function Wave() {
  return <span className="flex h-4 items-center gap-[3px]" aria-hidden>{[0, 1, 2, 3, 4].map((i) => (
    <motion.span key={i} className="w-[3px] rounded-full bg-white" animate={{ height: [4, 16, 6, 12, 4] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.08 }} />
  ))}</span>
}
function MicIcon() { return <Icon d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3" size={18} /> }

/* ---------- Rentas: cobrar sin perseguir ---------- */
const INQ = [
  { i: 'RQ', s: 'Cuarto 3', n: 'Rosa', a: 450 },
  { i: 'JH', s: 'Cuarto 4', n: 'Jorge', a: 420 },
  { i: 'LM', s: 'Depto A', n: 'Lucía', a: 950 },
]
export function RenDemo() {
  const [paid, setPaid] = useState(0)
  const [sending, setSending] = useState(false)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const run = () => {
    if (paid >= 3) { setPaid(0); return }
    setSending(true)
    INQ.forEach((_, i) => timers.current.push(window.setTimeout(() => { setPaid(i + 1); if (i === 2) setSending(false) }, 700 * (i + 1))))
  }
  const total = INQ.slice(0, paid).reduce((s, r) => s + r.a, 0)
  return (
    <div className={`${card} w-full max-w-[440px]`}>
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-semibold text-muted">Cobrado este mes</p>
          <p className="font-display text-4xl font-bold tracking-tight text-ren-ink"><AnimatedNumber value={total} decimals={0} /></p></div>
        <span className="text-xs font-semibold text-muted">de S/ 1,820</span>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {INQ.map((r, i) => {
          const ok = i < paid
          return (
            <li key={r.s} className="flex items-center gap-3 rounded-2xl bg-paper p-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-ren-tint text-sm font-extrabold text-ren-ink">{r.i}</span>
              <span className="flex-1 text-sm"><b>{r.s}</b><br /><span className="text-muted">{r.n} · S/ {r.a}</span></span>
              <motion.span layout className={`rounded-full px-3 py-1 text-xs font-extrabold ${ok ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#fef3c7] text-[#92400e]'}`}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={String(ok)} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="block">{ok ? 'Pagado ✓' : 'Pendiente'}</motion.span>
                </AnimatePresence>
              </motion.span>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex min-h-[86px] flex-col gap-1.5 rounded-2xl bg-[#e7f8ee] p-3" aria-live="polite">
        <AnimatePresence>
          {(sending || paid > 0) && (
            <motion.span key="o" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="self-start rounded-[4px_14px_14px_14px] bg-white px-3 py-2 text-[13px] shadow-sm">
              Orbi: Hola Jorge, tu alquiler vence hoy. ¡Gracias!
            </motion.span>
          )}
          {paid > 0 && (
            <motion.span key="r" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} className="self-end rounded-[14px_4px_14px_14px] bg-[#d9fdd3] px-3 py-2 text-[13px]">
              Listo, ya yapeé ✓
            </motion.span>
          )}
        </AnimatePresence>
        {!sending && paid === 0 && <span className="m-auto text-xs font-semibold text-[#166534]">WhatsApp · mensajes amables</span>}
      </div>
      <button onClick={run} disabled={sending}
        className={`mt-3 w-full rounded-2xl px-4 py-3.5 text-sm font-extrabold ${paid >= 3 ? 'bg-paper text-ink' : 'bg-[#15803d] text-white'}`}>
        {paid >= 3 ? 'Empezar de nuevo' : sending ? 'Enviando avisos…' : 'Avisar a todos por WhatsApp'}
      </button>
    </div>
  )
}

/* ---------- Comercio: la web cambia con el rubro ---------- */
const RUBROS = [
  { id: 'cos', l: 'Cosméticos', c: '#be185d', t: '#fce7f3', hero: 'Precios por mayor y menor', cta: 'Agregar al carrito', items: [['Base líquida tono 03', 'S/ 39.90'], ['Labial mate', 'S/ 19.90'], ['Sérum vitamina C', 'S/ 54.90']] },
  { id: 'res', l: 'Restaurante', c: '#c2410c', t: '#ffedd5', hero: 'Pide desde tu mesa o tu casa', cta: 'Pedir ahora', items: [['Lomo saltado', 'S/ 32'], ['Ají de gallina', 'S/ 26'], ['Chicha morada 1 L', 'S/ 12']] },
  { id: 'bod', l: 'Bodega', c: '#15803d', t: '#dcfce7', hero: 'Haz tu pedido, te lo llevamos', cta: 'Pedir por WhatsApp', items: [['Arroz 5 kg', 'S/ 21.50'], ['Aceite 1 L', 'S/ 9.80'], ['Leche x6', 'S/ 23.40']] },
  { id: 'bar', l: 'Barbería', c: '#1f2937', t: '#fef3c7', hero: 'Reserva tu cita en 30 segundos', cta: 'Reservar cita', items: [['Corte clásico · 30 min', 'S/ 25'], ['Corte y barba · 50 min', 'S/ 40'], ['Perfilado · 20 min', 'S/ 18']] },
  { id: 'pet', l: 'Pet shop', c: '#0f766e', t: '#ccfbf1', hero: 'Baño, corte y todo para tu engreído', cta: 'Reservar servicio', items: [['Baño y corte', 'S/ 45'], ['Alimento 15 kg', 'S/ 189'], ['Antipulgas', 'S/ 38']] },
]
export function ComDemo() {
  const [id, setId] = useState('cos')
  const r = RUBROS.find((x) => x.id === id)!
  const tilt = useTilt(8)
  return (
    <div className="flex w-full max-w-[480px] flex-wrap items-center justify-center gap-5">
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Rubro de tu negocio">
        {RUBROS.map((x) => (
          <button key={x.id} role="radio" aria-checked={id === x.id} onClick={() => setId(x.id)}
            className="relative rounded-2xl px-4 py-2.5 text-left text-sm font-bold text-ink">
            {id === x.id && <motion.span layoutId="rubro-pill" className="absolute inset-0 rounded-2xl" style={{ background: x.c }} transition={spring} />}
            <span className={`relative transition-colors ${id === x.id ? 'text-white' : ''}`}>{x.l}</span>
          </button>
        ))}
      </div>
      <motion.div {...tilt} className="relative w-[240px]">
        <motion.div aria-hidden className="absolute inset-[16px_-12px_-12px_12px] rotate-[5deg] rounded-[34px]" animate={{ backgroundColor: r.t }} />
        <div className="relative overflow-hidden rounded-[34px] border-[9px] border-ink bg-white shadow-[0_30px_60px_rgba(20,20,43,.3)]">
          <motion.div className="px-4 pb-4 pt-6 text-white" animate={{ backgroundColor: r.c }} transition={{ duration: 0.5 }}>
            <p className="text-[11px] opacity-80">tunegocio.miorbita.com</p>
            <AnimatePresence mode="wait"><motion.p key={r.id} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="font-display text-lg font-bold leading-tight">{r.hero}</motion.p></AnimatePresence>
          </motion.div>
          <div className="flex flex-col gap-2 p-3">
            <AnimatePresence mode="popLayout">
              {r.items.map(([n, p], i) => (
                <motion.div key={r.id + n} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.06 } }} exit={{ opacity: 0, x: -20 }}
                  className="flex items-center gap-2 rounded-xl bg-paper p-2 text-xs">
                  <motion.span className="h-8 w-8 shrink-0 rounded-lg" animate={{ backgroundColor: r.t }} />
                  <span className="flex-1 font-semibold">{n}</span><b>{p}</b>
                </motion.div>
              ))}
            </AnimatePresence>
            <span className="rounded-xl bg-ink py-2.5 text-center text-xs font-bold text-white">{r.cta}</span>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

/* ---------- Familia: aviso al llegar ---------- */
const ROUTE = 'M50 190 C110 170 150 120 210 110 S300 70 330 60'
export function FamDemo() {
  const [state, setState] = useState<'casa' | 'camino' | 'llego'>('casa')
  const go = () => setState((s) => (s === 'llego' ? 'casa' : s === 'casa' ? 'camino' : s))
  return (
    <div className={`${card} w-full max-w-[460px]`}>
      <div className="relative h-[250px] overflow-hidden rounded-2xl bg-[#dceaf5]">
        <svg viewBox="0 0 380 250" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
          <path d="M0 180 H380 M100 0 V250 M290 0 V250 M0 30 L380 220" stroke="#fff" strokeWidth="14" fill="none" />
          <circle cx="50" cy="190" r="42" fill="#0ea5e922" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="330" cy="60" r="46" fill="#10b98122" stroke="#10b981" strokeWidth="2" strokeDasharray="6 6" />
          <motion.path d={ROUTE} stroke="#0ea5e9" strokeWidth="4" fill="none" strokeLinecap="round"
            initial={false} animate={{ pathLength: state === 'casa' ? 0 : 1 }} transition={{ duration: 2.6, ease: [0.45, 0.05, 0.3, 1] }} />
          <text x="22" y="244" fontSize="12" fontWeight="800" fill="#075985">Casa</text>
          <text x="306" y="22" fontSize="12" fontWeight="800" fill="#065f46">Colegio</text>
        </svg>
        <motion.span
          className="absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-[3px] border-white bg-[#8b5cf6] font-extrabold text-white shadow-lg"
          style={{ offsetPath: `path('${ROUTE}')`, offsetRotate: '0deg', marginLeft: -20, marginTop: -20 } as React.CSSProperties}
          initial={false}
          animate={{ offsetDistance: state === 'casa' ? '0%' : '100%' }}
          transition={{ duration: 2.6, ease: [0.45, 0.05, 0.3, 1] }}
          onAnimationComplete={() => setState((s) => (s === 'camino' ? 'llego' : s))}
        >S</motion.span>
        <AnimatePresence>
          {state === 'llego' && (
            <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={spring}
              className="glass-light absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl p-3 text-sm font-bold shadow-lg" role="status">
              <span className="relative h-2.5 w-2.5"><span className="ping absolute inset-0 rounded-full bg-[#22c55e]" /><span className="absolute inset-0 rounded-full bg-[#22c55e]" /></span>
              Sofía llegó al Colegio · 7:52
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <button onClick={go} disabled={state === 'camino'}
        className={`mt-3 w-full rounded-2xl px-4 py-3.5 text-sm font-extrabold ${state === 'llego' ? 'bg-paper text-ink' : 'bg-fam-ink text-white'}`}>
        {state === 'casa' ? 'Simular: Sofía va al colegio' : state === 'camino' ? 'En camino…' : 'Empezar de nuevo'}
      </button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted"><Icon d={ICONS.check} size={14} /> Sofía sabe que comparte su ubicación</p>
    </div>
  )
}
