'use client';

import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { Download, Loader2 } from 'lucide-react';
import { COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { loadPdfFont } from '@/lib/pdf-font';
import { formatLongDate } from '@/lib/national-certificate';
import { sectorLabel } from '@/lib/coc-eligibility';
import type { CocRequest } from '@/types/index';

function formatDate(value?: string) {
  return value ? formatLongDate(value) : 'N/A';
}

export function CocPdfButton({ request }: { request: CocRequest }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [generating, setGenerating] = useState(false);

  const verificationUrl =
    typeof window !== 'undefined' && request.verificationUrl
      ? `${window.location.origin}${request.verificationUrl}`
      : request.verificationUrl ?? '';

  const handleDownload = async () => {
    setGenerating(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const FONT = await loadPdfFont(doc);
      const INK: [number, number, number] = [28, 25, 23];
      const MUTED: [number, number, number] = [87, 83, 78];
      const AMBER: [number, number, number] = [180, 83, 9];
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      doc.setProperties({ title: `Certificate of Conformity ${request.certificateNumber}`, author: 'HEVACRAZ' });

      doc.setFillColor(...INK);
      doc.rect(0, 0, 210, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont(FONT, 'bold');
      doc.setFontSize(16);
      doc.text('HEVACRAZ and National Ozone Unit Zimbabwe', 14, 14);
      doc.setFont(FONT, 'normal');
      doc.setFontSize(10);
      doc.text('Certificate of Conformity', 14, 22);

      doc.setTextColor(...INK);
      doc.setFont(FONT, 'bold');
      doc.setFontSize(20);
      doc.text('Certificate of Conformity', 14, 45);
      doc.setDrawColor(...AMBER);
      doc.setLineWidth(0.5);
      doc.line(14, 50, 196, 50);

      const rows: [string, string][] = [
        ['Certificate Number', request.certificateNumber],
        ['Client / Project', request.clientName],
        ['Location', request.location],
        ['Technician', request.technicianName],
        ['Equipment Type', request.equipmentType],
        ['Sector', sectorLabel(request.sector)],
        ['Refrigerant', request.refrigerantCode || 'Not recorded'],
        ['Charge (kg)', request.chargeKg != null ? request.chargeKg.toLocaleString('en-GB') : 'Not recorded'],
        // Left out when empty rather than printing a placeholder.
        ...(request.serialNumber?.trim() ? [['Serial Number', request.serialNumber.trim()] as [string, string]] : []),
        ['Installation Date', formatDate(request.installationDate)],
        ['Issued Date', formatDate(request.issuedDate)],
      ];

      let y = 62;
      for (const [label, value] of rows) {
        doc.setFont(FONT, 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(label.toUpperCase(), 14, y);
        doc.setFont(FONT, 'bold');
        doc.setFontSize(11);
        doc.setTextColor(...INK);
        doc.text(String(value), 14, y + 5.5, { maxWidth: 110 });
        y += 14;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        doc.addImage(canvas.toDataURL('image/png'), 'PNG', 140, 62, 45, 45);
        doc.setFont(FONT, 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text('Scan to verify', 140, 113);
        doc.setFont(FONT, 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(request.certificateNumber, 140, 118, { maxWidth: 56 });
      }

      // Review line and signatory block
      doc.setDrawColor(229, 224, 219);
      doc.line(14, y + 2, 196, y + 2);
      const signY = y + 24;
      doc.setDrawColor(...INK);
      doc.setLineWidth(0.3);
      doc.line(14, signY, 84, signY);
      doc.setFont(FONT, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...INK);
      doc.text(request.reviewedBy || 'Reviewer, HEVACRAZ', 14, signY + 5);
      doc.setFont(FONT, 'normal');
      doc.setTextColor(...MUTED);
      doc.text(`Reviewed for HEVACRAZ${request.reviewedAt ? ` on ${formatLongDate(request.reviewedAt)}` : ''}`, 14, signY + 9.5);

      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text(
        'This certificate confirms the installation described above met compliance requirements at the time of review. It does not guarantee the condition of the installation since then.',
        14,
        signY + 20,
        { maxWidth: 182 },
      );
      doc.setFont(FONT, 'bold');
      doc.text(`Verify at ${origin.replace(/^https?:\/\//, '')}/verify-coc`, 14, signY + 30);

      doc.save(`${request.certificateNumber}.pdf`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="inline-flex items-center">
      <div className="absolute -left-[9999px]" aria-hidden>
        {verificationUrl && <QRCodeCanvas ref={canvasRef} value={verificationUrl} size={256} level="M" />}
      </div>
      <button
        onClick={() => void handleDownload()}
        disabled={generating || !verificationUrl}
        title={verificationUrl ? 'Download certificate PDF' : 'Certificate not yet approved'}
        className={COMPACT_BUTTON}
      >
        {generating ? <Loader2 className={`${COMPACT_ICON} animate-spin`} /> : <Download className={COMPACT_ICON} />}
        PDF
      </button>
    </div>
  );
}
