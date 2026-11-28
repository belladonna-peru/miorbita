import { defineConfig } from 'drizzle-kit'

// Solo genera el SQL de las migraciones (no necesita base de datos): npm run db:generate
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  schemaFilter: ['ren'],
})
