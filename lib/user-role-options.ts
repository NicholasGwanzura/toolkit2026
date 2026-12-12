// The role dropdown on System Users. Pure, so it can be tested.
import type { UserRole } from '@/types/index';

export const USER_ROLE_NAMES: Record<UserRole, string> = {
  technician: 'Technician',
  trainer: 'Trainer',
  lecturer: 'Lecturer',
  vendor: 'Vendor / Supplier',
  student: 'Student',
  contractor: 'Contractor',
  org_admin: 'Org Admin',
  nou_officer: 'NOU Officer',
};

/** Roles the server will not grant from the users screen (see /api/admin/users/[id]). */
export const NOT_ASSIGNABLE_HERE: Partial<Record<UserRole, string>> = {
  technician: 'needs an approved application',
  vendor: 'needs a supplier invite',
  org_admin: 'cannot be granted here',
};

/** Every role, so the dropdown always shows the account's real one. */
export function roleOptions(current: UserRole): Array<{ value: UserRole; label: string; disabled: boolean }> {
  return (Object.keys(USER_ROLE_NAMES) as UserRole[]).map((value) => {
    const reason = value === current ? undefined : NOT_ASSIGNABLE_HERE[value];
    return { value, label: reason ? `${USER_ROLE_NAMES[value]} (${reason})` : USER_ROLE_NAMES[value], disabled: Boolean(reason) };
  });
}

export function roleChangeWarning(name: string, from: UserRole, to: UserRole): string {
  const base = `${name} will change from ${USER_ROLE_NAMES[from]} to ${USER_ROLE_NAMES[to]} and be signed out.`;
  return NOT_ASSIGNABLE_HERE[from]
    ? `${base} You will not be able to switch them back from this screen: ${USER_ROLE_NAMES[from]} ${NOT_ASSIGNABLE_HERE[from]}.`
    : base;
}
