'use client'
import { useActionState, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { finishOnboarding, type FormState } from '../actions'
import { Alert, Frame, Submit } from '@/components/cuenta/Frame'
import { Icon, ICONS } from '@/landing/components/ui'
import type { LiveApp } from '@/lib/plans'

const money = (n: number) => (n === 0 ? 'Gratis' : `S/ ${n.toFixed(2)} al mes`)

export function Onboarding({ apps, initial, name, email }: { apps: LiveApp[]; initial: Record<string, string>; name: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(finishOnboarding, undefined)
  const [pick, setPick] = useState<Record<string, string>>(initial)
  const [who, setWho] = useState(name)
  const first = who.trim().split(' ')[0]
  const chosen = apps.filter((a) => pick[a.id])
  const paid = chosen.filter((a) => pick[a.id] !== 'free')

  const toggle = (id: string) => setPick((p) => {
    const n = { ...p }
    if (n[id]) delete n[id]; else n[id] = 'free'
    return n
  })

  return (
    <Frame mood={chosen.length ? 'celebra' : 'feliz'}
      say={first ? `¡Hola, ${first}! Armemos tu MiÓrbita.` : '¡Bienvenida, bienvenido!'}
      sub="Elige con qué apps empiezas. Puedes sumar o quitar apps cuando quieras." step={{ n: 3, of: 3 }}>
      <form action={action} className="flex flex-col gap-7" noValidate>
        <div>
          <p className="text-sm font-bold text-muted">Entraste como {email}</p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-[-.03em]">Tu cuenta está lista</h1>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold">¿Cómo te llamamos?</span>
          <input name="name" value={who} onChange={(e) => setWho(e.target.value)} autoComplete="given-name" required maxLength={60}
            placeholder="Tu nombre" className="rounded-2xl border-2 border-line bg-white px-4 py-4 text-lg outline-none focus:border-orbi" />
        </label>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-base font-bold">¿Con qué apps empiezas?</legend>
          {apps.map((a) => {
            const on = !!pick[a.id]
            return (
              <div key={a.id} className={`overflow-hidden rounded-3xl bg-white ring-2 transition-shadow ${on ? 'shadow-[0_16px_40px_rgba(20,20,43,.10)]' : 'ring-transparent'}`}
                style={on ? { ['--tw-ring-color' as string]: a.color } : undefined}>
                <label className="flex cursor-pointer items-center gap-4 p-4">
                  <input type="checkbox" name="app" value={a.id} checked={on} onChange={() => toggle(a.id)} className="peer sr-only" />
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white" style={{ background: a.color }} aria-hidden>
                    <Icon d={ICONS[a.id]} size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[17px]">{a.name}</b>
                    <span className="block text-sm leading-snug text-muted">{a.solution}</span>
                  </span>
                  <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-gold ${on ? 'border-transparent text-white' : 'border-line'}`}
                    style={on ? { background: a.color } : undefined}>
                    {on && <Icon d={ICONS.check} size={14} />}
                  </span>
                </label>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                      <div role="radiogroup" aria-label={`Plan de ${a.name}`} className="grid gap-2 px-4 pb-4 sm:grid-cols-3">
                        {a.plans.map((p) => {
                          const sel = pick[a.id] === p.slug
                          return (
                            <label key={p.slug} className={`cursor-pointer rounded-2xl border-2 p-3 transition-colors ${sel ? '' : 'border-line hover:border-black/15'}`}
                              style={sel ? { borderColor: a.color, background: a.tint } : undefined}>
                              <input type="radio" name={`plan_${a.id}`} value={p.slug} checked={sel} className="sr-only"
                                onChange={() => setPick((x) => ({ ...x, [a.id]: p.slug }))} />
                              <b className="block text-sm">{p.name}</b>
                              <span className="block text-xs text-muted">{money(p.monthly)}</span>
                            </label>
                          )
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </fieldset>

        <div className="rounded-2xl bg-white p-4 text-[15px] ring-1 ring-black/5" aria-live="polite">
          {chosen.length === 0 ? 'Aún no eliges apps.'
            : paid.length === 0 ? <>Empiezas gratis con <b>{chosen.length} {chosen.length === 1 ? 'app' : 'apps'}</b>. No te pedimos tarjeta.</>
            : <>Los planes de pago tienen <b>14 días de prueba</b>. No te cobramos nada hoy: te avisamos antes de que termine la prueba.</>}
        </div>

        {state?.error && <Alert>{state.error}</Alert>}
        <Submit pending={pending}>{pending ? 'Preparando tu inicio…' : 'Listo, entrar a MiÓrbita'}</Submit>
      </form>
    </Frame>
  )
}
