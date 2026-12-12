'use client';

import { EmergencyModePanel } from '@/components/EmergencyModePanel';

export default function EmergencyModePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Emergency Mode</h1>
        <p className="text-gray-600 mt-1">First aid and leak response steps, available without signal.</p>
      </div>
      <EmergencyModePanel />
    </div>
  );
}
