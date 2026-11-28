import { and, eq, isNull, sql } from 'drizzle-orm'
import { abrirBase } from './client'
import { perfil, propiedades, unidades, inquilinos, contratos, cargos, pagos, gastos } from './schema'
import { hoy, periodoDe, sumarMeses, venceEn } from '../lib/formato'

/**
 * Toda la lógica de Orbi Rentas. Las pantallas solo llaman a estas funciones.
 * Después de cada cambio se llama a avisar(), y las pantallas vuelven a leer.
 */

// ── Aviso de cambios (las pantallas se suscriben) ──────────────────────────
type Oyente = () => void
const oyentes = new Set<Oyente>()
export const suscribir = (f: Oyente) => { oyentes.add(f); return () => { oyentes.delete(f) } }
export const avisar = () => oyentes.forEach((f) => f())

const base = () => abrirBase()
async function q<T>(texto: string, params: unknown[] = []): Promise<T[]> {
  const { pg } = await base()
  return (await pg.query<T>(texto, params)).rows
}
const ahora = () => new Date()

// ── Perfil y PIN ───────────────────────────────────────────────────────────
export async function obtenerPerfil() {
  const { db } = await base()
  const [p] = await db.select().from(perfil).where(eq(perfil.id, 'yo'))
  return p ?? null
}

export async function guardarPerfil(datos: { nombre: string; firma?: string | null; celular?: string | null }) {
  const { db } = await base()
  await db.insert(perfil).values({ id: 'yo', ...datos })
    .onConflictDoUpdate({ target: perfil.id, set: { nombre: datos.nombre, firma: datos.firma ?? null, celular: datos.celular ?? null } })
  avisar()
}

async function hashPin(pin: string) {
  const datos = new TextEncoder().encode('orbi-rentas:' + pin)
  const h = await crypto.subtle.digest('SHA-256', datos)
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('')
}
export async function ponerPin(pin: string | null) {
  const { db } = await base()
  await db.update(perfil).set({ pinHash: pin ? await hashPin(pin) : null }).where(eq(perfil.id, 'yo'))
  avisar()
}
export async function pinCorrecto(pin: string) {
  const p = await obtenerPerfil()
  return !p?.pinHash || p.pinHash === (await hashPin(pin))
}

// ── Rentas automáticas ─────────────────────────────────────────────────────
/**
 * Crea la renta de cada mes para cada contrato, desde su inicio hasta el mes actual
 * (o hasta que terminó). Si ya existe, no la duplica. Se ejecuta al abrir la app.
 */
export async function generarRentas(fecha = hoy()) {
  const { pg } = await base()
  const r = await pg.query(`
    INSERT INTO ren.cargos (contrato_id, periodo, concepto, monto, vence)
    SELECT k.id, to_char(m, 'YYYY-MM'), 'renta', k.renta,
           (m + (least(k.dia_pago, extract(day FROM (m + interval '1 month' - interval '1 day'))::int) - 1) * interval '1 day')::date
    FROM ren.contratos k,
         generate_series(date_trunc('month', k.inicio),
                         date_trunc('month', least($1::date, coalesce(k.fin, $1::date), coalesce(k.terminado_en, $1::date))),
                         interval '1 month') AS m
    WHERE k.borrado_en IS NULL
    ON CONFLICT (contrato_id, periodo) WHERE concepto = 'renta' AND borrado_en IS NULL DO NOTHING`, [fecha])
  if ((r.affectedRows ?? 0) > 0) avisar()
  return r.affectedRows ?? 0
}

// ── Lecturas ───────────────────────────────────────────────────────────────
export type CargoVista = {
  id: string; periodo: string; concepto: string; detalle: string | null; monto: number; vence: string
  contrato_id: string; pagado: number; saldo: number
  inquilino_id: string; inquilino: string; celular: string | null
  unidad_id: string; unidad: string; propiedad_id: string; propiedad: string; contrato_estado: string
}
const COLS_CARGO = `id, periodo, concepto, detalle, monto, to_char(vence, 'YYYY-MM-DD') AS vence, contrato_id, pagado, saldo,
  inquilino_id, inquilino, celular, unidad_id, unidad, propiedad_id, propiedad, contrato_estado`

export async function resumen(periodo: string, fecha = hoy()) {
  const [t] = await q<{ esperado: number; cobrado_periodo: number; pendiente_periodo: number; vencido: number; cobrado_mes: number; gastos_mes: number }>(`
    SELECT
      coalesce((SELECT sum(monto) FROM ren.v_cargos WHERE periodo = $1 AND concepto <> 'garantia'), 0)::int AS esperado,
      coalesce((SELECT sum(pagado) FROM ren.v_cargos WHERE periodo = $1 AND concepto <> 'garantia'), 0)::int AS cobrado_periodo,
      coalesce((SELECT sum(saldo) FROM ren.v_cargos WHERE periodo = $1 AND saldo > 0 AND concepto <> 'garantia'), 0)::int AS pendiente_periodo,
      coalesce((SELECT sum(saldo) FROM ren.v_cargos WHERE vence < $2::date AND saldo > 0), 0)::int AS vencido,
      coalesce((SELECT sum(monto) FROM ren.pagos WHERE borrado_en IS NULL AND to_char(fecha, 'YYYY-MM') = $1), 0)::int AS cobrado_mes,
      coalesce((SELECT sum(monto) FROM ren.gastos WHERE borrado_en IS NULL AND to_char(fecha, 'YYYY-MM') = $1), 0)::int AS gastos_mes`,
  [periodo, fecha])
  const [o] = await q<{ total: number; ocupadas: number }>(`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE EXISTS (SELECT 1 FROM ren.contratos k WHERE k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL))::int AS ocupadas
    FROM ren.unidades u WHERE u.borrado_en IS NULL`)
  return { ...t, ...o }
}

/** Lo que falta cobrar hasta el fin del mes elegido, agrupado por inquilino (más atrasado primero). */
export async function deudores(periodo: string) {
  const filas = await q<CargoVista>(`SELECT ${COLS_CARGO} FROM ren.v_cargos WHERE saldo > 0 AND periodo <= $1 ORDER BY vence, propiedad, unidad`, [periodo])
  const porInquilino = new Map<string, { inquilinoId: string; inquilino: string; celular: string | null; espacios: Set<string>; total: number; masAntiguo: string; cargos: CargoVista[] }>()
  for (const f of filas) {
    const g = porInquilino.get(f.inquilino_id) ?? { inquilinoId: f.inquilino_id, inquilino: f.inquilino, celular: f.celular, espacios: new Set(), total: 0, masAntiguo: f.vence, cargos: [] }
    g.espacios.add(`${f.unidad} · ${f.propiedad}`)
    g.total += f.saldo
    g.cargos.push(f)
    if (f.vence < g.masAntiguo) g.masAntiguo = f.vence
    porInquilino.set(f.inquilino_id, g)
  }
  return [...porInquilino.values()].sort((a, b) => a.masAntiguo.localeCompare(b.masAntiguo))
}

export async function cargosDelPeriodo(periodo: string) {
  return q<CargoVista>(`SELECT ${COLS_CARGO} FROM ren.v_cargos WHERE periodo = $1 ORDER BY propiedad, unidad,
    CASE concepto WHEN 'renta' THEN 0 WHEN 'agua' THEN 1 WHEN 'luz' THEN 2 WHEN 'internet' THEN 3 ELSE 4 END`, [periodo])
}

export async function cargosDeContrato(contratoId: string) {
  return q<CargoVista>(`SELECT ${COLS_CARGO} FROM ren.v_cargos WHERE contrato_id = $1 ORDER BY periodo DESC, concepto`, [contratoId])
}

export async function obtenerCargo(id: string) {
  const [c] = await q<CargoVista>(`SELECT ${COLS_CARGO} FROM ren.v_cargos WHERE id = $1`, [id])
  return c ?? null
}

export type PagoVista = { id: string; cargo_id: string; monto: number; fecha: string; metodo: string; nota: string | null; numero: number }
export async function pagosDeCargo(cargoId: string) {
  return q<PagoVista>(`SELECT id, cargo_id, monto, to_char(fecha, 'YYYY-MM-DD') AS fecha, metodo, nota,
      (SELECT count(*) FROM ren.pagos p2 WHERE p2.creado_en <= p.creado_en)::int AS numero
    FROM ren.pagos p WHERE cargo_id = $1 AND borrado_en IS NULL ORDER BY fecha, creado_en`, [cargoId])
}

export type UnidadVista = {
  id: string; nombre: string; tipo: string; renta_sugerida: number; notas: string | null; propiedad_id: string
  contrato_id: string | null; inquilino_id: string | null; inquilino: string | null; renta: number | null; deuda: number
}
export async function propiedadesConUnidades() {
  const props = await q<{ id: string; nombre: string; tipo: string; direccion: string | null; notas: string | null }>(
    `SELECT id, nombre, tipo, direccion, notas FROM ren.propiedades WHERE borrado_en IS NULL ORDER BY creado_en`)
  const unis = await q<UnidadVista>(`
    SELECT u.id, u.nombre, u.tipo, u.renta_sugerida, u.notas, u.propiedad_id,
           k.id AS contrato_id, k.inquilino_id, i.nombre AS inquilino, k.renta,
           coalesce((SELECT sum(saldo) FROM ren.v_cargos v WHERE v.contrato_id = k.id AND v.saldo > 0 AND v.vence <= $1::date), 0)::int AS deuda
    FROM ren.unidades u
    LEFT JOIN ren.contratos k ON k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL
    LEFT JOIN ren.inquilinos i ON i.id = k.inquilino_id
    WHERE u.borrado_en IS NULL ORDER BY u.creado_en`, [hoy()])
  return props.map((p) => ({ ...p, unidades: unis.filter((u) => u.propiedad_id === p.id) }))
}

export async function unidadesLibres() {
  return q<{ id: string; nombre: string; propiedad: string; renta_sugerida: number }>(`
    SELECT u.id, u.nombre, p.nombre AS propiedad, u.renta_sugerida FROM ren.unidades u
    JOIN ren.propiedades p ON p.id = u.propiedad_id AND p.borrado_en IS NULL
    WHERE u.borrado_en IS NULL AND NOT EXISTS (SELECT 1 FROM ren.contratos k WHERE k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL)
    ORDER BY p.creado_en, u.creado_en`)
}

export type InquilinoVista = {
  id: string; nombre: string; documento: string | null; celular: string | null; correo: string | null; notas: string | null
  contrato_id: string | null; unidad: string | null; propiedad: string | null; renta: number | null; dia_pago: number | null
  inicio: string | null; fin: string | null; garantia: number | null; estado: string | null; deuda: number
}
export async function listaInquilinos() {
  return q<InquilinoVista>(`
    SELECT i.id, i.nombre, i.documento, i.celular, i.correo, i.notas,
           k.id AS contrato_id, u.nombre AS unidad, p.nombre AS propiedad, k.renta, k.dia_pago,
           to_char(k.inicio, 'YYYY-MM-DD') AS inicio, to_char(k.fin, 'YYYY-MM-DD') AS fin, k.garantia, k.estado,
           coalesce((SELECT sum(saldo) FROM ren.v_cargos v WHERE v.inquilino_id = i.id AND v.saldo > 0 AND v.vence <= $1::date), 0)::int AS deuda
    FROM ren.inquilinos i
    LEFT JOIN LATERAL (SELECT * FROM ren.contratos k WHERE k.inquilino_id = i.id AND k.borrado_en IS NULL
                       ORDER BY (k.estado = 'activo') DESC, k.inicio DESC LIMIT 1) k ON true
    LEFT JOIN ren.unidades u ON u.id = k.unidad_id
    LEFT JOIN ren.propiedades p ON p.id = u.propiedad_id
    WHERE i.borrado_en IS NULL
    ORDER BY (k.estado = 'activo') DESC NULLS LAST, i.nombre`, [hoy()])
}

export async function contratosActivos() {
  return q<{ id: string; inquilino: string; unidad: string; propiedad: string; dia_pago: number }>(`
    SELECT k.id, i.nombre AS inquilino, u.nombre AS unidad, p.nombre AS propiedad, k.dia_pago
    FROM ren.contratos k JOIN ren.inquilinos i ON i.id = k.inquilino_id
    JOIN ren.unidades u ON u.id = k.unidad_id JOIN ren.propiedades p ON p.id = u.propiedad_id
    WHERE k.estado = 'activo' AND k.borrado_en IS NULL ORDER BY p.creado_en, u.creado_en`)
}

export async function gastosDelPeriodo(periodo: string) {
  return q<{ id: string; fecha: string; concepto: string; categoria: string; monto: number; propiedad: string | null; propiedad_id: string | null }>(`
    SELECT g.id, to_char(g.fecha, 'YYYY-MM-DD') AS fecha, g.concepto, g.categoria, g.monto, p.nombre AS propiedad, g.propiedad_id
    FROM ren.gastos g LEFT JOIN ren.propiedades p ON p.id = g.propiedad_id
    WHERE g.borrado_en IS NULL AND to_char(g.fecha, 'YYYY-MM') = $1 ORDER BY g.fecha DESC, g.creado_en DESC`, [periodo])
}

/** Totales de los últimos meses para el gráfico del resumen. */
export async function historial(hasta: string, meses = 6) {
  return q<{ periodo: string; cobrado: number; gastos: number }>(`
    SELECT to_char(m, 'YYYY-MM') AS periodo,
      coalesce((SELECT sum(monto) FROM ren.pagos WHERE borrado_en IS NULL AND date_trunc('month', fecha) = m), 0)::int AS cobrado,
      coalesce((SELECT sum(monto) FROM ren.gastos WHERE borrado_en IS NULL AND date_trunc('month', fecha) = m), 0)::int AS gastos
    FROM generate_series(to_date($1, 'YYYY-MM') - ($2::int - 1) * interval '1 month', to_date($1, 'YYYY-MM'), interval '1 month') AS m
    ORDER BY m`, [hasta, meses])
}

// ── Cambios ────────────────────────────────────────────────────────────────
export async function guardarPropiedad(d: { id?: string; nombre: string; tipo: string; direccion?: string | null; notas?: string | null }) {
  const { db } = await base()
  if (d.id) await db.update(propiedades).set({ nombre: d.nombre, tipo: d.tipo, direccion: d.direccion, notas: d.notas, actualizadoEn: ahora() }).where(eq(propiedades.id, d.id))
  else await db.insert(propiedades).values({ nombre: d.nombre, tipo: d.tipo, direccion: d.direccion, notas: d.notas })
  avisar()
}

export async function borrarPropiedad(id: string) {
  const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.contratos k JOIN ren.unidades u ON u.id = k.unidad_id
    WHERE u.propiedad_id = $1 AND k.estado = 'activo' AND k.borrado_en IS NULL`, [id])
  if (n > 0) throw new Error('Esta propiedad tiene inquilinos con contrato activo. Termina esos contratos primero.')
  const { db } = await base()
  await db.transaction(async (tx) => {
    await tx.update(unidades).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(unidades.propiedadId, id))
    await tx.update(propiedades).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(propiedades.id, id))
  })
  avisar()
}

export async function guardarUnidad(d: { id?: string; propiedadId: string; nombre: string; tipo: string; rentaSugerida: number; notas?: string | null }) {
  const { db } = await base()
  if (d.id) await db.update(unidades).set({ nombre: d.nombre, tipo: d.tipo, rentaSugerida: d.rentaSugerida, notas: d.notas, actualizadoEn: ahora() }).where(eq(unidades.id, d.id))
  else await db.insert(unidades).values({ propiedadId: d.propiedadId, nombre: d.nombre, tipo: d.tipo, rentaSugerida: d.rentaSugerida, notas: d.notas })
  avisar()
}

export async function borrarUnidad(id: string) {
  const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.contratos WHERE unidad_id = $1 AND estado = 'activo' AND borrado_en IS NULL`, [id])
  if (n > 0) throw new Error('Este espacio tiene un inquilino con contrato activo. Termina el contrato primero.')
  const { db } = await base()
  await db.update(unidades).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(unidades.id, id))
  avisar()
}

export type NuevoContrato = {
  inquilino: { nombre: string; documento?: string | null; celular?: string | null; correo?: string | null; notas?: string | null }
  inquilinoId?: string
  unidadId: string; inicio: string; fin?: string | null; renta: number; garantia: number; diaPago: number; garantiaPagada?: boolean
}

/** Registra al inquilino (o usa uno existente) con su contrato, la garantía y las rentas desde el inicio. */
export async function crearContrato(d: NuevoContrato) {
  const { db } = await base()
  const libre = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.contratos WHERE unidad_id = $1 AND estado = 'activo' AND borrado_en IS NULL`, [d.unidadId])
  if (libre[0].n > 0) throw new Error('Ese espacio ya tiene un contrato activo.')
  let contratoId = ''
  await db.transaction(async (tx) => {
    let inquilinoId = d.inquilinoId
    if (!inquilinoId) {
      const [i] = await tx.insert(inquilinos).values(d.inquilino).returning({ id: inquilinos.id })
      inquilinoId = i.id
    }
    const [k] = await tx.insert(contratos).values({
      unidadId: d.unidadId, inquilinoId, inicio: d.inicio, fin: d.fin || null, renta: d.renta, garantia: d.garantia, diaPago: d.diaPago,
    }).returning({ id: contratos.id })
    contratoId = k.id
    if (d.garantia > 0) {
      const [c] = await tx.insert(cargos).values({ contratoId, periodo: periodoDe(d.inicio), concepto: 'garantia', monto: d.garantia, vence: d.inicio }).returning({ id: cargos.id })
      if (d.garantiaPagada) await tx.insert(pagos).values({ cargoId: c.id, monto: d.garantia, fecha: d.inicio, metodo: 'efectivo', nota: 'Garantía recibida al firmar' })
    }
  })
  await generarRentas()
  avisar()
  return contratoId
}

export async function guardarInquilino(id: string, d: { nombre: string; documento?: string | null; celular?: string | null; correo?: string | null; notas?: string | null }) {
  const { db } = await base()
  await db.update(inquilinos).set({ ...d, actualizadoEn: ahora() }).where(eq(inquilinos.id, id))
  avisar()
}

export async function editarContrato(id: string, d: { renta: number; diaPago: number; fin?: string | null }) {
  const { pg, db } = await base()
  await db.update(contratos).set({ renta: d.renta, diaPago: d.diaPago, fin: d.fin || null, actualizadoEn: ahora() }).where(eq(contratos.id, id))
  // Las rentas futuras y las aún sin pagos toman el nuevo monto desde este mes.
  await pg.query(`UPDATE ren.cargos c SET monto = $2, actualizado_en = now()
    WHERE c.contrato_id = $1 AND c.concepto = 'renta' AND c.borrado_en IS NULL AND c.periodo >= $3
      AND NOT EXISTS (SELECT 1 FROM ren.pagos p WHERE p.cargo_id = c.id AND p.borrado_en IS NULL)`, [id, d.renta, periodoDe(hoy())])
  avisar()
}

/** Termina el contrato: deja de generar rentas y quita las de meses siguientes que no tengan pagos. */
export async function terminarContrato(id: string, fecha: string) {
  const { pg, db } = await base()
  await db.update(contratos).set({ estado: 'terminado', terminadoEn: fecha, actualizadoEn: ahora() }).where(eq(contratos.id, id))
  await pg.query(`UPDATE ren.cargos c SET borrado_en = now(), actualizado_en = now()
    WHERE c.contrato_id = $1 AND c.concepto = 'renta' AND c.periodo > $2 AND c.borrado_en IS NULL
      AND NOT EXISTS (SELECT 1 FROM ren.pagos p WHERE p.cargo_id = c.id AND p.borrado_en IS NULL)`, [id, periodoDe(fecha)])
  avisar()
}

export async function borrarInquilino(id: string) {
  const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.contratos WHERE inquilino_id = $1 AND estado = 'activo' AND borrado_en IS NULL`, [id])
  if (n > 0) throw new Error('Tiene un contrato activo. Termínalo primero; su historial se conserva.')
  const { db } = await base()
  await db.update(inquilinos).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(inquilinos.id, id))
  avisar()
}

export async function registrarPago(d: { cargoId: string; monto: number; fecha: string; metodo: string; nota?: string | null }) {
  const c = await obtenerCargo(d.cargoId)
  if (!c) throw new Error('No encontramos ese cobro.')
  if (d.monto <= 0) throw new Error('El monto debe ser mayor a cero.')
  if (d.monto > c.saldo) throw new Error(`El pago es mayor a lo que falta (${(c.saldo / 100).toFixed(2)}).`)
  const { db } = await base()
  const [p] = await db.insert(pagos).values(d).returning({ id: pagos.id })
  avisar()
  return p.id
}

export async function borrarPago(id: string) {
  const { db } = await base()
  await db.update(pagos).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(pagos.id, id))
  avisar()
}

/**
 * Vencimiento de un cobro que se agrega a mano (agua, luz…): su día de pago de ese mes,
 * pero si esa fecha ya pasó, el próximo día de pago. Así no nace "vencido".
 */
function venceServicio(periodo: string, dia: number, hoyDia = hoy()) {
  let p = periodo
  let v = venceEn(p, dia)
  while (v < hoyDia) { p = sumarMeses(p, 1); v = venceEn(p, dia) }
  return v
}

export async function agregarCargo(d: { contratoId: string; periodo: string; concepto: string; monto: number; detalle?: string | null }) {
  const { db } = await base()
  const [k] = await db.select({ diaPago: contratos.diaPago }).from(contratos).where(eq(contratos.id, d.contratoId))
  await db.insert(cargos).values({ ...d, vence: venceServicio(d.periodo, k?.diaPago ?? 1) })
  avisar()
}

/** Reparte un recibo (agua, luz…) entre varios inquilinos en partes iguales, sin perder céntimos. */
export async function repartirServicio(d: { concepto: string; periodo: string; total: number; contratoIds: string[]; detalle?: string | null }) {
  if (!d.contratoIds.length) throw new Error('Elige al menos un inquilino.')
  const n = d.contratoIds.length
  const parte = Math.floor(d.total / n)
  const sobra = d.total - parte * n
  const { db } = await base()
  const dias = await db.select({ id: contratos.id, diaPago: contratos.diaPago }).from(contratos)
  await db.transaction(async (tx) => {
    for (const [i, contratoId] of d.contratoIds.entries()) {
      const dia = dias.find((x) => x.id === contratoId)?.diaPago ?? 1
      const monto = parte + (i < sobra ? 1 : 0)
      await tx.insert(cargos).values({ contratoId, periodo: d.periodo, concepto: d.concepto, monto, vence: venceServicio(d.periodo, dia),
        detalle: d.detalle ?? `Recibo de ${(d.total / 100).toFixed(2)} entre ${n}` })
    }
  })
  avisar()
}

export async function borrarCargo(id: string) {
  const { pg } = await base()
  const r = await pg.query<{ n: number }>(`SELECT count(*)::int AS n FROM ren.pagos WHERE cargo_id = $1 AND borrado_en IS NULL`, [id])
  if (r.rows[0].n > 0) throw new Error('Este cobro ya tiene pagos. Borra primero los pagos.')
  await pg.query(`UPDATE ren.cargos SET borrado_en = now(), actualizado_en = now() WHERE id = $1`, [id])
  avisar()
}

export async function guardarGasto(d: { propiedadId?: string | null; fecha: string; concepto: string; categoria: string; monto: number }) {
  const { db } = await base()
  await db.insert(gastos).values({ ...d, propiedadId: d.propiedadId || null })
  avisar()
}
export async function borrarGasto(id: string) {
  const { db } = await base()
  await db.update(gastos).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(and(eq(gastos.id, id), isNull(gastos.borradoEn)))
  avisar()
}

// ── Copia de seguridad ─────────────────────────────────────────────────────
const TABLAS = ['perfil', 'propiedades', 'unidades', 'inquilinos', 'contratos', 'cargos', 'pagos', 'gastos'] as const

export async function exportarRespaldo() {
  const datos: Record<string, unknown[]> = {}
  for (const t of TABLAS) datos[t] = await q(`SELECT * FROM ren.${t}`)
  return { app: 'orbi-rentas', version: 1, creado: new Date().toISOString(), datos }
}

/** Reemplaza todos los datos de este equipo por los del respaldo. */
export async function importarRespaldo(json: unknown) {
  const r = json as { app?: string; datos?: Record<string, Record<string, unknown>[]> }
  if (r?.app !== 'orbi-rentas' || !r.datos) throw new Error('Ese archivo no es un respaldo de Orbi Rentas.')
  const { pg } = await base()
  await pg.transaction(async (tx) => {
    for (const t of [...TABLAS].reverse()) await tx.exec(`DELETE FROM ren.${t}`)
    for (const t of TABLAS) {
      for (const fila of r.datos![t] ?? []) {
        const cols = Object.keys(fila)
        if (!cols.length) continue
        await tx.query(`INSERT INTO ren.${t} (${cols.map((c) => `"${c.replace(/"/g, '')}"`).join(',')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')})`,
          cols.map((c) => fila[c]))
      }
    }
  })
  avisar()
}

export async function contar() {
  const [r] = await q<{ propiedades: number; unidades: number; inquilinos: number }>(`SELECT
    (SELECT count(*) FROM ren.propiedades WHERE borrado_en IS NULL)::int AS propiedades,
    (SELECT count(*) FROM ren.unidades WHERE borrado_en IS NULL)::int AS unidades,
    (SELECT count(*) FROM ren.inquilinos WHERE borrado_en IS NULL)::int AS inquilinos`)
  return r
}

export { sql }
