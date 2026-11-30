import { eq } from 'drizzle-orm'
import { crearAvisador, hoy, periodoDe, sumarMeses, sumarDias, venceEn, diasEntre, diasDelMes } from '@miorbita/ui'
import { abrirBase } from './client'
import { perfil, personas, cuentas, categorias, movimientos, fijos, prestamos, metas } from './schema'

/**
 * Toda la lógica de Orbi Finanzas. Las pantallas solo llaman a estas funciones
 * y, después de cada cambio, avisar() hace que vuelvan a leer.
 */
export const { suscribir, avisar } = crearAvisador()

const base = () => abrirBase()
async function q<T>(texto: string, params: unknown[] = []): Promise<T[]> {
  const { pg } = await base()
  return (await pg.query<T>(texto, params)).rows
}
const ahora = () => new Date()

export const TIPOS_CUENTA: Record<string, string> = { efectivo: 'Efectivo', billetera: 'Yape / Plin', banco: 'Banco', ahorro: 'Ahorro', tarjeta: 'Tarjeta de crédito' }
/** Tipos de movimiento que suman a la cuenta (los demás restan, salvo el traspaso que mueve). */
export const ENTRAN = ['ingreso', 'cobro_prestamo', 'recibo_prestamo']

// ══ PERFIL, PIN Y PRIMER USO ══════════════════════════════════════════════
export async function obtenerPerfil() {
  const { db } = await base()
  const [p] = await db.select().from(perfil).where(eq(perfil.id, 'yo'))
  return p ?? null
}

async function hashPin(pin: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('orbi-finanzas:' + pin))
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
export async function guardarNombre(nombre: string) {
  const { pg } = await base()
  await pg.query(`UPDATE fin.perfil SET nombre = $1 WHERE id = 'yo'`, [nombre])
  await pg.query(`UPDATE fin.personas SET nombre = $1, actualizado_en = now() WHERE es_yo`, [nombre])
  avisar()
}

/** Categorías con las que empieza todo el mundo. Las palabras ayudan a entender "gasté 12 en menú". */
export const CATEGORIAS_BASE: { nombre: string; tipo: 'gasto' | 'ingreso'; emoji: string; palabras: string }[] = [
  { nombre: 'Comida', tipo: 'gasto', emoji: '🍽️', palabras: 'menu,menú,almuerzo,desayuno,cena,comida,pollo,polleria,pollería,chifa,restaurante,ceviche,cafe,café,pan,panaderia,snack,hamburguesa,pizza,delivery,rappi,pedidosya' },
  { nombre: 'Mercado', tipo: 'gasto', emoji: '🛒', palabras: 'mercado,supermercado,plaza vea,tottus,metro,wong,makro,bodega,abarrotes,verduras,fruta,carne,arroz,leche,huevos,compras de la semana' },
  { nombre: 'Transporte', tipo: 'gasto', emoji: '🚌', palabras: 'pasaje,micro,combi,bus,metropolitano,metro de lima,tren,taxi,uber,indrive,didi,cabify,mototaxi,gasolina,combustible,grifo,peaje,estacionamiento,cochera' },
  { nombre: 'Servicios', tipo: 'gasto', emoji: '💡', palabras: 'luz,agua,internet,cable,telefono,teléfono,celular,recarga,plan,gas,balon,balón,enel,luz del sur,sedapal,movistar,claro,entel,bitel,win' },
  { nombre: 'Vivienda', tipo: 'gasto', emoji: '🏠', palabras: 'alquiler,renta,arriendo,cuarto,departamento,mantenimiento,arbitrios,predial' },
  { nombre: 'Salud', tipo: 'gasto', emoji: '💊', palabras: 'farmacia,inkafarma,mifarma,medicina,pastillas,doctor,consulta,clinica,clínica,dentista,analisis,análisis,seguro' },
  { nombre: 'Educación', tipo: 'gasto', emoji: '📚', palabras: 'colegio,universidad,instituto,pension,pensión,matricula,matrícula,curso,libros,utiles,útiles,isil' },
  { nombre: 'Ropa y cuidado', tipo: 'gasto', emoji: '👕', palabras: 'ropa,zapatillas,zapatos,polo,pantalon,pantalón,peluqueria,peluquería,corte,barberia,barbería,maquillaje,perfume,cosmeticos,cosméticos' },
  { nombre: 'Diversión', tipo: 'gasto', emoji: '🎉', palabras: 'cine,salida,fiesta,cerveza,trago,juego,netflix,spotify,disney,suscripcion,suscripción,paseo,viaje,concierto' },
  { nombre: 'Mascotas', tipo: 'gasto', emoji: '🐾', palabras: 'mascota,perro,gato,veterinario,veterinaria,croquetas,alimento para,peluzos,petshop' },
  { nombre: 'Hijos', tipo: 'gasto', emoji: '🍼', palabras: 'pañales,panales,bebe,bebé,leche de formula,juguete,guarderia,guardería,niñera' },
  { nombre: 'Deudas y comisiones', tipo: 'gasto', emoji: '🏦', palabras: 'interes,interés,comision,comisión,mantenimiento de cuenta,itf,mora' },
  { nombre: 'Otros gastos', tipo: 'gasto', emoji: '📦', palabras: '' },
  { nombre: 'Sueldo', tipo: 'ingreso', emoji: '💼', palabras: 'sueldo,salario,quincena,pago del trabajo,planilla,gratificacion,gratificación,cts,bono' },
  { nombre: 'Ventas y negocio', tipo: 'ingreso', emoji: '🛍️', palabras: 'venta,vendi,vendí,negocio,tienda,cliente,pedido' },
  { nombre: 'Alquileres', tipo: 'ingreso', emoji: '🔑', palabras: 'alquiler cobrado,inquilino,renta cobrada' },
  { nombre: 'Trabajos extra', tipo: 'ingreso', emoji: '🧰', palabras: 'cachuelo,extra,recibo por honorarios,servicio,freelance' },
  { nombre: 'Regalos', tipo: 'ingreso', emoji: '🎁', palabras: 'regalo,propina,me regalaron' },
  { nombre: 'Otros ingresos', tipo: 'ingreso', emoji: '💰', palabras: '' },
]

export type InicioDatos = {
  nombre: string; pareja?: string | null; pin?: string | null
  cuentas: { nombre: string; tipo: string; saldo: number; deDe?: 'yo' | 'pareja' }[]
}

/** Primer uso: perfil, personas, cuentas con su saldo de hoy y categorías. */
export async function empezar(d: InicioDatos) {
  const { db } = await base()
  await db.transaction(async (tx) => {
    await tx.insert(perfil).values({ id: 'yo', nombre: d.nombre })
    const [yo] = await tx.insert(personas).values({ nombre: d.nombre, esYo: true, color: '#10b981' }).returning({ id: personas.id })
    let pareja: string | null = null
    if (d.pareja?.trim()) pareja = (await tx.insert(personas).values({ nombre: d.pareja.trim(), color: '#ec4899' }).returning({ id: personas.id }))[0].id
    for (const [i, c] of d.cuentas.entries())
      await tx.insert(cuentas).values({ nombre: c.nombre, tipo: c.tipo, saldoInicial: c.tipo === 'tarjeta' ? -Math.abs(c.saldo) : c.saldo, orden: i,
        personaId: c.deDe === 'pareja' && pareja ? pareja : yo.id })
    for (const [i, c] of CATEGORIAS_BASE.entries()) await tx.insert(categorias).values({ ...c, orden: i })
  })
  if (d.pin) await ponerPin(d.pin)
  avisar()
}

// ══ PERSONAS, CUENTAS Y CATEGORÍAS ════════════════════════════════════════
export async function listaPersonas() {
  return q<{ id: string; nombre: string; color: string; es_yo: boolean }>(`SELECT id, nombre, color, es_yo FROM fin.personas WHERE borrado_en IS NULL ORDER BY es_yo DESC, creado_en`)
}
export async function guardarPersona(d: { id?: string; nombre: string; color: string }) {
  const { db } = await base()
  if (d.id) await db.update(personas).set({ nombre: d.nombre, color: d.color, actualizadoEn: ahora() }).where(eq(personas.id, d.id))
  else await db.insert(personas).values({ nombre: d.nombre, color: d.color })
  avisar()
}

export type CuentaVista = {
  id: string; nombre: string; tipo: string; persona_id: string | null; persona: string | null; color: string | null
  linea: number | null; dia_corte: number | null; dia_pago: number | null; archivada: boolean; saldo: number; es_meta: boolean
}
export async function listaCuentas(incluirArchivadas = false) {
  return q<CuentaVista>(`
    SELECT s.id, s.nombre, s.tipo, s.persona_id, p.nombre AS persona, s.color, s.linea, s.dia_corte, s.dia_pago, s.archivada, s.saldo,
      EXISTS (SELECT 1 FROM fin.metas m WHERE m.cuenta_id = s.id AND m.borrado_en IS NULL) AS es_meta
    FROM fin.v_saldos s LEFT JOIN fin.personas p ON p.id = s.persona_id
    WHERE ($1 OR NOT s.archivada)
    ORDER BY p.es_yo DESC NULLS LAST, p.creado_en, CASE s.tipo WHEN 'efectivo' THEN 0 WHEN 'billetera' THEN 1 WHEN 'banco' THEN 2 WHEN 'ahorro' THEN 3 ELSE 4 END, s.orden, s.nombre`, [incluirArchivadas])
}

export async function guardarCuenta(d: { id?: string; nombre: string; tipo: string; personaId?: string | null; saldoInicial?: number; linea?: number | null; diaCorte?: number | null; diaPago?: number | null; color?: string | null }) {
  const { db } = await base()
  const v = { nombre: d.nombre, tipo: d.tipo, personaId: d.personaId ?? null, linea: d.linea ?? null, diaCorte: d.diaCorte ?? null, diaPago: d.diaPago ?? null, color: d.color ?? null }
  if (d.id) await db.update(cuentas).set({ ...v, actualizadoEn: ahora() }).where(eq(cuentas.id, d.id))
  else await db.insert(cuentas).values({ ...v, saldoInicial: d.tipo === 'tarjeta' ? -Math.abs(d.saldoInicial ?? 0) : d.saldoInicial ?? 0 })
  avisar()
}

/** Corrige el saldo de una cuenta: anota un ajuste para que cuadre con lo que tienes de verdad. */
export async function ajustarSaldo(cuentaId: string, saldoReal: number) {
  const [c] = await q<{ saldo: number; tipo: string }>(`SELECT saldo, tipo FROM fin.v_saldos WHERE id = $1`, [cuentaId])
  const objetivo = c.tipo === 'tarjeta' ? -Math.abs(saldoReal) : saldoReal
  const dif = objetivo - c.saldo
  if (dif === 0) return
  const { pg } = await base()
  await pg.query(`UPDATE fin.cuentas SET saldo_inicial = saldo_inicial + $2, actualizado_en = now() WHERE id = $1`, [cuentaId, dif])
  avisar()
}

export async function archivarCuenta(id: string, archivada = true) {
  const [c] = await q<{ saldo: number }>(`SELECT saldo FROM fin.v_saldos WHERE id = $1`, [id])
  if (archivada && c && c.saldo !== 0) throw new Error('Esta cuenta todavía tiene saldo. Muévelo a otra cuenta antes de archivarla.')
  const { db } = await base()
  await db.update(cuentas).set({ archivada, actualizadoEn: ahora() }).where(eq(cuentas.id, id))
  avisar()
}

export type CategoriaVista = { id: string; nombre: string; tipo: string; emoji: string; presupuesto: number | null; palabras: string | null }
export async function listaCategorias(tipo?: 'gasto' | 'ingreso') {
  return q<CategoriaVista>(`SELECT id, nombre, tipo, emoji, presupuesto, palabras FROM fin.categorias WHERE borrado_en IS NULL AND ($1::text IS NULL OR tipo = $1) ORDER BY tipo, orden, nombre`, [tipo ?? null])
}
export async function guardarCategoria(d: { id?: string; nombre: string; tipo: string; emoji: string; presupuesto?: number | null; palabras?: string | null }) {
  const { db } = await base()
  const v = { nombre: d.nombre, tipo: d.tipo, emoji: d.emoji, presupuesto: d.presupuesto ?? null, palabras: d.palabras ?? null }
  if (d.id) await db.update(categorias).set({ ...v, actualizadoEn: ahora() }).where(eq(categorias.id, d.id))
  else await db.insert(categorias).values({ ...v, orden: 99 })
  avisar()
}
export async function borrarCategoria(id: string) {
  const [{ n }] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM fin.movimientos WHERE categoria_id = $1 AND borrado_en IS NULL`, [id])
  if (n > 0) throw new Error(`Esta categoría tiene ${n} movimientos. Cámbialos de categoría antes de borrarla.`)
  const { db } = await base()
  await db.update(categorias).set({ borradoEn: ahora() }).where(eq(categorias.id, id))
  avisar()
}
export async function ponerPresupuesto(categoriaId: string, monto: number | null) {
  const { db } = await base()
  await db.update(categorias).set({ presupuesto: monto || null, actualizadoEn: ahora() }).where(eq(categorias.id, categoriaId))
  avisar()
}

// ══ MOVIMIENTOS ═══════════════════════════════════════════════════════════
export type NuevoMovimiento = {
  id?: string; tipo: string; monto: number; fecha: string; cuentaId?: string | null; cuentaDestinoId?: string | null
  categoriaId?: string | null; personaId?: string | null; nota?: string | null; fijoId?: string | null; prestamoId?: string | null
}

export async function guardarMovimiento(d: NuevoMovimiento) {
  if (!(d.monto > 0)) throw new Error('Escribe un monto mayor a cero.')
  if (d.tipo === 'traspaso') {
    if (!d.cuentaId || !d.cuentaDestinoId) throw new Error('Elige de qué cuenta sale y a cuál entra.')
    if (d.cuentaId === d.cuentaDestinoId) throw new Error('La cuenta de origen y la de destino son la misma.')
  } else if (!d.cuentaId && !d.prestamoId) throw new Error('Elige la cuenta.')
  const { db } = await base()
  const v = {
    tipo: d.tipo, monto: d.monto, fecha: d.fecha, cuentaId: d.cuentaId ?? null, cuentaDestinoId: d.tipo === 'traspaso' ? d.cuentaDestinoId ?? null : null,
    categoriaId: d.tipo === 'gasto' || d.tipo === 'ingreso' ? d.categoriaId ?? null : null, personaId: d.personaId ?? null, nota: d.nota?.trim() || null,
    fijoId: d.fijoId ?? null, prestamoId: d.prestamoId ?? null,
  }
  let id = d.id
  if (d.id) await db.update(movimientos).set({ ...v, actualizadoEn: ahora() }).where(eq(movimientos.id, d.id))
  else id = (await db.insert(movimientos).values(v).returning({ id: movimientos.id }))[0].id
  if (d.prestamoId) await revisarPrestamo(d.prestamoId)
  avisar()
  return id!
}

export async function borrarMovimiento(id: string) {
  const { pg } = await base()
  const [m] = (await pg.query<{ prestamo_id: string | null }>(`UPDATE fin.movimientos SET borrado_en = now() WHERE id = $1 RETURNING prestamo_id`, [id])).rows
  if (m?.prestamo_id) await revisarPrestamo(m.prestamo_id)
  avisar()
}

export type MovVista = {
  id: string; tipo: string; monto: number; fecha: string; nota: string | null
  cuenta_id: string | null; cuenta: string | null; cuenta_tipo: string | null; destino_id: string | null; destino: string | null
  categoria_id: string | null; categoria: string | null; emoji: string | null
  persona_id: string | null; persona: string | null; prestamo_id: string | null; contraparte: string | null; fijo_id: string | null
}
const COLS_MOV = `m.id, m.tipo, m.monto, to_char(m.fecha, 'YYYY-MM-DD') AS fecha, m.nota,
  m.cuenta_id, c.nombre AS cuenta, c.tipo AS cuenta_tipo, m.cuenta_destino_id AS destino_id, d.nombre AS destino,
  m.categoria_id, k.nombre AS categoria, k.emoji, m.persona_id, p.nombre AS persona, m.prestamo_id, pr.contraparte, m.fijo_id`
const JOINS_MOV = `FROM fin.movimientos m
  LEFT JOIN fin.cuentas c ON c.id = m.cuenta_id LEFT JOIN fin.cuentas d ON d.id = m.cuenta_destino_id
  LEFT JOIN fin.categorias k ON k.id = m.categoria_id LEFT JOIN fin.personas p ON p.id = m.persona_id
  LEFT JOIN fin.prestamos pr ON pr.id = m.prestamo_id`

export type FiltroMov = { desde: string; hasta: string; tipo?: string | null; cuentaId?: string | null; categoriaId?: string | null; personaId?: string | null; texto?: string | null }
export async function listaMovimientos(f: FiltroMov) {
  return q<MovVista>(`SELECT ${COLS_MOV} ${JOINS_MOV}
    WHERE m.borrado_en IS NULL AND m.fecha BETWEEN $1::date AND $2::date
      AND ($3::text IS NULL OR m.tipo = $3 OR ($3 = 'prestamos' AND m.prestamo_id IS NOT NULL))
      AND ($4::uuid IS NULL OR m.cuenta_id = $4 OR m.cuenta_destino_id = $4)
      AND ($5::uuid IS NULL OR m.categoria_id = $5)
      AND ($6::uuid IS NULL OR m.persona_id = $6)
      AND ($7::text IS NULL OR lower(coalesce(m.nota, '') || ' ' || coalesce(k.nombre, '') || ' ' || coalesce(pr.contraparte, '')) LIKE '%' || lower($7) || '%')
    ORDER BY m.fecha DESC, m.creado_en DESC LIMIT 1000`,
  [f.desde, f.hasta, f.tipo || null, f.cuentaId || null, f.categoriaId || null, f.personaId || null, f.texto?.trim() || null])
}

export async function ultimosMovimientos(n = 6) {
  return q<MovVista>(`SELECT ${COLS_MOV} ${JOINS_MOV} WHERE m.borrado_en IS NULL ORDER BY m.fecha DESC, m.creado_en DESC LIMIT $1`, [n])
}

/** La última cuenta y categoría que usaste: para que anotar sea de dos toques. */
export async function ultimasElecciones() {
  const [g] = await q<{ cuenta_id: string | null; categoria_id: string | null }>(`SELECT cuenta_id, categoria_id FROM fin.movimientos WHERE borrado_en IS NULL AND tipo = 'gasto' ORDER BY creado_en DESC LIMIT 1`)
  const frec = await q<{ categoria_id: string; n: number }>(`SELECT categoria_id, count(*)::int AS n FROM fin.movimientos WHERE borrado_en IS NULL AND categoria_id IS NOT NULL
    AND fecha > current_date - 60 GROUP BY categoria_id ORDER BY n DESC LIMIT 8`)
  return { cuentaId: g?.cuenta_id ?? null, categoriaId: g?.categoria_id ?? null, frecuentes: frec.map((f) => f.categoria_id) }
}

// ══ RESUMEN DEL MES ═══════════════════════════════════════════════════════
export async function resumenMes(periodo: string) {
  const [r] = await q<{ ingresos: number; gastos: number; n: number }>(`
    SELECT coalesce(sum(monto) FILTER (WHERE tipo = 'ingreso'), 0)::int AS ingresos,
           coalesce(sum(monto) FILTER (WHERE tipo = 'gasto'), 0)::int AS gastos, count(*)::int AS n
    FROM fin.movimientos WHERE borrado_en IS NULL AND to_char(fecha, 'YYYY-MM') = $1`, [periodo])
  return { ...r, balance: r.ingresos - r.gastos }
}

/** La foto de tu plata hoy: cuánto tienes, ahorras, debes y te deben. */
export async function patrimonio() {
  const [c] = await q<{ disponible: number; ahorro: number; tarjetas: number }>(`
    SELECT coalesce(sum(saldo) FILTER (WHERE tipo IN ('efectivo','billetera','banco') AND NOT es_meta), 0)::int AS disponible,
           coalesce(sum(saldo) FILTER (WHERE tipo = 'ahorro' OR es_meta), 0)::int AS ahorro,
           coalesce(-sum(saldo) FILTER (WHERE tipo = 'tarjeta'), 0)::int AS tarjetas
    FROM (SELECT s.*, EXISTS (SELECT 1 FROM fin.metas m WHERE m.cuenta_id = s.id AND m.borrado_en IS NULL) AS es_meta FROM fin.v_saldos s WHERE NOT s.archivada) x`)
  const pr = await listaPrestamos()
  const meDeben = pr.filter((p) => p.direccion === 'me_deben' && !p.cerrado).reduce((s, p) => s + p.saldo, 0)
  const debo = pr.filter((p) => p.direccion === 'debo' && !p.cerrado).reduce((s, p) => s + p.saldo, 0)
  return { ...c, meDeben, debo, neto: c.disponible + c.ahorro + meDeben - c.tarjetas - debo }
}

export async function gastoPorCategoria(periodo: string) {
  return q<{ id: string | null; nombre: string; emoji: string; monto: number; presupuesto: number | null; n: number }>(`
    SELECT k.id, coalesce(k.nombre, 'Sin categoría') AS nombre, coalesce(k.emoji, '•') AS emoji, sum(m.monto)::int AS monto, k.presupuesto, count(*)::int AS n
    FROM fin.movimientos m LEFT JOIN fin.categorias k ON k.id = m.categoria_id
    WHERE m.borrado_en IS NULL AND m.tipo = 'gasto' AND to_char(m.fecha, 'YYYY-MM') = $1
    GROUP BY k.id, k.nombre, k.emoji, k.presupuesto ORDER BY sum(m.monto) DESC`, [periodo])
}

/** Presupuesto de cada categoría con tope: cuánto llevas y cuánto te queda. */
export async function presupuestos(periodo: string) {
  return q<{ id: string; nombre: string; emoji: string; presupuesto: number; gastado: number }>(`
    SELECT k.id, k.nombre, k.emoji, k.presupuesto,
      coalesce((SELECT sum(m.monto) FROM fin.movimientos m WHERE m.categoria_id = k.id AND m.borrado_en IS NULL AND m.tipo = 'gasto' AND to_char(m.fecha, 'YYYY-MM') = $1), 0)::int AS gastado
    FROM fin.categorias k WHERE k.borrado_en IS NULL AND k.tipo = 'gasto' AND k.presupuesto > 0 ORDER BY k.orden`, [periodo])
}

/**
 * "Puedes gastar hoy": lo que te queda de tus presupuestos del mes dividido entre los días que faltan.
 * Si no tienes presupuestos, usa lo que ganaste este mes menos lo gastado y lo que falta pagar de fijos.
 */
export async function puedesGastarHoy(fecha = hoy()) {
  const periodo = periodoDe(fecha)
  const dias = diasDelMes(periodo) - Number(fecha.slice(8, 10)) + 1
  const p = await presupuestos(periodo)
  if (p.length) {
    const queda = p.reduce((s, x) => s + Math.max(0, x.presupuesto - x.gastado), 0)
    return { porDia: Math.floor(queda / dias), queda, dias, base: 'presupuesto' as const }
  }
  const r = await resumenMes(periodo)
  const pendientes = (await estadoFijos(periodo)).filter((f) => f.tipo === 'gasto' && !f.pagado).reduce((s, f) => s + f.monto, 0)
  const queda = r.ingresos - r.gastos - pendientes
  return { porDia: queda > 0 ? Math.floor(queda / dias) : 0, queda, dias, base: 'ingresos' as const }
}

export async function historial(hasta: string, meses = 6) {
  return q<{ periodo: string; ingresos: number; gastos: number }>(`
    SELECT to_char(m, 'YYYY-MM') AS periodo,
      coalesce((SELECT sum(monto) FROM fin.movimientos WHERE borrado_en IS NULL AND tipo = 'ingreso' AND date_trunc('month', fecha) = m), 0)::int AS ingresos,
      coalesce((SELECT sum(monto) FROM fin.movimientos WHERE borrado_en IS NULL AND tipo = 'gasto' AND date_trunc('month', fecha) = m), 0)::int AS gastos
    FROM generate_series(to_date($1, 'YYYY-MM') - ($2::int - 1) * interval '1 month', to_date($1, 'YYYY-MM'), interval '1 month') AS m ORDER BY m`, [hasta, meses])
}

export async function gastoPorPersona(periodo: string) {
  return q<{ persona: string; color: string; monto: number }>(`
    SELECT coalesce(p.nombre, 'Sin asignar') AS persona, coalesce(p.color, '#9ca3af') AS color, sum(m.monto)::int AS monto
    FROM fin.movimientos m LEFT JOIN fin.personas p ON p.id = m.persona_id
    WHERE m.borrado_en IS NULL AND m.tipo = 'gasto' AND to_char(m.fecha, 'YYYY-MM') = $1 GROUP BY p.nombre, p.color ORDER BY sum(m.monto) DESC`, [periodo])
}

// ══ TARJETAS ══════════════════════════════════════════════════════════════
/** Fechas del ciclo de una tarjeta: último corte, próximo corte y cuándo pagar. */
export function cicloTarjeta(diaCorte: number, diaPago: number, fecha = hoy()) {
  const periodo = periodoDe(fecha)
  const corteEste = venceEn(periodo, diaCorte)
  const ultimoCorte = fecha > corteEste ? corteEste : venceEn(sumarMeses(periodo, -1), diaCorte)
  const proximoCorte = fecha > corteEste ? venceEn(sumarMeses(periodo, 1), diaCorte) : corteEste
  // El pago vence después del último corte: si el día de pago es menor al de corte, cae el mes siguiente.
  const pc = periodoDe(ultimoCorte)
  let pagar = venceEn(diaPago > diaCorte ? pc : sumarMeses(pc, 1), diaPago)
  if (pagar < fecha) pagar = venceEn(diaPago > diaCorte ? sumarMeses(pc, 1) : sumarMeses(pc, 2), diaPago)
  return { ultimoCorte, proximoCorte, pagar }
}

export async function detalleTarjetas(fecha = hoy()) {
  const t = (await listaCuentas()).filter((c) => c.tipo === 'tarjeta')
  const res = []
  for (const c of t) {
    const deuda = -c.saldo
    const ciclo = c.dia_corte && c.dia_pago ? cicloTarjeta(c.dia_corte, c.dia_pago, fecha) : null
    const [cons] = ciclo ? await q<{ m: number }>(`SELECT coalesce(sum(monto), 0)::int AS m FROM fin.movimientos WHERE borrado_en IS NULL AND cuenta_id = $1 AND tipo = 'gasto' AND fecha > $2::date`, [c.id, ciclo.ultimoCorte]) : [{ m: 0 }]
    res.push({ ...c, deuda, ciclo, consumoCiclo: cons.m, uso: c.linea ? Math.min(1, deuda / c.linea) : null, diasParaPagar: ciclo ? diasEntre(fecha, ciclo.pagar) : null })
  }
  return res
}

// ══ FIJOS (pagos y cobros de cada mes) ════════════════════════════════════
export type FijoVista = { id: string; nombre: string; tipo: string; monto: number; dia: number; categoria_id: string | null; categoria: string | null; emoji: string | null
  cuenta_id: string | null; cuenta: string | null; persona_id: string | null; activo: boolean; pagado: boolean; pagado_monto: number | null; vence: string }
export async function estadoFijos(periodo: string) {
  const filas = await q<Omit<FijoVista, 'vence'>>(`
    SELECT f.id, f.nombre, f.tipo, f.monto, f.dia, f.categoria_id, k.nombre AS categoria, k.emoji, f.cuenta_id, c.nombre AS cuenta, f.persona_id, f.activo,
      EXISTS (SELECT 1 FROM fin.movimientos m WHERE m.fijo_id = f.id AND m.borrado_en IS NULL AND to_char(m.fecha, 'YYYY-MM') = $1) AS pagado,
      (SELECT sum(m.monto) FROM fin.movimientos m WHERE m.fijo_id = f.id AND m.borrado_en IS NULL AND to_char(m.fecha, 'YYYY-MM') = $1)::int AS pagado_monto
    FROM fin.fijos f LEFT JOIN fin.categorias k ON k.id = f.categoria_id LEFT JOIN fin.cuentas c ON c.id = f.cuenta_id
    WHERE f.borrado_en IS NULL AND f.activo ORDER BY f.dia, f.nombre`, [periodo])
  return filas.map((f) => ({ ...f, vence: venceEn(periodo, f.dia) }))
}
export async function guardarFijo(d: { id?: string; nombre: string; tipo: string; monto: number; dia: number; categoriaId?: string | null; cuentaId?: string | null; personaId?: string | null }) {
  if (!d.nombre.trim()) throw new Error('Ponle un nombre, por ejemplo «Internet».')
  if (!(d.monto > 0)) throw new Error('Escribe el monto de cada mes.')
  const { db } = await base()
  const v = { nombre: d.nombre.trim(), tipo: d.tipo, monto: d.monto, dia: d.dia, categoriaId: d.categoriaId ?? null, cuentaId: d.cuentaId ?? null, personaId: d.personaId ?? null }
  if (d.id) await db.update(fijos).set({ ...v, actualizadoEn: ahora() }).where(eq(fijos.id, d.id))
  else await db.insert(fijos).values(v)
  avisar()
}
export async function borrarFijo(id: string) {
  const { db } = await base()
  await db.update(fijos).set({ borradoEn: ahora() }).where(eq(fijos.id, id))
  avisar()
}
/** Marca un fijo como pagado (o cobrado) este mes: crea el movimiento. El monto puede variar (la luz no es igual cada mes). */
export async function pagarFijo(fijoId: string, d: { monto: number; fecha: string; cuentaId: string }) {
  const [f] = await q<{ nombre: string; tipo: string; categoria_id: string | null; persona_id: string | null }>(`SELECT nombre, tipo, categoria_id, persona_id FROM fin.fijos WHERE id = $1`, [fijoId])
  if (!f) throw new Error('No encontramos ese pago fijo.')
  return guardarMovimiento({ tipo: f.tipo, monto: d.monto, fecha: d.fecha, cuentaId: d.cuentaId, categoriaId: f.categoria_id, personaId: f.persona_id, nota: f.nombre, fijoId })
}

// ══ PRÉSTAMOS ═════════════════════════════════════════════════════════════
export type PrestamoVista = {
  id: string; direccion: 'me_deben' | 'debo'; contraparte: string; celular: string | null; tipo: string; monto: number; total: number
  fecha: string; cuotas: number; dia_pago: number | null; nota: string | null; cerrado: boolean
  pagado: number; saldo: number; cuota: number; cuotasPagadas: number; proxima: string | null; atrasado: boolean
}
export async function listaPrestamos(fecha = hoy()): Promise<PrestamoVista[]> {
  const filas = await q<Omit<PrestamoVista, 'saldo' | 'cuota' | 'cuotasPagadas' | 'proxima' | 'atrasado'>>(`
    SELECT p.id, p.direccion, p.contraparte, p.celular, p.tipo, p.monto, p.total, to_char(p.fecha, 'YYYY-MM-DD') AS fecha, p.cuotas, p.dia_pago, p.nota, p.cerrado,
      coalesce((SELECT sum(m.monto) FROM fin.movimientos m WHERE m.prestamo_id = p.id AND m.borrado_en IS NULL
        AND m.tipo = CASE p.direccion WHEN 'me_deben' THEN 'cobro_prestamo' ELSE 'pago_prestamo' END), 0)::int AS pagado
    FROM fin.prestamos p WHERE p.borrado_en IS NULL ORDER BY p.cerrado, p.fecha DESC`)
  return filas.map((p) => {
    const cuota = Math.ceil(p.total / Math.max(1, p.cuotas))
    const cuotasPagadas = Math.min(p.cuotas, Math.floor((p.pagado + 1) / cuota))
    const saldo = Math.max(0, p.total - p.pagado)
    // Cuota k vence k meses después del préstamo, el día de pago (o el mismo día del préstamo).
    const dia = p.dia_pago ?? Number(p.fecha.slice(8, 10))
    const proxima = saldo > 0 && (p.cuotas > 1 || p.dia_pago) ? venceEn(sumarMeses(periodoDe(p.fecha), cuotasPagadas + 1), dia) : null
    return { ...p, saldo, cuota, cuotasPagadas, proxima, atrasado: !!proxima && proxima < fecha && !p.cerrado }
  })
}

export type NuevoPrestamo = {
  direccion: 'me_deben' | 'debo'; contraparte: string; celular?: string | null; tipo: 'persona' | 'banco'; monto: number; total?: number | null
  fecha: string; cuotas: number; diaPago?: number | null; nota?: string | null; cuentaId?: string | null
}
/** Registra el préstamo. Si dices de qué cuenta salió (o a cuál entró) la plata, se mueve el saldo. */
export async function crearPrestamo(d: NuevoPrestamo) {
  if (!d.contraparte.trim()) throw new Error(d.direccion === 'me_deben' ? '¿A quién le prestaste?' : '¿Quién te prestó?')
  if (!(d.monto > 0)) throw new Error('Escribe el monto del préstamo.')
  const total = d.total && d.total >= d.monto ? d.total : d.monto
  const { db } = await base()
  const [p] = await db.insert(prestamos).values({
    direccion: d.direccion, contraparte: d.contraparte.trim(), celular: d.celular?.trim() || null, tipo: d.tipo, monto: d.monto, total,
    fecha: d.fecha, cuotas: Math.max(1, d.cuotas), diaPago: d.diaPago ?? null, nota: d.nota?.trim() || null,
  }).returning({ id: prestamos.id })
  if (d.cuentaId) await db.insert(movimientos).values({
    tipo: d.direccion === 'me_deben' ? 'presto' : 'recibo_prestamo', monto: d.monto, fecha: d.fecha, cuentaId: d.cuentaId, prestamoId: p.id,
    nota: d.direccion === 'me_deben' ? `Préstamo a ${d.contraparte.trim()}` : `Préstamo de ${d.contraparte.trim()}`,
  })
  avisar()
  return p.id
}

/** Registra una cuota (te pagaron o pagaste). */
export async function abonarPrestamo(prestamoId: string, d: { monto: number; fecha: string; cuentaId: string }) {
  const [p] = (await listaPrestamos()).filter((x) => x.id === prestamoId)
  if (!p) throw new Error('No encontramos ese préstamo.')
  if (d.monto > p.saldo) throw new Error(`Es más de lo que falta (${(p.saldo / 100).toFixed(2)}).`)
  return guardarMovimiento({ tipo: p.direccion === 'me_deben' ? 'cobro_prestamo' : 'pago_prestamo', monto: d.monto, fecha: d.fecha, cuentaId: d.cuentaId, prestamoId,
    nota: p.direccion === 'me_deben' ? `Cuota de ${p.contraparte}` : `Cuota a ${p.contraparte}` })
}

/** Cierra solo el préstamo cuando ya se pagó todo (y lo reabre si se borra un pago). */
async function revisarPrestamo(id: string) {
  const [p] = (await listaPrestamos()).filter((x) => x.id === id)
  if (!p) return
  const { db } = await base()
  if ((p.saldo === 0) !== p.cerrado) await db.update(prestamos).set({ cerrado: p.saldo === 0, actualizadoEn: ahora() }).where(eq(prestamos.id, id))
}

export async function borrarPrestamo(id: string) {
  const { pg } = await base()
  await pg.query(`UPDATE fin.movimientos SET borrado_en = now() WHERE prestamo_id = $1`, [id])
  await pg.query(`UPDATE fin.prestamos SET borrado_en = now() WHERE id = $1`, [id])
  avisar()
}

export async function movimientosDePrestamo(id: string) {
  return q<MovVista>(`SELECT ${COLS_MOV} ${JOINS_MOV} WHERE m.borrado_en IS NULL AND m.prestamo_id = $1 ORDER BY m.fecha DESC, m.creado_en DESC`, [id])
}

// ══ METAS DE AHORRO ═══════════════════════════════════════════════════════
export type MetaVista = { id: string; nombre: string; emoji: string; objetivo: number; fecha_objetivo: string | null; cuenta_id: string; ahorrado: number
  cumplida: boolean; porMes: number | null; porSemana: number | null; meses: number | null }
export async function listaMetas(fecha = hoy()): Promise<MetaVista[]> {
  const filas = await q<{ id: string; nombre: string; emoji: string; objetivo: number; fecha_objetivo: string | null; cuenta_id: string; ahorrado: number; cumplida: boolean }>(`
    SELECT m.id, m.nombre, m.emoji, m.objetivo, to_char(m.fecha_objetivo, 'YYYY-MM-DD') AS fecha_objetivo, m.cuenta_id, s.saldo AS ahorrado, m.cumplida
    FROM fin.metas m JOIN fin.v_saldos s ON s.id = m.cuenta_id WHERE m.borrado_en IS NULL ORDER BY m.cumplida, m.fecha_objetivo NULLS LAST, m.creado_en`)
  return filas.map((m) => {
    const falta = Math.max(0, m.objetivo - m.ahorrado)
    if (!m.fecha_objetivo || falta === 0) return { ...m, porMes: null, porSemana: null, meses: null }
    const dias = Math.max(1, diasEntre(fecha, m.fecha_objetivo))
    return { ...m, porMes: Math.ceil(falta / Math.max(1, dias / 30.4)), porSemana: Math.ceil(falta / Math.max(1, dias / 7)), meses: Math.round(dias / 30.4) }
  })
}
export async function crearMeta(d: { nombre: string; emoji: string; objetivo: number; fechaObjetivo?: string | null; personaId?: string | null }) {
  if (!d.nombre.trim()) throw new Error('¿Para qué ahorras? Ponle un nombre.')
  if (!(d.objetivo > 0)) throw new Error('Escribe cuánto quieres juntar.')
  const { db } = await base()
  await db.transaction(async (tx) => {
    const [c] = await tx.insert(cuentas).values({ nombre: `${d.emoji} ${d.nombre.trim()}`, tipo: 'ahorro', personaId: d.personaId ?? null, orden: 50 }).returning({ id: cuentas.id })
    await tx.insert(metas).values({ nombre: d.nombre.trim(), emoji: d.emoji, objetivo: d.objetivo, fechaObjetivo: d.fechaObjetivo || null, cuentaId: c.id })
  })
  avisar()
}
/** Abonar o retirar de una meta = mover plata entre una cuenta y la cuenta de la meta. */
export async function moverMeta(metaId: string, d: { monto: number; cuentaId: string; retirar?: boolean; fecha?: string }) {
  const [m] = await q<{ cuenta_id: string; nombre: string; objetivo: number }>(`SELECT cuenta_id, nombre, objetivo FROM fin.metas WHERE id = $1`, [metaId])
  if (!m) throw new Error('No encontramos esa meta.')
  await guardarMovimiento({ tipo: 'traspaso', monto: d.monto, fecha: d.fecha ?? hoy(), cuentaId: d.retirar ? m.cuenta_id : d.cuentaId, cuentaDestinoId: d.retirar ? d.cuentaId : m.cuenta_id,
    nota: d.retirar ? `Retiro de «${m.nombre}»` : `Ahorro para «${m.nombre}»` })
  const [s] = await q<{ saldo: number }>(`SELECT saldo FROM fin.v_saldos WHERE id = $1`, [m.cuenta_id])
  const { db } = await base()
  await db.update(metas).set({ cumplida: s.saldo >= m.objetivo }).where(eq(metas.id, metaId))
  avisar()
}
export async function borrarMeta(id: string) {
  const [m] = await q<{ cuenta_id: string; saldo: number }>(`SELECT m.cuenta_id, s.saldo FROM fin.metas m JOIN fin.v_saldos s ON s.id = m.cuenta_id WHERE m.id = $1`, [id])
  if (m && m.saldo !== 0) throw new Error('Esta meta todavía tiene plata. Retírala a una cuenta antes de borrarla.')
  const { pg } = await base()
  await pg.query(`UPDATE fin.metas SET borrado_en = now() WHERE id = $1`, [id])
  if (m) await pg.query(`UPDATE fin.cuentas SET archivada = true WHERE id = $1`, [m.cuenta_id])
  avisar()
}

// ══ PRÓXIMOS PAGOS Y AVISOS ═══════════════════════════════════════════════
export type Proximo = { id: string; fecha: string; titulo: string; monto: number; tipo: 'fijo' | 'tarjeta' | 'cuota_debo' | 'cuota_me_deben'; refId: string; entra: boolean }
/** Lo que viene en los próximos días: fijos sin pagar, tarjetas y cuotas de préstamos. */
export async function proximos(dias = 14, fecha = hoy()): Promise<Proximo[]> {
  const lim = sumarDias(fecha, dias)
  const res: Proximo[] = []
  for (const p of [periodoDe(fecha), sumarMeses(periodoDe(fecha), 1)]) {
    for (const f of await estadoFijos(p)) if (!f.pagado && f.vence <= lim && (f.vence >= fecha || p === periodoDe(fecha)))
      res.push({ id: `fijo-${f.id}-${p}`, fecha: f.vence, titulo: f.nombre, monto: f.monto, tipo: 'fijo', refId: f.id, entra: f.tipo === 'ingreso' })
  }
  for (const t of await detalleTarjetas(fecha)) if (t.ciclo && t.deuda > 0 && t.ciclo.pagar <= lim)
    res.push({ id: `tarjeta-${t.id}`, fecha: t.ciclo.pagar, titulo: `Pagar ${t.nombre}`, monto: t.deuda, tipo: 'tarjeta', refId: t.id, entra: false })
  for (const p of await listaPrestamos(fecha)) if (!p.cerrado && p.proxima && p.proxima <= lim)
    res.push({ id: `prest-${p.id}`, fecha: p.proxima, titulo: p.direccion === 'debo' ? `Cuota a ${p.contraparte}` : `${p.contraparte} te paga`, monto: Math.min(p.cuota, p.saldo),
      tipo: p.direccion === 'debo' ? 'cuota_debo' : 'cuota_me_deben', refId: p.id, entra: p.direccion === 'me_deben' })
  return res.sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export type Aviso = { id: string; nivel: 'urgente' | 'atencion' | 'info'; titulo: string; texto: string; ir?: string }
export async function avisos(fecha = hoy()): Promise<Aviso[]> {
  const periodo = periodoDe(fecha)
  const l: Aviso[] = []
  for (const p of await presupuestos(periodo)) {
    const r = p.gastado / p.presupuesto
    if (r >= 1) l.push({ id: `pres-${p.id}`, nivel: 'urgente', ir: 'presupuesto', titulo: `${p.emoji} ${p.nombre}: te pasaste del presupuesto`, texto: `Llevas ${(p.gastado / 100).toFixed(2)} de ${(p.presupuesto / 100).toFixed(2)} soles este mes.` })
    else if (r >= 0.8) l.push({ id: `pres-${p.id}`, nivel: 'atencion', ir: 'presupuesto', titulo: `${p.emoji} ${p.nombre}: llevas el ${Math.round(r * 100)}%`, texto: `Te quedan ${((p.presupuesto - p.gastado) / 100).toFixed(2)} soles para el resto del mes.` })
  }
  for (const t of await detalleTarjetas(fecha)) {
    if (t.ciclo && t.deuda > 0 && t.diasParaPagar != null && t.diasParaPagar <= 5)
      l.push({ id: `tar-${t.id}`, nivel: t.diasParaPagar <= 1 ? 'urgente' : 'atencion', ir: 'cuentas', titulo: `Paga tu ${t.nombre} ${t.diasParaPagar === 0 ? 'hoy' : `en ${t.diasParaPagar} días`}`, texto: `Debes ${(t.deuda / 100).toFixed(2)} soles. Pagar a tiempo evita intereses y mora.` })
    if (t.uso != null && t.uso >= 0.7) l.push({ id: `uso-${t.id}`, nivel: 'atencion', ir: 'cuentas', titulo: `Usas el ${Math.round(t.uso * 100)}% de tu ${t.nombre}`, texto: 'Usar más del 70% de la línea baja tu calificación en el banco.' })
  }
  for (const p of await listaPrestamos(fecha)) if (p.atrasado)
    l.push({ id: `pr-${p.id}`, nivel: p.direccion === 'debo' ? 'urgente' : 'atencion', ir: 'prestamos', titulo: p.direccion === 'debo' ? `Tienes una cuota atrasada con ${p.contraparte}` : `${p.contraparte} se atrasó con su cuota`, texto: `Vencía el ${p.proxima}. Falta ${(p.saldo / 100).toFixed(2)} soles en total.` })
  for (const f of await estadoFijos(periodo)) if (!f.pagado && f.tipo === 'gasto' && f.vence <= fecha)
    l.push({ id: `fijo-${f.id}`, nivel: 'atencion', ir: 'fijos', titulo: `¿Ya pagaste ${f.nombre}?`, texto: `Vencía el día ${f.dia}. Márcalo como pagado para que tu saldo cuadre.` })
  const orden = { urgente: 0, atencion: 1, info: 2 }
  return l.sort((a, b) => orden[a.nivel] - orden[b.nivel])
}

// ══ CONSEJOS (evaluación del mes) ═════════════════════════════════════════
export type Consejo = { id: string; tono: 'bien' | 'ojo' | 'idea'; titulo: string; texto: string }
/** Mira tu mes y te dice, en simple, qué va bien y qué podrías mejorar. */
export async function consejos(periodo: string): Promise<Consejo[]> {
  const c: Consejo[] = []
  const r = await resumenMes(periodo)
  if (r.ingresos > 0) {
    const tasa = (r.ingresos - r.gastos) / r.ingresos
    if (tasa >= 0.2) c.push({ id: 'ahorro', tono: 'bien', titulo: `Guardaste el ${Math.round(tasa * 100)}% de lo que ganaste`, texto: '¡Excelente! Lo recomendado es al menos 10% a 20%. Ponlo en una meta para que no se gaste.' })
    else if (tasa >= 0.1) c.push({ id: 'ahorro', tono: 'bien', titulo: `Guardaste el ${Math.round(tasa * 100)}% de lo que ganaste`, texto: 'Vas bien. Si llegas al 20% tendrás un colchón más rápido.' })
    else if (tasa >= 0) c.push({ id: 'ahorro', tono: 'ojo', titulo: `Solo te quedó el ${Math.round(tasa * 100)}% de lo que ganaste`, texto: 'Intenta separar algo apenas cobras, antes de gastar: así el ahorro no depende de lo que sobre.' })
    else c.push({ id: 'ahorro', tono: 'ojo', titulo: 'Este mes gastaste más de lo que ganaste', texto: `La diferencia es ${((r.gastos - r.ingresos) / 100).toFixed(2)} soles. Revisa abajo en qué subió el gasto.` })
  }
  // Categoría que más subió frente a los 3 meses anteriores.
  const sube = await q<{ nombre: string; emoji: string; ahora: number; antes: number }>(`
    WITH a AS (SELECT categoria_id, sum(monto) AS m FROM fin.movimientos WHERE borrado_en IS NULL AND tipo = 'gasto' AND to_char(fecha, 'YYYY-MM') = $1 GROUP BY categoria_id),
         b AS (SELECT categoria_id, sum(monto) / 3.0 AS m FROM fin.movimientos WHERE borrado_en IS NULL AND tipo = 'gasto'
               AND to_char(fecha, 'YYYY-MM') IN ($2, $3, $4) GROUP BY categoria_id)
    SELECT k.nombre, k.emoji, a.m::int AS ahora, coalesce(b.m, 0)::int AS antes FROM a JOIN fin.categorias k ON k.id = a.categoria_id LEFT JOIN b ON b.categoria_id = a.categoria_id
    WHERE b.m > 0 AND a.m > b.m * 1.25 AND a.m - b.m > 5000 ORDER BY a.m - b.m DESC LIMIT 2`,
  [periodo, sumarMeses(periodo, -1), sumarMeses(periodo, -2), sumarMeses(periodo, -3)])
  for (const s of sube) c.push({ id: `sube-${s.nombre}`, tono: 'ojo', titulo: `${s.emoji} ${s.nombre} subió ${Math.round((s.ahora / s.antes - 1) * 100)}%`, texto: `Gastaste ${(s.ahora / 100).toFixed(2)} soles; tu promedio era ${(s.antes / 100).toFixed(2)}. ¿Fue algo puntual?` })
  // Gastos hormiga.
  const [h] = await q<{ n: number; total: number }>(`SELECT count(*)::int AS n, coalesce(sum(monto), 0)::int AS total FROM fin.movimientos
    WHERE borrado_en IS NULL AND tipo = 'gasto' AND monto <= 1500 AND to_char(fecha, 'YYYY-MM') = $1`, [periodo])
  if (h.n >= 8 && h.total >= 10000) c.push({ id: 'hormiga', tono: 'idea', titulo: `Tus gastos chiquitos suman ${(h.total / 100).toFixed(2)} soles`, texto: `Son ${h.n} gastos de 15 soles o menos (snacks, pasajes, cafés). Juntos pesan: ponles un tope semanal.` })
  // Fijos frente al ingreso.
  const fx = (await estadoFijos(periodo)).filter((f) => f.tipo === 'gasto').reduce((s, f) => s + f.monto, 0)
  if (r.ingresos > 0 && fx / r.ingresos > 0.5) c.push({ id: 'fijos', tono: 'ojo', titulo: `Tus pagos fijos son el ${Math.round((fx / r.ingresos) * 100)}% de tus ingresos`, texto: 'Más del 50% deja poco margen. Revisa planes de celular, cable o suscripciones que ya no uses.' })
  // Sin presupuestos.
  if (!(await presupuestos(periodo)).length && r.gastos > 0) c.push({ id: 'presupuesto', tono: 'idea', titulo: 'Ponle tope a 2 o 3 categorías', texto: 'Con un presupuesto en Comida o Diversión, Orbi te avisa al 80% y te dice cuánto puedes gastar por día.' })
  // Fondo de emergencia.
  const pat = await patrimonio()
  const gastoProm = (await historial(periodo, 3)).reduce((s, x) => s + x.gastos, 0) / 3
  if (gastoProm > 0 && pat.ahorro < gastoProm * 3) c.push({ id: 'emergencia', tono: 'idea', titulo: 'Arma un fondo de emergencia', texto: `Lo ideal son 3 meses de gastos: unos ${(gastoProm * 3 / 100).toFixed(0)} soles. Crea una meta y abónale un poco cada mes.` })
  return c
}

// ══ REPORTE Y CSV ═════════════════════════════════════════════════════════
export async function csvMovimientos(desde: string, hasta: string) {
  const filas = await listaMovimientos({ desde, hasta })
  const T: Record<string, string> = { gasto: 'Gasto', ingreso: 'Ingreso', traspaso: 'Traspaso', presto: 'Presté', cobro_prestamo: 'Me pagaron (préstamo)', recibo_prestamo: 'Me prestaron', pago_prestamo: 'Pagué (préstamo)' }
  const esc = (x: string | number | null) => { const t = String(x ?? ''); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  const lineas = ['Fecha;Tipo;Categoría;Cuenta;Hacia;Persona;Nota;Monto (S/)',
    ...filas.map((m) => [m.fecha, T[m.tipo] ?? m.tipo, m.categoria, m.cuenta, m.destino, m.persona, m.nota ?? m.contraparte,
      ((ENTRAN.includes(m.tipo) ? 1 : m.tipo === 'traspaso' ? 1 : -1) * m.monto / 100).toFixed(2).replace('.', ',')].map(esc).join(';'))]
  return '﻿' + lineas.join('\r\n')
}

// ══ COPIA DE SEGURIDAD ════════════════════════════════════════════════════
const TABLAS = ['perfil', 'ajustes', 'personas', 'cuentas', 'categorias', 'prestamos', 'fijos', 'metas', 'movimientos'] as const
export async function exportarRespaldo() {
  const datos: Record<string, unknown[]> = {}
  for (const t of TABLAS) datos[t] = await q(`SELECT * FROM fin.${t}`)
  return { app: 'orbi-finanzas', version: 1, creado: new Date().toISOString(), datos }
}
export async function importarRespaldo(json: unknown) {
  const r = json as { app?: string; datos?: Record<string, Record<string, unknown>[]> }
  if (r?.app !== 'orbi-finanzas' || !r.datos) throw new Error('Ese archivo no es un respaldo de Orbi Finanzas.')
  const { pg } = await base()
  await pg.transaction(async (tx) => {
    for (const t of [...TABLAS].reverse()) await tx.exec(`DELETE FROM fin.${t}`)
    for (const t of TABLAS) for (const fila of r.datos![t] ?? []) {
      const cols = Object.keys(fila)
      if (!cols.length) continue
      await tx.query(`INSERT INTO fin.${t} (${cols.map((c) => `"${c.replace(/"/g, '')}"`).join(',')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')})`,
        cols.map((c) => (fila[c] !== null && typeof fila[c] === 'object' && !(fila[c] instanceof Date) ? JSON.stringify(fila[c]) : fila[c])))
    }
  })
  avisar()
}
