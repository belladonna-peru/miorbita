import { motion } from 'motion/react'
import { APPS, APP_PLANS } from '../data/content'
import { Hero } from '../sections/Hero'
import { Problems } from '../sections/Problems'
import { AppStore } from '../sections/AppStore'
import { Builder } from '../sections/Builder'
import { ForEveryone } from '../sections/ForEveryone'
import { Finale } from '../sections/Finale'
import { OneCard } from '../sections/Pricing'
import { Icon, ICONS, Magnetic, spotlight } from '../components/ui'
import { go, ROUTE_OF_APP } from '../lib/router'

export function Home() {
  return (
    <>
      <Hero />
      <AppStore />
      <Builder />
      <Problems />
      <ForEveryone />
      <PlansTeaser />
      <Finale />
    </>
  )
}

/** Resumen de planes: cada app con su precio de entrada; el detalle vive en su página y en /planes. */
function PlansTeaser() {
  return (
    <section id="planes" className="mx-auto w-[min(1180px,calc(100%-40px))] py-28" data-orbi-mood="guino" data-orbi-say="Empieza gratis en cualquier app." data-orbi-color="#fbbf24">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h2 className="font-display text-[clamp(40px,5.5vw,80px)] font-bold leading-[.92] tracking-[-.045em]">Empieza gratis<br />en cualquier app.</h2>
        <Magnetic onClick={() => go('planes')} className="rounded-2xl bg-space px-6 py-4 font-extrabold text-white">Ver todos los planes</Magnetic>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {APPS.map((a, i) => {
          const tiers = APP_PLANS.find((x) => x.id === a.id)!.tiers
          const best = tiers.find((t) => t.best)!
          return (
            <motion.button key={a.id} onClick={() => go(ROUTE_OF_APP[a.id])} onMouseMove={spotlight}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="spotlight group flex flex-col gap-4 rounded-[28px] bg-white p-6 text-left ring-1 ring-line transition-shadow duration-500 hover:shadow-[0_30px_70px_rgba(20,20,43,.12)]"
              style={{ ['--glow' as string]: `${a.color}2e` }}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: a.tint, color: a.ink }}><Icon d={ICONS[a.id]} size={24} /></span>
              <b className="font-display text-2xl">{a.name}</b>
              <span className="flex flex-col gap-1 text-sm text-muted">
                {tiers.map((t) => <span key={t.name} className="flex justify-between"><span>{t.name}</span><b className="text-ink">{t.monthly ? `S/ ${t.monthly.toFixed(2)}` : 'Gratis'}</b></span>)}
              </span>
              <span className="mt-auto flex items-center justify-between text-sm font-extrabold" style={{ color: a.ink }}>
                Desde {best.name}: lo más elegido
                <span className="grid h-9 w-9 place-items-center rounded-full text-white transition-transform duration-500 group-hover:rotate-[-45deg]" style={{ background: a.color }}><Icon d={ICONS.arrow} size={16} /></span>
              </span>
            </motion.button>
          )
        })}
      </div>
      <div className="mt-4"><OneCard period={0} /></div>
    </section>
  )
}
