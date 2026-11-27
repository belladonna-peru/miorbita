import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { LIVE, SOON } from '../data/catalog'
import { APP_PLANS, ONE_MONTHLY, planSlug } from '../data/content'
import { AppIcon } from '../components/AppIcon'
import { AnimatedNumber, Icon, ICONS } from '../components/ui'
import { OrbiMini } from '../components/OrbiMini'
import { enter, go } from '../lib/router'

type Choice = 'off' | 'free' | 'pro'
const proPrice = (id: string) => APP_PLANS.find((p) => p.id === id)?.tiers.find((t) => t.best)?.monthly ?? 0
const proName = (id: string) => APP_PLANS.find((p) => p.id === id)?.tiers.find((t) => t.best)?.name ?? 'Pro'

/** "Arma tu MiÓrbita": activas apps y ves tu pantalla de inicio y tu precio al instante. */
export function Builder() {
  const [pick, setPick] = useState<Record<string, Choice>>({ fin: 'free', fam: 'free', ren: 'off', com: 'off' })
  const active = LIVE.filter((a) => pick[a.id] !== 'off')
  const pros = LIVE.filter((a) => pick[a.id] === 'pro')
  const total = pros.reduce((t, a) => t + proPrice(a.id), 0)
  const suggestOne = pros.length >= 3 && total > ONE_MONTHLY
  const set = (id: string, c: Choice) => setPick((p) => ({ ...p, [id]: c }))

  return (
    <section id="arma" className="relative overflow-hidden bg-space py-24 text-white"
      data-orbi-mood="guino" data-orbi-say="Activa solo lo que necesitas." data-orbi-color="#fbbf24">
      <div aria-hidden className="mesh absolute inset-0 opacity-70" />
      <div className="relative mx-auto grid w-[min(1180px,calc(100%-40px))] items-center gap-12 lg:grid-cols-[1.1fr_auto]">
        <div className="flex flex-col gap-6">
          <div>
            <p className="mb-3 text-sm font-extrabold uppercase tracking-[.14em] text-gold">Arma tu MiÓrbita</p>
            <h2 className="font-display text-[clamp(38px,5vw,72px)] font-bold leading-[.92] tracking-[-.045em]">Activa lo que necesitas.<br /><span className="text-white/50">Paga solo eso.</span></h2>
          </div>
          <ul className="flex flex-col gap-2">
            {LIVE.map((a) => {
              const c = pick[a.id]
              return (
                <li key={a.id} className="glass flex flex-wrap items-center gap-3 rounded-2xl p-3 sm:flex-nowrap">
                  <AppIcon app={a} size={44} dim={c === 'off'} />
                  <span className="min-w-0 flex-1"><b className="block">Orbi {a.name}</b><span className="text-xs text-white/60">{a.line}</span></span>
                  <div role="radiogroup" aria-label={`Orbi ${a.name}`} className="flex w-full rounded-full bg-white/10 p-1 sm:w-auto">
                    {([['off', 'No'], ['free', 'Gratis'], ['pro', proName(a.id)]] as [Choice, string][]).map(([k, t]) => (
                      <button key={k} role="radio" aria-checked={c === k} onClick={() => set(a.id, k)} className="relative flex-1 rounded-full px-3 py-1.5 text-xs font-bold sm:flex-none">
                        {c === k && <motion.span layoutId={`b-${a.id}`} className="absolute inset-0 rounded-full" style={{ background: k === 'off' ? 'rgb(255 255 255 / .25)' : a.color }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} />}
                        <span className="relative">{t}</span>
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="flex flex-wrap items-center gap-2 text-sm text-white/60">
            Pronto:{SOON.slice(0, 5).map((a) => <span key={a.id} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/80">{a.name}</span>)}<span className="text-xs">y más</span>
          </p>

          <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
            <div>
              <p className="text-sm text-white/60">Tu MiÓrbita al mes</p>
              <p className="font-display text-4xl font-bold">{total === 0 ? 'Gratis' : <AnimatedNumber value={suggestOne ? ONE_MONTHLY : total} />}</p>
              <AnimatePresence mode="wait">
                <motion.p key={suggestOne ? 'one' : active.length} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-xs text-gold">
                  {suggestOne ? `Con Orbi One ahorras S/ ${(total - ONE_MONTHLY).toFixed(2)} al mes` : `${active.length} ${active.length === 1 ? 'app activa' : 'apps activas'} · una sola cuenta`}
                </motion.p>
              </AnimatePresence>
            </div>
            <button onClick={() => enter(Object.fromEntries(active.map((a) => [a.id, pick[a.id] === 'pro' ? planSlug(APP_PLANS.find((p) => p.id === a.id)!.tiers.find((t) => t.best)!) : 'free'])))} className="rounded-2xl bg-gold px-5 py-3 font-extrabold text-space">Empezar así</button>
          </div>
        </div>

        <Launcher active={active.map((a) => a.id)} />
      </div>
    </section>
  )
}

/** Pantalla de inicio de MiÓrbita en el celular: se arma con las apps que activas. */
function Launcher({ active }: { active: string[] }) {
  const apps = LIVE.filter((a) => active.includes(a.id))
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
  return (
    <div className="mx-auto h-[600px] w-[300px] rounded-[48px] border-[10px] border-[#05050f] bg-[#05050f] shadow-[0_50px_120px_rgba(0,0,0,.5)]">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[38px] bg-paper p-4 pt-9 text-ink">
        <span aria-hidden className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-[#05050f]" />
        <div className="flex items-center justify-between">
          <div><p className="text-xs text-muted">{hello},</p><p className="font-display text-xl font-bold">Miguel</p></div>
          <OrbiMini size={46} mood={apps.length >= 3 ? 'celebra' : apps.length ? 'feliz' : 'dormido'} />
        </div>
        <div className="mt-3 rounded-2xl bg-space p-3 text-white">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gold">Orbi · hoy</p>
          <ul className="flex min-h-[64px] flex-col gap-1 text-[13px]" aria-live="polite">
            <AnimatePresence initial={false}>
              {apps.length === 0 && <motion.li key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-white/60">Activa una app para empezar.</motion.li>}
              {apps.map((a) => (
                <motion.li key={a.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />{a.today}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
        <p className="mb-2 mt-4 text-xs font-bold text-muted">Tus apps</p>
        <LayoutGroup>
          <div className="grid grid-cols-4 gap-3">
            <AnimatePresence mode="popLayout">
              {apps.map((a) => (
                <motion.div key={a.id} layout initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="flex flex-col items-center gap-1">
                  <span className="relative">
                    <AppIcon app={a} size={50} />
                    {a.badge && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#ef4444] px-1 text-[10px] font-black text-white ring-2 ring-paper">{a.badge}</span>}
                  </span>
                  <span className="text-[10px] font-semibold">{a.name}</span>
                </motion.div>
              ))}
              <motion.div key="more" layout className="flex flex-col items-center gap-1">
                <span className="grid h-[50px] w-[50px] place-items-center rounded-[14px] border-2 border-dashed border-[#c9c9d9] text-muted"><Icon d="M12 5v14M5 12h14" size={22} /></span>
                <span className="text-[10px] font-semibold text-muted">Más apps</span>
              </motion.div>
            </AnimatePresence>
          </div>
        </LayoutGroup>
        <div className="mt-auto flex items-center justify-around rounded-2xl bg-white p-2.5 shadow-sm" aria-hidden>
          {[ICONS.fin, 'M12 3v18M3 12h18', 'M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'].map((d, i) => (
            <span key={i} className={`grid h-9 w-9 place-items-center rounded-xl ${i === 0 ? 'bg-space text-white' : 'text-muted'}`}><Icon d={i === 0 ? 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' : d} size={18} /></span>
          ))}
        </div>
      </div>
    </div>
  )
}
