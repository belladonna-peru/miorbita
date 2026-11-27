import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { APPS, type AppId } from '../data/content'
import { APP_DETAILS } from '../data/apps-detail'
import { OrbiMini } from '../components/OrbiMini'
import { PhoneFrame, PhoneScreen } from '../components/PhoneScreen'
import { Icon, ICONS, Magnetic, spotlight, useTilt } from '../components/ui'
import { BeforeAfter } from '../sections/BeforeAfter'
import { ComDemo, FamDemo, FinDemo, RenDemo } from '../sections/demos'
import { PeriodToggle, TierGrid } from '../sections/Pricing'
import { go, ROUTE_OF_APP } from '../lib/router'
import { scrollToId } from '../lib/smooth-scroll'
import { useA11y } from '../lib/a11y'

const DEMO: Record<AppId, () => React.JSX.Element> = { fin: FinDemo, ren: RenDemo, com: ComDemo, fam: FamDemo }
const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const } }

/** Página propia de cada app: muestra un poco de todo lo que tendrá. */
export function AppPage({ id }: { id: AppId }) {
  const app = APPS.find((a) => a.id === id)!
  const d = APP_DETAILS[id]
  const next = APPS[(APPS.indexOf(app) + 1) % APPS.length]
  const Demo = DEMO[id]
  const { speak } = useA11y()
  const [period, setPeriod] = useState(2)

  return (
    <div style={{ ['--app' as string]: app.color, ['--app-ink' as string]: app.ink, ['--app-tint' as string]: app.tint }}>
      {/* Portada de la app */}
      <section className="relative overflow-hidden pb-16 pt-32" style={{ background: app.tint }} data-orbi-mood={app.mood} data-orbi-say={app.orbi} data-orbi-color={app.color}>
        <motion.span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-[480px] w-[480px] rounded-full opacity-25 blur-3xl" style={{ background: app.color }}
          animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 9, repeat: Infinity }} />
        <div className="relative mx-auto grid w-[min(1180px,calc(100%-40px))] items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-6">
            <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 self-start rounded-full bg-white px-3.5 py-2 text-sm font-extrabold shadow-sm" style={{ color: app.ink }}>
              <Icon d={ICONS[id]} size={18} /> {app.name}
            </motion.span>
            <h1 className="whitespace-pre-line font-display text-[clamp(52px,7.5vw,112px)] font-bold leading-[.9] tracking-[-.055em]">
              {d.hero.title.split('\n').map((line, i) => (
                <span key={i} className="block overflow-hidden">
                  <motion.span className="block" initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.1 + i * 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    style={i === 1 ? { color: app.ink } : undefined}>{line}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="max-w-lg text-xl leading-relaxed text-ink/75">{d.hero.lead}</motion.p>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="flex flex-wrap items-center gap-3">
              <Magnetic onClick={() => scrollToId('planes-app')} bg={app.ink} className="rounded-2xl px-7 py-4 font-extrabold text-white shadow-lg">Empezar gratis</Magnetic>
              <button onClick={() => scrollToId('demo')} className="rounded-2xl bg-white px-6 py-4 font-bold ring-1 ring-black/5 transition-transform hover:-translate-y-0.5">Pruébala aquí ↓</button>
              <button onClick={() => speak(`${app.name}. ${d.hero.title.replace('\n', ' ')} ${d.hero.lead}`)} aria-label="Escuchar en voz alta"
                className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white"><Icon d={ICONS.speaker} size={20} /></button>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }} className="flex items-center gap-3">
              <OrbiMini size={64} mood={app.mood} follow />
              <span className="glass-light rounded-[16px_16px_16px_4px] px-4 py-2 text-sm font-bold shadow-sm">{app.orbi}</span>
            </motion.div>
          </div>
          <HeroPhone id={id} />
        </div>
      </section>

      {id === 'com' && <TwoFaces />}

      <Modules id={id} />

      {/* Todo lo que tendrá */}
      <section className="mx-auto w-[min(1180px,calc(100%-40px))] py-24">
        <motion.div {...reveal} className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(36px,5vw,68px)] font-bold leading-[.95] tracking-[-.04em]">Todo lo que<br />hará por ti</h2>
          <p className="max-w-sm text-muted">Las etiquetas indican desde qué plan está disponible. Lo demás viene incluido.</p>
        </motion.div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {d.features.map((f, i) => <FeatureCard key={f.t} f={f} i={i} color={app.color} ink={app.ink} tint={app.tint} />)}
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="relative overflow-hidden py-24" style={{ background: app.tint }} data-orbi-mood="celebra" data-orbi-say="¡Pruébala aquí mismo!" data-orbi-color={app.color}>
        <div className="mx-auto grid w-[min(1180px,calc(100%-40px))] items-center gap-12 lg:grid-cols-2">
          <motion.div {...reveal} className="flex flex-col gap-5">
            <span className="self-start rounded-full bg-white px-3 py-1.5 text-xs font-extrabold tracking-[.1em]" style={{ color: app.ink }}>PRUÉBALA AQUÍ</span>
            <h2 className="relative self-start font-hand text-[clamp(40px,5vw,68px)] leading-[.95] text-stone-800">“{app.problem}”</h2>
            <p className="max-w-md font-display text-2xl font-semibold leading-snug">{app.solution}</p>
            <span className="flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm font-extrabold text-white" style={{ background: app.color }}><Icon d={ICONS.check} size={16} /> {app.result}</span>
          </motion.div>
          <motion.div {...reveal} className="flex justify-center"><Demo /></motion.div>
        </div>
      </section>

      <BeforeAfter fixed={id} />

      {/* Cómo funciona */}
      <section className="mx-auto w-[min(1180px,calc(100%-40px))] pb-24">
        <motion.h2 {...reveal} className="mb-10 font-display text-[clamp(36px,5vw,68px)] font-bold tracking-[-.04em]">Empiezas en 3 pasos</motion.h2>
        <ol className="relative grid gap-6 md:grid-cols-3">
          <motion.span aria-hidden className="absolute left-0 right-0 top-7 hidden h-[3px] origin-left rounded-full md:block" style={{ background: app.color }}
            initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
          {d.steps.map(([t, s], i) => (
            <motion.li key={t} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.25 + i * 0.2, type: 'spring', stiffness: 200, damping: 22 }}
              className="relative flex flex-col gap-3">
              <span className="relative grid h-14 w-14 place-items-center rounded-2xl font-display text-xl font-bold text-white shadow-lg" style={{ background: app.color }}>{i + 1}</span>
              <b className="font-display text-2xl">{t}</b><p className="text-muted">{s}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Planes de esta app */}
      <section id="planes-app" className="mx-auto w-[min(1180px,calc(100%-40px))] pb-24" data-orbi-mood="guino" data-orbi-say="Empieza gratis, sube cuando quieras." data-orbi-color={app.color}>
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-display text-[clamp(36px,5vw,68px)] font-bold leading-[.95] tracking-[-.04em]">Planes de<br /><span style={{ color: app.ink }}>{app.name}</span></h2>
          <PeriodToggle value={period} onChange={setPeriod} id={`period-${id}`} />
        </div>
        <TierGrid appId={id} period={period} />
        <button onClick={() => go('planes')} className="mt-4 text-sm font-bold underline underline-offset-4">Ver planes de todas las apps y Orbi One →</button>
      </section>

      <Faq id={id} />

      {/* Siguiente app */}
      <section className="mx-auto w-[min(1180px,calc(100%-40px))] pb-24">
        <motion.button {...reveal} onClick={() => go(ROUTE_OF_APP[next.id])} onMouseMove={spotlight}
          className="spotlight group flex w-full flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[36px] p-8 text-left text-white sm:p-12"
          style={{ background: next.ink, ['--glow' as string]: 'rgb(255 255 255 / .18)' }}>
          <span className="flex flex-col gap-2">
            <span className="text-sm font-bold uppercase tracking-[.14em] text-white/70">Siguiente app</span>
            <span className="font-display text-[clamp(36px,5vw,72px)] font-bold leading-none tracking-[-.04em]">{next.name}</span>
            <span className="text-white/80">{next.problem}</span>
          </span>
          <span className="grid h-20 w-20 place-items-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:translate-x-2 group-hover:rotate-[-45deg]"><Icon d={ICONS.arrow} size={32} /></span>
        </motion.button>
      </section>
    </div>
  )
}

/** Celular de la portada: recorre solo las pantallas de la app. */
function HeroPhone({ id }: { id: AppId }) {
  const app = APPS.find((a) => a.id === id)!
  const screens = APP_DETAILS[id].screens
  const [i, setI] = useState(0)
  const tilt = useTilt(7)
  const { motionOK } = useA11y()
  useEffect(() => {
    if (!motionOK) return
    const t = setInterval(() => setI((v) => (v + 1) % screens.length), 3800)
    return () => clearInterval(t)
  }, [screens.length, motionOK])
  return (
    <motion.div initial={{ opacity: 0, y: 60, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.3, type: 'spring', stiffness: 90, damping: 16 }}
      className="relative flex justify-center">
      <motion.div {...tilt} className="relative">
        <PhoneFrame>
          <AnimatePresence mode="wait"><motion.div key={i} className="h-full" exit={{ opacity: 0, x: -20 }}><PhoneScreen app={app} screen={screens[i]} /></motion.div></AnimatePresence>
        </PhoneFrame>
        <div className="absolute -left-10 top-24 hidden flex-col gap-2 sm:flex" aria-hidden>
          {screens.map((s, k) => (
            <motion.span key={s.tab} animate={{ width: k === i ? 36 : 10, background: k === i ? app.color : '#d4d4e2' }} className="h-2.5 rounded-full" />
          ))}
        </div>
        <motion.div className="glass-light absolute -right-8 bottom-16 hidden rounded-2xl px-4 py-3 text-sm font-bold shadow-xl sm:block" animate={motionOK ? { y: [0, -10, 0] } : {}} transition={{ duration: 5, repeat: Infinity }}>
          <span className="text-muted">Ahora: </span>{screens[i].tab}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

/** Recorrido por los módulos: en escritorio el celular queda fijo y la pantalla cambia según lo que lees. */
function Modules({ id }: { id: AppId }) {
  const app = APPS.find((a) => a.id === id)!
  const screens = APP_DETAILS[id].screens
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)) }), { rootMargin: '-45% 0px -45% 0px' })
    refs.current.forEach((r) => r && io.observe(r))
    return () => io.disconnect()
  }, [id])
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-40px))] py-24" aria-label="Por dentro de la app" data-orbi-mood="sorpresa" data-orbi-say="¡Mira todo lo que hay por dentro!" data-orbi-color={app.color}>
      <motion.h2 {...reveal} className="mb-6 font-display text-[clamp(36px,5vw,68px)] font-bold leading-[.95] tracking-[-.04em]">Por dentro</motion.h2>
      {/* Celular: pestañas */}
      <div className="lg:hidden">
        <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist">
          {screens.map((s, i) => (
            <button key={s.tab} role="tab" aria-selected={active === i} onClick={() => setActive(i)}
              className="relative shrink-0 rounded-full px-4 py-2 text-sm font-bold">
              {active === i && <motion.span layoutId={`mtab-${id}`} className="absolute inset-0 rounded-full" style={{ background: app.color }} />}
              <span className={`relative ${active === i ? 'text-white' : ''}`}>{s.tab}</span>
            </button>
          ))}
        </div>
        <div className="flex justify-center"><PhoneFrame><AnimatePresence mode="wait"><motion.div key={active} className="h-full"><PhoneScreen app={app} screen={screens[active]} /></motion.div></AnimatePresence></PhoneFrame></div>
      </div>
      {/* Escritorio: texto que avanza + celular fijo */}
      <div className="hidden gap-16 lg:grid lg:grid-cols-[1fr_auto]">
        <div>
          {screens.map((s, i) => (
            <div key={s.tab} ref={(el) => { refs.current[i] = el }} data-i={i} className="flex min-h-[70vh] flex-col justify-center gap-4">
              <span className="font-display text-7xl font-bold transition-colors duration-500" style={{ color: active === i ? app.color : '#e2e2ec' }}>0{i + 1}</span>
              <h3 className={`font-display text-5xl font-bold tracking-tight transition-opacity duration-500 ${active === i ? 'opacity-100' : 'opacity-30'}`}>{s.tab}</h3>
              <p className={`max-w-md text-lg text-muted transition-opacity duration-500 ${active === i ? 'opacity-100' : 'opacity-30'}`}>{s.note ?? s.title}</p>
            </div>
          ))}
        </div>
        <div className="sticky top-[calc(50vh-280px)] h-[560px] self-start">
          <PhoneFrame><AnimatePresence mode="wait"><motion.div key={active} className="h-full" exit={{ opacity: 0, y: -16 }}><PhoneScreen app={app} screen={screens[active]} /></motion.div></AnimatePresence></PhoneFrame>
        </div>
      </div>
    </section>
  )
}

function FeatureCard({ f, i, color, ink, tint }: { f: { t: string; s: string; icon: string; plan?: string }; i: number; color: string; ink: string; tint: string }) {
  const tilt = useTilt(6)
  const big = i === 0 || i === 6
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (i % 5) * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className={big ? 'lg:col-span-2' : ''}>
      <motion.div {...tilt} onMouseMove={(e) => { spotlight(e); tilt.onMouseMove(e) }}
        className={`spotlight flex h-full flex-col gap-3 rounded-[24px] p-5 ${big ? 'text-white' : 'bg-white ring-1 ring-line'}`}
        style={{ ...tilt.style, background: big ? ink : undefined, ['--glow' as string]: big ? 'rgb(255 255 255 / .16)' : `${color}26` }}>
        <span className="flex items-start justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: big ? 'rgb(255 255 255 / .15)' : tint, color: big ? '#fff' : ink }}><Icon d={f.icon} size={22} /></span>
          {f.plan && <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold" style={{ background: big ? 'rgb(255 255 255 / .2)' : tint, color: big ? '#fff' : ink }}>{f.plan}</span>}
        </span>
        <b className={`font-display leading-tight ${big ? 'text-2xl' : 'text-lg'}`}>{f.t}</b>
        <span className={`text-sm ${big ? 'text-white/75' : 'text-muted'}`}>{f.s}</span>
      </motion.div>
    </motion.div>
  )
}

function Faq({ id }: { id: AppId }) {
  const app = APPS.find((a) => a.id === id)!
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section className="mx-auto grid w-[min(1180px,calc(100%-40px))] gap-10 pb-24 lg:grid-cols-[1fr_1.4fr]" data-orbi-mood="preocupado" data-orbi-say="¿Dudas? Aquí las resolvemos." data-orbi-color={app.color}>
      <div className="flex flex-col gap-4">
        <h2 className="font-display text-[clamp(36px,5vw,60px)] font-bold leading-[.95] tracking-[-.04em]">Preguntas<br />frecuentes</h2>
        <OrbiMini size={96} mood="guino" />
      </div>
      <div className="flex flex-col gap-2">
        {APP_DETAILS[id].faq.map(([q, a], i) => (
          <div key={q} className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-lg font-bold">
              {q}
              <motion.span animate={{ rotate: open === i ? 45 : 0 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xl" style={{ background: app.tint, color: app.ink }}>+</motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
                  <p className="px-5 pb-5 text-muted">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Orbi Comercio tiene dos caras: el panel del dueño y el catálogo web donde compran sus clientes. */
function TwoFaces() {
  const app = APPS.find((a) => a.id === 'com')!
  const faces = [
    { k: 'PARA EL DUEÑO', t: 'Panel de tu negocio', d: 'Ves absolutamente todo y tienes tus herramientas a la mano.', items: ['Ventas del día y caja', 'Pedidos de la web y WhatsApp', 'Productos, precios y stock', 'Clientes y fiado', 'Reportes y horas pico', 'Diseño de tu web'], dark: true },
    { k: 'PARA TUS CLIENTES', t: 'Tu catálogo web', d: 'Muestras tus productos y te compran desde el celular, sin descargar nada.', items: ['Catálogo con buscador y categorías', 'Carrito y compra en 3 pasos', 'Yape, Plin, tarjeta o contraentrega', 'Delivery o recojo en tienda', 'Reservas para servicios', 'Seguimiento del pedido'], dark: false },
  ]
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-40px))] pt-24">
      <motion.h2 {...reveal} className="mb-8 font-display text-[clamp(36px,5vw,68px)] font-bold leading-[.95] tracking-[-.04em]">Dos caras,<br /><span style={{ color: app.ink }}>un solo negocio.</span></motion.h2>
      <div className="relative grid gap-4 md:grid-cols-2">
        {faces.map((f, i) => (
          <motion.div key={f.t} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            onMouseMove={spotlight} className={`spotlight flex flex-col gap-4 rounded-[32px] p-7 sm:p-9 ${f.dark ? 'bg-space text-white' : 'ring-1 ring-black/5'}`}
            style={{ background: f.dark ? undefined : app.tint, ['--glow' as string]: f.dark ? 'rgb(236 72 153 / .25)' : 'rgb(255 255 255 / .6)' }}>
            <span className="self-start rounded-full px-3 py-1 text-[11px] font-extrabold tracking-[.12em]" style={{ background: f.dark ? 'rgb(255 255 255 / .12)' : '#fff', color: f.dark ? '#fff' : app.ink }}>{f.k}</span>
            <b className="font-display text-3xl">{f.t}</b>
            <p className={f.dark ? 'text-white/70' : 'text-muted'}>{f.d}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {f.items.map((it) => <li key={it} className="flex gap-2 text-sm"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white" style={{ background: app.color }}><Icon d={ICONS.check} size={12} /></span>{it}</li>)}
            </ul>
          </motion.div>
        ))}
        <span aria-hidden className="absolute left-1/2 top-1/2 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xl font-black shadow-xl md:grid" style={{ color: app.ink }}>⇄</span>
      </div>
      <motion.button {...reveal} onClick={() => go('comercio-demo')}
        className="group mt-4 flex w-full flex-wrap items-center justify-between gap-4 rounded-[28px] p-6 text-left text-white sm:p-8" style={{ background: app.ink }}>
        <span><b className="block font-display text-2xl sm:text-3xl">Pruébalo completo: compra como cliente y atiende como dueño</b><span className="text-white/75">Demo en vivo con los 5 rubros</span></span>
        <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-[-45deg]"><Icon d={ICONS.arrow} size={24} /></span>
      </motion.button>
    </section>
  )
}
