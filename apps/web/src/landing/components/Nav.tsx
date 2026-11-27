import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { APPS } from '../data/content'
import { enter, go, ROUTE_OF_APP, type Route } from '../lib/router'
import { useA11y } from '../lib/a11y'
import { scrollToId } from '../lib/smooth-scroll'
import { LIVE, SOON } from '../data/catalog'
import { AppIcon } from './AppIcon'
import { Icon, ICONS, Magnetic } from './ui'

const LINKS: { route: Route; label: string; color?: string }[] = [
  ...APPS.map((a) => ({ route: ROUTE_OF_APP[a.id], label: a.short, color: a.color })),
  { route: 'planes', label: 'Planes' },
]
const APP_ROUTES: string[] = ['finanzas', 'rentas', 'comercio', 'familia', 'comercio-demo']

export function Nav({ route }: { route: Route }) {
  const [hover, setHover] = useState<string | null>(null)
  const [mega, setMega] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [a11y, setA11y] = useState(false)
  const [menu, setMenu] = useState(false)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (v) => {
    const prev = scrollY.getPrevious() ?? 0
    setHidden(v > prev && v > 400 && !a11y && !menu)
  })
  useEffect(() => { setMenu(false); setHidden(false) }, [route])
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
  }, [menu])

  const nav = (r: Route) => { setMenu(false); setMega(false); go(r) }
  const toHome = (anchor: string) => {
    setMenu(false); setMega(false)
    if (route !== 'inicio') { go('inicio'); setTimeout(() => scrollToId(anchor), 900) } else scrollToId(anchor)
  }

  return (
    <>
      <motion.header animate={{ y: hidden ? -90 : 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="fixed inset-x-0 top-3 z-50 mx-auto flex w-[min(1180px,calc(100%-24px))] items-center justify-between gap-3 rounded-full bg-space/75 px-3 py-2 pl-4 text-white shadow-[0_12px_40px_rgba(0,0,0,.25)] backdrop-blur-xl">
        <button onClick={() => nav('inicio')} className="flex items-center gap-2.5" aria-label="MiÓrbita, ir al inicio">
          <svg width="30" height="30" viewBox="0 0 34 34" aria-hidden><circle cx="17" cy="17" r="8" fill="#6366F1" /><ellipse cx="17" cy="17" rx="15" ry="6" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 17 17)" /></svg>
          <span className="font-display text-xl font-bold tracking-tight">MiÓrbita</span>
        </button>
        <nav aria-label="Páginas" className="relative hidden items-center gap-1 lg:flex" onMouseLeave={() => { setHover(null); setMega(false) }}>
          <button onMouseEnter={() => { setHover('apps'); setMega(true) }} onClick={() => setMega((m) => !m)} aria-expanded={mega} aria-haspopup="true"
            className="relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/80 hover:text-white">
            {(hover ?? (APP_ROUTES.includes(route) ? 'apps' : route)) === 'apps' && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/12" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="relative">Apps</span>
            <motion.span className="relative" animate={{ rotate: mega ? 180 : 0 }}><Icon d="M6 9l6 6 6-6" size={14} /></motion.span>
          </button>
          {([['arma', 'Arma la tuya'], ['planes', 'Planes']] as const).map(([k, t]) => (
            <button key={k} onMouseEnter={() => { setHover(k); setMega(false) }} onClick={() => (k === 'planes' ? nav('planes') : toHome('arma'))}
              aria-current={route === k ? 'page' : undefined}
              className="relative rounded-full px-4 py-2 text-sm font-semibold text-white/80 transition-colors hover:text-white">
              {(hover ?? (APP_ROUTES.includes(route) ? 'apps' : route)) === k && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/12" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{t}</span>
            </button>
          ))}
          <AnimatePresence>
            {mega && (
              <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute left-1/2 top-[calc(100%+14px)] w-[680px] -translate-x-1/2 rounded-[28px] bg-white p-5 text-ink shadow-[0_40px_100px_rgba(9,9,24,.35)]">
                <span aria-hidden className="absolute -top-4 left-0 h-4 w-full" />
                <div className="grid grid-cols-[1.25fr_1fr] gap-5">
                  <div>
                    <p className="mb-2 text-xs font-extrabold uppercase tracking-[.12em] text-[#166534]">Disponibles</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {LIVE.map((a) => (
                        <button key={a.id} onClick={() => nav(ROUTE_OF_APP[a.appId!])} className="flex items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-paper">
                          <AppIcon app={a} size={40} />
                          <span><b className="block text-sm">{a.name}</b><span className="text-xs text-muted">{a.line}</span></span>
                        </button>
                      ))}
                    </div>
                    <button onClick={() => nav('comercio-demo')} className="mt-2 flex w-full items-center justify-between rounded-2xl bg-paper px-3 py-2.5 text-sm font-bold">
                      Prueba la demo de Comercio en vivo <Icon d={ICONS.arrow} size={16} />
                    </button>
                  </div>
                  <div className="rounded-2xl bg-paper p-3">
                    <p className="mb-2 text-xs font-extrabold uppercase tracking-[.12em] text-orbi">En camino</p>
                    <div className="grid grid-cols-2 gap-1">
                      {SOON.map((a) => (
                        <button key={a.id} onClick={() => toHome('apps')} className="flex items-center gap-2 rounded-xl p-1.5 text-left text-xs font-semibold hover:bg-white">
                          <AppIcon app={a} size={26} dim />{a.name}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => toHome('apps')} className="mt-2 w-full rounded-xl bg-space py-2 text-xs font-bold text-white">Ver catálogo y votar</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setA11y((o) => !o)} aria-expanded={a11y} aria-label="Accesibilidad"
            className={`grid h-10 w-10 place-items-center rounded-full border border-white/15 transition-colors ${a11y ? 'bg-orbi' : 'bg-white/5 hover:bg-white/10'}`}>
            <Icon d={ICONS.a11y} />
          </button>
          <a href="/entrar" className="hidden rounded-full px-4 py-2.5 text-sm font-semibold text-white/80 hover:text-white md:block">Entrar</a>
          <Magnetic onClick={() => enter()} className="hidden rounded-full bg-gold px-5 py-2.5 text-sm font-extrabold text-space shadow-[0_0_30px_rgba(251,191,36,.35)] sm:block">Empezar gratis</Magnetic>
          <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label={menu ? 'Cerrar menú' : 'Abrir menú'}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 lg:hidden">
            <span className="relative block h-3 w-5">
              <motion.span className="absolute left-0 top-0 h-[2px] w-5 rounded bg-white" animate={menu ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} />
              <motion.span className="absolute bottom-0 left-0 h-[2px] w-5 rounded bg-white" animate={menu ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} />
            </span>
          </button>
        </div>
      </motion.header>

      <AnimatePresence>{a11y && <A11yPanel onClose={() => setA11y(false)} />}</AnimatePresence>

      <AnimatePresence>
        {menu && (
          <motion.div className="mesh fixed inset-0 z-40 flex flex-col justify-center gap-2 px-8 pt-20 text-white lg:hidden"
            initial={{ clipPath: 'circle(0% at 92% 4%)' }} animate={{ clipPath: 'circle(150% at 92% 4%)' }} exit={{ clipPath: 'circle(0% at 92% 4%)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}>
            {[{ route: 'inicio' as Route, label: 'Inicio' }, ...LINKS].map((l, i) => (
              <motion.button key={l.route} onClick={() => nav(l.route)} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.05 } }}
                className="flex items-center gap-4 py-2 text-left font-display text-5xl font-bold tracking-tight" aria-current={route === l.route ? 'page' : undefined}>
                <span className="h-3 w-3 rounded-full" style={{ background: 'color' in l && l.color ? l.color : '#fbbf24', opacity: route === l.route ? 1 : 0.5 }} />
                <span className={route === l.route ? '' : 'text-white/70'}>{l.label}</span>
              </motion.button>
            ))}
            <motion.button onClick={() => toHome('apps')} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.5 } }}
              className="mt-4 flex items-center gap-3 self-start rounded-2xl bg-white/10 px-4 py-3 font-bold">
              <span className="font-display text-lg">+{SOON.length}</span> apps en camino · ver catálogo
            </motion.button>
            <motion.button onClick={() => { setMenu(false); enter() }} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.5 } }}
              className="mt-8 self-start rounded-2xl bg-gold px-6 py-4 font-extrabold text-space">Empezar gratis</motion.button>
            <motion.a href="/entrar" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6 } }} className="self-start py-2 text-lg font-semibold text-white/80 underline underline-offset-4">Ya tengo cuenta: entrar</motion.a>
            <motion.a href="/entrar" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.6 } }} className="self-start py-2 text-lg font-semibold text-white/80 underline underline-offset-4">Ya tengo cuenta: entrar</motion.a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function A11yPanel({ onClose }: { onClose: () => void }) {
  const a = useA11y()
  const opts = [
    { k: 'big' as const, t: 'Letra grande', s: 'Todo un poco más grande' },
    { k: 'contrast' as const, t: 'Alto contraste', s: 'Textos más marcados' },
    { k: 'simple' as const, t: 'Modo simple', s: 'Sin animaciones ni 3D' },
  ]
  return (
    <motion.div role="dialog" aria-label="Opciones de accesibilidad"
      initial={{ opacity: 0, y: -12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className="fixed right-[max(12px,calc((100%-1180px)/2))] top-20 z-50 w-[310px] max-w-[calc(100%-24px)] origin-top-right rounded-3xl bg-white p-4 text-ink shadow-[0_30px_80px_rgba(20,20,43,.3)]">
      <div className="mb-2 flex items-center justify-between"><b className="font-display text-lg">Hazlo a tu medida</b>
        <button onClick={onClose} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-xl bg-paper">×</button></div>
      <div className="flex flex-col gap-2">
        {opts.map((o) => (
          <button key={o.k} role="switch" aria-checked={a[o.k]} onClick={() => a.toggle(o.k)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper/60 px-4 py-3 text-left">
            <span><b className="block text-sm">{o.t}</b><span className="text-xs text-muted">{o.s}</span></span>
            <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${a[o.k] ? 'bg-orbi' : 'bg-[#c9c9d9]'}`}>
              <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white ${a[o.k] ? 'right-[3px]' : 'left-[3px]'}`} />
            </span>
          </button>
        ))}
        <button onClick={() => a.speak(document.querySelector('main h1')?.textContent ?? 'MiÓrbita')}
          className="mt-1 flex items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-white">
          <Icon d={ICONS.speaker} size={18} /> Leer el título de esta página
        </button>
      </div>
    </motion.div>
  )
}
