// Aplica las migraciones pendientes. Se ejecuta al arrancar el contenedor, antes del servidor.
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Falta DATABASE_URL')
const pool = new pg.Pool({ connectionString: url, max: 1 })
const here = path.dirname(fileURLToPath(import.meta.url))
await migrate(drizzle(pool), { migrationsFolder: process.env.MIGRATIONS_DIR ?? path.join(here, '..', 'migrations') })
await pool.end()
console.log('Migraciones aplicadas')
