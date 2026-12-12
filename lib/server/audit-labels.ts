import { inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  cocRequests, courses, invites, memberships, registrationApplications, studentApplications,
  supplierApplications, supplierReorders, technicianApplications, technicians, users,
} from '@/db/schema/index';

export interface AuditRecordLabel {
  label: string;
  href: string;
}

const applicationHref = (lane: string, email: string) =>
  `/admin/applications?lane=${lane}&status=all&q=${encodeURIComponent(email)}`;

/**
 * The name and page of each record in a set of audit entries, keyed by record id. Records that
 * have since been deleted, or types with no page of their own, are simply left out.
 */
export async function loadAuditLabels(entries: Array<{ entityType: string; entityId: string }>): Promise<Map<string, AuditRecordLabel>> {
  const ids = (type: string) => [...new Set(entries.filter((e) => e.entityType === type && /^[0-9a-f-]{36}$/i.test(e.entityId)).map((e) => e.entityId))];
  const labels = new Map<string, AuditRecordLabel>();
  const load = async <T>(type: string, query: (list: string[]) => Promise<T[]>, toLabel: (row: T) => [string, AuditRecordLabel]) => {
    const list = ids(type);
    if (list.length === 0) return;
    for (const row of await query(list)) labels.set(...toLabel(row));
  };

  await Promise.all([
    load('technician_application',
      (l) => db.select({ id: technicianApplications.id, name: technicianApplications.name }).from(technicianApplications).where(inArray(technicianApplications.id, l)),
      (r) => [r.id, { label: r.name, href: `/admin/applicants/${r.id}` }]),
    load('student_application',
      (l) => db.select({ id: studentApplications.id, first: studentApplications.firstName, last: studentApplications.lastName, email: studentApplications.email }).from(studentApplications).where(inArray(studentApplications.id, l)),
      (r) => [r.id, { label: `${r.first} ${r.last}`, href: applicationHref('students', r.email) }]),
    load('supplier_application',
      (l) => db.select({ id: supplierApplications.id, name: supplierApplications.companyName, email: supplierApplications.email }).from(supplierApplications).where(inArray(supplierApplications.id, l)),
      (r) => [r.id, { label: r.name, href: applicationHref('suppliers', r.email) }]),
    load('registration_application',
      (l) => db.select({ id: registrationApplications.id, first: registrationApplications.firstName, last: registrationApplications.lastName, email: registrationApplications.email }).from(registrationApplications).where(inArray(registrationApplications.id, l)),
      (r) => [r.id, { label: `${r.first} ${r.last}`, href: applicationHref('professionals', r.email) }]),
    load('membership',
      (l) => db.select({ id: memberships.id, number: memberships.membershipNumber, technicianId: memberships.technicianId }).from(memberships).where(inArray(memberships.id, l)),
      (r) => [r.id, { label: r.number, href: `/technician-registry/${r.technicianId}` }]),
    load('technician',
      (l) => db.select({ id: technicians.id, name: technicians.name }).from(technicians).where(inArray(technicians.id, l)),
      (r) => [r.id, { label: r.name, href: `/technician-registry/${r.id}` }]),
    load('user',
      (l) => db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, l)),
      (r) => [r.id, { label: r.name, href: '/admin/users' }]),
    load('invite',
      (l) => db.select({ id: invites.id, email: invites.email }).from(invites).where(inArray(invites.id, l)),
      (r) => [r.id, { label: r.email, href: '/admin/invites' }]),
    load('course',
      (l) => db.select({ id: courses.id, title: courses.title }).from(courses).where(inArray(courses.id, l)),
      (r) => [r.id, { label: r.title, href: '/learn/approvals' }]),
    load('coc_request',
      (l) => db.select({ id: cocRequests.id, number: cocRequests.certificateNumber, client: cocRequests.clientName }).from(cocRequests).where(inArray(cocRequests.id, l)),
      (r) => [r.id, { label: `${r.client} (${r.number})`, href: '/admin/coc-requests' }]),
    load('supplier_reorder',
      (l) => db.select({ id: supplierReorders.id, vendor: supplierReorders.vendorName, gas: supplierReorders.gasType }).from(supplierReorders).where(inArray(supplierReorders.id, l)),
      (r) => [r.id, { label: `${r.vendor}: ${r.gas}`, href: '/suppliers/approvals' }]),
  ]);
  return labels;
}
