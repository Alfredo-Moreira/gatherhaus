import { defineConfig } from 'drizzle-kit';

// Runs inside the dev container (make db-generate), where DATABASE_URL points at the db service.
// Only `migrate`/`studio` connect; `generate` reads the schema file alone.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
  verbose: true,
});
