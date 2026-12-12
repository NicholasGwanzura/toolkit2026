// Builds and downloads the sizing report PDF: result first, then inputs, assumptions, breakdown and references.
import type { SizingInputs } from '@/types/index';
import type { CoolingLoadResults } from '@/lib/sizing-calculations';
import type { EquipmentSelection, EquipmentSettings } from '@/lib/equipment-selection';
import { defaultEvaporatorTd } from '@/lib/equipment-selection';
import { loadBreakdown } from '@/lib/sizing-results';
import { kwToBtuh, kwToTr } from '@/lib/unit-conversion';
import { reportAssumptions, reportInputGroups } from '@/lib/sizing-report-rows';
import { loadPdfFont } from '@/lib/pdf-font';

type Rgb = [number, number, number];
const INK: Rgb = [28, 25, 23];
const OLIVE: Rgb = [90, 125, 90];
const AMBER: Rgb = [180, 83, 9];
const BORDER: Rgb = [229, 224, 219];
const OFFWHITE: Rgb = [250, 250, 249];
const MUTED: Rgb = [87, 83, 78];

const LOGO_PATH = '/logos/hevacraz-logo.jpeg';

async function loadImageAsDataUrl(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface SizingReportData {
  technicianName: string;
  inputs: SizingInputs;
  roomTempC: number;
  results: CoolingLoadResults;
  warnings: string[];
  siteText: string;
  equipment: EquipmentSelection | null;
  equipmentSettings: EquipmentSettings;
  aiAdvice: string;
  sources: Array<{ name: string; description: string }>;
  referenceNote: string;
  jobLabel: string;
}

export async function downloadSizingReport(data: SizingReportData): Promise<void> {
  const { inputs, results, equipment, equipmentSettings: eq } = data;
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadImageAsDataUrl(LOGO_PATH),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const FONT = await loadPdfFont(doc);
  const W = doc.internal.pageSize.getWidth();
  const M = 16;
  const CONTENT = W - 2 * M;
  const BOTTOM = 280;
  let y = 0;

  const text = (value: string | string[], x: number, yy: number, size: number, color: Rgb, style: 'normal' | 'bold' = 'normal') => {
    doc.setFont(FONT, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(value, x, yy);
  };
  const ensure = (needed: number) => {
    if (y + needed > BOTTOM) { doc.addPage(); y = 18; }
  };
  const heading = (title: string) => {
    ensure(16);
    y += 4;
    text(title, M, y, 13, INK, 'bold');
    doc.setDrawColor(...OLIVE);
    doc.setLineWidth(0.6);
    doc.line(M, y + 2, M + 12, y + 2);
    y += 8;
  };
  const paragraph = (value: string, size = 10, color: Rgb = INK, indent = 0) => {
    const lines: string[] = doc.splitTextToSize(value, CONTENT - indent);
    lines.forEach((part) => {
      ensure(size * 0.5 + 1);
      text(part, M + indent, y, size, color);
      y += size * 0.45 + 1.4;
    });
  };
  const afterTable = () => { y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6; };
  const tableBase = {
    theme: 'plain' as const,
    margin: { left: M, right: M },
    styles: { font: FONT, fontSize: 9.5, textColor: INK, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 }, lineColor: BORDER, lineWidth: { bottom: 0.2 } },
  };

  // Header band
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 30, 'F');
  let titleX = M;
  if (logo) {
    try { doc.addImage(logo, 'JPEG', M, 5, 20, 20); titleX = M + 26; } catch { /* the logo is optional */ }
  }
  text('HEVACRAZ Sizing Report', titleX, 14, 17, [255, 255, 255], 'bold');
  text(`Preliminary cooling load  ·  ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, titleX, 21, 9.5, [214, 211, 209]);
  y = 38;

  text(`Prepared by ${data.technicianName}`, M, y, 10, MUTED);
  text(`${data.jobLabel}  ·  Outdoor conditions: ${data.siteText}`, M, y + 5.5, 10, MUTED);
  y += 10;

  // Result card
  doc.setFillColor(...OFFWHITE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(M, y, CONTENT, 38, 2, 2, 'FD');
  text('TOTAL DESIGN LOAD', M + 6, y + 8, 8.5, MUTED, 'bold');
  text(`${results.totalKw.toFixed(2)} kW`, M + 6, y + 21, 28, INK, 'bold');
  const col = M + 78;
  text('In BTU/h', col, y + 10, 8.5, MUTED);
  text(Math.round(kwToBtuh(results.totalKw)).toLocaleString('en-US'), col, y + 16, 12, INK, 'bold');
  text('In TR', col + 38, y + 10, 8.5, MUTED);
  text(kwToTr(results.totalKw).toFixed(2), col + 38, y + 16, 12, INK, 'bold');
  text('Suggested equipment capacity', col, y + 25, 8.5, MUTED);
  text(
    equipment ? `${equipment.designCapacityKw.toFixed(1)} kW (${kwToTr(equipment.designCapacityKw).toFixed(2)} TR) at ${eq.runtimeHoursPerDay} h/day running` : 'Not selected',
    col, y + 31, 10, AMBER, 'bold',
  );
  y += 44;

  // Load breakdown
  heading('Load Breakdown');
  const rows = loadBreakdown(results);
  const maxKw = Math.max(...rows.map((row) => row.kw), 0.0001);
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [['Load', 'kW', 'Share', '']],
    body: rows.map((row) => [row.label, row.kw.toFixed(2), `${row.sharePct.toFixed(0)}%`, '']),
    foot: [['Total Design Load', results.totalKw.toFixed(2), '100%', '']],
    headStyles: { fontStyle: 'bold', textColor: MUTED, fontSize: 8.5 },
    footStyles: { fontStyle: 'bold', fillColor: OFFWHITE, textColor: INK },
    columnStyles: { 1: { halign: 'right', cellWidth: 20 }, 2: { halign: 'right', cellWidth: 18 }, 3: { cellWidth: 46 } },
    didDrawCell: (cell) => {
      if (cell.section === 'body' && cell.column.index === 3) {
        const item = rows[cell.row.index];
        const barW = Math.max(item.kw > 0 ? 0.6 : 0, (item.kw / maxKw) * (cell.cell.width - 4));
        doc.setFillColor(...(item.id === 'margin' ? AMBER : OLIVE));
        doc.rect(cell.cell.x + 2, cell.cell.y + cell.cell.height / 2 - 1.3, barW, 2.6, 'F');
      }
    },
  });
  afterTable();

  heading('Product And Transmission Working');
  const working: Array<[string, string]> = [
    ['Product: above freezing', `${results.productSensibleAboveFreezeKw.toFixed(2)} kW`],
    ['Product: latent heat of freezing', `${results.productLatentKw.toFixed(2)} kW`],
    ['Product: below freezing', `${results.productSensibleBelowFreezeKw.toFixed(2)} kW`],
    [`Walls: ${results.wallAreaM2.toFixed(1)} m² × ${inputs.wallUValue.toFixed(3)} × (${inputs.ambientTemp} − ${data.roomTempC})`, `${results.wallTransmissionKw.toFixed(2)} kW`],
    [`Ceiling: ${results.floorAreaM2.toFixed(1)} m² × ${inputs.ceilingUValue.toFixed(3)} × (${inputs.ceilingBoundaryTempC} − ${data.roomTempC})`, `${results.ceilingTransmissionKw.toFixed(2)} kW`],
    [`Floor: ${results.floorAreaM2.toFixed(1)} m² × ${inputs.floorUValue.toFixed(3)} × (${inputs.floorBoundaryTempC} − ${data.roomTempC})`, `${results.floorTransmissionKw.toFixed(2)} kW`],
    [`Infiltration: ${results.dryAirMassFlowKgS.toFixed(4)} kg/s × (${results.outdoorAirEnthalpyKjKg.toFixed(1)} − ${results.roomAirEnthalpyKjKg.toFixed(1)}) kJ/kg`, `${results.infiltrationKw.toFixed(2)} kW`],
  ];
  autoTable(doc, { ...tableBase, startY: y, body: working, columnStyles: { 1: { halign: 'right', cellWidth: 26 } } });
  afterTable();

  // Inputs
  heading('Inputs');
  reportInputGroups(inputs, data.roomTempC, results.productLoadHours).forEach((group) => {
    autoTable(doc, {
      ...tableBase,
      startY: y,
      head: [[group.title, '']],
      body: group.rows,
      headStyles: { fontStyle: 'bold', textColor: OLIVE, fontSize: 9 },
      columnStyles: { 0: { cellWidth: 58, textColor: MUTED } },
    });
    afterTable();
  });

  // Assumptions
  heading('Assumptions And Checks');
  reportAssumptions(inputs, data.warnings).forEach((line) => paragraph(`•  ${line}`, 9.5, INK, 2));
  y += 2;

  if (equipment) {
    const evapTd = eq.evaporatorTdK ?? defaultEvaporatorTd(data.roomTempC);
    heading('Indicative Equipment And Line Sizes');
    const equipmentRows: Array<[string, string]> = [
      ['Refrigerant / run time', `${eq.refrigerant} · ${eq.runtimeHoursPerDay} h/day · evaporator TD ${evapTd} K · condenser TD ${eq.condenserTdK} K`],
      ['Design point', `${equipment.evaporatingC.toFixed(0)}°C evaporating (${equipment.evaporatingBar.toFixed(1)} bar abs), ${equipment.condensingC.toFixed(0)}°C condensing (${equipment.condensingBar.toFixed(1)} bar abs)`],
      ['Required capacity', `${equipment.designCapacityKw.toFixed(1)} kW`],
      ['Compressor', `${equipment.compressor.sweptVolumeM3h.toFixed(0)} m³/h swept, about ${equipment.compressor.electricalKw.toFixed(1)} kW input (COP ${equipment.compressor.cop.toFixed(1)}). ${equipment.compressor.type}`],
      ['Condenser', `${equipment.condenser.heatRejectionKw.toFixed(1)} kW heat rejection at ${eq.condenserTdK} K above ${inputs.ambientTemp}°C`],
      ['Evaporator', `${equipment.evaporator.capacityKw.toFixed(1)} kW, ${Math.round(equipment.evaporator.airflowM3h)} m³/h, ${equipment.evaporator.airDeltaTK} K air drop`],
      ['Expansion device', `${equipment.expansion.requiredKw.toFixed(1)} kW (${equipment.expansion.requiredTr.toFixed(1)} TR), class ${equipment.expansion.nominalClassTr ?? 'above standard range'} TR. ${equipment.expansion.type}`],
      ['Copper lines (ACR OD)', `Suction ${equipment.lines.suction.size} (${equipment.lines.suction.velocityMs.toFixed(1)} m/s), discharge ${equipment.lines.discharge.size} (${equipment.lines.discharge.velocityMs.toFixed(1)} m/s), liquid ${equipment.lines.liquid.size} (${equipment.lines.liquid.velocityMs.toFixed(2)} m/s)`],
    ];
    autoTable(doc, { ...tableBase, startY: y, body: equipmentRows, columnStyles: { 0: { cellWidth: 40, textColor: MUTED } } });
    afterTable();
    equipment.warnings.forEach((warning) => paragraph(`Note: ${warning}`, 9, AMBER));
  }

  heading('Limitations');
  [
    equipment
      ? 'Equipment and line sizes are indicative first-pass values from estimated refrigerant properties. Lines are sized on velocity only; check pressure drop and oil return for the real route.'
      : 'No compressor, evaporator, expansion device or line size has been selected by this report.',
    'Confirm all equipment against manufacturer selection data at the design conditions before ordering.',
    'Packaging heat, produce respiration, freezing time and peak door and defrost coincidence are not modelled.',
    'Outdoor conditions are typical planning values. Confirm site conditions.',
    'This load is preliminary. Have a qualified refrigeration engineer validate the design.',
  ].forEach((line) => paragraph(`•  ${line}`, 9.5, INK, 2));

  heading('References');
  data.sources.forEach((source, index) => paragraph(`${index + 1}. ${source.name} — ${source.description}`, 8.5, MUTED));
  paragraph(data.referenceNote, 8.5, MUTED);

  if (data.aiAdvice) {
    heading('AI Technical Advice');
    data.aiAdvice.split('\n').filter((line) => line.trim()).forEach((line) => paragraph(line, 9.5));
  }

  // Page numbers and the rule on every page
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFillColor(...OLIVE);
    doc.rect(0, 0, W, 2, 'F');
    doc.setFont(FONT, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`HEVACRAZ Sizing Toolkit  ·  Page ${page} of ${pages}`, W - M, 290, { align: 'right' });
  }

  doc.save(`HEVACRAZ_Sizing_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
