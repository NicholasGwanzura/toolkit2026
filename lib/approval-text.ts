// What approving an application actually does, shown before an administrator confirms it.

export type ApprovalLane = 'students' | 'technicians' | 'professionals' | 'suppliers';

export function approvalConsequence(lane: ApprovalLane, name: string, year = new Date().getFullYear()): string {
  const creates: Record<ApprovalLane, string> = {
    students: 'a student account',
    technicians: `a technician account, a public registry record and an active HEVACRAZ membership (valid through 31 December ${year})`,
    professionals: 'an account with the role they applied for',
    suppliers: 'a supplier account',
  };
  return `This creates ${creates[lane]} for ${name} and emails them that they have been approved. It cannot be undone from this screen.`;
}
