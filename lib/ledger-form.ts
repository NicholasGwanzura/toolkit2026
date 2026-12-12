// Client-side checks and totals for the supplier ledger. The server validates again on save.

import type { SupplierLedgerEntry } from '@/types/index';

export type LedgerFormErrors = Partial<Record<
  'technicianId' | 'sourceName' | 'refrigerant' | 'quantityKg' | 'unitPriceUsd' | 'transactionDate' | 'invoiceNumber',
  string
>>;

export function ledgerFormErrors(form: {
  direction: 'sale' | 'purchase';
  technicianId: string;
  sourceName: string;
  refrigerant: string;
  quantityKg: string;
  unitPriceUsd: string;
  transactionDate: string;
  invoiceNumber: string;
}): LedgerFormErrors {
  const errors: LedgerFormErrors = {};
  if (form.direction === 'sale' && !form.technicianId) errors.technicianId = 'Select the registered technician who bought it.';
  if (form.direction === 'purchase' && !form.sourceName.trim()) errors.sourceName = 'Enter who you bought it from.';
  if (!form.refrigerant) errors.refrigerant = 'Select the refrigerant.';
  if (!(Number(form.quantityKg) > 0)) errors.quantityKg = 'Enter the quantity in kg, more than zero.';
  if (!(Number(form.unitPriceUsd) > 0)) errors.unitPriceUsd = 'Enter the price per kg, more than zero.';
  if (!form.transactionDate) errors.transactionDate = 'Enter the date.';
  if (!form.invoiceNumber.trim()) errors.invoiceNumber = 'Enter the invoice number.';
  return errors;
}

/** Money in and money out are never added together. */
export function ledgerTotals(entries: SupplierLedgerEntry[]) {
  const sales = entries.filter((e) => e.direction === 'sale');
  const purchases = entries.filter((e) => e.direction === 'purchase');
  const sum = (list: SupplierLedgerEntry[], key: 'quantityKg' | 'totalValueUsd') => list.reduce((total, e) => total + e[key], 0);
  const purchasedKg = sum(purchases, 'quantityKg');
  const soldKg = sum(sales, 'quantityKg');
  return {
    purchasedKg,
    soldKg,
    balanceKg: purchasedKg - soldKg,
    salesValue: sum(sales, 'totalValueUsd'),
    purchaseValue: sum(purchases, 'totalValueUsd'),
    pendingNou: entries.filter((e) => !e.reportedToNou).length,
    pendingClient: entries.filter((e) => !e.clientReported).length,
    activeClients: new Set(sales.map((e) => e.counterpartyName)).size,
  };
}
