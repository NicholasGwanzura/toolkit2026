'use client';

import SizingTool from '@/components/SizingTool';

export default function SizingToolPage() {
    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#1C1917]">Commercial Refrigeration Sizing Tool</h1>
                    <p className="text-[#78716C] mt-1">Build a transparent preliminary load estimate from site and product data</p>
                </div>
            </div>
            <SizingTool />
        </div>
    );
}
