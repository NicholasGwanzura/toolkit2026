import { describe, expect, it } from 'vitest';
import { isProtectedPath, matchesPath, routeRuleFor } from './route-access';

describe('matchesPath', () => {
  it('matches the exact path and its children only', () => {
    expect(matchesPath('/safety', '/safety')).toBe(true);
    expect(matchesPath('/safety/incidents', '/safety')).toBe(true);
    expect(matchesPath('/safety-center', '/safety')).toBe(false);
    expect(matchesPath('/safetyish', '/safety')).toBe(false);
  });
});

describe('isProtectedPath', () => {
  it('protects the safety center and its tabs', () => {
    expect(isProtectedPath('/safety-center')).toBe(true);
    expect(isProtectedPath('/safety-center/incidents')).toBe(true);
  });

  it('protects the existing dashboard and admin routes', () => {
    expect(isProtectedPath('/dashboard')).toBe(true);
    expect(isProtectedPath('/admin/users')).toBe(true);
    expect(isProtectedPath('/jobs/request-coc')).toBe(true);
  });

  it('leaves public pages open', () => {
    expect(isProtectedPath('/')).toBe(false);
    expect(isProtectedPath('/login')).toBe(false);
    expect(isProtectedPath('/verify-coc')).toBe(false);
    expect(isProtectedPath('/verify-technician')).toBe(false);
    expect(isProtectedPath('/training')).toBe(false);
    expect(isProtectedPath('/privacy')).toBe(false);
  });

  it('protects the in-app events calendar and verification pages', () => {
    expect(isProtectedPath('/events')).toBe(true);
    expect(isProtectedPath('/certificate-verification')).toBe(true);
  });
});

describe('routeRuleFor', () => {
  it('limits supplier compliance review to administrators and the vendor page to vendors', () => {
    expect(routeRuleFor('/admin/supplier-compliance')?.roles).toEqual(['org_admin']);
    expect(routeRuleFor('/supplier-compliance')?.roles).toEqual(['vendor']);
  });

  it('uses the most specific rule regardless of declaration order', () => {
    expect(routeRuleFor('/suppliers/reorder')?.roles).toEqual(['vendor', 'org_admin']);
    expect(routeRuleFor('/suppliers/approvals')?.roles).toEqual(['org_admin', 'nou_officer']);
    expect(routeRuleFor('/learn/manage/123')?.roles).toEqual(['trainer', 'lecturer']);
    expect(routeRuleFor('/jobs/request-coc')?.roles).toEqual(['technician', 'contractor']);
  });

  it('requires an authenticated role for the safety center', () => {
    expect(routeRuleFor('/safety-center')?.prefix).toBe('/safety-center');
    expect(routeRuleFor('/safety-center')?.roles).toContain('technician');
    expect(routeRuleFor('/safety-center')?.roles).toContain('student');
  });

  it('falls back to broader rules', () => {
    expect(routeRuleFor('/admin/users')?.prefix).toBe('/admin');
    expect(routeRuleFor('/suppliers')?.roles).toEqual(['vendor', 'org_admin']);
    expect(routeRuleFor('/learn')?.prefix).toBe('/learn');
  });

  it('scopes the in-app events calendar and certificate verification', () => {
    expect(routeRuleFor('/events')?.roles).toContain('student');
    expect(routeRuleFor('/events')?.roles).toContain('vendor');
    expect(routeRuleFor('/certificate-verification')?.roles).toContain('contractor');
    expect(routeRuleFor('/certificate-verification')?.roles).toContain('org_admin');
  });

  it('keeps the job planner redirect in step with field operations', () => {
    expect(routeRuleFor('/job-planner')?.roles).toEqual(routeRuleFor('/field-operations')?.roles);
  });

  it('gives NOU officers the NOU pages and nothing administrative', () => {
    expect(routeRuleFor('/nou-dashboard')?.roles).toContain('nou_officer');
    expect(routeRuleFor('/suppliers/approvals')?.roles).toContain('nou_officer');
    expect(routeRuleFor('/nou/applications')?.roles).toEqual(['org_admin', 'nou_officer']);
    expect(routeRuleFor('/dashboard')?.roles).toContain('nou_officer');
    expect(routeRuleFor('/refrigerants')?.roles).toContain('nou_officer');
    expect(routeRuleFor('/admin/users')?.roles).not.toContain('nou_officer');
    expect(routeRuleFor('/suppliers')?.roles).not.toContain('nou_officer');
    expect(routeRuleFor('/suppliers/reorder')?.roles).not.toContain('nou_officer');
  });

  it('returns nothing for unregistered paths', () => {
    expect(routeRuleFor('/')).toBeUndefined();
    expect(routeRuleFor('/verify-coc')).toBeUndefined();
  });
});
