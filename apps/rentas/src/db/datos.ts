import { and, eq, isNull, sql } from 'drizzle-orm'
import { abrirBase } from './client'
import { perfil, propiedades, unidades, inquilinos, contratos, cargos, pagos, gastos, lecturas, incidencias, actas, ajustes } from './schema'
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
  caracteristicas: string | null; libre_desde: string | null; medidores: string | null; piso: number | null; bano: string | null
}
export async function propiedadesConUnidades() {
  const props = await q<{ id: string; nombre: string; tipo: string; direccion: string | null; notas: string | null; pisos: number }>(
    `SELECT id, nombre, tipo, direccion, notas, pisos FROM ren.propiedades WHERE borrado_en IS NULL ORDER BY creado_en`)
  const unis = await q<UnidadVista>(`
    SELECT u.id, u.nombre, u.tipo, u.renta_sugerida, u.notas, u.propiedad_id, u.caracteristicas, u.piso, u.bano, to_char(u.libre_desde, 'YYYY-MM-DD') AS libre_desde,
           (SELECT string_agg(DISTINCT l.servicio, ',') FROM ren.lecturas l WHERE l.unidad_id = u.id AND l.borrado_en IS NULL) AS medidores,
           k.id AS contrato_id, k.inquilino_id, i.nombre AS inquilino, k.renta,
           coalesce((SELECT sum(saldo) FROM ren.v_cargos v WHERE v.contrato_id = k.id AND v.saldo > 0 AND v.vence <= $1::date), 0)::int AS deuda
    FROM ren.unidades u
    LEFT JOIN ren.contratos k ON k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL
    LEFT JOIN ren.inquilinos i ON i.id = k.inquilino_id
    WHERE u.borrado_en IS NULL ORDER BY u.piso NULLS LAST, u.orden, u.creado_en`, [hoy()])
  return props.map((p) => ({ ...p, unidades: unis.filter((u) => u.propiedad_id === p.id) }))
}

export async function unidadesLibres() {
  return q<{ id: string; nombre: string; propiedad: string; renta_sugerida: number; piso: number | null; bano: string | null; tipo: string }>(`
    SELECT u.id, u.nombre, p.nombre AS propiedad, u.renta_sugerida, u.piso, u.bano, u.tipo FROM ren.unidades u
    JOIN ren.propiedades p ON p.id = u.propiedad_id AND p.borrado_en IS NULL
    WHERE u.borrado_en IS NULL AND NOT EXISTS (SELECT 1 FROM ren.contratos k WHERE k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL)
    ORDER BY p.creado_en, u.piso NULLS LAST, u.orden, u.creado_en`)
}

export type InquilinoVista = {
  id: string; nombre: string; documento: string | null; celular: string | null; correo: string | null; notas: string | null
  contrato_id: string | null; unidad: string | null; propiedad: string | null; renta: number | null; dia_pago: number | null
  inicio: string | null; fin: string | null; garantia: number | null; estado: string | null; deuda: number
  incluye: string | null; mora_tipo: string | null; mora_valor: number | null; dias_gracia: number | null
  garantia_devuelta: number | null; garantia_descuento: number | null; garantia_nota: string | null; terminado_en: string | null
  unidad_id: string | null; direccion: string | null; piso: number | null; bano: string | null
} & DatosPersona

/** Datos de la persona (los de la ficha de inquilino). */
export type DatosPersona = {
  tipo_documento: string; ocupacion: string | null; trabajo: string | null; ocupantes: number; mascotas: string | null
  procedencia: string | null; referencia: string | null; emergencia_nombre: string | null; emergencia_relacion: string | null; emergencia_celular: string | null
}
export type NuevaPersona = {
  nombre: string; documento?: string | null; celular?: string | null; correo?: string | null; notas?: string | null
  tipoDocumento?: string; ocupacion?: string | null; trabajo?: string | null; ocupantes?: number; mascotas?: string | null
  procedencia?: string | null; referencia?: string | null; emergenciaNombre?: string | null; emergenciaRelacion?: string | null; emergenciaCelular?: string | null
}
export async function listaInquilinos() {
  return q<InquilinoVista>(`
    SELECT i.id, i.nombre, i.documento, i.celular, i.correo, i.notas, i.tipo_documento, i.ocupacion, i.trabajo, i.ocupantes, i.mascotas,
           i.procedencia, i.referencia, i.emergencia_nombre, i.emergencia_relacion, i.emergencia_celular, u.piso, u.bano,
           k.id AS contrato_id, u.nombre AS unidad, p.nombre AS propiedad, k.renta, k.dia_pago,
           to_char(k.inicio, 'YYYY-MM-DD') AS inicio, to_char(k.fin, 'YYYY-MM-DD') AS fin, k.garantia, k.estado,
           k.incluye, k.mora_tipo, k.mora_valor, k.dias_gracia, k.garantia_devuelta, k.garantia_descuento, k.garantia_nota,
           to_char(k.terminado_en, 'YYYY-MM-DD') AS terminado_en, k.unidad_id, p.direccion,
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
  return q<{ id: string; inquilino: string; unidad: string; propiedad: string; dia_pago: number; incluye: string | null; unidad_id: string; celular: string | null }>(`
    SELECT k.id, i.nombre AS inquilino, u.nombre AS unidad, p.nombre AS propiedad, k.dia_pago, k.incluye, k.unidad_id, i.celular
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
export async function guardarPropiedad(d: { id?: string; nombre: string; tipo: string; direccion?: string | null; notas?: string | null; pisos?: number }) {
  const { db } = await base()
  const pisos = Math.min(20, Math.max(1, d.pisos ?? 1))
  if (d.id) {
    const [{ max }] = await q<{ max: number | null }>(`SELECT max(piso)::int AS max FROM ren.unidades WHERE propiedad_id = $1 AND borrado_en IS NULL`, [d.id])
    if (max && pisos < max) throw new Error(`Hay espacios en el ${max}.° piso. Muévelos o bórralos antes de quitar ese piso.`)
    await db.update(propiedades).set({ nombre: d.nombre, tipo: d.tipo, direccion: d.direccion, notas: d.notas, pisos, actualizadoEn: ahora() }).where(eq(propiedades.id, d.id))
  } else await db.insert(propiedades).values({ nombre: d.nombre, tipo: d.tipo, direccion: d.direccion, notas: d.notas, pisos })
  avisar()
}

export type EspacioNuevo = { nombre: string; tipo: string; bano?: string | null; renta: number; caracteristicas?: string | null }
/** Crea la propiedad con sus pisos y, en cada piso, sus cuartos o departamentos, de una sola vez. */
export async function crearPropiedadConEspacios(d: { nombre: string; tipo: string; direccion?: string | null; notas?: string | null; pisos: { espacios: EspacioNuevo[] }[] }) {
  if (!d.nombre.trim()) throw new Error('Ponle un nombre a la propiedad, por ejemplo «Casa Chavín».')
  const vacios = d.pisos.flatMap((p, i) => p.espacios.filter((e) => !e.nombre.trim()).map(() => i + 1))
  if (vacios.length) throw new Error(`Falta el nombre de un espacio en el ${vacios[0]}.° piso.`)
  const nombres = d.pisos.flatMap((p) => p.espacios.map((e) => e.nombre.trim().toLowerCase()))
  const rep = nombres.find((n, i) => nombres.indexOf(n) !== i)
  if (rep) throw new Error(`Hay dos espacios llamados «${rep}». Cámbiale el nombre a uno.`)
  const { db } = await base()
  let id = ''
  await db.transaction(async (tx) => {
    const [p] = await tx.insert(propiedades).values({ nombre: d.nombre.trim(), tipo: d.tipo, direccion: d.direccion || null, notas: d.notas || null, pisos: Math.max(1, d.pisos.length) })
      .returning({ id: propiedades.id })
    id = p.id
    for (const [i, piso] of d.pisos.entries())
      for (const [j, e] of piso.espacios.entries())
        await tx.insert(unidades).values({ propiedadId: p.id, nombre: e.nombre.trim(), tipo: e.tipo, bano: e.bano ?? null, rentaSugerida: e.renta, piso: i + 1, orden: j,
          caracteristicas: e.caracteristicas ?? null, libreDesde: hoy() })
  })
  avisar()
  return id
}

/** Nombres que se proponen al agregar varios espacios a un piso: Cuarto 201, 202…  */
export function nombresSugeridos(piso: number, tipo: string, desde: number, cantidad: number) {
  const base = tipo === 'departamento' ? 'Dpto.' : tipo === 'local' ? 'Local' : tipo === 'cochera' ? 'Cochera' : 'Cuarto'
  return Array.from({ length: cantidad }, (_, k) => `${base} ${piso}${String(desde + k).padStart(2, '0')}`)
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

export async function guardarUnidad(d: { id?: string; propiedadId: string; nombre: string; tipo: string; rentaSugerida: number; notas?: string | null; caracteristicas?: string | null; piso?: number | null; bano?: string | null }) {
  const { db } = await base()
  const v = { nombre: d.nombre, tipo: d.tipo, rentaSugerida: d.rentaSugerida, notas: d.notas, caracteristicas: d.caracteristicas ?? null, piso: d.piso ?? null, bano: d.bano ?? null }
  if (d.id) await db.update(unidades).set({ ...v, actualizadoEn: ahora() }).where(eq(unidades.id, d.id))
  else {
    if (d.piso) await (await base()).pg.query(`UPDATE ren.propiedades SET pisos = greatest(pisos, $2) WHERE id = $1`, [d.propiedadId, d.piso])
    const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.unidades WHERE propiedad_id = $1 AND piso IS NOT DISTINCT FROM $2 AND borrado_en IS NULL`, [d.propiedadId, d.piso ?? null])
    await db.insert(unidades).values({ propiedadId: d.propiedadId, ...v, orden: n, libreDesde: hoy() })
  }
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
  inquilino: NuevaPersona
  inquilinoId?: string
  unidadId: string; inicio: string; fin?: string | null; renta: number; garantia: number; diaPago: number; garantiaPagada?: boolean
  incluye?: string | null; moraTipo?: string; moraValor?: number; diasGracia?: number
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
      incluye: d.incluye || null, moraTipo: d.moraTipo ?? 'ninguna', moraValor: d.moraValor ?? 0, diasGracia: d.diasGracia ?? 0,
    }).returning({ id: contratos.id })
    await tx.update(unidades).set({ libreDesde: null }).where(eq(unidades.id, d.unidadId))
    contratoId = k.id
    if (d.garantia > 0) {
      const [c] = await tx.insert(cargos).values({ contratoId, periodo: periodoDe(d.inicio), concepto: 'garantia', monto: d.garantia, vence: d.inicio }).returning({ id: cargos.id })
      if (d.garantiaPagada) await tx.insert(pagos).values({ cargoId: c.id, monto: d.garantia, fecha: d.inicio, metodo: 'efectivo', nota: 'Garantía recibida al firmar' })
    }
  })
  await alDia()
  avisar()
  return contratoId
}

export async function guardarInquilino(id: string, d: NuevaPersona) {
  const { db } = await base()
  await db.update(inquilinos).set({ ...d, actualizadoEn: ahora() }).where(eq(inquilinos.id, id))
  avisar()
}

export async function editarContrato(id: string, d: { renta: number; diaPago: number; fin?: string | null; incluye?: string | null; moraTipo?: string; moraValor?: number; diasGracia?: number }) {
  const { pg, db } = await base()
  await db.update(contratos).set({
    renta: d.renta, diaPago: d.diaPago, fin: d.fin || null, actualizadoEn: ahora(),
    ...(d.incluye !== undefined ? { incluye: d.incluye || null } : {}),
    ...(d.moraTipo !== undefined ? { moraTipo: d.moraTipo, moraValor: d.moraValor ?? 0, diasGracia: d.diasGracia ?? 0 } : {}),
  }).where(eq(contratos.id, id))
  // Las rentas futuras y las aún sin pagos toman el nuevo monto desde este mes.
  await pg.query(`UPDATE ren.cargos c SET monto = $2, actualizado_en = now()
    WHERE c.contrato_id = $1 AND c.concepto = 'renta' AND c.borrado_en IS NULL AND c.periodo >= $3
      AND NOT EXISTS (SELECT 1 FROM ren.pagos p WHERE p.cargo_id = c.id AND p.borrado_en IS NULL)`, [id, d.renta, periodoDe(hoy())])
  await generarMoras()
  avisar()
}

/** Termina el contrato: deja de generar rentas y quita las de meses siguientes que no tengan pagos. */
export async function terminarContrato(id: string, fecha: string) {
  const { pg, db } = await base()
  await db.update(contratos).set({ estado: 'terminado', terminadoEn: fecha, actualizadoEn: ahora() }).where(eq(contratos.id, id))
  await pg.query(`UPDATE ren.unidades SET libre_desde = $2 WHERE id = (SELECT unidad_id FROM ren.contratos WHERE id = $1)`, [id, fecha])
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
const TABLAS = ['perfil', 'ajustes', 'propiedades', 'unidades', 'inquilinos', 'contratos', 'cargos', 'pagos', 'gastos', 'lecturas', 'incidencias', 'actas'] as const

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
          cols.map((c) => (fila[c] !== null && typeof fila[c] === 'object' && !(fila[c] instanceof Date) ? JSON.stringify(fila[c]) : fila[c])))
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


// ══ AJUSTES ═══════════════════════════════════════════════════════════════
export async function leerAjustes() {
  const filas = await q<{ clave: string; valor: string }>('SELECT clave, valor FROM ren.ajustes')
  const a = Object.fromEntries(filas.map((f) => [f.clave, f.valor]))
  return {
    tarifaLuz: a.tarifa_luz ? Number(a.tarifa_luz) : null, // soles por kWh
    tarifaAgua: a.tarifa_agua ? Number(a.tarifa_agua) : null, // soles por m³
    ruc: a.ruc ?? '',
  }
}
export async function guardarAjuste(clave: string, valor: string | number | null) {
  const { pg } = await base()
  if (valor === null || valor === '') await pg.query('DELETE FROM ren.ajustes WHERE clave = $1', [clave])
  else await pg.query('INSERT INTO ren.ajustes (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor', [clave, String(valor)])
  avisar()
}

// ══ MEDIDORES ═════════════════════════════════════════════════════════════
export type FilaLectura = {
  unidad_id: string; unidad: string; propiedad: string; servicio: 'luz' | 'agua'
  contrato_id: string | null; inquilino: string | null; incluye: string | null; dia_pago: number | null
  anterior: number | null; anterior_fecha: string | null; actual: number | null; actual_fecha: string | null; actual_monto: number | null
}

/**
 * Medidores para tomar lecturas en un mes: cada espacio que ya tiene medidor registrado,
 * con su última lectura anterior y, si ya se tomó, la de este mes.
 */
export async function medidoresDelPeriodo(periodo: string) {
  return q<FilaLectura>(`
    WITH m AS (SELECT DISTINCT unidad_id, servicio FROM ren.lecturas WHERE borrado_en IS NULL)
    SELECT m.unidad_id, u.nombre AS unidad, p.nombre AS propiedad, m.servicio,
      k.id AS contrato_id, i.nombre AS inquilino, k.incluye, k.dia_pago,
      ant.lectura::float8 AS anterior, to_char(ant.fecha, 'YYYY-MM-DD') AS anterior_fecha,
      act.lectura::float8 AS actual, to_char(act.fecha, 'YYYY-MM-DD') AS actual_fecha, act.monto AS actual_monto
    FROM m
    JOIN ren.unidades u ON u.id = m.unidad_id AND u.borrado_en IS NULL
    JOIN ren.propiedades p ON p.id = u.propiedad_id AND p.borrado_en IS NULL
    LEFT JOIN ren.contratos k ON k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL
    LEFT JOIN ren.inquilinos i ON i.id = k.inquilino_id
    LEFT JOIN LATERAL (SELECT lectura, fecha FROM ren.lecturas l WHERE l.unidad_id = m.unidad_id AND l.servicio = m.servicio
      AND l.borrado_en IS NULL AND to_char(l.fecha, 'YYYY-MM') < $1 ORDER BY l.fecha DESC, l.creado_en DESC LIMIT 1) ant ON true
    LEFT JOIN LATERAL (SELECT lectura, fecha, monto FROM ren.lecturas l WHERE l.unidad_id = m.unidad_id AND l.servicio = m.servicio
      AND l.borrado_en IS NULL AND to_char(l.fecha, 'YYYY-MM') = $1 ORDER BY l.fecha DESC, l.creado_en DESC LIMIT 1) act ON true
    ORDER BY p.creado_en, u.creado_en, m.servicio`, [periodo])
}

export async function historialLecturas(unidadId: string, servicio: string) {
  return q<{ id: string; fecha: string; lectura: number; consumo: number | null; monto: number | null }>(`
    SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, lectura::float8 AS lectura, consumo::float8 AS consumo, monto
    FROM ren.lecturas WHERE unidad_id = $1 AND servicio = $2 AND borrado_en IS NULL ORDER BY fecha DESC, creado_en DESC LIMIT 24`, [unidadId, servicio])
}

/** Primera lectura de un medidor (o cambio de medidor): solo marca el punto de partida, no cobra. */
export async function lecturaInicial(d: { unidadId: string; servicio: 'luz' | 'agua'; lectura: number; fecha: string }) {
  if (!(d.lectura >= 0)) throw new Error('Escribe la lectura que marca el medidor.')
  const { db } = await base()
  await db.insert(lecturas).values({ unidadId: d.unidadId, servicio: d.servicio, lectura: d.lectura, fecha: d.fecha })
  avisar()
}

/**
 * Registra la lectura del mes: calcula el consumo con la anterior, el monto con la tarifa,
 * y si hay inquilino (y el servicio no va incluido en la renta) le crea el cobro.
 */
export async function registrarLectura(d: { unidadId: string; servicio: 'luz' | 'agua'; lectura: number; fecha: string; tarifa: number }) {
  const periodo = periodoDe(d.fecha)
  const [fila] = (await medidoresDelPeriodo(periodo)).filter((f) => f.unidad_id === d.unidadId && f.servicio === d.servicio)
  if (!fila) throw new Error('Ese espacio no tiene medidor registrado.')
  if (fila.actual != null) throw new Error(`Ya registraste la lectura de ${d.servicio} de este mes. Bórrala primero si quieres corregirla.`)
  if (fila.anterior == null) throw new Error('Falta la lectura anterior.')
  if (d.lectura < fila.anterior) throw new Error(`La lectura (${d.lectura}) no puede ser menor que la anterior (${fila.anterior}). Si cambiaron el medidor, regístralo como lectura inicial.`)
  if (!(d.tarifa > 0)) throw new Error(`Escribe cuánto cuesta cada ${d.servicio === 'luz' ? 'kWh' : 'm³'}.`)
  const consumo = Math.round((d.lectura - fila.anterior) * 100) / 100
  const monto = Math.round(consumo * d.tarifa * 100)
  const { db } = await base()
  await db.transaction(async (tx) => {
    let cargoId: string | null = null
    const incluido = (fila.incluye ?? '').split(',').includes(d.servicio)
    if (fila.contrato_id && !incluido && monto > 0) {
      const unidad = d.servicio === 'luz' ? 'kWh' : 'm³'
      const [c] = await tx.insert(cargos).values({
        contratoId: fila.contrato_id, periodo, concepto: d.servicio, monto,
        vence: venceServicio(periodo, fila.dia_pago ?? 1),
        detalle: `Medidor ${fila.anterior} → ${d.lectura} = ${consumo} ${unidad} × S/ ${d.tarifa}`,
      }).returning({ id: cargos.id })
      cargoId = c.id
    }
    await tx.insert(lecturas).values({ unidadId: d.unidadId, servicio: d.servicio, lectura: d.lectura, fecha: d.fecha, consumo, tarifa: d.tarifa, monto, cargoId })
  })
  avisar()
  return { consumo, monto }
}

/** Borra una lectura (y su cobro si aún no tiene pagos). */
export async function borrarLectura(id: string) {
  const { pg } = await base()
  const [l] = (await pg.query<{ cargo_id: string | null }>('SELECT cargo_id FROM ren.lecturas WHERE id = $1', [id])).rows
  if (l?.cargo_id) {
    const r = await pg.query<{ n: number }>('SELECT count(*)::int AS n FROM ren.pagos WHERE cargo_id = $1 AND borrado_en IS NULL', [l.cargo_id])
    if (r.rows[0].n > 0) throw new Error('El cobro de esa lectura ya tiene pagos. Anula primero el pago.')
    await pg.query('UPDATE ren.cargos SET borrado_en = now() WHERE id = $1', [l.cargo_id])
  }
  await pg.query('UPDATE ren.lecturas SET borrado_en = now() WHERE id = $1', [id])
  avisar()
}

// ══ MORAS ═════════════════════════════════════════════════════════════════
/**
 * Crea o actualiza la mora de cada renta atrasada, según lo acordado en el contrato:
 *  - fija: un monto una sola vez · porcentaje: % de la renta una sola vez
 *  - diaria: monto por cada día de atraso (sigue sumando mientras no pague la renta; tope = la renta)
 * Si perdonaste una mora (la borraste), no se vuelve a crear.
 */
export async function generarMoras(fecha = hoy()) {
  const { pg } = await base()
  const nuevas = await pg.query(`
    INSERT INTO ren.cargos (contrato_id, periodo, concepto, detalle, monto, vence, origen_id)
    SELECT v.contrato_id, v.periodo, 'mora',
      'Por pago tardío de la renta de ' || v.periodo,
      CASE k.mora_tipo
        WHEN 'fija' THEN k.mora_valor
        WHEN 'porcentaje' THEN round(v.monto * k.mora_valor / 10000.0)::int
        ELSE least(v.monto, k.mora_valor * ($1::date - (v.vence + k.dias_gracia)))
      END,
      $1::date, v.id
    FROM ren.v_cargos v JOIN ren.contratos k ON k.id = v.contrato_id
    WHERE v.concepto = 'renta' AND v.saldo > 0 AND k.mora_tipo <> 'ninguna' AND k.mora_valor > 0
      AND v.vence + k.dias_gracia < $1::date
      AND NOT EXISTS (SELECT 1 FROM ren.cargos m WHERE m.origen_id = v.id AND m.concepto = 'mora')`, [fecha])
  // Las moras diarias crecen mientras la renta siga impaga (y la mora aún no tenga pagos).
  const crecen = await pg.query(`
    UPDATE ren.cargos m SET monto = least(v.monto, k.mora_valor * ($1::date - (v.vence + k.dias_gracia))), actualizado_en = now()
    FROM ren.v_cargos v, ren.contratos k
    WHERE m.origen_id = v.id AND m.concepto = 'mora' AND m.borrado_en IS NULL AND k.id = v.contrato_id
      AND k.mora_tipo = 'diaria' AND v.saldo > 0
      AND m.monto <> least(v.monto, k.mora_valor * ($1::date - (v.vence + k.dias_gracia)))
      AND NOT EXISTS (SELECT 1 FROM ren.pagos p WHERE p.cargo_id = m.id AND p.borrado_en IS NULL)`, [fecha])
  const n = (nuevas.affectedRows ?? 0) + (crecen.affectedRows ?? 0)
  if (n > 0) avisar()
  return n
}

/** Tareas automáticas al abrir la app: rentas del mes y moras. */
export async function alDia(fecha = hoy()) {
  await generarRentas(fecha)
  await generarMoras(fecha)
}

// ══ AVISOS ════════════════════════════════════════════════════════════════
export type Aviso = {
  id: string; tipo: 'deuda' | 'contrato' | 'libre' | 'lectura' | 'mantenimiento' | 'garantia' | 'impuesto' | 'datos'
  nivel: 'urgente' | 'atencion' | 'info'; titulo: string; texto: string
  inquilinoId?: string; contratoId?: string; unidadId?: string; monto?: number
}

/** Todo lo que necesita tu atención, del más urgente al menos urgente. */
export async function avisos(fecha = hoy()): Promise<Aviso[]> {
  const lista: Aviso[] = []
  const periodo = periodoDe(fecha)

  // 1. Inquilinos con 2 o más rentas vencidas.
  const atrasados = await q<{ inquilino_id: string; inquilino: string; meses: number; total: number; contrato_id: string }>(`
    SELECT inquilino_id, inquilino, contrato_id, count(*)::int AS meses, sum(saldo)::int AS total FROM ren.v_cargos
    WHERE concepto = 'renta' AND saldo > 0 AND vence < $1::date AND contrato_estado = 'activo'
    GROUP BY inquilino_id, inquilino, contrato_id HAVING count(*) >= 2 ORDER BY sum(saldo) DESC`, [fecha])
  for (const a of atrasados) lista.push({ id: `deuda-${a.contrato_id}`, tipo: 'deuda', nivel: 'urgente', inquilinoId: a.inquilino_id, contratoId: a.contrato_id, monto: a.total,
    titulo: `${a.inquilino} debe ${a.meses} meses`, texto: `Suma ${(a.total / 100).toFixed(2)} soles. Conversa con él o ella antes de que crezca más.` })

  // 2. Contratos que vencen pronto o ya vencieron.
  const porVencer = await q<{ id: string; inquilino_id: string; inquilino: string; unidad: string; fin: string; dias: number }>(`
    SELECT k.id, k.inquilino_id, i.nombre AS inquilino, u.nombre AS unidad, to_char(k.fin, 'YYYY-MM-DD') AS fin, (k.fin - $1::date)::int AS dias
    FROM ren.contratos k JOIN ren.inquilinos i ON i.id = k.inquilino_id JOIN ren.unidades u ON u.id = k.unidad_id
    WHERE k.estado = 'activo' AND k.borrado_en IS NULL AND k.fin IS NOT NULL AND k.fin - $1::date <= 60 ORDER BY k.fin`, [fecha])
  for (const c of porVencer) lista.push({ id: `contrato-${c.id}`, tipo: 'contrato', nivel: c.dias < 0 ? 'urgente' : c.dias <= 30 ? 'atencion' : 'info', inquilinoId: c.inquilino_id, contratoId: c.id,
    titulo: c.dias < 0 ? `El contrato de ${c.inquilino} venció hace ${-c.dias} días` : `El contrato de ${c.inquilino} vence en ${c.dias} días`,
    texto: `${c.unidad}. Decide si lo renuevas (cambia la fecha de fin) o si termina.` })

  // 3. Garantías por devolver.
  const garantias = await q<{ id: string; inquilino_id: string; inquilino: string; garantia: number }>(`
    SELECT k.id, k.inquilino_id, i.nombre AS inquilino, k.garantia FROM ren.contratos k JOIN ren.inquilinos i ON i.id = k.inquilino_id
    WHERE k.estado = 'terminado' AND k.borrado_en IS NULL AND k.garantia > 0 AND k.garantia_devuelta IS NULL
      AND EXISTS (SELECT 1 FROM ren.v_cargos v WHERE v.contrato_id = k.id AND v.concepto = 'garantia' AND v.pagado > 0)`)
  for (const g of garantias) lista.push({ id: `garantia-${g.id}`, tipo: 'garantia', nivel: 'atencion', inquilinoId: g.inquilino_id, contratoId: g.id, monto: g.garantia,
    titulo: `Devolver la garantía de ${g.inquilino}`, texto: 'Registra cuánto devolviste y si descontaste algo por deudas o daños.' })

  // 4. Mantenimiento pendiente.
  const pend = await q<{ urgentes: number; total: number }>(`SELECT count(*) FILTER (WHERE prioridad = 'urgente')::int AS urgentes, count(*)::int AS total
    FROM ren.incidencias WHERE borrado_en IS NULL AND estado <> 'resuelto'`)
  if (pend[0].total > 0) lista.push({ id: 'mantenimiento', tipo: 'mantenimiento', nivel: pend[0].urgentes ? 'urgente' : 'atencion',
    titulo: `${pend[0].total} ${pend[0].total === 1 ? 'arreglo pendiente' : 'arreglos pendientes'}`, texto: pend[0].urgentes ? `${pend[0].urgentes} marcado como urgente.` : 'Revisa el estado en Mantenimiento.' })

  // 5. Lecturas de medidor que faltan este mes (desde el día 20, o si ya pasó el mes).
  if (Number(fecha.slice(8, 10)) >= 20) {
    const faltan = (await medidoresDelPeriodo(periodo)).filter((m) => m.contrato_id && m.actual == null)
    if (faltan.length) lista.push({ id: 'lecturas', tipo: 'lectura', nivel: 'atencion', titulo: `Faltan ${faltan.length} lecturas de medidor`,
      texto: `Toma las lecturas de ${faltan.slice(0, 3).map((f) => f.unidad).join(', ')}${faltan.length > 3 ? '…' : ''} para cobrar la luz o el agua de este mes.` })
  }

  // 6. Espacios libres hace más de 15 días.
  const libres = await q<{ id: string; nombre: string; propiedad: string; dias: number; renta: number }>(`
    SELECT u.id, u.nombre, p.nombre AS propiedad, ($1::date - coalesce(u.libre_desde, u.creado_en::date))::int AS dias, u.renta_sugerida AS renta
    FROM ren.unidades u JOIN ren.propiedades p ON p.id = u.propiedad_id AND p.borrado_en IS NULL
    WHERE u.borrado_en IS NULL AND NOT EXISTS (SELECT 1 FROM ren.contratos k WHERE k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL)
      AND ($1::date - coalesce(u.libre_desde, u.creado_en::date)) > 15 ORDER BY dias DESC`, [fecha])
  for (const l of libres) lista.push({ id: `libre-${l.id}`, tipo: 'libre', nivel: 'info', unidadId: l.id,
    titulo: `${l.nombre} lleva ${l.dias} días libre`, texto: l.renta ? `Dejas de recibir unos ${((l.renta / 30) * l.dias / 100).toFixed(0)} soles. Comparte su anuncio.` : 'Comparte su anuncio para alquilarlo pronto.' })

  // 7. Impuesto del mes anterior (renta de primera categoría, 5% de lo cobrado).
  const anterior = sumarMeses(periodo, -1)
  const imp = await impuestoDelMes(anterior)
  if (imp.impuesto > 0 && Number(fecha.slice(8, 10)) <= 25) lista.push({ id: `impuesto-${anterior}`, tipo: 'impuesto', nivel: 'info', monto: imp.impuesto,
    titulo: `Impuesto de ${anterior}: unos ${(imp.impuesto / 100).toFixed(2)} soles`, texto: 'Es el 5% de las rentas que cobraste ese mes. Se paga a SUNAT este mes según tu último dígito de RUC.' })

  // 8. Inquilinos sin celular (no se les puede recordar).
  const sinCel = await q<{ n: number }>(`SELECT count(*)::int AS n FROM ren.contratos k JOIN ren.inquilinos i ON i.id = k.inquilino_id
    WHERE k.estado = 'activo' AND k.borrado_en IS NULL AND coalesce(i.celular, '') = ''`)
  if (sinCel[0].n > 0) lista.push({ id: 'sin-celular', tipo: 'datos', nivel: 'info', titulo: `${sinCel[0].n} inquilino${sinCel[0].n > 1 ? 's' : ''} sin celular`, texto: 'Agrégalo en su ficha para poder enviarle recordatorios por WhatsApp.' })

  const orden = { urgente: 0, atencion: 1, info: 2 }
  return lista.sort((a, b) => orden[a.nivel] - orden[b.nivel])
}

// ══ AGENDA ════════════════════════════════════════════════════════════════
/** Cobros que vencen en los próximos días, para planificar la semana. */
export async function agenda(dias = 14, fecha = hoy()) {
  return q<CargoVista>(`SELECT ${COLS_CARGO} FROM ren.v_cargos WHERE saldo > 0 AND vence >= $1::date AND vence <= $1::date + $2::int
    ORDER BY vence, inquilino`, [fecha, dias])
}

// ══ ESTADO DE CUENTA ══════════════════════════════════════════════════════
export async function estadoDeCuenta(contratoId: string) {
  const cargosC = await cargosDeContrato(contratoId)
  const movs = await q<{ fecha: string; monto: number; metodo: string; concepto: string; periodo: string }>(`
    SELECT to_char(p.fecha, 'YYYY-MM-DD') AS fecha, p.monto, p.metodo, c.concepto, c.periodo
    FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id
    WHERE c.contrato_id = $1 AND p.borrado_en IS NULL AND c.borrado_en IS NULL ORDER BY p.fecha DESC`, [contratoId])
  const total = cargosC.reduce((s, c) => s + c.monto, 0)
  const pagado = cargosC.reduce((s, c) => s + c.pagado, 0)
  return { cargos: cargosC, pagos: movs, total, pagado, saldo: total - pagado, vencido: cargosC.filter((c) => c.saldo > 0 && c.vence < hoy()).reduce((s, c) => s + c.saldo, 0) }
}

// ══ GARANTÍA ══════════════════════════════════════════════════════════════
export async function devolverGarantia(contratoId: string, d: { devuelta: number; descuento: number; nota?: string | null; fecha: string }) {
  const { db } = await base()
  await db.update(contratos).set({ garantiaDevuelta: d.devuelta, garantiaDescuento: d.descuento, garantiaNota: d.nota ?? null, garantiaDevueltaEn: d.fecha, actualizadoEn: ahora() })
    .where(eq(contratos.id, contratoId))
  avisar()
}

/** Garantías que tienes guardadas (cobradas y aún no devueltas). */
export async function garantiasEnCustodia() {
  const [r] = await q<{ total: number; n: number }>(`
    SELECT coalesce(sum(v.pagado), 0)::int AS total, count(*)::int AS n FROM ren.v_cargos v JOIN ren.contratos k ON k.id = v.contrato_id
    WHERE v.concepto = 'garantia' AND v.pagado > 0 AND k.garantia_devuelta IS NULL`)
  return r
}

// ══ MANTENIMIENTO ═════════════════════════════════════════════════════════
export type IncidenciaVista = {
  id: string; titulo: string; detalle: string | null; prioridad: string; estado: string; costo: number | null; quien_paga: string
  creado: string; resuelto_en: string | null; unidad_id: string | null; unidad: string | null; propiedad_id: string | null; propiedad: string | null
}
export async function listaIncidencias() {
  return q<IncidenciaVista>(`
    SELECT n.id, n.titulo, n.detalle, n.prioridad, n.estado, n.costo, n.quien_paga, to_char(n.creado_en, 'YYYY-MM-DD') AS creado,
      to_char(n.resuelto_en, 'YYYY-MM-DD') AS resuelto_en, n.unidad_id, u.nombre AS unidad, coalesce(n.propiedad_id, u.propiedad_id) AS propiedad_id, p.nombre AS propiedad
    FROM ren.incidencias n LEFT JOIN ren.unidades u ON u.id = n.unidad_id
    LEFT JOIN ren.propiedades p ON p.id = coalesce(n.propiedad_id, u.propiedad_id)
    WHERE n.borrado_en IS NULL
    ORDER BY (n.estado = 'resuelto'), CASE n.prioridad WHEN 'urgente' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, n.creado_en DESC`)
}

export async function guardarIncidencia(d: { id?: string; propiedadId?: string | null; unidadId?: string | null; titulo: string; detalle?: string | null; prioridad: string }) {
  const { db } = await base()
  const v = { propiedadId: d.propiedadId || null, unidadId: d.unidadId || null, titulo: d.titulo, detalle: d.detalle ?? null, prioridad: d.prioridad }
  if (d.id) await db.update(incidencias).set({ ...v, actualizadoEn: ahora() }).where(eq(incidencias.id, d.id))
  else await db.insert(incidencias).values(v)
  avisar()
}

export async function cambiarEstadoIncidencia(id: string, estado: 'pendiente' | 'en_curso') {
  const { db } = await base()
  await db.update(incidencias).set({ estado, resueltoEn: null, actualizadoEn: ahora() }).where(eq(incidencias.id, id))
  avisar()
}

/**
 * Marca un arreglo como resuelto. Si costó algo:
 *  - lo pagas tú → se anota como gasto de la propiedad
 *  - lo paga el inquilino (lo rompió) → se le agrega como cobro
 */
export async function resolverIncidencia(id: string, d: { costo: number; quienPaga: 'propietario' | 'inquilino'; fecha: string }) {
  const [n] = (await listaIncidencias()).filter((x) => x.id === id)
  if (!n) throw new Error('No encontramos ese arreglo.')
  const { db } = await base()
  if (d.costo > 0 && d.quienPaga === 'inquilino') {
    const [k] = await q<{ id: string }>(`SELECT id FROM ren.contratos WHERE unidad_id = $1 AND estado = 'activo' AND borrado_en IS NULL`, [n.unidad_id])
    if (!k) throw new Error('Ese espacio no tiene inquilino activo para cobrarle. Elige «Lo pago yo».')
    await agregarCargo({ contratoId: k.id, periodo: periodoDe(d.fecha), concepto: 'otro', monto: d.costo, detalle: `Arreglo: ${n.titulo}` })
  } else if (d.costo > 0) {
    await db.insert(gastos).values({ propiedadId: n.propiedad_id, fecha: d.fecha, concepto: n.titulo + (n.unidad ? ` (${n.unidad})` : ''), categoria: 'reparacion', monto: d.costo })
  }
  await db.update(incidencias).set({ estado: 'resuelto', costo: d.costo || null, quienPaga: d.quienPaga, resueltoEn: d.fecha, actualizadoEn: ahora() }).where(eq(incidencias.id, id))
  avisar()
}

export async function borrarIncidencia(id: string) {
  const { db } = await base()
  await db.update(incidencias).set({ borradoEn: ahora(), actualizadoEn: ahora() }).where(eq(incidencias.id, id))
  avisar()
}

// ══ ACTAS DE ENTREGA ══════════════════════════════════════════════════════
export const ITEMS_ACTA = ['Puerta y chapa', 'Llaves', 'Ventanas y vidrios', 'Paredes y pintura', 'Piso', 'Instalación eléctrica', 'Focos', 'Tomacorrientes',
  'Caño y lavadero', 'Baño (inodoro, ducha)', 'Terma', 'Medidor de luz', 'Medidor de agua']

export async function actasDeContrato(contratoId: string) {
  return q<{ id: string; tipo: string; fecha: string; items: { nombre: string; estado: 'bueno' | 'regular' | 'malo'; nota?: string }[]; notas: string | null }>(`
    SELECT id, tipo, to_char(fecha, 'YYYY-MM-DD') AS fecha, items, notas FROM ren.actas WHERE contrato_id = $1 AND borrado_en IS NULL ORDER BY fecha`, [contratoId])
}

export async function guardarActa(d: { id?: string; contratoId: string; tipo: 'entrega' | 'devolucion'; fecha: string; items: { nombre: string; estado: 'bueno' | 'regular' | 'malo'; nota?: string }[]; notas?: string | null }) {
  const { db } = await base()
  if (d.id) await db.update(actas).set({ fecha: d.fecha, items: d.items, notas: d.notas ?? null, actualizadoEn: ahora() }).where(eq(actas.id, d.id))
  else await db.insert(actas).values({ contratoId: d.contratoId, tipo: d.tipo, fecha: d.fecha, items: d.items, notas: d.notas ?? null })
  avisar()
}

// ══ REPORTES E IMPUESTO ═══════════════════════════════════════════════════
/** Renta de primera categoría: 5% de las rentas efectivamente cobradas en el mes (criterio de lo percibido, desde 2026). */
export async function impuestoDelMes(periodo: string) {
  const [r] = await q<{ base: number }>(`
    SELECT coalesce(sum(p.monto), 0)::int AS base FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id
    WHERE p.borrado_en IS NULL AND c.concepto = 'renta' AND to_char(p.fecha, 'YYYY-MM') = $1`, [periodo])
  return { base: r.base, impuesto: Math.round(r.base * 0.05) }
}

export type MesReporte = { periodo: string; rentas: number; servicios: number; otros: number; gastos: number; impuesto: number; neto: number }
export async function reporteAnual(anio: number) {
  const filas = await q<{ periodo: string; rentas: number; servicios: number; otros: number; gastos: number }>(`
    SELECT to_char(m, 'YYYY-MM') AS periodo,
      coalesce((SELECT sum(p.monto) FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id WHERE p.borrado_en IS NULL AND date_trunc('month', p.fecha) = m AND c.concepto = 'renta'), 0)::int AS rentas,
      coalesce((SELECT sum(p.monto) FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id WHERE p.borrado_en IS NULL AND date_trunc('month', p.fecha) = m AND c.concepto IN ('agua','luz','internet')), 0)::int AS servicios,
      coalesce((SELECT sum(p.monto) FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id WHERE p.borrado_en IS NULL AND date_trunc('month', p.fecha) = m AND c.concepto IN ('mora','otro')), 0)::int AS otros,
      coalesce((SELECT sum(monto) FROM ren.gastos WHERE borrado_en IS NULL AND date_trunc('month', fecha) = m), 0)::int AS gastos
    FROM generate_series(make_date($1::int, 1, 1), make_date($1::int, 12, 1), interval '1 month') AS m ORDER BY m`, [anio])
  const meses: MesReporte[] = filas.map((f) => {
    const impuesto = Math.round(f.rentas * 0.05)
    return { ...f, impuesto, neto: f.rentas + f.servicios + f.otros - f.gastos - impuesto }
  })
  const porPropiedad = await q<{ id: string; nombre: string; ingresos: number; gastos: number; espacios: number; ocupados: number }>(`
    SELECT p.id, p.nombre,
      coalesce((SELECT sum(pg.monto) FROM ren.pagos pg JOIN ren.cargos c ON c.id = pg.cargo_id JOIN ren.contratos k ON k.id = c.contrato_id
        JOIN ren.unidades u ON u.id = k.unidad_id WHERE u.propiedad_id = p.id AND pg.borrado_en IS NULL AND c.concepto <> 'garantia' AND extract(year FROM pg.fecha) = $1), 0)::int AS ingresos,
      coalesce((SELECT sum(g.monto) FROM ren.gastos g WHERE g.propiedad_id = p.id AND g.borrado_en IS NULL AND extract(year FROM g.fecha) = $1), 0)::int AS gastos,
      (SELECT count(*) FROM ren.unidades u WHERE u.propiedad_id = p.id AND u.borrado_en IS NULL)::int AS espacios,
      (SELECT count(*) FROM ren.unidades u WHERE u.propiedad_id = p.id AND u.borrado_en IS NULL
        AND EXISTS (SELECT 1 FROM ren.contratos k WHERE k.unidad_id = u.id AND k.estado = 'activo' AND k.borrado_en IS NULL))::int AS ocupados
    FROM ren.propiedades p WHERE p.borrado_en IS NULL ORDER BY p.creado_en`, [anio])
  const morosos = await q<{ inquilino: string; total: number; meses: number; mas_antiguo: string }>(`
    SELECT inquilino, sum(saldo)::int AS total, count(*) FILTER (WHERE concepto = 'renta')::int AS meses, to_char(min(vence), 'YYYY-MM-DD') AS mas_antiguo
    FROM ren.v_cargos WHERE saldo > 0 AND vence < $1::date GROUP BY inquilino_id, inquilino ORDER BY sum(saldo) DESC`, [hoy()])
  const custodia = await garantiasEnCustodia()
  const tot = meses.reduce((a, m) => ({ rentas: a.rentas + m.rentas, servicios: a.servicios + m.servicios, otros: a.otros + m.otros, gastos: a.gastos + m.gastos, impuesto: a.impuesto + m.impuesto, neto: a.neto + m.neto }),
    { rentas: 0, servicios: 0, otros: 0, gastos: 0, impuesto: 0, neto: 0 })
  return { meses, totales: tot, porPropiedad, morosos, custodia }
}

/** Movimientos del año en CSV (se abre en Excel). */
export async function csvDelAnio(anio: number) {
  const filas = await q<{ fecha: string; tipo: string; concepto: string; detalle: string; propiedad: string; monto: number; metodo: string }>(`
    SELECT to_char(p.fecha, 'YYYY-MM-DD') AS fecha, 'Ingreso' AS tipo, c.concepto, v.inquilino || ' · ' || v.unidad || ' · ' || c.periodo AS detalle,
      v.propiedad, p.monto, p.metodo
    FROM ren.pagos p JOIN ren.cargos c ON c.id = p.cargo_id JOIN ren.v_cargos v ON v.id = c.id
    WHERE p.borrado_en IS NULL AND extract(year FROM p.fecha) = $1
    UNION ALL
    SELECT to_char(g.fecha, 'YYYY-MM-DD'), 'Gasto', g.categoria, g.concepto, coalesce(pr.nombre, 'General'), -g.monto, ''
    FROM ren.gastos g LEFT JOIN ren.propiedades pr ON pr.id = g.propiedad_id WHERE g.borrado_en IS NULL AND extract(year FROM g.fecha) = $1
    ORDER BY 1`, [anio])
  const esc = (x: string | number) => { const t = String(x ?? ''); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  // Punto y coma y coma decimal: así lo abre bien Excel en español.
  const lineas = ['Fecha;Tipo;Concepto;Detalle;Propiedad;Monto (S/);Forma de pago',
    ...filas.map((f) => [f.fecha, f.tipo, f.concepto, f.detalle, f.propiedad, (f.monto / 100).toFixed(2).replace('.', ','), f.metodo].map(esc).join(';'))]
  return '﻿' + lineas.join('\r\n')
}

// ══ BÚSQUEDA ══════════════════════════════════════════════════════════════
export async function buscar(texto: string) {
  const t = `%${texto.trim().toLowerCase()}%`
  if (texto.trim().length < 2) return []
  return q<{ tipo: 'inquilino' | 'espacio' | 'propiedad'; id: string; titulo: string; sub: string }>(`
    SELECT 'inquilino' AS tipo, i.id, i.nombre AS titulo, coalesce(i.celular, '') AS sub FROM ren.inquilinos i
      WHERE i.borrado_en IS NULL AND (lower(i.nombre) LIKE $1 OR coalesce(i.celular, '') LIKE $1 OR coalesce(i.documento, '') LIKE $1)
    UNION ALL
    SELECT 'espacio', u.id, u.nombre, p.nombre FROM ren.unidades u JOIN ren.propiedades p ON p.id = u.propiedad_id
      WHERE u.borrado_en IS NULL AND p.borrado_en IS NULL AND lower(u.nombre || ' ' || p.nombre) LIKE $1
    LIMIT 12`, [t])
}

export { sql }
