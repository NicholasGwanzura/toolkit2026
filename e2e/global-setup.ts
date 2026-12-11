import { execFileSync } from 'node:child_process';

// Brings the database to the current schema and loads the deterministic dataset the specs rely on.
export default async function globalSetup() {
  const env = {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5544/coolpro_e2e',
  };
  execFileSync('node', ['scripts/migrate.mjs'], { env, stdio: 'inherit' });
  execFileSync('npx', ['tsx', 'e2e/seed.ts'], { env, stdio: 'inherit' });
}
