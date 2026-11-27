import { db, users, loginCodes, sessions, appActivations, and, eq, gt, gte, isNull, desc, count } from '@miorbita/db'
import { hash, sameHash, newCode, newToken } from './crypto'
import { sendCodeEmail } from './email'

export const CODE_TTL_MIN = 10
export const MAX_ATTEMPTS = 5
export const MAX_CODES_PER_WINDOW = 3
export const SESSION_DAYS = 30
export const SESSION_COOKIE = 'mo_session'

export const normalizeEmail = (e: string) => e.trim().toLowerCase()

export type RequestResult = { ok: true } | { ok: false; reason: 'rate_limited'; retryInMin: number }

/** Paso 1: genera un código y lo envía. Máximo 3 por correo cada 10 minutos. */
export async function requestCode(rawEmail: string): Promise<RequestResult> {
  const email = normalizeEmail(rawEmail)
  const since = new Date(Date.now() - CODE_TTL_MIN * 60_000)
  const [{ n }] = await db.select({ n: count() }).from(loginCodes)
    .where(and(eq(loginCodes.email, email), gte(loginCodes.createdAt, since)))
  if (n >= MAX_CODES_PER_WINDOW) return { ok: false, reason: 'rate_limited', retryInMin: CODE_TTL_MIN }

  const code = newCode()
  // Un código nuevo invalida los anteriores pendientes.
  await db.update(loginCodes).set({ usedAt: new Date() })
    .where(and(eq(loginCodes.email, email), isNull(loginCodes.usedAt)))
  await db.insert(loginCodes).values({
    email, codeHash: hash(code), expiresAt: new Date(Date.now() + CODE_TTL_MIN * 60_000),
  })
  await sendCodeEmail(email, code)
  return { ok: true }
}

export type VerifyResult =
  | { ok: true; token: string; expiresAt: Date; isNew: boolean }
  | { ok: false; reason: 'invalid' | 'expired' | 'too_many'; attemptsLeft?: number }

/** Paso 2: comprueba el código. Si es correcto crea (o encuentra) la cuenta y abre sesión. */
export async function verifyCode(rawEmail: string, code: string, userAgent?: string): Promise<VerifyResult> {
  const email = normalizeEmail(rawEmail)
  const [row] = await db.select().from(loginCodes)
    .where(and(eq(loginCodes.email, email), isNull(loginCodes.usedAt)))
    .orderBy(desc(loginCodes.createdAt)).limit(1)

  if (!row || row.expiresAt < new Date()) return { ok: false, reason: 'expired' }
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, reason: 'too_many' }

  if (!sameHash(row.codeHash, hash(code))) {
    const attempts = row.attempts + 1
    await db.update(loginCodes).set({ attempts, ...(attempts >= MAX_ATTEMPTS ? { usedAt: new Date() } : {}) })
      .where(eq(loginCodes.id, row.id))
    return attempts >= MAX_ATTEMPTS
      ? { ok: false, reason: 'too_many' }
      : { ok: false, reason: 'invalid', attemptsLeft: MAX_ATTEMPTS - attempts }
  }

  // Marcar como usado de forma atómica: si dos pestañas envían el mismo código, solo una gana.
  const used = await db.update(loginCodes).set({ usedAt: new Date() })
    .where(and(eq(loginCodes.id, row.id), isNull(loginCodes.usedAt))).returning({ id: loginCodes.id })
  if (used.length === 0) return { ok: false, reason: 'expired' }

  const inserted = await db.insert(users).values({ email }).onConflictDoNothing().returning({ id: users.id })
  const isNew = inserted.length > 0
  const userId = isNew ? inserted[0].id : (await db.select({ id: users.id }).from(users).where(eq(users.email, email)))[0].id

  const token = newToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await db.insert(sessions).values({ id: hash(token), userId, userAgent: userAgent?.slice(0, 300), expiresAt })
  return { ok: true, token, expiresAt, isNew }
}

export type SessionUser = { id: string; email: string; name: string | null; onboardedAt: Date | null }

/** Devuelve la persona dueña del token, o null si la sesión no existe o venció. */
export async function getSessionUser(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null
  const [row] = await db.select({ id: users.id, email: users.email, name: users.name, onboardedAt: users.onboardedAt })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hash(token)), gt(sessions.expiresAt, new Date()))).limit(1)
  return row ?? null
}

export async function destroySession(token: string | undefined) {
  if (token) await db.delete(sessions).where(eq(sessions.id, hash(token)))
}

/** Guarda nombre y apps elegidas en la bienvenida. */
export async function completeOnboarding(userId: string, name: string, apps: { appId: string; plan: string }[]) {
  await db.transaction(async (tx) => {
    await tx.update(users).set({ name, onboardedAt: new Date() }).where(eq(users.id, userId))
    for (const a of apps) {
      // Los planes de pago empiezan con 14 días de prueba; el cobro llegará con la pasarela.
      const trialEndsAt = a.plan === 'free' ? null : new Date(Date.now() + 14 * 86_400_000)
      await tx.insert(appActivations).values({ userId, appId: a.appId, plan: a.plan, trialEndsAt })
        .onConflictDoUpdate({ target: [appActivations.userId, appActivations.appId], set: { plan: a.plan, trialEndsAt, updatedAt: new Date() } })
    }
  })
}

/** Activa una app sin tocar las demás (si ya existe, la deja como está). */
export async function activateApp(userId: string, appId: string, plan = 'free') {
  await db.insert(appActivations).values({ userId, appId, plan }).onConflictDoNothing()
}

export async function listActivations(userId: string) {
  return db.select().from(appActivations).where(eq(appActivations.userId, userId)).orderBy(appActivations.createdAt)
}
