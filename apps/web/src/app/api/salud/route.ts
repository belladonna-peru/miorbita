import { pool } from '@miorbita/db'

export const dynamic = 'force-dynamic'

/** Usado por Coolify para saber si el contenedor está sano. */
export async function GET() {
  try {
    await pool.query('select 1')
    return Response.json({ ok: true })
  } catch {
    return Response.json({ ok: false }, { status: 503 })
  }
}
