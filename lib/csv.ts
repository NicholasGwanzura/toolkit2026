// CSV building for downloads. Pure, so it can be tested.

/**
 * One CSV cell. Text starting with = + - @ (or a tab or carriage return) is run as a formula by
 * spreadsheets, so it gets a leading apostrophe. Real numbers are left alone.
 */
export function csvCell(value: string | number | null | undefined): string {
  let text = String(value ?? '');
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}

/** Saves the rows as a file in the browser. */
export function downloadCsv(filename: string, rows: Array<Array<string | number | null | undefined>>): void {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
