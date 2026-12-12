// Draws the National Certificate of Competency and the technician ID card on the server, from the
// STORED record (number, issue and expiry dates, holder details as issued). Nothing here reads the clock.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  ISSUER_CONTACT,
  KIND_LABEL,
  LEGAL_BASIS,
  SIGNATORIES,
  VOID_NOTICE,
  formatLongDate,
  verificationUrl,
  verifyHomeUrl,
  type NationalCertificateKind,
} from '@/lib/national-certificate';

type Rgb = [number, number, number];
const INK: Rgb = [28, 25, 23];
const OLIVE: Rgb = [90, 125, 90];
const AMBER: Rgb = [180, 83, 9];
const BORDER: Rgb = [229, 224, 219];
const MUTED: Rgb = [87, 83, 78];

const FONT = 'PublicSans';
const PUBLIC_DIR = path.join(process.cwd(), 'public');

export interface RenderableCertificate {
  kind: NationalCertificateKind;
  certificateNumber: string;
  verificationToken: string;
  holderName: string;
  registrationNumber: string;
  scope: string;
  licenceClasses: string[];
  issuedAt: Date | string;
  expiresAt: Date | string;
}

async function fileBase64(relative: string): Promise<string | null> {
  try {
    return (await readFile(path.join(PUBLIC_DIR, relative))).toString('base64');
  } catch {
    return null;
  }
}

async function loadAssets() {
  const [regular, bold, hevacraz, ministry] = await Promise.all([
    fileBase64('fonts/public-sans/PublicSans-Regular.ttf'),
    fileBase64('fonts/public-sans/PublicSans-Bold.ttf'),
    fileBase64('logos/hevacraz-logo.jpeg'),
    fileBase64('logos/ministry-of-environment.jpeg'),
  ]);
  return {
    regular,
    bold,
    hevacraz: hevacraz ? `data:image/jpeg;base64,${hevacraz}` : null,
    ministry: ministry ? `data:image/jpeg;base64,${ministry}` : null,
  };
}

function registerFont(doc: jsPDF, assets: Awaited<ReturnType<typeof loadAssets>>): string {
  if (!assets.regular || !assets.bold) return 'helvetica';
  doc.addFileToVFS('PublicSans-Regular.ttf', assets.regular);
  doc.addFont('PublicSans-Regular.ttf', FONT, 'normal');
  doc.addFileToVFS('PublicSans-Bold.ttf', assets.bold);
  doc.addFont('PublicSans-Bold.ttf', FONT, 'bold');
  return FONT;
}

function qrDataUrl(value: string): Promise<string> {
  return QRCode.toDataURL(value, { errorCorrectionLevel: 'M', margin: 1, width: 600, color: { dark: '#1C1917', light: '#FFFFFF' } });
}

function addImage(doc: jsPDF, data: string | null, x: number, y: number, w: number, h: number) {
  if (!data) return;
  try {
    doc.addImage(data, data.includes('image/png') ? 'PNG' : 'JPEG', x, y, w, h);
  } catch { /* a logo that cannot be drawn is left out */ }
}

/** Shrinks the font until the text fits the width (never below `min`). */
function fitText(doc: jsPDF, text: string, maxWidth: number, size: number, min: number): number {
  let current = size;
  doc.setFontSize(current);
  while (current > min && doc.getTextWidth(text) > maxWidth) {
    current -= 0.25;
    doc.setFontSize(current);
  }
  return current;
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

export async function renderCertificatePdf(record: RenderableCertificate, origin: string): Promise<Buffer> {
  const assets = await loadAssets();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const font = registerFont(doc, assets);
  const W = 297;
  const H = 210;
  const cx = W / 2;
  doc.setProperties({ title: `${KIND_LABEL.certificate} ${record.certificateNumber}`, subject: record.holderName, author: 'HEVACRAZ', creator: 'HEVACRAZ Registry' });

  // Frame: a heavy outer line and a fine olive inner line.
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.9);
  doc.rect(8, 8, W - 16, H - 16);
  doc.setDrawColor(...OLIVE);
  doc.setLineWidth(0.3);
  doc.rect(11, 11, W - 22, H - 22);

  // Masthead
  addImage(doc, assets.ministry, 20, 18, 24, 24);
  addImage(doc, assets.hevacraz, W - 44, 18, 24, 24);
  doc.setFont(font, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...OLIVE);
  doc.text('HEVACRAZ  |  NATIONAL OZONE UNIT, ZIMBABWE', cx, 26, { align: 'center', charSpace: 0.6 });
  doc.setFontSize(29);
  doc.setTextColor(...INK);
  doc.text('National Certificate of Competency', cx, 40, { align: 'center' });
  doc.setDrawColor(...AMBER);
  doc.setLineWidth(0.7);
  doc.line(cx - 22, 46, cx + 22, 46);

  // Holder
  doc.setFont(font, 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(...MUTED);
  doc.text('This is to certify that', cx, 58, { align: 'center' });
  doc.setFont(font, 'bold');
  const nameSize = fitText(doc, record.holderName, W - 80, 28, 16);
  doc.setFontSize(nameSize);
  doc.setTextColor(...INK);
  doc.text(record.holderName, cx, 71, { align: 'center' });
  doc.setFont(font, 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(...MUTED);
  doc.text(`Registration number ${record.registrationNumber}`, cx, 79, { align: 'center' });
  doc.text('is a registered refrigeration and air-conditioning technician, certified to work within the scope of', cx, 89, { align: 'center' });
  doc.setFont(font, 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...OLIVE);
  doc.text(record.scope || 'Refrigeration and air conditioning', cx, 99, { align: 'center', maxWidth: W - 90 });
  if (record.licenceClasses.length > 0) {
    doc.setFont(font, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    doc.text(`Licence classes: ${record.licenceClasses.join(', ')}`, cx, 107, { align: 'center', maxWidth: W - 90 });
  }

  // Facts row
  const facts: Array<[string, string]> = [
    ['Certificate number', record.certificateNumber],
    ['Date of issue', formatLongDate(record.issuedAt)],
    ['Valid until', formatLongDate(record.expiresAt)],
  ];
  const rowTop = 122;
  const rowLeft = 26;
  const rowWidth = W - 52;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.line(rowLeft, rowTop - 5, rowLeft + rowWidth, rowTop - 5);
  doc.line(rowLeft, rowTop + 12, rowLeft + rowWidth, rowTop + 12);
  const colW = rowWidth / facts.length;
  facts.forEach(([label, value], index) => {
    const x = rowLeft + colW * index + colW / 2;
    doc.setFont(font, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(label.toUpperCase(), x, rowTop, { align: 'center', charSpace: 0.4 });
    doc.setFont(font, 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...INK);
    doc.text(value, x, rowTop + 7, { align: 'center' });
  });

  // Signatories (left) and QR (right)
  const signY = 158;
  const signWidth = 62;
  SIGNATORIES.forEach((signatory, index) => {
    const x = 26 + index * (signWidth + 14);
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.3);
    doc.line(x, signY, x + signWidth, signY);
    let y = signY + 4.5;
    if (signatory.name) {
      doc.setFont(font, 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...INK);
      doc.text(signatory.name, x, y);
      y += 4.5;
    }
    doc.setFont(font, 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...INK);
    doc.text(signatory.title, x, y);
    doc.setFont(font, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(signatory.organisation, x, y + 4.5);
  });

  const qrSize = 30;
  const qrX = W - 26 - qrSize;
  const qrY = 146;
  addImage(doc, await qrDataUrl(verificationUrl(origin, record.certificateNumber, record.verificationToken)), qrX, qrY, qrSize, qrSize);
  doc.setFont(font, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('Scan to verify', qrX - 4, qrY + 12, { align: 'right' });
  doc.setFont(font, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(record.certificateNumber, qrX - 4, qrY + 17, { align: 'right' });

  // Legal basis, void notice, footer
  doc.setFont(font, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(LEGAL_BASIS, cx, 184, { align: 'center', maxWidth: W - 60 });
  doc.setFont(font, 'bold');
  doc.setTextColor(...AMBER);
  doc.text(VOID_NOTICE, cx, 192, { align: 'center' });
  doc.setFont(font, 'normal');
  doc.setTextColor(...MUTED);
  doc.text(`Verify this certificate at ${verifyHomeUrl(origin).replace(/^https?:\/\//, '')}`, cx, 197, { align: 'center' });

  return Buffer.from(doc.output('arraybuffer'));
}

const CARD_W = 85.6;
const CARD_H = 54;

function cardFrame(doc: jsPDF) {
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, CARD_W, CARD_H, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  doc.rect(0.6, 0.6, CARD_W - 1.2, CARD_H - 1.2);
}

export interface IdCardPhoto { data: string; format: 'JPEG' | 'PNG'; width: number; height: number }

/** The photo as drawn on the card, or null (the card then shows initials). Only JPEG and PNG are drawn. */
export function prepareCardPhoto(bytes: Uint8Array | null): IdCardPhoto | null {
  if (!bytes || bytes.length < 12) return null;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  if (!isPng && !isJpeg) return null;
  const data = `data:image/${isPng ? 'png' : 'jpeg'};base64,${Buffer.from(bytes).toString('base64')}`;
  return { data, format: isPng ? 'PNG' : 'JPEG', width: 0, height: 0 };
}

export async function renderIdCardPdf(record: RenderableCertificate, origin: string, photoBytes: Uint8Array | null = null): Promise<Buffer> {
  const assets = await loadAssets();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [CARD_W, CARD_H] });
  const font = registerFont(doc, assets);
  doc.setProperties({ title: `${KIND_LABEL.id_card} ${record.certificateNumber}`, subject: record.holderName, author: 'HEVACRAZ', creator: 'HEVACRAZ Registry' });

  // Front
  cardFrame(doc);
  addImage(doc, assets.ministry, 3, 2.2, 8.4, 8.4);
  addImage(doc, assets.hevacraz, CARD_W - 11.4, 2.2, 8.4, 8.4);
  doc.setFont(font, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text('Registered RAC Technician', CARD_W / 2, 6.2, { align: 'center' });
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text('HEVACRAZ and National Ozone Unit', CARD_W / 2, 9.8, { align: 'center' });
  doc.setDrawColor(...AMBER);
  doc.setLineWidth(0.5);
  doc.line(3, 12, CARD_W - 3, 12);

  const px = 4;
  const py = 15;
  const pw = 17;
  const ph = 21;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.3);
  const photo = prepareCardPhoto(photoBytes);
  let drewPhoto = false;
  if (photo) {
    try {
      const props = doc.getImageProperties(photo.data);
      const scale = Math.min(pw / props.width, ph / props.height);
      const w = props.width * scale;
      const h = props.height * scale;
      doc.addImage(photo.data, photo.format, px + (pw - w) / 2, py + (ph - h) / 2, w, h);
      drewPhoto = true;
    } catch { /* fall back to initials */ }
  }
  if (!drewPhoto) {
    doc.setFillColor(245, 245, 244);
    doc.rect(px, py, pw, ph, 'F');
    doc.setFont(font, 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...MUTED);
    doc.text(initials(record.holderName), px + pw / 2, py + ph / 2 + 2, { align: 'center' });
  }
  doc.rect(px, py, pw, ph);

  const tx = px + pw + 4;
  const tw = CARD_W - tx - 4;
  doc.setFont(font, 'bold');
  const nameSize = fitText(doc, record.holderName, tw, 10.5, 8);
  doc.setFontSize(nameSize);
  doc.setTextColor(...INK);
  doc.text(record.holderName, tx, 19.5);
  doc.setFont(font, 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...OLIVE);
  doc.text(record.registrationNumber, tx, 24.5, { maxWidth: tw });
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  const classes = record.licenceClasses.length > 0 ? record.licenceClasses.join(', ') : record.scope;
  doc.text(doc.splitTextToSize(classes || 'Refrigeration and air conditioning', tw).slice(0, 3), tx, 29);

  doc.setDrawColor(...BORDER);
  doc.line(4, 38.2, CARD_W - 4, 38.2);
  const fields: Array<[string, string]> = [
    ['Issued', formatLongDate(record.issuedAt)],
    ['Valid until', formatLongDate(record.expiresAt)],
  ];
  fields.forEach(([label, value], index) => {
    const x = 4 + index * 38;
    doc.setFont(font, 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(label, x, 42);
    doc.setFont(font, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(value, x, 45.6);
  });
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text('Serial', 4, 50.4);
  doc.setFont(font, 'bold');
  doc.setTextColor(...INK);
  doc.text(record.certificateNumber, 4 + doc.getTextWidth('Serial') + 2, 50.4);

  // Back
  doc.addPage([CARD_W, CARD_H], 'landscape');
  cardFrame(doc);
  doc.setFont(font, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('HEVACRAZ', 4, 7);
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text('Issued with the National Ozone Unit', 4, 10.6);
  doc.setDrawColor(...AMBER);
  doc.setLineWidth(0.5);
  doc.line(3, 12, CARD_W - 3, 12);

  const qr = 24;
  addImage(doc, await qrDataUrl(verificationUrl(origin, record.certificateNumber, record.verificationToken)), 4, 15, qr, qr);
  const bx = 4 + qr + 4;
  const bw = CARD_W - bx - 4;
  doc.setFont(font, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('Scan to verify', bx, 19.5);
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text(record.certificateNumber, bx, 23.5, { maxWidth: bw });
  doc.text(doc.splitTextToSize(VOID_NOTICE, bw), bx, 28);

  doc.setDrawColor(...BORDER);
  doc.line(4, 41, CARD_W - 4, 41);
  doc.setFont(font, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...INK);
  doc.text('If found, return to HEVACRAZ', 4, 44.6);
  doc.setFont(font, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text(`${ISSUER_CONTACT.email}  |  ${ISSUER_CONTACT.phone}`, 4, 48.4);
  doc.text(verifyHomeUrl(origin).replace(/^https?:\/\//, ''), 4, 51.8);

  return Buffer.from(doc.output('arraybuffer'));
}

export function renderNationalCertificatePdf(kind: NationalCertificateKind, record: RenderableCertificate, origin: string, photoBytes: Uint8Array | null = null) {
  return kind === 'id_card' ? renderIdCardPdf(record, origin, photoBytes) : renderCertificatePdf(record, origin);
}
