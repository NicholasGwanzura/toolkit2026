import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROLE_LABELS, VALID_ROLES } from './roles';
import { sectionsForRole } from '@/components/layout/sidebar-nav';

const route = (name: string) =>
  readFileSync(join(process.cwd(), 'app', 'api', 'supplier-reorders', '[id]', name, 'route.ts'), 'utf8');

describe('NOU officer role', () => {
  it('is a valid, labelled role', () => {
    expect(VALID_ROLES).toContain('nou_officer');
    expect(ROLE_LABELS.nou_officer).toBe('NOU Officer');
  });

  it('is the only role that may give or refuse the NOU sign-off', () => {
    for (const name of ['nou-approve', 'nou-reject']) {
      expect(route(name)).toContain("requireRole(req, ['nou_officer'])");
    }
  });

  it('leaves the HEVACRAZ stage with org_admin', () => {
    for (const name of ['hevacraz-approve', 'hevacraz-reject']) {
      expect(route(name)).toContain("requireRole(req, ['org_admin'])");
    }
  });

  it('keeps the different-reviewer check on the NOU approval', () => {
    expect(route('nou-approve')).toContain('ne(supplierReorders.hevacrazReviewerId, session.id)');
  });

  it('has a sidebar with the NOU dashboard and approvals', () => {
    const hrefs = sectionsForRole('nou_officer').flatMap((s) => s.items.map((i) => i.href));
    expect(hrefs).toContain('/nou-dashboard');
    expect(hrefs).toContain('/suppliers/approvals');
    expect(hrefs).toContain('/nou/applications');
    expect(hrefs).not.toContain('/admin');
  });
});

describe('two-step registration approval routes', () => {
  const appRoute = (dir: string, name: string) =>
    readFileSync(join(process.cwd(), 'app', 'api', dir, '[id]', name, 'route.ts'), 'utf8');

  it.each(['technician-applications', 'supplier-applications'])('%s: HEVACRAZ recommends, only the NOU approves and returns', (dir) => {
    expect(appRoute(dir, 'recommend')).toContain("requireRole(req, ['org_admin'])");
    expect(appRoute(dir, 'approve')).toContain("requireRole(req, ['nou_officer'])");
    expect(appRoute(dir, 'return')).toContain("requireRole(req, ['nou_officer'])");
    expect(appRoute(dir, 'approve')).toContain("checkTwoStepAction('nouApprove'");
  });

  it('registration approval keeps trainers and lecturers with HEVACRAZ', () => {
    const approve = appRoute('registration-applications', 'approve');
    expect(approve).toContain('isTwoStepKind');
    expect(appRoute('registration-applications', 'recommend')).toContain("requireRole(req, ['org_admin'])");
    expect(appRoute('registration-applications', 'return')).toContain("requireRole(req, ['nou_officer'])");
  });
});
