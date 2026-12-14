import { BadgeCheck } from 'lucide-react';
import { Panel, PanelEmpty, StatusPill } from '@/components/dashboard/DashboardCard';
import type { ApprovedSupplier } from '@/types/index';

function QuotaCell({ supplier }: { supplier: ApprovedSupplier }) {
  if (supplier.quotaStatus === undefined) return <span className="text-[#78716C]">Not tracked</span>;
  const sold = (supplier.totalSalesKg ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
  if (supplier.importQuotaKg == null) {
    return <span className="text-[#57534E]">No quota set. {sold} kg sold this year.</span>;
  }
  const percent = supplier.usagePercent ?? 0;
  const tone =
    supplier.quotaStatus === 'exceeded' ? { bar: 'bg-red-700', text: 'text-red-800', label: 'Quota Exceeded' }
    : supplier.quotaStatus === 'near-limit' ? { bar: 'bg-[#B45309]', text: 'text-[#B45309]', label: 'Near Limit' }
    : { bar: 'bg-[#5A7D5A]', text: 'text-[#2F4A2F]', label: 'Within Quota' };
  return (
    <div className="min-w-44">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-[#57534E]">{sold} of {supplier.importQuotaKg.toLocaleString()} kg</span>
        <span className={`font-semibold ${tone.text}`}>{percent}%, {tone.label}</span>
      </div>
      <div
        className="mt-1 h-2 w-full rounded-full bg-[#E5E0DB]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-label={`${supplier.name} quota used`}
      >
        <div className={`h-2 rounded-full ${tone.bar}`} style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
    </div>
  );
}

export default function ApprovedSuppliersPanel({ suppliers }: { suppliers: ApprovedSupplier[] }) {
  return (
    <Panel title="Approved Suppliers" subtitle="The approved supplier registry and each supplier's annual import quota">
      {suppliers.length === 0 ? (
        <PanelEmpty icon={BadgeCheck}>No suppliers have been approved yet.</PanelEmpty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
              <tr>
                <th scope="col" className="px-5 py-3">Supplier</th>
                <th scope="col" className="px-3 py-3">Refrigerants</th>
                <th scope="col" className="px-3 py-3">Quota Used</th>
                <th scope="col" className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0DB]">
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="align-top">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-[#1C1917]">{supplier.name}</p>
                    <p className="text-xs text-[#57534E]">{supplier.region}</p>
                  </td>
                  <td className="px-3 py-3 text-[#44403C]">
                    {supplier.refrigerants.length === 0 ? <span className="text-[#78716C]">None listed</span> : supplier.refrigerants.join(', ')}
                  </td>
                  <td className="px-3 py-3"><QuotaCell supplier={supplier} /></td>
                  <td className="px-5 py-3"><StatusPill tone="ok">Approved</StatusPill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
