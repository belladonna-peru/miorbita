import { pgSchema, uuid, text, integer, date, timestamp, boolean, index } from 'drizzle-orm/pg-core'

/**
 * Orbi Finanzas guarda todo en el propio equipo (PGlite = PostgreSQL dentro de la app).
 * Esquema "fin", igual que tendrá en el servidor cuando sincronicemos.
 *  - Ids UUID creados en el equipo; borrar = marcar borrado_en.
 *  - Dinero en CÉNTIMOS (enteros): S/ 48.50 = 4850.
 */
export const fin = pgSchema('fin')

const base = {
  id: uuid('id').primaryKey().defaultRandom(),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp('actualizado_en', { withTimezone: true }).notNull().defaultNow(),
  borradoEn: timestamp('borrado_en', { withTimezone: true }),
}

export const perfil = fin.table('perfil', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  pinHash: text('pin_hash'),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
})

/** Personas del hogar (tú y, si quieres, tu pareja o tus hijos). */
export const personas = fin.table('personas', {
  ...base,
  nombre: text('nombre').notNull(),
  color: text('color').notNull().default('#10b981'),
  esYo: boolean('es_yo').notNull().default(false),
})

/**
 * Dónde está la plata: efectivo, billetera (Yape/Plin), banco, ahorro o tarjeta de crédito.
 * El saldo se calcula: saldo inicial + lo que entra − lo que sale.
 * En una tarjeta el saldo es negativo: es lo que debes.
 */
export const cuentas = fin.table('cuentas', {
  ...base,
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull(), // efectivo | billetera | banco | ahorro | tarjeta
  personaId: uuid('persona_id').references(() => personas.id),
  saldoInicial: integer('saldo_inicial').notNull().default(0),
  color: text('color'),
  linea: integer('linea'), // tarjeta: línea de crédito
  diaCorte: integer('dia_corte'),
  diaPago: integer('dia_pago'),
  archivada: boolean('archivada').notNull().default(false),
  orden: integer('orden').notNull().default(0),
})

export const categorias = fin.table('categorias', {
  ...base,
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull(), // gasto | ingreso
  emoji: text('emoji').notNull().default('•'),
  presupuesto: integer('presupuesto'), // tope mensual (solo gastos)
  palabras: text('palabras'), // para reconocer frases: "menu,almuerzo,cena"
  orden: integer('orden').notNull().default(0),
})

/**
 * Cada movimiento de plata.
 *  gasto / ingreso · traspaso (de una cuenta a otra, también pagar la tarjeta o ahorrar)
 *  presto / cobro_prestamo (plata que prestas y te devuelven)
 *  recibo_prestamo / pago_prestamo (plata que te prestan y devuelves)
 */
export const movimientos = fin.table('movimientos', {
  ...base,
  tipo: text('tipo').notNull(),
  monto: integer('monto').notNull(),
  fecha: date('fecha').notNull(),
  cuentaId: uuid('cuenta_id').references(() => cuentas.id),
  cuentaDestinoId: uuid('cuenta_destino_id').references(() => cuentas.id),
  categoriaId: uuid('categoria_id').references(() => categorias.id),
  personaId: uuid('persona_id').references(() => personas.id),
  nota: text('nota'),
  fijoId: uuid('fijo_id'),
  prestamoId: uuid('prestamo_id'),
}, (t) => [index('movimientos_fecha_idx').on(t.fecha), index('movimientos_cuenta_idx').on(t.cuentaId), index('movimientos_prestamo_idx').on(t.prestamoId)])

/** Pagos o cobros que se repiten cada mes (alquiler, luz, internet, sueldo…). */
export const fijos = fin.table('fijos', {
  ...base,
  nombre: text('nombre').notNull(),
  tipo: text('tipo').notNull().default('gasto'), // gasto | ingreso
  monto: integer('monto').notNull(),
  dia: integer('dia').notNull().default(1),
  categoriaId: uuid('categoria_id').references(() => categorias.id),
  cuentaId: uuid('cuenta_id').references(() => cuentas.id),
  personaId: uuid('persona_id').references(() => personas.id),
  activo: boolean('activo').notNull().default(true),
})

/** Préstamos: lo que te deben y lo que debes (a una persona o a un banco). */
export const prestamos = fin.table('prestamos', {
  ...base,
  direccion: text('direccion').notNull(), // me_deben | debo
  contraparte: text('contraparte').notNull(),
  celular: text('celular'),
  tipo: text('tipo').notNull().default('persona'), // persona | banco
  monto: integer('monto').notNull(), // lo que se prestó
  total: integer('total').notNull(), // lo que se debe devolver (con interés, si hay)
  fecha: date('fecha').notNull(),
  cuotas: integer('cuotas').notNull().default(1),
  diaPago: integer('dia_pago'),
  nota: text('nota'),
  cerrado: boolean('cerrado').notNull().default(false),
})

/** Metas de ahorro. Cada meta tiene su propia cuenta de ahorro: abonar = mover plata a esa cuenta. */
export const metas = fin.table('metas', {
  ...base,
  nombre: text('nombre').notNull(),
  emoji: text('emoji').notNull().default('🎯'),
  objetivo: integer('objetivo').notNull(),
  fechaObjetivo: date('fecha_objetivo'),
  cuentaId: uuid('cuenta_id').notNull().references(() => cuentas.id),
  cumplida: boolean('cumplida').notNull().default(false),
})

export const ajustes = fin.table('ajustes', {
  clave: text('clave').primaryKey(),
  valor: text('valor').notNull(),
})

export type Persona = typeof personas.$inferSelect
export type Cuenta = typeof cuentas.$inferSelect
export type Categoria = typeof categorias.$inferSelect
export type Movimiento = typeof movimientos.$inferSelect
export type Fijo = typeof fijos.$inferSelect
export type Prestamo = typeof prestamos.$inferSelect
export type Meta = typeof metas.$inferSelect
