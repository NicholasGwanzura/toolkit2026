import { describe, expect, it } from 'vitest';
import { ledgerFormErrors, ledgerTotals } from '@/lib/ledger-form';
import type { SupplierLedgerEntry } from '@/types/index';

const form = {
  direction: 'sale' as const, technicianId: 't1', sourceName: '', refrigerant: 'R-290',
  quantityKg: '5', unitPriceUsd: '10', transactionDate: '2026-01-01', invoiceNumber: 'INV-1',
};

describe('ledgerFormErrors', () => {
  it('accepts a complete sale', () => expect(ledgerFormErrors(form)).toEqual({}));
  it('refuses empty quantity and price', () => {
    expect(Object.keys(ledgerFormErrors({ ...form, quantityKg: '', unitPriceUsd: '' }))).toEqual(['quantityKg', 'unitPriceUsd']);
  });
  it('asks a purchase for its source, not a technician', () => {
    expect(Object.keys(ledgerFormErrors({ ...form, direction: 'purchase', technicianId: '' }))).toEqual(['sourceName']);
  });
});

describe('ledgerTotals', () => {
  it('keeps sales and purchase value apart', () => {
    const totals = ledgerTotals([
      { direction: 'purchase', quantityKg: 40, totalValueUsd: 1200, counterpartyName: 'A', reportedToNou: true, clientReported: true },
      { direction: 'sale', quantityKg: 10, totalValueUsd: 360, counterpartyName: 'B', reportedToNou: false, clientReported: true },
    ] as SupplierLedgerEntry[]);
    expect(totals).toMatchObject({ salesValue: 360, purchaseValue: 1200, balanceKg: 30, pendingNou: 1, activeClients: 1 });
  });
});
