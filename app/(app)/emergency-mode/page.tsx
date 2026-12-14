'use client';

import { EmergencyModePanel } from '@/components/EmergencyModePanel';

export default function EmergencyModePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Emergency Mode</h1>
        <p className="text-[#57534E] mt-1">First aid and leak response steps, available without signal.</p>
      </div>
      <EmergencyModePanel />
    </div>
  );
}
