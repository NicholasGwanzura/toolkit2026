'use client';

import { QRCodeSVG } from 'qrcode.react';

export function CertificateQRCode({
    value,
    title,
}: {
    value: string;
    title?: string;
}) {
    return (
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-4 shadow-sm">
            {title && <p className="text-sm font-semibold text-[#44403C]">{title}</p>}
            <div className="mt-3 flex justify-center">
                <QRCodeSVG value={value} size={132} level="M" includeMargin />
            </div>
            <p className="mt-3 break-all text-center text-xs text-[#78716C]">{value}</p>
        </div>
    );
}
