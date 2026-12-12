/** Where to go after signing in: a safe same-site `next` path, otherwise the role's home. */
export function loginDestination(next: string | null, role?: string | null): string {
  const fallback = role === 'vendor' ? '/suppliers' : '/dashboard';
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\\\u0000-\u001f]/.test(next)) return fallback;
  return next;
}
