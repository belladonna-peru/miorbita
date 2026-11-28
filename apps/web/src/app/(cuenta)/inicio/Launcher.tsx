'use client'
import { motion } from 'motion/react'
import { OrbiMini } from '@/landing/components/OrbiMini'
import { Icon, ICONS } from '@/landing/components/ui'
import { addApp, logout } from '../actions'
import type { LiveApp } from '@/lib/plans'

type Mine = LiveApp & { planName: string; trialDays: number | null }
type Soon = { id: string; name: string; line: string; color: string }

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function Launcher({ name, mine, others, soon, urls }: { name: string; mine: Mine[]; others: LiveApp[]; soon: Soon[]; urls: Record<string, string> }) {
  const first = name.split(' ')[0]
  return (
    <div className="min-h-dvh bg-paper">
      <header className="mesh grain relative overflow-hidden px-5 pb-24 pt-5 text-white sm:px-10">
        <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
          <a href="/" className="flex items-center gap-2.5" aria-label="MiÓrbita, página principal">
            <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden><circle cx="17" cy="17" r="8" fill="#6366F1" /><ellipse cx="17" cy="17" rx="15" ry="6" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 17 17)" /></svg>
            <span className="font-display text-lg font-bold">MiÓrbita</span>
          </a>
          <form action={logout}><button className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/15">Salir</button></form>
        </div>
        <div className="relative z-10 mx-auto mt-8 flex w-full max-w-5xl items-center gap-5">
          <OrbiMini size={92} mood="feliz" follow />
          <div>
            <p className="text-white/70">{greeting()}{first ? `, ${first}` : ''}</p>
            <h1 className="font-display text-[clamp(30px,4.5vw,54px)] font-bold leading-none tracking-[-.03em]">Tu MiÓrbita</h1>
          </div>
        </div>
      </header>

      <main id="contenido" className="relative z-10 mx-auto -mt-16 flex w-full max-w-5xl flex-col gap-12 px-5 pb-20 sm:px-10">
        <section aria-labelledby="mis-apps">
          <h2 id="mis-apps" className="sr-only">Mis apps</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {mine.map((a, i) => (
              <motion.li key={a.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.06 } }}
                className="flex flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_20px_50px_rgba(20,20,43,.08)] ring-1 ring-black/5">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl text-white" style={{ background: a.color }} aria-hidden><Icon d={ICONS[a.id]} size={26} /></span>
                  <div className="min-w-0 flex-1">
                    <b className="block text-lg">{a.name}</b>
                    <span className="text-sm text-muted">Plan {a.planName}{a.trialDays !== null ? ` · prueba: ${a.trialDays} días` : ''}</span>
                  </div>
                </div>
                {urls[a.id] ? (
                  <div className="flex flex-col gap-3">
                    <p className="rounded-2xl p-4 text-[15px]" style={{ background: a.tint, color: a.ink }}>
                      <b>Lista para usar.</b> Funciona también sin internet en tu PC y en tu celular.
                    </p>
                    <a href={urls[a.id]} className="flex h-12 items-center justify-center rounded-2xl text-[15px] font-extrabold text-white" style={{ background: a.color }}>
                      Abrir {a.name}
                    </a>
                  </div>
                ) : (
                  /* Estado honesto: las apps se están construyendo una por una. */
                  <div className="rounded-2xl p-4 text-[15px]" style={{ background: a.tint, color: a.ink }}>
                    <b>Ya está activada.</b> Estamos terminando esta app: te avisamos por correo apenas puedas usarla.
                  </div>
                )}
              </motion.li>
            ))}
          </ul>
        </section>

        {others.length > 0 && (
          <section aria-labelledby="sumar">
            <h2 id="sumar" className="mb-4 font-display text-2xl font-bold">Suma más apps</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((a) => (
                <li key={a.id} className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-black/5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: a.color }} aria-hidden><Icon d={ICONS[a.id]} size={20} /></span>
                  <b className="flex-1">{a.name}</b>
                  <form action={addApp}>
                    <input type="hidden" name="app" value={a.id} />
                    <button className="rounded-full bg-space px-4 py-2 text-sm font-bold text-white" aria-label={`Activar ${a.name} gratis`}>Activar</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="vienen">
          <h2 id="vienen" className="mb-1 font-display text-2xl font-bold">Apps que vienen</h2>
          <p className="mb-4 text-muted">MiÓrbita va creciendo. Estas llegan pronto a tu cuenta.</p>
          <ul className="flex flex-wrap gap-2">
            {soon.map((s) => (
              <li key={s.id} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/5" title={s.line}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
