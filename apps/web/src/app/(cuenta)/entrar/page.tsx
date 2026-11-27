import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/session'
import { LIVE_APPS, parsePick } from '@/lib/plans'
import { EmailForm } from './EmailForm'

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } }

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ pick?: string }> }) {
  const user = await currentUser()
  if (user) redirect(user.onboardedAt ? '/inicio' : '/bienvenida')
  const pick = parsePick((await searchParams).pick)
  const chosen = Object.entries(pick).map(([id, plan]) => {
    const app = LIVE_APPS.find((a) => a.id === id)!
    return { name: app.name, color: app.color, plan: app.plans.find((p) => p.slug === plan)!.name }
  })
  const pickRaw = Object.entries(pick).map(([a, p]) => `${a}:${p}`).join(',')
  return <EmailForm chosen={chosen} pick={pickRaw} />
}
