import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { APPS, APP_PLANS, COMING, ONE_MONTHLY, PERIODS, PERIOD_SUFFIX, priceFor, planSlug, type AppId } from '../data/content'
import { enter } from '../lib/router'
import { AnimatedNumber, Icon, ICONS, Magnetic, spotlight } from '../components/ui'
import { OrbiMini } from '../components/OrbiMini'

const fmt = (v: number) => (v % 1 ? 2 : 0)

export function PeriodToggle({ value, onChange, id = 'period' }: { value: number; onChange: (i: number) => void; id?: string }) {
  return (
    <div role="radiogroup" aria-label="Periodo de pago" className="flex self-start rounded-full bg-white p-1.5 shadow-[0_10px_30px_rgba(20,20,43,.08)] ring-1 ring-line">
      {PERIODS.map((x, i) => (
        <button key={x.id} role="radio" aria-checked={value === i} onClick={() => onChange(i)} className="relative w-[104px] rounded-full py-2.5 sm:w-[140px]">
          {value === i && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-space" transition={{ type: 'spring', stiffness: 380, damping: 28 }} />}
          <span className={`relative block text-sm font-extrabold transition-colors ${value === i ? 'text-white' : 'text-ink'}`}>{x.label}</span>
          <span className={`relative block text-[11px] font-bold transition-colors ${value === i ? 'text-gold' : 'text-orbi'}`}>{x.note}</span>
        </button>
      ))}
    </div>
  )
}

/** Los 3 planes de una app. */
export function TierGrid({ appId, period }: { appId: AppId; period: number }) {
  const app = APPS.find((a) => a.id === appId)!
  const plans = APP_PLANS.find((x) => x.id === appId)!
  const months = PERIODS[period].months
  return (
    <div className="relative overflow-hidden rounded-[36px] p-5 sm:p-8" style={{ background: app.tint }}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="font-display text-2xl font-bold tracking-tight">{plans.tagline}</p>
        <AnimatePresence>{period === 2 && (
          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
            className="rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm" style={{ color: app.ink }}>Regalo anual: {plans.annualGift}</motion.span>
        )}</AnimatePresence>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.tiers.map((t, i) => {
          const price = priceFor(t.monthly, period)
          return (
            <motion.article key={appId + t.name} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.07, type: 'spring', stiffness: 260, damping: 24 } }}
              onMouseMove={spotlight} style={{ ['--glow' as string]: `${app.color}33` }}
              className={`spotlight relative flex flex-col gap-4 rounded-[28px] p-6 transition-shadow duration-500 ${t.best ? 'bg-space text-white shadow-[0_30px_70px_rgba(20,20,43,.3)]' : 'bg-white ring-1 ring-black/5 hover:shadow-[0_24px_60px_rgba(20,20,43,.12)]'}`}>
              {t.best && <span className="absolute right-5 top-5 rounded-full px-2.5 py-1 text-[10px] font-black text-white" style={{ background: app.color }}>EL MÁS ELEGIDO</span>}
              <div><h3 className="font-display text-2xl font-bold">{t.name}</h3><p className={`text-sm ${t.best ? 'text-white/60' : 'text-muted'}`}>{t.for}</p></div>
              <div>
                <p className="font-display text-[44px] font-bold leading-none tracking-tight">
                  {price === 0 ? 'Gratis' : <AnimatedNumber value={price} decimals={fmt(price)} />}
                  {price > 0 && <span className={`text-sm font-medium ${t.best ? 'text-white/60' : 'text-muted'}`}> {PERIOD_SUFFIX[period]}</span>}
                </p>
                <p className={`mt-1 text-xs ${t.best ? 'text-white/60' : 'text-muted'}`}>{price === 0 ? 'Para siempre' : period ? `Equivale a S/ ${(price / months).toFixed(2)} al mes` : 'Cancelas cuando quieras'}</p>
              </div>
              <ul className="flex flex-col gap-2.5 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full" style={{ background: t.best ? app.color : app.tint, color: t.best ? '#fff' : app.ink }}><Icon d={ICONS.check} size={12} /></span>{f}</li>
                ))}
              </ul>
              <button onClick={() => enter({ [appId]: planSlug(t) })} className={`mt-auto rounded-2xl py-3.5 text-sm font-extrabold transition-transform hover:-translate-y-0.5 ${t.best ? 'text-white' : 'bg-space text-white'}`} style={t.best ? { background: app.color } : undefined}>
                {price === 0 ? 'Empezar gratis' : 'Probar 14 días gratis'}
              </button>
            </motion.article>
          )
        })}
      </div>
    </div>
  )
}

export function OneCard({ period }: { period: number }) {
  const total = priceFor(ONE_MONTHLY, period)
  const sumMid = APP_PLANS.reduce((s, a) => s + (a.tiers.find((t) => t.best)?.monthly ?? 0), 0)
  return (
    <article className="conic-border relative flex flex-wrap items-center gap-6 overflow-hidden rounded-[32px] p-6 text-white sm:p-8">
      <OrbiMini size={120} mood="celebra" />
      <div className="flex min-w-[220px] flex-1 flex-col gap-2">
        <span className="self-start rounded-full bg-gold px-2.5 py-1 text-[10px] font-black text-space">MEJOR VALOR</span>
        <h3 className="font-display text-3xl font-bold">Orbi One</h3>
        <p className="text-sm text-white/70">Los planes más elegidos de las 4 apps en una sola suscripción. Por separado pagarías S/ {sumMid.toFixed(2)} al mes.</p>
      </div>
      <div className="flex flex-col items-start gap-3">
        <p className="font-display text-4xl font-bold tracking-tight"><AnimatedNumber value={total} decimals={fmt(total)} /><span className="text-sm font-medium text-white/60"> {PERIOD_SUFFIX[period]}</span></p>
        <Magnetic className="rounded-2xl bg-gold px-6 py-3 text-sm font-extrabold text-space">Quiero las 4</Magnetic>
      </div>
    </article>
  )
}

export function Coming() {
  return (
    <article className="rounded-[32px] bg-white p-6 ring-1 ring-line sm:p-8">
      <p className="mb-4 font-display text-xl font-bold">Más apps en camino</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {COMING.map((c) => (
          <li key={c.name} className="rounded-2xl border border-dashed border-line p-3"><b className="text-sm">{c.name}</b><p className="text-xs text-muted">{c.desc}</p></li>
        ))}
      </ul>
    </article>
  )
}

/** Página de planes completa: eliges la app y ves sus 3 niveles. */
export function Pricing({ initialApp = 0 }: { initialApp?: number }) {
  const [p, setP] = useState(2)
  const [appIdx, setAppIdx] = useState(initialApp)
  const app = APPS[appIdx]
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-40px))] pb-28 pt-36" data-orbi-mood="guino" data-orbi-say="Cada app con su plan. Elige tranquilo." data-orbi-color="#fbbf24">
      <div className="mb-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="font-display text-[clamp(44px,6vw,88px)] font-bold leading-[.92] tracking-[-.045em]">Cada app,<br /><span className="text-orbi">su propio plan.</span></h1>
        <PeriodToggle value={p} onChange={setP} />
      </div>
      <div role="tablist" aria-label="Elige la app" className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4">
        {APPS.map((a, i) => (
          <button key={a.id} role="tab" aria-selected={i === appIdx} onClick={() => setAppIdx(i)}
            className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white px-4 py-3.5 text-left ring-1 ring-line transition-shadow hover:shadow-md">
            {i === appIdx && <motion.span layoutId="app-tab" className="absolute inset-0" style={{ background: a.color }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <span className={`relative grid h-9 w-9 place-items-center rounded-xl transition-colors ${i === appIdx ? 'bg-white/20 text-white' : ''}`} style={i === appIdx ? undefined : { background: a.tint, color: a.ink }}>
              <Icon d={ICONS[a.id]} size={20} />
            </span>
            <span className={`relative font-display text-base font-bold transition-colors ${i === appIdx ? 'text-white' : 'text-ink'}`}>{a.name}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={app.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
          <TierGrid appId={app.id} period={p} />
        </motion.div>
      </AnimatePresence>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]"><OneCard period={p} /><Coming /></div>
      <p className="mt-6 text-center text-xs text-muted">Precios en soles con IGV · Yape y Plin en pago trimestral o anual · Precio de fundador para los primeros 100</p>
    </section>
  )
}
