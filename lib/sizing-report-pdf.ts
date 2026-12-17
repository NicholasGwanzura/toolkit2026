// Builds and downloads the sizing report PDF: result first, then inputs, assumptions, breakdown and references.
import type { SizingInputs } from '@/types/index';
import type { CoolingLoadResults } from '@/lib/sizing-calculations';
import type { EquipmentSelection, EquipmentSettings } from '@/lib/equipment-selection';
import { pipeTypeRows } from '@/lib/pipe-guide';
import { defaultEvaporatorTd } from '@/lib/equipment-selection';
import { loadBreakdown } from '@/lib/sizing-results';
import { PSI_PER_BAR, kwToBtuh, kwToHp, kwToTr, tradeCompressorHp } from '@/lib/unit-conversion';
import { reportAssumptions, reportInputGroups } from '@/lib/sizing-report-rows';
import { loadPdfFont } from '@/lib/pdf-font';
import { drawCompressorLayout, drawPipeSections, drawPipingDiagram, drawWiringDiagram } from '@/lib/sizing-report-diagrams';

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
    equipment ? `Compressor ${tradeCompressorHp(equipment.compressor.electricalKw)} · ${equipment.designCapacityKw.toFixed(1)} kW cooling at ${eq.runtimeHoursPerDay} h/day` : 'Not selected',
    col, y + 31, 10, AMBER, 'bold',
  );
  y += 44;

  // Room drawing: a cabinet projection of the box with its dimensions and temperatures.
  heading('Room');
  {
    const L = Math.max(inputs.roomLength, 0.01);
    const Wd = Math.max(inputs.roomWidth, 0.01);
    const H = Math.max(inputs.roomHeight, 0.01);
    const areaW = 100;
    const areaH = 58;
    ensure(areaH + 8);
    const depth = 0.5;
    const cos = Math.cos(Math.PI / 6);
    const sin = Math.sin(Math.PI / 6);
    const s = Math.min((areaW - 40) / (L + Wd * depth * cos), (areaH - 16) / (H + Wd * depth * sin));
    const fw = L * s;
    const fh = H * s;
    const dx = Wd * s * depth * cos;
    const dy = Wd * s * depth * sin;
    const x0 = M + 14;
    const y0 = y + 10 + dy; // top-left of the front face
    const poly = (pts: Array<[number, number]>, fill: Rgb) => {
      doc.setFillColor(...fill);
      doc.setDrawColor(...INK);
      doc.setLineWidth(0.35);
      const [first, ...rest] = pts;
      const deltas = rest.map((pt, i) => [pt[0] - (i === 0 ? first[0] : rest[i - 1][0]), pt[1] - (i === 0 ? first[1] : rest[i - 1][1])]);
      doc.lines(deltas, first[0], first[1], [1, 1], 'FD', true);
    };
    // Top, side, then front so the front edges sit on top.
    poly([[x0, y0], [x0 + dx, y0 - dy], [x0 + fw + dx, y0 - dy], [x0 + fw, y0]], [231, 229, 228]);
    poly([[x0 + fw, y0], [x0 + fw + dx, y0 - dy], [x0 + fw + dx, y0 + fh - dy], [x0 + fw, y0 + fh]], [214, 211, 209]);
    poly([[x0, y0], [x0 + fw, y0], [x0 + fw, y0 + fh], [x0, y0 + fh]], OFFWHITE);
    // Dimension labels.
    doc.setDrawColor(...MUTED);
    doc.setLineWidth(0.2);
    doc.line(x0, y0 + fh + 3, x0 + fw, y0 + fh + 3);
    doc.setFont(FONT, 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text(`Length ${L} m`, x0 + fw / 2, y0 + fh + 7, { align: 'center' });
    doc.line(x0 - 3, y0, x0 - 3, y0 + fh);
    doc.saveGraphicsState?.();
    doc.setFont(FONT, 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text(`Height ${H} m`, x0 - 5, y0 + fh / 2, { angle: 90, align: 'center' });
    doc.restoreGraphicsState?.();
    text(`Width ${Wd} m`, x0 + fw + dx / 2 + 2, y0 + fh - dy / 2 + 1, 8, MUTED);
    // Temperatures.
    doc.setFont(FONT, 'bold'); doc.setFontSize(10); doc.setTextColor(...INK);
    doc.text(`Inside ${data.roomTempC}°C`, x0 + fw / 2, y0 + fh / 2 + 1.5, { align: 'center' });
    doc.setFont(FONT, 'normal'); doc.setFontSize(8); doc.setTextColor(...AMBER);
    doc.text(`Ambient ${inputs.ambientTemp}°C above ceiling and around walls`, x0 + (fw + dx) / 2, y0 - dy - 3, { align: 'center' });
    // Facts beside the drawing.
    const fx = M + areaW + 4;
    let fy = y + 6;
    const fact = (label: string, value: string) => {
      text(label, fx, fy, 8, MUTED);
      text(value, fx, fy + 4.5, 10, INK, 'bold');
      fy += 11;
    };
    fact('Volume', `${(L * Wd * H).toFixed(2)} m³`);
    fact('Floor Area', `${(L * Wd).toFixed(2)} m²`);
    fact('Walls', `${inputs.wallPanelMm} mm panel, U ${inputs.wallUValue.toFixed(3)}`);
    fact('Ceiling', `${inputs.ceilingPanelMm} mm panel, U ${inputs.ceilingUValue.toFixed(3)}`);
    fact('Floor', 'Not included in the load');
    y += areaH + 4;
  }

  // Load breakdown
  heading('Load Breakdown');
  const rows = loadBreakdown(results);
  const maxKw = Math.max(...rows.map((row) => row.kw), 0.0001);
  // Load chart: one bar split by share, with a legend.
  {
    const palette: Record<string, Rgb> = { transmission: INK, product: OLIVE, internal: [120, 113, 108], defrost: [168, 162, 158], margin: AMBER };
    const shown = rows.filter((row) => row.kw > 0);
    ensure(14 + Math.ceil(shown.length / 2) * 6);
    const barH = 8;
    let bx = M;
    shown.forEach((row) => {
      const w = (row.sharePct / 100) * CONTENT;
      doc.setFillColor(...(palette[row.id] ?? MUTED));
      doc.rect(bx, y, w, barH, 'F');
      if (w > 14) {
        doc.setFont(FONT, 'bold'); doc.setFontSize(8); doc.setTextColor(255, 255, 255);
        doc.text(`${row.sharePct.toFixed(0)}%`, bx + w / 2, y + barH / 2 + 1.3, { align: 'center' });
      }
      bx += w;
    });
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.rect(M, y, CONTENT, barH, 'S');
    y += barH + 5;
    shown.forEach((row, i) => {
      const lx = M + (i % 2) * (CONTENT / 2);
      const ly = y + Math.floor(i / 2) * 6;
      doc.setFillColor(...(palette[row.id] ?? MUTED));
      doc.rect(lx, ly - 2.6, 3, 3, 'F');
      text(`${row.label}: ${row.kw.toFixed(2)} kW (${row.sharePct.toFixed(0)}%)`, lx + 5, ly, 8.5, INK);
    });
    y += Math.ceil(shown.length / 2) * 6 + 3;
  }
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
    [`Ceiling: ${results.floorAreaM2.toFixed(1)} m² × ${inputs.ceilingUValue.toFixed(3)} × (${inputs.ambientTemp} − ${data.roomTempC})`, `${results.ceilingTransmissionKw.toFixed(2)} kW`],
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
      ['Design point', `${equipment.evaporatingC.toFixed(0)}°C evaporating (${(equipment.evaporatingBar * PSI_PER_BAR).toFixed(0)} psia), ${equipment.condensingC.toFixed(0)}°C condensing (${(equipment.condensingBar * PSI_PER_BAR).toFixed(0)} psia)`],
      ['Required capacity', `${equipment.designCapacityKw.toFixed(1)} kW`],
      ['Compressor', `${tradeCompressorHp(equipment.compressor.electricalKw)}: ${equipment.compressor.sweptVolumeM3h.toFixed(0)} m³/h swept, about ${kwToHp(equipment.compressor.electricalKw).toFixed(2)} hp input (COP ${equipment.compressor.cop.toFixed(1)}). ${equipment.compressor.type}`],
      ['Condenser', `${equipment.condenser.heatRejectionKw.toFixed(1)} kW heat rejection at ${eq.condenserTdK} K above ${inputs.ambientTemp}°C`],
      ['Evaporator', `${equipment.evaporator.capacityKw.toFixed(1)} kW, ${Math.round(equipment.evaporator.airflowM3h)} m³/h, ${equipment.evaporator.airDeltaTK} K air drop`],
      ['Expansion device', `${equipment.expansion.requiredKw.toFixed(1)} kW (${equipment.expansion.requiredTr.toFixed(1)} TR), class ${equipment.expansion.nominalClassTr ?? 'above standard range'} TR. ${equipment.expansion.type}`],
      ['Copper lines (ACR OD)', `Suction ${equipment.lines.suction.size} (${equipment.lines.suction.velocityMs.toFixed(1)} m/s), discharge ${equipment.lines.discharge.size} (${equipment.lines.discharge.velocityMs.toFixed(1)} m/s), liquid ${equipment.lines.liquid.size} (${equipment.lines.liquid.velocityMs.toFixed(2)} m/s)`],
    ];
    autoTable(doc, { ...tableBase, startY: y, body: equipmentRows, columnStyles: { 0: { cellWidth: 40, textColor: MUTED } } });
    afterTable();
    equipment.warnings.forEach((warning) => paragraph(`Note: ${warning}`, 9, AMBER));

    ensure(88 + 16);
    heading('Compressor Layout');
    y += drawCompressorLayout(doc, FONT, M, y, equipment, eq.refrigerant);

    y += 4;
    ensure(84 + 16);
    heading('Piping Diagram');
    const dims = [inputs.roomLength, inputs.roomWidth, inputs.roomHeight].map((v) => Number(v).toFixed(1)).join(' × ');
    y += drawPipingDiagram(doc, FONT, M, y, equipment, { roomTempC: data.roomTempC, roomLabel: `Cold Room ${dims} m, ${data.roomTempC}°C` });

    y += 4;
    ensure(37 + 60 + 16);
    heading('Pipe Type');
    y += drawPipeSections(doc, FONT, M, y, equipment, data.roomTempC);
    autoTable(doc, { ...tableBase, startY: y, body: pipeTypeRows(data.roomTempC), columnStyles: { 0: { cellWidth: 40, textColor: MUTED } } });
    afterTable();
    paragraph('Indicative guidance only. Follow the equipment manufacturer and local codes.', 8, MUTED);

    const showDefrost = data.roomTempC < 2;
    y += 4;
    ensure((showDefrost ? 145 : 140) + 16);
    heading('Wiring Diagram');
    y += drawWiringDiagram(doc, FONT, M, y, { compressorElectricalKw: equipment.compressor.electricalKw, defrost: showDefrost });
    paragraph("Indicative schematic only. Wire to the manufacturer's diagram, SANS 10142 / local regulations, by a licensed electrician.", 8, MUTED);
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
