import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getSessionUser, SESSION_COOKIE } from '@miorbita/auth'

export const EMAIL_COOKIE = 'mo_email'
export const PICK_COOKIE = 'mo_pick'

/** Opciones comunes. Con COOKIE_DOMAIN=.miorbita.com la sesión sirve en todos los subdominios. */
export function cookieOpts(maxAgeSec: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSec,
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  }
}

export async function currentUser() {
  const jar = await cookies()
  return getSessionUser(jar.get(SESSION_COOKIE)?.value)
}

/** Para páginas privadas: sin sesión válida, al registro. */
export async function requireUser() {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  return user
}
