import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import * as schema from './schema'

/**
 * Base de datos local. En el navegador, Electron y Android se guarda en IndexedDB del propio equipo,
 * así que funciona sin internet y los datos no se pierden al cerrar la app.
 */
const ARCHIVOS = import.meta.glob('../../migrations/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const MIGRACIONES = Object.entries(ARCHIVOS)
  .map(([ruta, sql]) => ({ nombre: ruta.split('/').pop()!.replace('.sql', ''), sql }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre))

export type Db = ReturnType<typeof drizzle<typeof schema>>
let listo: Promise<{ pg: PGlite; db: Db }> | null = null

export function abrirBase(destino = 'idb://orbi-finanzas') {
  if (!listo) {
    listo = (async () => {
      const pg = await PGlite.create(destino)
      await migrar(pg)
      return { pg, db: drizzle(pg, { schema }) }
    })()
  }
  return listo
}

/** Aplica las migraciones pendientes, en orden y cada una en su transacción. */
async function migrar(pg: PGlite) {
  await pg.exec(`create schema if not exists fin;
    create table if not exists fin._migraciones (nombre text primary key, aplicada_en timestamptz not null default now());`)
  const hechas = new Set((await pg.query<{ nombre: string }>('select nombre from fin._migraciones')).rows.map((r) => r.nombre))
  for (const m of MIGRACIONES) {
    if (hechas.has(m.nombre)) continue
    // La primera migración trae "create schema fin", que ya existe.
    const sentencias = m.sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean)
      .map((s) => s.replace(/^CREATE SCHEMA "fin";?$/i, ''))
    await pg.transaction(async (tx) => {
      for (const s of sentencias) if (s) await tx.exec(s)
      await tx.query('insert into fin._migraciones (nombre) values ($1)', [m.nombre])
    })
  }
}
