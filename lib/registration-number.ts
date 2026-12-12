// One way to tidy a registration (or certificate) number before comparing it. Used by the public
// lookup API and by the browser, so both sides always agree.

const DASHES = /[‐‑‒–—―−﹘﹣－]/g;
const SLASHES = /[⁄∕⧸／]/g;

/** Trim, collapse spaces, unify unicode dashes and slashes (and the spacing around them), upper-case. */
export function normaliseRegistrationNumber(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFKC')
    .replace(DASHES, '-')
    .replace(SLASHES, '/')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ ?([/-]) ?/g, '$1')
    .toUpperCase();
}

/** A name search tidied for matching: collapsed spaces, lower-case. */
export function normaliseName(value: string | null | undefined): string {
  return (value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** True when the query matches the start of the name or the start of any word in it ("Smith" finds "John Smith"). */
export function nameMatchesQuery(name: string, query: string): boolean {
  const wanted = normaliseName(query);
  if (!wanted) return false;
  return ` ${normaliseName(name)}`.includes(` ${wanted}`);
}
