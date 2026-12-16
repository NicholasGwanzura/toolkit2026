import type { jsPDF } from 'jspdf';
import type { ImageRecord } from '@/types/index';
import {
  BRAND,
  drawFooters,
  drawIdentityStrip,
  drawKeyTable,
  formatDate,
  formatWhen,
  loadLogo,
  newDocument,
  sectionHeading,
  type AutoTable,
  type DocWithTable,
} from '@/lib/pdf-brand';
import { TAG_LABELS, fitWithin, formatDecimal, formatDms, parseCoordinates, reportFileName } from '@/lib/field-image-report';

export interface FieldImageReportJob {
  /** Planner job id or the free-text reference typed for work not in the planner. */
  reference: string;
  /** What the technician saw in the picker, e.g. "Meikles Hotel, 2026-12-16". */
  label: string;
  clientName?: string;
  location?: string;
  province?: string;
  district?: string;
  scheduledDate?: string;
  status?: string;
}

export interface FieldImageReport {
  /** A data URL, or a same-origin URL that returns the image bytes. */
  imageSrc: string;
  tag: ImageRecord['beforeAfter'];
  annotations: ImageRecord['annotationsJson'];
  gpsTag?: string;
  /** ISO time the photo was saved. */
  capturedAt: string;
  job: FieldImageReportJob;
  technicianName: string;
  technicianId?: string | null;
}

const MARKER_FILL = '#B45309';

async function toDataUrl(src: string): Promise<string> {
  if (src.startsWith('data:')) return src;
  const res = await fetch(src, { credentials: 'same-origin' });
  if (!res.ok) throw new Error('The saved photo could not be loaded for the PDF.');
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('The saved photo could not be read for the PDF.'));
    reader.readAsDataURL(blob);
  });
}

/** Draws the numbered markers onto the photo so the PDF shows exactly what was annotated. */
async function burnMarkers(dataUrl: string, annotations: FieldImageReport['annotations']) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot prepare the image for the PDF.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0);
  const radius = Math.max(12, Math.round(Math.max(canvas.width, canvas.height) * 0.018));
  annotations.forEach((marker, index) => {
    const x = (marker.x / 100) * canvas.width;
    const y = (marker.y / 100) * canvas.height;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = MARKER_FILL;
    ctx.fill();
    ctx.lineWidth = Math.max(2, radius * 0.18);
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.round(radius * 1.05)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), x, y + radius * 0.04);
  });
  return { dataUrl: canvas.toDataURL('image/jpeg', 0.9), width: canvas.width, height: canvas.height };
}

function coordinateRows(gpsTag: string | undefined): Array<[string, string]> {
  const raw = gpsTag?.trim();
  if (!raw) return [['Coordinates', 'Not recorded']];
  const coords = parseCoordinates(raw);
  if (!coords) return [['Location (as entered)', raw]];
  return [
    ['Coordinates (decimal)', formatDecimal(coords)],
    ['Coordinates (DMS)', formatDms(coords)],
  ];
}

function drawMarkersTable(doc: jsPDF, autoTable: AutoTable, y: number, annotations: FieldImageReport['annotations']) {
  sectionHeading(doc, 'Markers', y);
  autoTable(doc, {
    startY: y + 5,
    theme: 'grid',
    head: [['#', 'Note', 'Position on image']],
    body: annotations.map((marker, index) => [
      String(index + 1),
      marker.label,
      `${marker.x.toFixed(1)}% across, ${marker.y.toFixed(1)}% down`,
    ]),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.6, lineColor: BRAND.border, lineWidth: 0.2, textColor: BRAND.charcoal, valign: 'middle' },
    headStyles: { fillColor: BRAND.charcoal, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: BRAND.paper },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 110 },
      2: { cellWidth: 48, fontSize: 8, textColor: BRAND.stone },
    },
    margin: { left: 20, right: 20 },
  });
  return ((doc as DocWithTable).lastAutoTable?.finalY ?? y + 40) + 10;
}

type TextFieldCtor = typeof import('jspdf').AcroFormTextField;

/** A typed-in field over a printed rule, so the form works on screen and on paper. */
function fillable(doc: jsPDF, TextField: TextFieldCtor, name: string, x: number, y: number, width: number, value = '') {
  const field = new TextField();
  field.fieldName = name;
  field.x = x;
  field.y = y - 5.2;
  field.width = width;
  field.height = 6;
  field.fontSize = 9;
  field.value = value;
  field.showWhenPrinted = true;
  doc.addField(field);
}

/** Technician and client sign-off: signature box, name and date for each. Returns the next content y. */
function drawSignOff(doc: jsPDF, TextField: TextFieldCtor, y: number, technicianName: string) {
  sectionHeading(doc, 'Sign-off', y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND.stone);
  const declaration = 'The technician confirms this photo was taken on site for the job named above, that the markers show the conditions found, and that the location and time are recorded as captured. The client or site representative confirms they have seen the photo and its notes.';
  const lines = doc.splitTextToSize(declaration, 170) as string[];
  doc.text(lines, 20, y + 8);
  y += 10 + lines.length * 3.6;

  const columns = [
    { x: 20, title: 'TECHNICIAN', prefix: 'technician', name: technicianName },
    { x: 110, title: 'CLIENT / SITE REPRESENTATIVE', prefix: 'client', name: '' },
  ];
  const width = 80;
  for (const col of columns) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND.charcoal);
    doc.text(col.title, col.x, y);

    // Signature box
    doc.setDrawColor(...BRAND.border);
    doc.setFillColor(...BRAND.paper);
    doc.setLineWidth(0.3);
    doc.rect(col.x, y + 2.5, width, 20, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...BRAND.muted);
    doc.text('Signature', col.x + 2, y + 20.5);

    // Name and date rules with fillable fields on top
    doc.setDrawColor(...BRAND.charcoal);
    doc.setLineWidth(0.25);
    const nameY = y + 32;
    const dateY = y + 42;
    doc.line(col.x + 12, nameY, col.x + width, nameY);
    doc.line(col.x + 12, dateY, col.x + width, dateY);
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND.stone);
    doc.text('Name', col.x, nameY);
    doc.text('Date', col.x, dateY);
    fillable(doc, TextField, `${col.prefix}_name`, col.x + 12.5, nameY, width - 12.5, col.name);
    fillable(doc, TextField, `${col.prefix}_date`, col.x + 12.5, dateY, width - 12.5);
  }
  return y + 46;
}

/** The branded record of one annotated field photo, for before, after and inspection photos alike. */
export async function downloadFieldImagePdf(report: FieldImageReport) {
  const [jspdfModule, { default: autoTable }, logo, sourceDataUrl] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadLogo(),
    toDataUrl(report.imageSrc),
  ]);
  const { jsPDF: JsPdf, AcroFormTextField } = jspdfModule;
  const photo = await burnMarkers(sourceDataUrl, report.annotations);
  const tag = TAG_LABELS[report.tag];
  const coords = parseCoordinates(report.gpsTag);

  const doc = newDocument(JsPdf, {
    title: `HEVACRAZ ${tag} field image, ${report.job.label}`,
    subject: `${tag} field image`,
    kicker: 'Field Service Log · Annotated field image',
  }, logo, {
    label: 'FIELD IMAGE',
    value: tag.toUpperCase(),
    lines: [formatDate(report.capturedAt), `${report.annotations.length} marker${report.annotations.length === 1 ? '' : 's'}`],
  });

  let y = drawIdentityStrip(doc, 46, [
    { label: 'JOB', value: report.job.clientName || report.job.label, detail: report.job.location, x: 20, maxWidth: 82 },
    { label: 'TAG', value: tag, x: 110 },
    { label: 'CAPTURED', value: formatDate(report.capturedAt), detail: coords ? formatDecimal(coords) : 'No coordinates', x: 145, maxWidth: 46 },
  ]);

  sectionHeading(doc, 'Annotated image', y);
  const box = fitWithin(photo.width, photo.height, 170, 112);
  const imageX = 20 + (170 - box.width) / 2;
  doc.addImage(photo.dataUrl, 'JPEG', imageX, y + 5, box.width, box.height);
  doc.setDrawColor(...BRAND.border);
  doc.setLineWidth(0.2);
  doc.rect(imageX, y + 5, box.width, box.height);
  y += box.height + 15;

  const site = [report.job.location, report.job.district, report.job.province].filter(Boolean).join(', ');
  y = drawKeyTable(doc, autoTable, y, 'Record details', [
    ['Job', report.job.label],
    ...(report.job.reference !== report.job.label ? [['Job reference', report.job.reference] as [string, string]] : []),
    ...(site ? [['Site', site] as [string, string]] : []),
    ...(report.job.status ? [['Job status', report.job.status.replace('-', ' ')] as [string, string]] : []),
    ['Tag', tag],
    ['Captured', formatWhen(report.capturedAt)],
    ...coordinateRows(report.gpsTag),
    ['Technician', report.technicianName],
    ...(report.technicianId ? [['Technician ID', report.technicianId] as [string, string]] : []),
  ]);

  if (report.annotations.length > 0) {
    if (y > 230) { doc.addPage(); y = 24; }
    y = drawMarkersTable(doc, autoTable, y, report.annotations);
  }

  if (y > 210) { doc.addPage(); y = 24; }
  drawSignOff(doc, AcroFormTextField, y, report.technicianName);

  drawFooters(doc, `Generated by HEVACRAZ Field Toolkit · ${formatWhen(new Date().toISOString())}`);
  doc.save(reportFileName(report.tag, report.job.label, report.capturedAt));
}
