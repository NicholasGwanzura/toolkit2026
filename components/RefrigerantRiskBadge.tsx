'use client';

import { AlertTriangle, ShieldCheck } from 'lucide-react';
import type { SafetyAlertColor } from '@/types/index';
import { BADGE_SIZE } from '@/components/ui/compact';

const TONE: Record<SafetyAlertColor, string> = {
    green: 'border-[#5A7D5A]/30 bg-[#EEF3EE] text-[#2F4A2F]',
    orange: 'border-amber-200 bg-amber-50 text-amber-700',
    red: 'border-red-200 bg-red-50 text-red-700',
    blue: 'border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]',
};

export function RefrigerantRiskBadge({
    color,
    label,
}: {
    color: SafetyAlertColor;
    label: string;
}) {
    const Icon = color === 'green' ? ShieldCheck : AlertTriangle;

    return (
        <span className={`${BADGE_SIZE} gap-2 ${TONE[color]}`}>
            <Icon className="h-3.5 w-3.5" />
            {label}
        </span>
    );
}
