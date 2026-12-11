/**
 * For fire-and-forget work (audit rows, notification emails) whose failure must not fail the
 * request. Use as `.catch(logAndIgnore('label'))` so a lost row or email leaves a trace in the logs.
 */
export function logAndIgnore(label: string): (error: unknown) => void {
  return (error) => {
    console.error(`[${label}] failed`, error instanceof Error ? error.message : error);
  };
}
