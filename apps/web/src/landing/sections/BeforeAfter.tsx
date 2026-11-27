import { useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { APPS, type AppId } from '../data/content'
import { OrbiMini } from '../components/OrbiMini'

/** Comparador arrastrable (puntero o teclado) entre el cuaderno de siempre y la app. */
export function BeforeAfter({ fixed }: { fixed?: AppId } = {}) {
  const [idx, setIdx] = useState(fixed ? APPS.findIndex((x) => x.id === fixed) : 0)
  const a = APPS[idx]
  const box = useRef<HTMLDivElement>(null)
  const raw = useMotionValue(50)
  const pos = useSpring(raw, { stiffness: 300, damping: 30 })
  const clip = useTransform(pos, (v) => `inset(0 0 0 ${v}%)`)
  const left = useTransform(pos, (v) => `${v}%`)
  const [val, setVal] = useState(50)
  const dragging = useRef(false)

  const setFrom = (clientX: number) => {
    const r = box.current!.getBoundingClientRect()
    const v = Math.max(3, Math.min(97, ((clientX - r.left) / r.width) * 100))
    raw.set(v); setVal(Math.round(v))
  }
  const onDown = (e: PointerEvent) => { dragging.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); setFrom(e.clientX) }
  const onMove = (e: PointerEvent) => { if (dragging.current) setFrom(e.clientX) }
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 15 : 5
    if (e.key === 'ArrowLeft') { const v = Math.max(3, val - step); raw.set(v); setVal(v) }
    if (e.key === 'ArrowRight') { const v = Math.min(97, val + step); raw.set(v); setVal(v) }
  }

  return (
    <section id="antes" className="mx-auto w-[min(1180px,calc(100%-40px))] py-28" data-orbi-mood="guino" data-orbi-say="Arrastra y compara." data-orbi-color="#6366f1">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h2 className="font-display text-[clamp(40px,5.5vw,80px)] font-bold leading-[.92] tracking-[-.045em]">El cuaderno<br />de siempre <span className="text-muted">vs.</span> <span className="text-orbi">Orbi</span></h2>
        {!fixed && <div role="tablist" aria-label="Elige una app" className="flex flex-wrap gap-1 rounded-full bg-white p-1.5 shadow-sm ring-1 ring-line">
          {APPS.map((x, i) => (
            <button key={x.id} role="tab" aria-selected={i === idx} onClick={() => setIdx(i)}
              className="relative rounded-full px-4 py-2 text-sm font-bold">
              {i === idx && <motion.span layoutId="ba-tab" className="absolute inset-0 rounded-full" style={{ background: x.color }} transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
              <span className={`relative transition-colors ${i === idx ? 'text-white' : 'text-ink'}`}>{x.short}</span>
            </button>
          ))}
        </div>}
      </div>

      <div ref={box} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (dragging.current = false)}
        className="relative h-[420px] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[36px] shadow-[0_40px_100px_rgba(20,20,43,.12)] ring-1 ring-line md:h-[460px]">
        <div className="paper-lines absolute inset-0 flex flex-col px-8 py-8 md:px-12">
          <span className="mb-3 self-start rounded-full bg-stone-700 px-3 py-1 text-[11px] font-extrabold tracking-[.1em] text-white">ANTES</span>
          <AnimatePresence mode="wait">
            <motion.ul key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col">
              {a.before.map((t, i) => (
                <motion.li key={t} initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1, transition: { delay: i * 0.07 } }}
                  className="font-hand text-[clamp(26px,2.6vw,33px)] leading-[36px] text-stone-600" style={{ rotate: `${(i % 2 ? 1 : -1) * 0.8}deg` }}>{t}</motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
        </div>
        <motion.div style={{ clipPath: clip, background: a.tint }} className="absolute inset-0 flex flex-col items-end px-8 py-8 md:px-12">
          <span className="mb-4 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-[.1em] text-white" style={{ background: a.color }}>CON {a.name.toUpperCase()}</span>
          <AnimatePresence mode="wait">
            <motion.ul key={a.id} className="flex w-[min(380px,100%)] flex-col gap-2.5">
              {a.after.map(([k, v], i) => (
                <motion.li key={k} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { delay: i * 0.07, type: 'spring', stiffness: 300, damping: 24 } }} exit={{ opacity: 0 }}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
                  <b className="text-[15px]">{k}</b><span className="text-sm font-bold" style={{ color: a.ink }}>{v}</span>
                </motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
          <div className="mt-auto"><OrbiMini size={92} mood="celebra" /></div>
        </motion.div>
        <motion.div style={{ left }} className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2" aria-hidden>
          <div className="h-full w-full" style={{ background: a.color }} />
          <div className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] bg-white text-lg font-extrabold shadow-xl" style={{ borderColor: a.color, color: a.ink }}>⟷</div>
        </motion.div>
        <div role="slider" tabIndex={0} aria-label="Comparar antes y con Orbi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={val}
          aria-valuetext={`${val}% antes`} onKeyDown={onKey} className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1 text-xs font-bold text-white">
          Arrastra o usa ← →
        </div>
      </div>
    </section>
  )
}
