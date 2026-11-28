import { sql } from 'drizzle-orm'
import { pgSchema, uuid, text, integer, date, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core'

/**
 * Orbi Rentas guarda todo en el propio equipo (PGlite = PostgreSQL dentro de la app).
 * Esquema "ren", igual que tendrá en el servidor cuando sincronicemos.
 *
 * Reglas para que la sincronización futura sea sencilla:
 *  - Todos los ids son UUID creados en el equipo (no números correlativos).
 *  - Cada fila lleva actualizado_en; borrar = marcar borrado_en (nunca se elimina de verdad).
 *  - El dinero se guarda en CÉNTIMOS (enteros): S/ 450.50 = 45050. Así no hay errores de redondeo.
 */
export const ren = pgSchema('ren')

const base = {
  id: uuid('id').primaryKey().defaultRandom(),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  borradoEn: timestamp('borrado_en', { withTimezone: true }),
}

/** Dueño o administrador que usa la app en este equipo. Una sola fila (id = 'yo'). */
export const perfil = ren.table('perfil', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  firma: text('firma'), // cómo firma los mensajes y recibos (ej. "Miguel – Casas Santa Anita")
  celular: text('celular'),
  pinHash: text('pin_hash'),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
})

/** Casa, edificio o local completo. */
export const propiedades = ren.table('propiedades', {
  ...base,
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull().default('casa'), // casa | edificio | local | otro
  direccion: text('direccion'),
  notas: text('notas'),
})

/** Lo que se alquila: cuarto, departamento, piso o local. */
export const unidades = ren.table('unidades', {
  ...base,
  propiedadId: uuid('propiedad_id').notNull().references(() => propiedades.id),
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull().default('cuarto'), // cuarto | departamento | piso | local | otro
  rentaSugerida: integer('renta_sugerida').notNull().default(0),
  notas: text('notas'),
}, (t) => [index('unidades_propiedad_idx').on(t.propiedadId)])

export const inquilinos = ren.table('inquilinos', {
  ...base,
  nombre: text('nombre').notNull(),
  documento: text('documento'),
  celular: text('celular'),
  correo: text('correo'),
  notas: text('notas'),
})

/** Acuerdo de alquiler: quién vive en qué espacio, cuánto paga y qué día. */
export const contratos = ren.table('contratos', {
  ...base,
  unidadId: uuid('unidad_id').notNull().references(() => unidades.id),
  inquilinoId: uuid('inquilino_id').notNull().references(() => inquilinos.id),
  inicio: date('inicio').notNull(),
  fin: date('fin'),
  renta: integer('renta').notNull(),
  garantia: integer('garantia').notNull().default(0),
  diaPago: integer('dia_pago').notNull().default(1),
  estado: text('estado').notNull().default('activo'), // activo | terminado
  terminadoEn: date('terminado_en'),
  notas: text('notas'),
}, (t) => [index('contratos_unidad_idx').on(t.unidadId), index('contratos_inquilino_idx').on(t.inquilinoId)])

/** Todo lo que el inquilino debe pagar: la renta de cada mes, agua, luz, internet, garantía u otros. */
export const cargos = ren.table('cargos', {
  ...base,
  contratoId: uuid('contrato_id').notNull().references(() => contratos.id),
  periodo: text('periodo').notNull(), // AAAA-MM
  concepto: text('concepto').notNull(), // renta | agua | luz | internet | garantia | otro
  detalle: text('detalle'),
  monto: integer('monto').notNull(),
  vence: date('vence').notNull(),
}, (t) => [
  index('cargos_contrato_idx').on(t.contratoId),
  index('cargos_periodo_idx').on(t.periodo),
  // Una sola renta por contrato y mes (la app las crea sola cada mes).
  uniqueIndex('cargos_renta_unica').on(t.contratoId, t.periodo).where(sql`concepto = 'renta' and borrado_en is null`),
])

/** Cada pago recibido (puede ser parcial). */
export const pagos = ren.table('pagos', {
  ...base,
  cargoId: uuid('cargo_id').notNull().references(() => cargos.id),
  monto: integer('monto').notNull(),
  fecha: date('fecha').notNull(),
  metodo: text('metodo').notNull().default('efectivo'), // efectivo | yape | plin | transferencia | otro
  nota: text('nota'),
}, (t) => [index('pagos_cargo_idx').on(t.cargoId), index('pagos_fecha_idx').on(t.fecha)])

/** Gastos de las propiedades: reparaciones, arbitrios, limpieza… */
export const gastos = ren.table('gastos', {
  ...base,
  propiedadId: uuid('propiedad_id').references(() => propiedades.id),
  fecha: date('fecha').notNull(),
  concepto: text('concepto').notNull(),
  categoria: text('categoria').notNull().default('otro'), // reparacion | impuestos | servicios | limpieza | otro
  monto: integer('monto').notNull(),
}, (t) => [index('gastos_fecha_idx').on(t.fecha)])

export type Propiedad = typeof propiedades.$inferSelect
export type Unidad = typeof unidades.$inferSelect
export type Inquilino = typeof inquilinos.$inferSelect
export type Contrato = typeof contratos.$inferSelect
export type Cargo = typeof cargos.$inferSelect
export type Pago = typeof pagos.$inferSelect
export type Gasto = typeof gastos.$inferSelect
export type Perfil = typeof perfil.$inferSelect
