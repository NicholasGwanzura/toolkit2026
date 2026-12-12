// Compares what technicians bought (supplier ledger) with what they logged charging (gas logs).
// Pure, so the matching can be tested: a wrong match accuses a compliant technician.

import type { RefrigerantLog, SupplierLedgerEntry } from '@/types/index';

const norm = (value: string | null | undefined) => value?.trim().toLowerCase() ?? '';

/** user id -> registry record id. Email wins; registration number is the fallback. Ambiguous emails are not guessed. */
export function matchUsersToRegistry(
  accounts: Array<{ id: string; email: string; registrationNo: string | null }>,
  records: Array<{ id: string; email: string | null; registrationNumber: string }>,
): Map<string, string> {
  const matches = new Map<string, string>();
  for (const account of accounts) {
    const byEmail = records.filter((r) => norm(r.email) && norm(r.email) === norm(account.email));
    const byNumber = norm(account.registrationNo)
      ? records.find((r) => norm(r.registrationNumber) === norm(account.registrationNo))
      : undefined;
    const match = byEmail.length === 1 ? byEmail[0] : byNumber;
    if (match) matches.set(account.id, match.id);
  }
  return matches;
}

export interface ReconciliationRow {
  technicianId: string;
  technicianName: string;
  province: string;
  purchasedKg: number;
  loggedUsageKg: number;
}

export function reconcileTechnicians(
  ledger: SupplierLedgerEntry[],
  gasLogs: RefrigerantLog[],
  registry: Array<{ id: string; name: string; province: string; registrationNumber: string }>,
): { rows: ReconciliationRow[]; unlinked: { accounts: number; kg: number } } {
  const byId = new Map(registry.map((t) => [t.id, t]));
  const byNumber = new Map(registry.map((t) => [norm(t.registrationNumber), t]));
  const rows = new Map<string, ReconciliationRow>();
  const rowFor = (id: string, name: string, province: string) => {
    let row = rows.get(id);
    if (!row) {
      const record = byId.get(id);
      row = { technicianId: id, technicianName: record?.name ?? name, province: record?.province || province, purchasedKg: 0, loggedUsageKg: 0 };
      rows.set(id, row);
    }
    return row;
  };

  for (const entry of ledger) {
    if (entry.direction !== 'sale') continue;
    const record = (entry.technicianId ? byId.get(entry.technicianId) : undefined)
      ?? byNumber.get(norm(entry.technicianRegistrationNumber));
    const id = record?.id ?? entry.technicianId;
    if (!id) continue;
    rowFor(id, entry.counterpartyName, entry.province).purchasedKg += entry.quantityKg;
  }

  const unlinkedAccounts = new Set<string>();
  let unlinkedKg = 0;
  for (const log of gasLogs) {
    if (log.actionType !== 'Charge') continue;
    const id = log.registryTechnicianId ?? (byId.has(log.technicianId) ? log.technicianId : undefined);
    if (!id) {
      // No registry record to compare against, so nothing can be concluded about their purchases.
      unlinkedAccounts.add(log.technicianId);
      unlinkedKg += log.amount;
      continue;
    }
    rowFor(id, log.technicianName, 'Unknown').loggedUsageKg += log.amount;
  }

  return { rows: [...rows.values()], unlinked: { accounts: unlinkedAccounts.size, kg: unlinkedKg } };
}
