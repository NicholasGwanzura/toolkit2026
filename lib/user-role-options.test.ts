import { describe, expect, it } from 'vitest';
import { userRoleEnum } from '@/db/schema/index';
import { roleChangeWarning, roleOptions, USER_ROLE_NAMES } from './user-role-options';

describe('roleOptions', () => {
  it('offers every role in the database, so no account displays as the wrong one', () => {
    expect(Object.keys(USER_ROLE_NAMES).sort()).toEqual([...userRoleEnum.enumValues].sort());
    for (const role of userRoleEnum.enumValues) {
      expect(roleOptions(role).find((o) => o.value === role)?.disabled, role).toBe(false);
    }
  });
  it('disables roles the server refuses to grant', () => {
    const disabled = roleOptions('student').filter((o) => o.disabled).map((o) => o.value).sort();
    expect(disabled).toEqual(['org_admin', 'technician', 'vendor']);
  });
  it('warns when the change cannot be undone here', () => {
    expect(roleChangeWarning('Sam', 'vendor', 'student')).toContain('not be able to switch them back');
    expect(roleChangeWarning('Sam', 'trainer', 'student')).not.toContain('switch them back');
  });
});
