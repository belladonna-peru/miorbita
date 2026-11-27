import { pgSchema, uuid, text, timestamp, integer, primaryKey, index, uniqueIndex } from 'drizzle-orm/pg-core'

/**
 * Esquema "core": cuentas, sesiones y qué apps tiene activas cada persona.
 * Cada app tendrá su propio esquema (fin, ren, com, fam) para que sus datos no se mezclen.
 */
export const core = pgSchema('core')

export const users = core.table('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  name: text('name'),
  phone: text('phone'),
  onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('users_email_uq').on(t.email)])

/** Códigos de acceso de un solo uso (se guarda solo el hash). */
export const loginCodes = core.table('login_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('login_codes_email_idx').on(t.email, t.createdAt)])

/** Sesiones: el navegador guarda un token aleatorio; aquí solo su hash, para poder cerrarlas. */
export const sessions = core.table('sessions', {
  id: text('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  userAgent: text('user_agent'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('sessions_user_idx').on(t.userId)])

/** Apps activadas por cada persona y con qué plan. */
export const appActivations = core.table('app_activations', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  appId: text('app_id').notNull(),
  plan: text('plan').notNull().default('free'),
  trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.appId] })])

/** Votos por las apps que vienen. */
export const appVotes = core.table('app_votes', {
  appId: text('app_id').notNull(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.appId, t.userId] })])
