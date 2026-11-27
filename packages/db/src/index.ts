import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

// Pool compartido. pg no conecta hasta la primera consulta, así que el build no necesita base de datos.
// En desarrollo Next recarga módulos: se guarda en globalThis para no abrir conexiones de más.
const g = globalThis as unknown as { __miorbitaPool?: pg.Pool }
export const pool =
  g.__miorbitaPool ?? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30_000 })
if (process.env.NODE_ENV !== 'production') g.__miorbitaPool = pool

export const db = drizzle(pool, { schema })
export type DB = typeof db
export * from './schema'
export { and, eq, gt, gte, isNull, desc, sql, count, inArray } from 'drizzle-orm'
