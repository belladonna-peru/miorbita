import { sql } from 'drizzle-orm'
import { pgSchema, uuid, text, integer, date, timestamp, numeric, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core'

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
  pisos: integer('pisos').notNull().default(1),
})

/** Lo que se alquila: cuarto, departamento, piso o local. */
export const unidades = ren.table('unidades', {
  ...base,
  propiedadId: uuid('propiedad_id').notNull().references(() => propiedades.id),
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull().default('cuarto'), // cuarto | departamento | piso | local | otro
  rentaSugerida: integer('renta_sugerida').notNull().default(0),
  notas: text('notas'),
  caracteristicas: text('caracteristicas'), // "amoblado,bano-propio,cocina" (para el anuncio)
  piso: integer('piso'), // 1 = primer piso; null = sin piso (local, toda la casa)
  bano: text('bano'), // propio | compartido | null
  orden: integer('orden').notNull().default(0),
  libreDesde: date('libre_desde'), // desde cuándo está vacío (para saber cuánto deja de ganar)
}, (t) => [index('unidades_propiedad_idx').on(t.propiedadId)])

export const inquilinos = ren.table('inquilinos', {
  ...base,
  nombre: text('nombre').notNull(),
  tipoDocumento: text('tipo_documento').notNull().default('dni'), // dni | ce | pasaporte | ruc
  documento: text('documento'),
  celular: text('celular'),
  correo: text('correo'),
  notas: text('notas'),
  ocupacion: text('ocupacion'), // a qué se dedica
  trabajo: text('trabajo'), // dónde trabaja o estudia
  ocupantes: integer('ocupantes').notNull().default(1), // cuántas personas vivirán
  mascotas: text('mascotas'),
  procedencia: text('procedencia'), // dónde vivía antes
  referencia: text('referencia'), // quién lo recomendó o dónde vio el anuncio
  emergenciaNombre: text('emergencia_nombre'),
  emergenciaRelacion: text('emergencia_relacion'),
  emergenciaCelular: text('emergencia_celular'),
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
  // Servicios que ya van dentro de la renta ("agua,internet"): no se le cobran aparte.
  incluye: text('incluye'),
  // Mora por pago tardío (solo si se acordó en el contrato).
  moraTipo: text('mora_tipo').notNull().default('ninguna'), // ninguna | fija | diaria | porcentaje
  moraValor: integer('mora_valor').notNull().default(0), // céntimos (fija, diaria) o centésimas de % (porcentaje: 500 = 5%)
  diasGracia: integer('dias_gracia').notNull().default(0),
  // Devolución de la garantía al terminar.
  garantiaDevuelta: integer('garantia_devuelta'),
  garantiaDescuento: integer('garantia_descuento'),
  garantiaNota: text('garantia_nota'),
  garantiaDevueltaEn: date('garantia_devuelta_en'),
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
  origenId: uuid('origen_id'), // la mora apunta a la renta que la originó
}, (t) => [
  index('cargos_contrato_idx').on(t.contratoId),
  index('cargos_periodo_idx').on(t.periodo),
  // Una sola renta por contrato y mes (la app las crea sola cada mes).
  uniqueIndex('cargos_renta_unica').on(t.contratoId, t.periodo).where(sql`concepto = 'renta' and borrado_en is null`),
  index('cargos_origen_idx').on(t.origenId),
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

/** Lecturas de medidores (submedidores de luz o agua de cada espacio). */
export const lecturas = ren.table('lecturas', {
  ...base,
  unidadId: uuid('unidad_id').notNull().references(() => unidades.id),
  servicio: text('servicio').notNull(), // luz | agua
  fecha: date('fecha').notNull(),
  lectura: numeric('lectura', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  consumo: numeric('consumo', { precision: 12, scale: 2, mode: 'number' }),
  tarifa: numeric('tarifa', { precision: 10, scale: 4, mode: 'number' }), // soles por kWh o por m³
  monto: integer('monto'),
  cargoId: uuid('cargo_id').references(() => cargos.id),
}, (t) => [index('lecturas_unidad_idx').on(t.unidadId, t.servicio, t.fecha)])

/** Reparaciones y pedidos de mantenimiento. */
export const incidencias = ren.table('incidencias', {
  ...base,
  propiedadId: uuid('propiedad_id').references(() => propiedades.id),
  unidadId: uuid('unidad_id').references(() => unidades.id),
  titulo: text('titulo').notNull(),
  detalle: text('detalle'),
  prioridad: text('prioridad').notNull().default('normal'), // urgente | normal | baja
  estado: text('estado').notNull().default('pendiente'), // pendiente | en_curso | resuelto
  costo: integer('costo'),
  quienPaga: text('quien_paga').notNull().default('propietario'), // propietario | inquilino
  resueltoEn: date('resuelto_en'),
})

/** Acta de entrega o devolución: cómo estaba el espacio, objeto por objeto. */
export const actas = ren.table('actas', {
  ...base,
  contratoId: uuid('contrato_id').notNull().references(() => contratos.id),
  tipo: text('tipo').notNull(), // entrega | devolucion
  fecha: date('fecha').notNull(),
  items: jsonb('items').$type<{ nombre: string; estado: 'bueno' | 'regular' | 'malo'; nota?: string }[]>().notNull(),
  notas: text('notas'),
})

/** Ajustes sueltos de la app (tarifas de luz y agua, etc.). */
export const ajustes = ren.table('ajustes', {
  clave: text('clave').primaryKey(),
  valor: text('valor').notNull(),
})

export type Propiedad = typeof propiedades.$inferSelect
export type Unidad = typeof unidades.$inferSelect
export type Inquilino = typeof inquilinos.$inferSelect
export type Contrato = typeof contratos.$inferSelect
export type Cargo = typeof cargos.$inferSelect
export type Pago = typeof pagos.$inferSelect
export type Gasto = typeof gastos.$inferSelect
export type Perfil = typeof perfil.$inferSelect
export type Lectura = typeof lecturas.$inferSelect
export type Incidencia = typeof incidencias.$inferSelect
export type Acta = typeof actas.$inferSelect
