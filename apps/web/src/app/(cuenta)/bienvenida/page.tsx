import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { listActivations } from '@miorbita/auth'
import { requireUser, PICK_COOKIE } from '@/lib/session'
import { LIVE_APPS, parsePick } from '@/lib/plans'
import { Onboarding } from './Onboarding'

export const metadata: Metadata = { title: 'Bienvenida', robots: { index: false } }

export default async function BienvenidaPage() {
  const user = await requireUser()
  const current = await listActivations(user.id)
  // Lo que eligió en la web antes de registrarse; si no eligió nada, Finanzas gratis como punto de partida.
  const pick = parsePick((await cookies()).get(PICK_COOKIE)?.value)
  const initial: Record<string, string> = Object.fromEntries(current.map((a) => [a.appId, a.plan]))
  Object.assign(initial, pick)
  if (Object.keys(initial).length === 0) initial.fin = 'free'
  return <Onboarding apps={LIVE_APPS} initial={initial} name={user.name ?? ''} email={user.email} />
}
