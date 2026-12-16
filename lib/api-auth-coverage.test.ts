import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every exported handler (GET/POST/...) must check who is calling, unless that route+method is on this
// reviewed list of public handlers. A key is `path` (every method public) or `METHOD path`.
// Adding an entry is a deliberate decision: say why in the comment beside it.
const PUBLIC_ROUTES: Record<string, string> = {
  'POST exam-submissions': 'retired endpoint, always answers 410',
  'POST registration-applications': 'public self sign-up, rate limited',
  'POST student-applications': 'public self sign-up, rate limited',
  'POST supplier-applications': 'public sign-up (invitation-only flag), rate limited',
  'POST technician-applications': 'public self sign-up, rate limited',
  'GET training-sessions': 'public marketing schedule, trainerEmail only returned to staff',
  'auth/login': 'sign-in',
  'auth/logout': 'clears the cookie',
  'auth/activate-account': 'registry technician asks for an activation link, rate limited, same answer every time',
  'auth/password-reset/request': 'forgotten password, rate limited',
  'auth/password-reset/complete': 'token from the email',
  'contact': 'public contact form, rate limited',
  'invites/[token]': 'token in the link',
  'invites/[token]/accept': 'token in the link',
  'applications/verify-email': 'token in the email link',
  'applications/resend-verification': 'applicant flow, rate limited',
  'applications/documents': 'applicant upload, protected by the application token',
  'applications/documents/list': 'applicant flow, protected by the application token',
  'applications/documents/remove': 'applicant flow, protected by the application token',
  'public/certificates': 'public verification, rate limited',
  'public/coc-requests': 'public verification, rate limited',
  'public/refrigerants': 'public reference data, rate limited',
  'public/refrigerants/common': 'public WhatGas reference data for supplier signup, rate limited',
  'public/technicians': 'public verification, rate limited',
  'public/technicians/areas': 'public district names only, rate limited',
  'health': 'uptime check, reveals nothing',
};

const AUTH_MARKERS = [
  'requireRole', 'readSessionFromRequest', 'requireApprovedSupplier', 'requireSession',
  'authoriseViewer', 'CRON_SECRET', 'verifySvixSignature', 'verifyWebhookSignature', 'RESEND_WEBHOOK_SECRET',
];

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? routeFiles(full) : name === 'route.ts' ? [full] : [];
  });
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Each exported HTTP handler with its source text (from its declaration to the next top-level export). */
function handlers(source: string): Array<{ method: string; body: string }> {
  const decl = /^export\s+(?:async\s+function\s+(\w+)|const\s+(\w+)\s*=)/gm;
  const starts: Array<{ name: string; index: number }> = [];
  for (let m = decl.exec(source); m; m = decl.exec(source)) starts.push({ name: m[1] ?? m[2], index: m.index });
  return starts
    .map((start, i) => ({ method: start.name, body: source.slice(start.index, starts[i + 1]?.index ?? source.length) }))
    .filter((h) => METHODS.includes(h.method));
}

describe('API route authentication', () => {
  const root = join(process.cwd(), 'app', 'api');
  const routes = routeFiles(root).map((file) => {
    const source = readFileSync(file, 'utf8');
    return { path: relative(root, file).split(sep).slice(0, -1).join('/'), source, handlers: handlers(source) };
  });
  const isPublic = (path: string, method: string) => `${method} ${path}` in PUBLIC_ROUTES || path in PUBLIC_ROUTES;

  it('finds the routes', () => {
    expect(routes.length).toBeGreaterThan(100);
    expect(routes.flatMap((r) => r.handlers).length).toBeGreaterThan(100);
  });

  it('checks the caller in every handler that is not on the public list', () => {
    const unguarded = routes.flatMap((r) =>
      r.handlers
        .filter((h) => !isPublic(r.path, h.method))
        .filter((h) => !AUTH_MARKERS.some((marker) => h.body.includes(marker)))
        .map((h) => `${h.method} ${r.path}`),
    );
    expect(unguarded).toEqual([]);
  });

  it('does not keep public-list entries for handlers that no longer exist', () => {
    const existing = new Set(routes.flatMap((r) => [r.path, ...r.handlers.map((h) => `${h.method} ${r.path}`)]));
    expect(Object.keys(PUBLIC_ROUTES).filter((p) => !existing.has(p))).toEqual([]);
  });
});
