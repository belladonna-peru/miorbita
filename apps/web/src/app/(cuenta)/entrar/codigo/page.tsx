import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { EMAIL_COOKIE } from '@/lib/session'
import { CodeForm } from './CodeForm'

export const metadata: Metadata = { title: 'Tu código', robots: { index: false } }

export default async function CodigoPage() {
  const email = (await cookies()).get(EMAIL_COOKIE)?.value
  if (!email) redirect('/entrar')
  return <CodeForm email={email} />
}
