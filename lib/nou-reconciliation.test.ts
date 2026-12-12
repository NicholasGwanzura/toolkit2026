import { describe, expect, it } from 'vitest';
import { matchUsersToRegistry, reconcileTechnicians } from '@/lib/nou-reconciliation';
import type { RefrigerantLog, SupplierLedgerEntry } from '@/types/index';

const registry = [{ id: 'reg-1', name: 'Tech One', province: 'Harare', registrationNumber: 'ZIM/TECH/2026/001' }];
const sale = (over: Partial<SupplierLedgerEntry> = {}) =>
  ({ direction: 'sale', technicianId: 'reg-1', counterpartyName: 'Tech One', province: 'Harare', quantityKg: 30, ...over }) as SupplierLedgerEntry;
const charge = (over: Partial<RefrigerantLog> = {}) =>
  ({ technicianId: 'user-1', registryTechnicianId: 'reg-1', technicianName: 'Tech One', actionType: 'Charge', amount: 28, ...over }) as RefrigerantLog;

describe('matchUsersToRegistry', () => {
  const records = [{ id: 'reg-1', email: 'One@Example.test', registrationNumber: 'ZIM/TECH/2026/001' }];
  it('matches by email regardless of case', () => {
    expect(matchUsersToRegistry([{ id: 'user-1', email: 'one@example.test', registrationNo: null }], records).get('user-1')).toBe('reg-1');
  });
  it('falls back to the registration number', () => {
    expect(matchUsersToRegistry([{ id: 'user-1', email: 'other@example.test', registrationNo: 'zim/tech/2026/001' }], records).get('user-1')).toBe('reg-1');
  });
  it('does not guess', () => {
    expect(matchUsersToRegistry([{ id: 'user-2', email: 'nobody@example.test', registrationNo: null }], records).size).toBe(0);
  });
});

describe('reconcileTechnicians', () => {
  it('puts a sale and a charge by the same person on one row', () => {
    const { rows, unlinked } = reconcileTechnicians([sale()], [charge()], registry);
    expect(rows).toEqual([{ technicianId: 'reg-1', technicianName: 'Tech One', province: 'Harare', purchasedKg: 30, loggedUsageKg: 28 }]);
    expect(unlinked).toEqual({ accounts: 0, kg: 0 });
  });
  it('matches a sale by registration number when it has no technician id', () => {
    const { rows } = reconcileTechnicians([sale({ technicianId: undefined, technicianRegistrationNumber: 'zim/tech/2026/001' })], [charge()], registry);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ purchasedKg: 30, loggedUsageKg: 28 });
  });
  it('does not accuse an account that has no registry record', () => {
    const { rows, unlinked } = reconcileTechnicians([], [charge({ technicianId: 'user-9', registryTechnicianId: undefined, amount: 5 })], registry);
    expect(rows).toEqual([]);
    expect(unlinked).toEqual({ accounts: 1, kg: 5 });
  });
});
