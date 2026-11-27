import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { OrbiMini } from '../components/OrbiMini'
import { Magnetic, SplitWords } from '../components/ui'
import { useA11y } from '../lib/a11y'
import { scrollToId } from '../lib/smooth-scroll'
import { enter, go, ROUTE_OF_APP } from '../lib/router'
import type { Mood } from '../data/content'
import { LIVE, SOON } from '../data/catalog'
import { AppIcon } from '../components/AppIcon'

const Orbi3D = lazy(() => import('../components/Orbi3D'))
import type { OrbiMode } from '../components/Orbi3D'
import { isTouch, needsPermission, requestTilt, startTilt, waitForReading } from '../lib/tilt'

const POKES: [Mood, string][] = [
  ['feliz', '¡Hola! Soy Orbi. Tócame.'],
  ['celebra', '¡Cuido tus 4 apps!'],
  ['guino', 'Toca una luna y te llevo.'],
  ['sorpresa', '¿Tu plata con nombre? Sí.'],
  ['dormido', 'Si una app duerme, las otras no.'],
]

function canWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

export function Hero() {
  const { motionOK } = useA11y()
  const [i, setI] = useState(0)
  const ref = useRef<HTMLElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const textY = useTransform(scrollYProgress, [0, 1], [0, -140])
  const textO = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const orbiS = useTransform(scrollYProgress, [0, 1], [1, 0.75])
  const webgl = useMemo(canWebGL, [])
  const [mood, say] = POKES[i % POKES.length]
  const poke = () => { setNote(null); setI((v) => v + 1) }
  const [mode, setMode] = useState<OrbiMode>('auto')
  const [note, setNote] = useState<string | null>(null)
  // 'off': sin sensor · 'ask': iPhone, falta un toque · 'on': llegan lecturas · 'blocked': el navegador no las entrega
  const [tiltState, setTiltState] = useState<'off' | 'ask' | 'on' | 'blocked'>('off')

  useEffect(() => {
    if (!isTouch()) return
    if (needsPermission()) { setTiltState('ask'); return }
    startTilt()
    waitForReading(2000).then((r) => setTiltState(r === 'ok' ? 'on' : 'blocked'))
  }, [])

  const activate = async () => {
    const r = await requestTilt()
    if (r === 'ok') { setTiltState('on'); setMode('auto'); setNote('¡Listo! Inclina tu celular y me muevo contigo.') }
    else if (r === 'denied') setNote('Sin permiso del sensor. Puedes moverme con el dedo.')
    else { setTiltState('blocked'); setNote('Esta vista previa bloquea el sensor. En tu dominio sí funciona.') }
  }
  const pick = (m: OrbiMode) => {
    setMode(m)
    setNote(m === 'drag' ? 'Arrástrame y gírame como quieras.' : tiltState === 'on' ? 'Inclina el celular o déjame solo.' : 'Muevo los ojos contigo o me muevo solo.')
  }

  return (
    <section id="top" ref={ref} className="mesh grain relative min-h-[100svh] overflow-hidden text-white">
      <div className="relative mx-auto grid min-h-[100svh] w-[min(1180px,calc(100%-40px))] items-center gap-6 pb-24 pt-28 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <motion.div style={motionOK ? { y: textY, opacity: textO } : undefined} className="relative z-10 flex flex-col gap-6">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass flex items-center gap-2.5 self-start rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-indigo-100">
            <span className="relative h-2 w-2"><span className="ping absolute inset-0 rounded-full bg-emerald-400" /><span className="absolute inset-0 rounded-full bg-emerald-400" /></span>
            4 apps disponibles · 8 en camino · hecho en Perú
          </motion.span>
          <h1 className="font-display text-[clamp(42px,5.6vw,84px)] font-bold leading-[.92] tracking-[-.055em]">
            <SplitWords text="Muchas apps que te ayudan, en una sola." accent={[5, 6]} accentClass="text-gold" delay={0.15} />
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="max-w-md text-xl text-indigo-100/80">
            Tu plata, tus alquileres, tu negocio, tu familia… y cada mes una app nueva. Una cuenta para todo.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }} className="flex flex-wrap gap-3">
            <Magnetic onClick={() => enter()} className="rounded-2xl bg-gold px-7 py-4 text-base font-extrabold text-space shadow-[0_12px_40px_rgba(251,191,36,.35)]">Empezar gratis</Magnetic>
            <Magnetic onClick={() => scrollToId('apps')} strength={0.2} className="glass rounded-2xl px-7 py-4 text-base font-semibold">Ver todas las apps ↓</Magnetic>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.25 }} className="flex flex-wrap items-center gap-3">
            {LIVE.map((a, k) => (
              <motion.button key={a.id} onClick={() => go(ROUTE_OF_APP[a.appId!])} whileHover={{ y: -6 }} whileTap={{ scale: 0.92 }}
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1, transition: { delay: 1.3 + k * 0.08, type: 'spring', stiffness: 380, damping: 18 } }}
                className="flex flex-col items-center gap-1.5" aria-label={`Orbi ${a.name}: ${a.line}`}>
                <AppIcon app={a} size={52} />
                <span className="text-[11px] font-bold text-white/80">{a.name}</span>
              </motion.button>
            ))}
            <motion.button onClick={() => scrollToId('apps')} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1, transition: { delay: 1.65 } }} whileHover={{ y: -6 }}
              className="flex flex-col items-center gap-1.5" aria-label={`Ver ${SOON.length} apps que vienen`}>
              <span className="glass grid h-[52px] w-[52px] place-items-center rounded-[15px] font-display text-lg font-bold">+{SOON.length}</span>
              <span className="text-[11px] font-bold text-white/60">Pronto</span>
            </motion.button>
          </motion.div>
        </motion.div>

        <motion.div style={motionOK ? { scale: orbiS } : undefined} className="relative h-[46vh] min-h-[340px] lg:h-[78vh]">
          {motionOK && webgl ? (
            <Suspense fallback={<div className="grid h-full place-items-center"><OrbiMini size={220} mood={mood} /></div>}>
              <Orbi3D mood={mood} mode={mode} onPoke={poke} onMoon={(id) => go(ROUTE_OF_APP[id])} overlay={overlay} />
            </Suspense>
          ) : (
            <button onClick={poke} className="grid h-full w-full place-items-center" aria-label="Tocar a Orbi"><OrbiMini size={240} mood={mood} follow /></button>
          )}
          <div ref={overlay} className="pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute left-1/2 top-[6%] -translate-x-1/2">
            <AnimatePresence mode="wait">
              <motion.div key={note ?? i} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="glass-light whitespace-nowrap rounded-[18px_18px_18px_4px] px-4 py-2.5 text-sm font-bold text-ink shadow-xl" aria-live="polite">
                {note ?? say}
              </motion.div>
            </AnimatePresence>
          </div>
          {motionOK && webgl && (
            <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2">
              {tiltState === 'ask' && (
                <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} onClick={activate}
                  className="flex items-center gap-2 whitespace-nowrap rounded-full bg-gold px-4 py-2 text-xs font-extrabold text-space shadow-lg">
                  <span aria-hidden>↻</span> Activar movimiento con tu celular
                </motion.button>
              )}
              <div role="radiogroup" aria-label="Cómo mover a Orbi" className="glass flex gap-1 rounded-full p-1">
                {([['auto', tiltState === 'on' ? 'Inclina o déjalo solo' : 'Se mueve solo'], ['drag', 'Muévelo tú']] as [OrbiMode, string][]).map(([m, t]) => (
                  <button key={m} role="radio" aria-checked={mode === m} onClick={() => pick(m)}
                    className="relative whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-white sm:px-4">
                    {mode === m && <motion.span layoutId="orbi-mode" className="absolute inset-0 rounded-full bg-white/20" transition={{ type: 'spring', stiffness: 420, damping: 30 }} />}
                    <span className="relative flex items-center gap-1.5">{m === 'auto' && tiltState === 'on' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}{t}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      <div className="glass absolute inset-x-0 bottom-0 overflow-hidden border-x-0 py-4" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-xl font-semibold text-indigo-200/70">
          {[0, 1].map((k) => (
            <span key={k} className="flex gap-10">
              {['Bodegas', 'Restaurantes', 'Barberías', 'Pet shops', 'Tiendas de cosméticos', 'Dueños de cuartos', 'Familias', 'Emprendedores'].map((w) => (
                <span key={w} className="flex items-center gap-10">{w}<span className="text-gold">✦</span></span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
