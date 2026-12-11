/** Escapes LIKE/ILIKE wildcards (backslash, %, _) so user input matches literally (Postgres default escape is backslash). */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}
