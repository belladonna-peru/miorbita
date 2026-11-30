import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { listActivations } from '@miorbita/auth'
import { requireUser } from '@/lib/session'
import { LIVE_APPS } from '@/lib/plans'
import { SOON } from '@/landing/data/catalog'
import { Launcher } from './Launcher'

export const metadata: Metadata = { title: 'Tu inicio', robots: { index: false } }

export default async function InicioPage() {
  const user = await requireUser()
  if (!user.onboardedAt) redirect('/bienvenida')
  const acts = await listActivations(user.id)
  const mine = acts.map((a) => {
    const app = LIVE_APPS.find((x) => x.id === a.appId)
    if (!app) return null
    const plan = app.plans.find((p) => p.slug === a.plan) ?? app.plans[0]
    return { ...app, planName: plan.name, trialDays: a.trialEndsAt ? Math.max(0, Math.ceil((a.trialEndsAt.getTime() - Date.now()) / 86_400_000)) : null }
  }).filter((x): x is NonNullable<typeof x> => x !== null)
  const others = LIVE_APPS.filter((a) => !acts.some((x) => x.appId === a.id))
  const soon = SOON.map((s) => ({ id: s.id, name: s.name, line: s.line, color: s.color }))
  // Apps que ya se pueden abrir. Cada una es un proyecto aparte con su propia dirección.
  const urls: Record<string, string> = { ren: process.env.URL_RENTAS ?? 'http://localhost:3002', fin: process.env.URL_FINANZAS ?? 'http://localhost:3001' }
  return <Launcher name={user.name ?? ''} mine={mine} others={others} soon={soon} urls={urls} />
}
