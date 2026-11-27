import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

function pepper() {
  const s = process.env.AUTH_SECRET
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET debe tener al menos 32 caracteres')
    return 'dev-secret-no-usar-en-produccion-000000'
  }
  return s
}

/** Hash con "pimienta": aunque alguien lea la base de datos, no puede probar códigos sin el secreto. */
export function hash(value: string) {
  return createHash('sha256').update(pepper()).update(':').update(value).digest('hex')
}

export function sameHash(a: string, b: string) {
  const x = Buffer.from(a, 'hex'), y = Buffer.from(b, 'hex')
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Código de 6 dígitos, uniforme (randomInt evita sesgos). */
export const newCode = () => randomInt(0, 1_000_000).toString().padStart(6, '0')

/** Token de sesión: 32 bytes aleatorios en base64url. */
export const newToken = () => randomBytes(32).toString('base64url')
