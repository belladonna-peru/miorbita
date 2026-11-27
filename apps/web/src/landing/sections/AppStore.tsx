import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { CATALOG, CATEGORIES, LIVE, SOON, type CatalogApp, type CatId } from '../data/catalog'
import { AppIcon } from '../components/AppIcon'
import { Icon, ICONS, spotlight } from '../components/ui'
import { OrbiMini } from '../components/OrbiMini'
import { go, ROUTE_OF_APP } from '../lib/router'
import { useVotes } from '../lib/votes'

/** Catálogo del ecosistema: todas las apps de MiÓrbita, disponibles y en camino. */
export function AppStore() {
  const [cat, setCat] = useState<CatId | 'todas'>('todas')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<CatalogApp | null>(null)
  const votes = useVotes()

  const list = useMemo(() => CATALOG.filter((a) =>
    (cat === 'todas' || a.cat === cat) &&
    (a.name + a.line + a.desc).toLowerCase().includes(q.trim().toLowerCase())), [cat, q])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  return (
    <section id="apps" className="relative mx-auto w-[min(1180px,calc(100%-40px))] py-24"
      data-orbi-mood="sorpresa" data-orbi-say="¡Todas estas apps viven en mí!" data-orbi-color="#6366f1">
      <div className="mb-8 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <p className="mb-3 text-sm font-extrabold uppercase tracking-[.14em] text-orbi">El ecosistema</p>
          <h2 className="font-display text-[clamp(40px,5.6vw,84px)] font-bold leading-[.9] tracking-[-.05em]">Todas tus apps,<br />en una sola.</h2>
        </div>
        <div className="flex flex-col gap-4">
          <p className="text-lg text-muted">Cada app resuelve un problema de tu día. Activas solo las que necesitas, con la misma cuenta, y cada mes sumamos una nueva.</p>
          <div className="flex flex-wrap gap-2 text-sm font-bold">
            <span className="flex items-center gap-2 rounded-full bg-[#dcfce7] px-3 py-1.5 text-[#166534]"><span className="h-2 w-2 rounded-full bg-[#16a34a]" />{LIVE.length} disponibles hoy</span>
            <span className="flex items-center gap-2 rounded-full bg-[#eef0ff] px-3 py-1.5 text-[#3730a3]"><span className="h-2 w-2 rounded-full bg-orbi" />{SOON.length} en camino</span>
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Categorías" className="flex gap-1 overflow-x-auto rounded-full bg-white p-1.5 ring-1 ring-line">
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
              className="relative shrink-0 rounded-full px-4 py-2 text-sm font-bold">
              {cat === c.id && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-space" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
              <span className={`relative transition-colors ${cat === c.id ? 'text-white' : 'text-ink'}`}>{c.label}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 ring-1 ring-line md:w-72">
          <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" size={18} className="text-muted" />
          <span className="sr-only">Buscar una app</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="¿Qué necesitas? Ej: cobrar, sismo…" className="w-full bg-transparent text-base outline-none" />
        </label>
      </div>

      <LayoutGroup>
        <motion.ul layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map((a, i) => (
              <motion.li key={a.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1, transition: { delay: Math.min(i, 8) * 0.03 } }} exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
                <button onClick={() => setOpen(a)} onMouseMove={spotlight} aria-label={`${a.name}: ${a.line}${a.status === 'soon' ? ' (próximamente)' : ''}`}
                  className={`spotlight group flex h-full w-full flex-col gap-3 rounded-[26px] p-4 text-left transition-shadow duration-500 sm:p-5 ${a.status === 'live' ? 'bg-white ring-1 ring-line hover:shadow-[0_24px_60px_rgba(20,20,43,.12)]' : 'border border-dashed border-[#c9c9d9] bg-white/50'}`}
                  style={{ ['--glow' as string]: `${a.color}2a` }}>
                  <span className="flex items-start justify-between">
                    <AppIcon app={a} size={56} layoutId={`icon-${a.id}`} dim={a.status === 'soon'} />
                    {a.status === 'live'
                      ? <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-extrabold text-[#166534]">DISPONIBLE</span>
                      : <span className="rounded-full bg-[#eef0ff] px-2 py-0.5 text-[10px] font-extrabold text-[#3730a3]">PRONTO</span>}
                  </span>
                  <span>
                    <b className="block font-display text-lg leading-tight">Orbi {a.name}</b>
                    <span className="text-sm text-muted">{a.line}</span>
                  </span>
                  <span className="mt-auto flex items-center justify-between text-xs font-bold" style={{ color: a.status === 'live' ? a.ink : '#55556e' }}>
                    {a.status === 'live' ? 'Ver la app' : `${a.votes + (votes.voted(a.id) ? 1 : 0)} la esperan`}
                    <span className="grid h-7 w-7 place-items-center rounded-full transition-transform duration-500 group-hover:translate-x-1" style={{ background: a.status === 'live' ? a.tint : '#ececf4' }}><Icon d={ICONS.arrow} size={14} /></span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {list.length === 0 && (
            <li className="col-span-full flex flex-col items-center gap-3 py-12 text-center">
              <OrbiMini size={90} mood="sorpresa" />
              <p className="font-display text-xl font-bold">Todavía no tenemos “{q}”.</p>
              <p className="text-muted">Propónla abajo y la tomamos en cuenta.</p>
            </li>
          )}
        </motion.ul>

        <Suggest />

        <AnimatePresence>
          {open && <QuickView app={open} onClose={() => setOpen(null)} votes={votes} />}
        </AnimatePresence>
      </LayoutGroup>
    </section>
  )
}

function QuickView({ app, onClose, votes }: { app: CatalogApp; onClose: () => void; votes: ReturnType<typeof useVotes> }) {
  const live = app.status === 'live'
  const voted = votes.voted(app.id)
  return (
    <motion.div className="fixed inset-0 z-[70] grid place-items-end bg-space/50 backdrop-blur-sm sm:place-items-center" onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div role="dialog" aria-modal="true" aria-label={`Orbi ${app.name}`} onClick={(e) => e.stopPropagation()}
        initial={{ y: 60, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 60, opacity: 0, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        className="relative w-full max-w-lg overflow-hidden rounded-t-[32px] bg-white p-6 sm:rounded-[32px] sm:p-8">
        <span aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-2xl" style={{ background: app.color }} />
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-paper text-lg">×</button>
        <div className="relative flex items-center gap-4">
          <AppIcon app={app} size={76} layoutId={`icon-${app.id}`} dim={!live} />
          <div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${live ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#eef0ff] text-[#3730a3]'}`}>{live ? 'DISPONIBLE' : 'PRÓXIMAMENTE'}</span>
            <h3 className="font-display text-3xl font-bold">Orbi {app.name}</h3>
            <p className="font-semibold" style={{ color: app.ink }}>{app.line}</p>
          </div>
        </div>
        <p className="relative mt-5 text-lg leading-relaxed text-ink/80">{app.desc}</p>
        <div className="relative mt-6 flex flex-col gap-2 sm:flex-row">
          {live ? (
            <>
              <button onClick={() => { onClose(); go(ROUTE_OF_APP[app.appId!]) }} className="flex-1 rounded-2xl py-3.5 font-extrabold text-white" style={{ background: app.ink }}>Ver todo lo que hace</button>
              <button onClick={() => { onClose(); go('planes') }} className="flex-1 rounded-2xl bg-paper py-3.5 font-bold">Ver planes</button>
            </>
          ) : (
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => votes.toggle(app.id)} aria-pressed={voted}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 font-extrabold transition-colors"
              style={voted ? { background: app.color, color: '#fff' } : { background: app.tint, color: app.ink }}>
              {voted ? '✓ La quieres · te avisamos' : 'La quiero, avísenme'}
              <span className="rounded-full bg-white/30 px-2 py-0.5 text-xs">{app.votes + (voted ? 1 : 0)}</span>
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

function Suggest() {
  const [v, setV] = useState('')
  const [sent, setSent] = useState(false)
  return (
    <div className="mt-6 flex flex-col items-center gap-4 rounded-[28px] bg-space p-5 text-white sm:flex-row sm:p-6">
      <OrbiMini size={64} mood={sent ? 'celebra' : 'guino'} />
      <form className="flex w-full flex-1 flex-col gap-3 sm:flex-row sm:items-center" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { setSent(true); setV('') } }}>
        <label className="flex-1">
          <span className="mb-1 block font-display text-lg font-bold">{sent ? '¡Anotado! Gracias por ayudarnos a crecer.' : '¿Qué app te ayudaría a ti?'}</span>
          <input value={v} onChange={(e) => { setV(e.target.value); setSent(false) }} placeholder="Ej: controlar el combustible de mi mototaxi"
            className="w-full rounded-xl bg-white/10 px-4 py-3 text-base text-white placeholder:text-white/40 outline-none ring-1 ring-white/15 focus:ring-gold" />
        </label>
        <button className="rounded-xl bg-gold px-5 py-3 font-extrabold text-space sm:self-end">Proponer</button>
      </form>
    </div>
  )
}
