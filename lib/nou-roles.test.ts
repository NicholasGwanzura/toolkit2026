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
    expect(hrefs).not.toContain('/admin');
  });
});
