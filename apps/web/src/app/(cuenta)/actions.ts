'use server'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requestCode, verifyCode, destroySession, completeOnboarding, activateApp, getSessionUser, SESSION_COOKIE, CODE_TTL_MIN, SESSION_DAYS } from '@miorbita/auth'
import { cookieOpts, currentUser, EMAIL_COOKIE, PICK_COOKIE } from '@/lib/session'
import { isAppId, isValidPlan } from '@/lib/plans'

export type FormState = { error?: string; info?: string; email?: string } | undefined

const emailSchema = z.email({ error: 'Revisa tu correo: parece que falta algo (por ejemplo, la @).' }).max(254)

/** Paso 1: pide el correo y envía el código. */
export async function sendCode(_: FormState, form: FormData): Promise<FormState> {
  const raw = String(form.get('email') ?? '').trim()
  const parsed = emailSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: raw }

  const res = await requestCode(parsed.data).catch((e) => { console.error(e); return null })
  if (!res) return { error: 'No pudimos enviar el código ahora. Inténtalo en un minuto.', email: raw }
  if (!res.ok) return { error: `Ya pediste varios códigos. Espera ${res.retryInMin} minutos y vuelve a intentarlo.`, email: raw }

  const jar = await cookies()
  jar.set(EMAIL_COOKIE, parsed.data.toLowerCase(), cookieOpts(CODE_TTL_MIN * 60 + 300))
  const pick = String(form.get('pick') ?? '')
  if (pick) jar.set(PICK_COOKIE, pick, cookieOpts(3600))
  redirect('/entrar/codigo')
}

/** Reenvía el código al correo pendiente. */
export async function resendCode(): Promise<FormState> {
  const email = (await cookies()).get(EMAIL_COOKIE)?.value
  if (!email) redirect('/entrar')
  const res = await requestCode(email).catch(() => null)
  if (!res) return { error: 'No pudimos reenviar el código. Inténtalo en un minuto.' }
  if (!res.ok) return { error: `Ya pediste varios códigos. Espera ${res.retryInMin} minutos.` }
  return { info: 'Te enviamos un código nuevo. El anterior ya no sirve.' }
}

/** Paso 2: comprueba el código y abre sesión. */
export async function checkCode(_: FormState, form: FormData): Promise<FormState> {
  const jar = await cookies()
  const email = jar.get(EMAIL_COOKIE)?.value
  if (!email) redirect('/entrar')
  const code = String(form.get('code') ?? '').replace(/\D/g, '')
  if (code.length !== 6) return { error: 'El código tiene 6 números.' }

  const ua = (await headers()).get('user-agent') ?? undefined
  const res = await verifyCode(email, code, ua)
  if (!res.ok) {
    if (res.reason === 'invalid') return { error: `Ese código no es. Te quedan ${res.attemptsLeft} intentos.` }
    if (res.reason === 'too_many') return { error: 'Demasiados intentos. Pide un código nuevo.' }
    return { error: 'El código venció. Pide uno nuevo.' }
  }
  jar.set(SESSION_COOKIE, res.token, cookieOpts(SESSION_DAYS * 86_400))
  jar.delete(EMAIL_COOKIE)
  const user = await getSessionUser(res.token)
  redirect(user?.onboardedAt ? '/inicio' : '/bienvenida')
}

/** Bienvenida: nombre y apps elegidas. */
export async function finishOnboarding(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const name = String(form.get('name') ?? '').trim().replace(/\s+/g, ' ')
  if (name.length < 2) return { error: '¿Cómo te llamamos? Escribe tu nombre.' }
  if (name.length > 60) return { error: 'Tu nombre es muy largo: usa uno más corto.' }

  const apps = form.getAll('app').map(String).filter(isAppId)
    .map((appId) => ({ appId, plan: String(form.get(`plan_${appId}`) ?? 'free') }))
    .map((a) => (isValidPlan(a.appId, a.plan) ? a : { ...a, plan: 'free' }))
  if (apps.length === 0) return { error: 'Elige al menos una app para empezar. Luego puedes sumar más.' }

  await completeOnboarding(user.id, name, apps)
  ;(await cookies()).delete(PICK_COOKIE)
  redirect('/inicio')
}

/** Desde el inicio: activa una app más (gratis). */
export async function addApp(form: FormData) {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const appId = String(form.get('app') ?? '')
  if (isAppId(appId)) await activateApp(user.id, appId, 'free')
  redirect('/inicio')
}

export async function logout() {
  const jar = await cookies()
  await destroySession(jar.get(SESSION_COOKIE)?.value)
  jar.delete(SESSION_COOKIE)
  redirect('/')
}
