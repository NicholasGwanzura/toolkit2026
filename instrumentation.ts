// Runs once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { checkStartupEnv } = await import('@/lib/server/env-check');
  checkStartupEnv();

  if (process.env.WHATGAS_AUTO_SYNC === 'off') return;
  if (!process.env.DATABASE_URL) {
    console.warn('[whatgas/auto-sync] DATABASE_URL is not set; auto-sync is disabled.');
    return;
  }
  const { startWhatGasAutoSync } = await import('@/lib/whatgas/auto-sync');
  startWhatGasAutoSync();
}
