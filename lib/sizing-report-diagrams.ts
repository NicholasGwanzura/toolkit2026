// Vector schematics for the sizing report PDF: the refrigeration circuit and an indicative wiring diagram.
// Drawn with jsPDF primitives only, in the report's palette. Each function returns the height it used in mm.
import type { jsPDF } from 'jspdf';
import type { EquipmentSelection } from '@/lib/equipment-selection';
import { tradeCompressorHp } from '@/lib/unit-conversion';
import { pipeOdMm, pipeWallMm, suctionInsulation } from '@/lib/pipe-guide';

type Rgb = [number, number, number];
const INK: Rgb = [28, 25, 23];
const OLIVE: Rgb = [90, 125, 90];
const AMBER: Rgb = [180, 83, 9];
const BORDER: Rgb = [229, 224, 219];
const OFFWHITE: Rgb = [250, 250, 249];
const MUTED: Rgb = [87, 83, 78];

function pen(doc: jsPDF, font: string) {
  const line = (x1: number, y1: number, x2: number, y2: number, color: Rgb = INK, width = 0.35) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    doc.line(x1, y1, x2, y2);
  };
  const poly = (pts: Array<[number, number]>, color: Rgb = INK, width = 0.35) => {
    for (let i = 0; i < pts.length - 1; i += 1) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], color, width);
  };
  const rect = (x: number, y: number, w: number, h: number, fill: Rgb | null = OFFWHITE, color: Rgb = INK, width = 0.35) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    if (fill) { doc.setFillColor(...fill); doc.rect(x, y, w, h, 'FD'); } else doc.rect(x, y, w, h, 'S');
  };
  const circle = (x: number, y: number, r: number, fill: Rgb | null = OFFWHITE, color: Rgb = INK, width = 0.35) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    if (fill) { doc.setFillColor(...fill); doc.circle(x, y, r, 'FD'); } else doc.circle(x, y, r, 'S');
  };
  const text = (value: string, x: number, y: number, size = 7, color: Rgb = INK, style: 'normal' | 'bold' = 'normal', align: 'left' | 'center' | 'right' = 'left') => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(value, x, y, { align });
  };
  // Arrow whose tip is at (x2, y2), pointing away from (x1, y1).
  const arrow = (x1: number, y1: number, x2: number, y2: number, color: Rgb = INK) => {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    doc.setFillColor(...color);
    doc.setDrawColor(...color);
    doc.setLineWidth(0.1);
    doc.triangle(x2, y2, x2 - ux * 2.4 - uy * 1.1, y2 - uy * 2.4 + ux * 1.1, x2 - ux * 2.4 + uy * 1.1, y2 - uy * 2.4 - ux * 1.1, 'FD');
  };
  const dashed = (on: boolean) => doc.setLineDashPattern(on ? [1.5, 1.2] : [], 0);
  return { line, poly, rect, circle, text, arrow, dashed };
}

/** Refrigeration circuit as a loop: compressor, condenser, receiver, drier, sight glass, expansion valve, evaporator. */
export function drawCompressorLayout(doc: jsPDF, font: string, x0: number, y0: number, eq: EquipmentSelection, refrigerant: string): number {
  const p = pen(doc, font);
  const ya = y0 + 18; // high side row
  const yb = y0 + 58; // low side row
  const cxComp = x0 + 22;
  const xRight = x0 + 168;
  const pipeW = 0.55;
  const hp = tradeCompressorHp(eq.compressor.electricalKw);

  // Pipes first, components drawn over them.
  p.poly([[cxComp + 7, ya], [x0 + 50, ya]], AMBER, pipeW); // discharge
  p.poly([[x0 + 100, ya], [xRight, ya], [xRight, yb], [x0 + 114, yb]], INK, pipeW); // liquid
  p.poly([[x0 + 114, yb], [x0 + 100, yb]], OLIVE, pipeW); // expansion to evaporator
  p.poly([[x0 + 52, yb], [cxComp, yb], [cxComp, ya + 7]], OLIVE, pipeW); // suction

  // High side and low side divider.
  p.dashed(true);
  p.poly([[x0 + 42, y0 + 38], [x0 + 107, y0 + 38], [x0 + 107, y0 + 78]], MUTED, 0.25);
  p.dashed(false);
  p.text('High Side', x0 + 105, y0 + 36.6, 7, AMBER, 'bold', 'right');
  p.text('Low Side', x0 + 105, y0 + 42, 7, OLIVE, 'bold', 'right');

  // Compressor
  p.circle(cxComp, ya, 7);
  p.text('C', cxComp, ya + 1.4, 9, INK, 'bold', 'center');
  p.text('Compressor', cxComp, y0 + 3.5, 7, INK, 'bold', 'center');
  p.text(hp, cxComp, y0 + 7.2, 7, MUTED, 'normal', 'center');

  // Condenser with fins drawn as a zigzag
  p.rect(x0 + 50, ya - 9, 50, 18);
  const zig: Array<[number, number]> = [];
  for (let i = 0; i <= 10; i += 1) zig.push([x0 + 54 + i * 4.2, ya + (i % 2 === 0 ? -5 : 5)]);
  p.poly(zig, INK, 0.3);
  p.text('Condenser', x0 + 75, y0 + 3.5, 7, INK, 'bold', 'center');
  p.text(`${eq.condenser.heatRejectionKw.toFixed(1)} kW + fan`, x0 + 75, y0 + 7.2, 7, MUTED, 'normal', 'center');

  // Receiver
  p.rect(x0 + 119, ya - 4, 14, 8);
  p.text('Receiver', x0 + 126, ya - 6, 7, INK, 'normal', 'center');

  // Filter drier, sight glass, expansion valve along the liquid line
  p.rect(x0 + 145.5, yb - 2.5, 9, 5);
  p.line(x0 + 145.5, yb + 2.5, x0 + 154.5, yb - 2.5, INK, 0.3);
  p.text('Filter Drier', x0 + 150, yb - 4.8, 7, INK, 'normal', 'center');
  p.circle(x0 + 136, yb, 2.6);
  p.line(x0 + 134.4, yb, x0 + 137.6, yb, INK, 0.3);
  p.text('Sight Glass', x0 + 136, yb + 7, 7, INK, 'normal', 'center');
  doc.setFillColor(...OFFWHITE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.35);
  doc.triangle(x0 + 114, yb - 3.2, x0 + 114, yb + 3.2, x0 + 118, yb, 'FD');
  doc.triangle(x0 + 122, yb - 3.2, x0 + 122, yb + 3.2, x0 + 118, yb, 'FD');
  p.text('Expansion Valve', x0 + 118, yb - 5.2, 7, INK, 'normal', 'center');

  // Evaporator with fins
  p.rect(x0 + 52, yb - 9, 48, 18);
  for (let i = 1; i < 12; i += 1) p.line(x0 + 52 + i * 4, yb - 9, x0 + 52 + i * 4, yb + 9, INK, 0.2);
  p.text('Evaporator', x0 + 76, yb + 13.5, 7, INK, 'bold', 'center');
  p.text(`${eq.evaporator.capacityKw.toFixed(1)} kW · ${Math.round(eq.evaporator.airflowM3h).toLocaleString('en-US')} m³/h`, x0 + 76, yb + 17, 7, MUTED, 'normal', 'center');

  // Flow arrows
  p.arrow(x0 + 40, ya, x0 + 49.5, ya, AMBER);
  p.arrow(x0 + 106, ya, x0 + 117, ya, INK);
  p.arrow(xRight, ya + 12, xRight, ya + 22, INK);
  p.arrow(x0 + 112, yb, x0 + 102, yb, OLIVE);
  p.arrow(x0 + 46, yb, x0 + 36, yb, OLIVE);
  p.arrow(cxComp, yb - 8, cxComp, yb - 18, OLIVE);

  // Line names and sizes
  p.text('Discharge', x0 + 39.5, ya - 2.2, 7, AMBER, 'bold', 'center');
  p.text(eq.lines.discharge.size, x0 + 39.5, ya + 4.4, 7, MUTED, 'normal', 'center');
  p.text('Liquid', x0 + 150, ya - 2.2, 7, INK, 'bold', 'center');
  p.text(eq.lines.liquid.size, x0 + 150, ya + 4.4, 7, MUTED, 'normal', 'center');
  p.text('Suction', cxComp + 3, y0 + 31, 7, OLIVE, 'bold');
  p.text(eq.lines.suction.size, cxComp + 3, y0 + 34.6, 7, MUTED, 'normal');

  p.text(
    `${refrigerant}  ·  Evaporating ${eq.evaporatingC.toFixed(0)}°C  ·  Condensing ${eq.condensingC.toFixed(0)}°C  ·  Arrows show refrigerant flow`,
    x0, y0 + 83, 8, MUTED,
  );
  return 86;
}

export interface WiringOptions {
  compressorElectricalKw: number;
  /** Adds the defrost timer and heater rung. */
  defrost: boolean;
}

/** Indicative power and control wiring: isolator to compressor and fan, then a ladder of control rungs. */
export function drawWiringDiagram(doc: jsPDF, font: string, x0: number, y0: number, opts: WiringOptions): number {
  const p = pen(doc, font);
  const threePhase = Number.parseFloat(tradeCompressorHp(opts.compressorElectricalKw)) >= 5;
  const hp = tradeCompressorHp(opts.compressorElectricalKw);
  const top = y0 + 11;
  const xN = x0 + 10;
  const xs = threePhase ? [x0 + 20, x0 + 28, x0 + 36] : [x0 + 24];
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const labelX = Math.max(...xs) + 7;
  const yQ = top + 8;
  const yF = top + 20;
  const yK = top + 32;
  const yO = top + 46;
  const yM = top + 62;
  const yNbus = top + 82;
  const xFan = x0 + 66;
  const half = 3;

  p.text('Power Circuit', x0, y0 + 3.5, 8, INK, 'bold');
  p.text('Control Circuit', x0 + 106, y0 + 3.5, 8, INK, 'bold');
  p.line(x0 + 100, y0, x0 + 100, y0 + 97, BORDER, 0.3);

  // Supply labels and conductors
  p.text('N', xN, y0 + 9, 7.5, MUTED, 'bold', 'center');
  xs.forEach((x, i) => p.text(threePhase ? `L${i + 1}` : 'L', x, y0 + 9, 7.5, MUTED, 'bold', 'center'));
  p.line(xN, top, xN, yNbus, MUTED, 0.45);
  const parts = [yQ, yF, yK, yO];
  xs.forEach((x) => {
    let from = top;
    parts.forEach((yc) => { p.line(x, from, x, yc - half); from = yc + half; });
    if (!threePhase) p.line(x, from, x, yM - 6);
  });

  // Isolator, MCB, contactor, overload on every live conductor
  xs.forEach((x) => {
    [yQ, yK].forEach((yc) => {
      p.line(x, yc + half, x + 2.2, yc - 2.2);
      p.circle(x, yc - half, 0.5, INK);
    });
    [yF].forEach((yc) => {
      p.rect(x - 1.5, yc - half, 3, 2 * half);
      p.line(x, yc - half, x, yc + half, INK, 0.25);
    });
    p.rect(x - 2.2, yO - half, 4.4, 2 * half);
    p.line(x - 2.2, yO + 1.4, x + 2.2, yO - 1.4, INK, 0.3);
  });
  p.dashed(true);
  if (threePhase) [yQ, yK].forEach((yc) => p.line(xs[0] + 1, yc, xs[2] + 1, yc, MUTED, 0.25));
  p.dashed(false);
  const lab = (code: string, name: string, yc: number) => {
    p.text(code, labelX, yc + 1, 7.5, INK, 'bold');
    p.text(name, labelX + 7, yc + 1, 7, MUTED);
  };
  lab('Q1', 'Isolator', yQ);
  lab('F1', 'MCB / Fuse', yF);
  lab('K1', 'Contactor', yK);
  lab('OL', 'Overload', yO);

  // Compressor motor
  const r = 6;
  xs.forEach((x) => {
    if (threePhase) {
      const px = cx + (x - cx) * 0.45;
      const py = yM - Math.sqrt(r * r - (px - cx) ** 2);
      p.poly([[x, yO + half], [x, yO + 8], [px, py]]);
    } else {
      p.line(x, yO + half, x, yM - r);
    }
  });
  p.circle(cx, yM, r);
  p.text('M', cx, yM + 1.6, 9, INK, 'bold', 'center');
  if (!threePhase) p.poly([[xN, yM], [cx - r, yM]]);
  p.text('M1 Compressor', cx, yM + 11, 7, INK, 'bold', 'center');
  p.text(hp, cx, yM + 14.4, 7, MUTED, 'normal', 'center');

  // Condenser fan tapped from the live side after K1, returned on N
  const xTap = Math.max(...xs);
  p.poly([[xTap, yK + 7], [xFan, yK + 7], [xFan, yM - r]]);
  p.circle(xTap, yK + 7, 0.6, INK);
  p.circle(xFan, yM, r);
  p.text('M', xFan, yM + 1.6, 9, INK, 'bold', 'center');
  p.poly([[xN, yNbus], [xFan, yNbus], [xFan, yM + r]]);
  p.text('M2 Condenser Fan', xFan + r + 2, yM + 1, 7, INK, 'bold');

  // Control ladder
  const cL = x0 + 108;
  const cN = x0 + 172;
  const rung1 = top + 10;
  const rung2 = top + 32;
  const rung3 = top + 54;
  const lastRung = opts.defrost ? rung3 : rung2;
  const railBottom = lastRung + 12;
  p.line(cL, top, cL, railBottom, MUTED, 0.45);
  p.line(cN, top, cN, railBottom, MUTED, 0.45);
  p.text(threePhase ? 'L1' : 'L', cL, y0 + 9, 7.5, MUTED, 'bold', 'center');
  p.text('N', cN, y0 + 9, 7.5, MUTED, 'bold', 'center');

  // Switch contact on a rung, centred at x. Normally closed contacts get a bar across the blade.
  const contact = (x: number, y: number, code: string, normallyClosed = false) => {
    p.line(x - 5, y, x - 2.5, y);
    p.line(x + 2.5, y, x + 5, y);
    p.circle(x - 2.5, y, 0.5, INK);
    p.circle(x + 2.5, y, 0.5, INK);
    p.line(x - 2.5, y, x + 2.2, y - 3.2);
    if (normallyClosed) p.line(x - 1.2, y - 3.2, x + 3.2, y - 0.2, INK, 0.25);
    p.text(code, x, y + 5.6, 7.5, INK, 'bold', 'center');
  };
  const motor = (x: number, y: number, code: string) => {
    p.circle(x, y, 4.2);
    p.text('M', x, y + 1.3, 7.5, INK, 'bold', 'center');
    p.text(code, x, y + 8.4, 7.5, INK, 'bold', 'center');
  };
  const fuse = (x: number, y: number, code: string) => {
    p.rect(x - 3, y - 1.5, 6, 3);
    p.line(x - 5, y, x - 3, y);
    p.line(x + 3, y, x + 5, y);
    p.text(code, x, y + 5.6, 7.5, INK, 'bold', 'center');
  };

  // Rung 1: thermostat, pressure switch, overload auxiliary, contactor coil
  const xTH = cL + 12;
  const xPS = cL + 26;
  const xOL = cL + 40;
  const xK = cL + 56;
  p.line(cL, rung1, cL + 7, rung1);
  contact(xTH, rung1, 'TH');
  p.line(xTH + 5, rung1, xPS - 5, rung1);
  contact(xPS, rung1, 'PS');
  p.line(xPS + 5, rung1, xOL - 5, rung1);
  contact(xOL, rung1, 'OL', true);
  p.line(xOL + 5, rung1, xK - 4.2, rung1);
  p.circle(xK, rung1, 4.2);
  p.text('K1', xK, rung1 + 1.3, 7.5, INK, 'bold', 'center');
  p.line(xK + 4.2, rung1, cN, rung1);

  // Rung 2: evaporator fan
  p.line(cL, rung2, xK - 4.2 - 14, rung2);
  fuse(xK - 18, rung2, 'F2');
  p.line(xK - 13, rung2, xK - 4.2, rung2);
  motor(xK, rung2, 'M3');
  p.line(xK + 4.2, rung2, cN, rung2);

  // Rung 3: defrost timer contact and heater
  if (opts.defrost) {
    p.line(cL, rung3, xPS - 5, rung3);
    contact(xPS, rung3, 'DT');
    p.line(xPS + 5, rung3, xK - 5, rung3);
    p.rect(xK - 5, rung3 - 2, 10, 4);
    p.text('DH', xK, rung3 + 5.6, 7.5, INK, 'bold', 'center');
    p.line(xK + 5, rung3, cN, rung3);
  }

  // Legend
  const items: Array<[string, string]> = [
    ['Q1', 'Isolator'], ['F1', 'MCB / Fuse (Power)'], ['K1', 'Contactor And Coil'], ['OL', 'Thermal Overload And Aux Contact'],
    ['M1', 'Compressor Motor'], ['M2', 'Condenser Fan Motor'], ['M3', 'Evaporator Fan Motor'], ['F2', 'Fan Circuit Fuse'],
    ['TH', 'Thermostat'], ['PS', 'HP/LP Pressure Switch'],
  ];
  if (opts.defrost) items.push(['DT', 'Defrost Timer'], ['DH', 'Defrost Heater']);
  const ly = y0 + 102;
  p.line(x0, ly - 4, x0 + 178, ly - 4, BORDER, 0.3);
  p.text('Legend', x0, ly, 7.5, INK, 'bold');
  const colW = 178 / 3;
  items.forEach(([code, name], i) => {
    const lx = x0 + (i % 3) * colW;
    const yy = ly + 4.5 + Math.floor(i / 3) * 4.2;
    p.text(code, lx, yy, 7, INK, 'bold');
    p.text(name, lx + 7, yy, 7, MUTED);
  });
  const legendRows = Math.ceil(items.length / 3);
  const endY = ly + 4.5 + (legendRows - 1) * 4.2 + 5;
  p.text(
    threePhase ? 'Three-phase supply shown (compressor 5 hp or larger).' : 'Single-phase supply shown (compressor under 5 hp).',
    x0, endY, 7, MUTED,
  );
  return endY - y0 + 5;
}

export interface PipingOptions {
  roomTempC: number;
  roomLabel: string;
}

const INSUL: Rgb = [196, 191, 185];

/** Physical installation sketch: cold room with fan coil, wall sleeve and outdoor condensing unit. */
export function drawPipingDiagram(doc: jsPDF, font: string, x0: number, y0: number, eq: EquipmentSelection, opts: PipingOptions): number {
  const p = pen(doc, font);
  const hp = tradeCompressorHp(eq.compressor.electricalKw);
  const ins = suctionInsulation(opts.roomTempC);
  const wallL = x0 + 72;
  const wallR = x0 + 80;
  const ySuc = y0 + 16;
  const yLiq = y0 + 42;
  const yFloor = y0 + 62;
  const yDrain = y0 + 55;
  const unitX = x0 + 138;
  const heater = opts.roomTempC < 2;

  // Room and wall
  p.rect(x0, y0, wallL - x0, yFloor - y0, null, INK, 0.5);
  p.rect(wallL, y0, wallR - wallL, yFloor - y0, OFFWHITE, INK, 0.5);
  for (let yy = y0 + 4; yy < yFloor; yy += 4) p.line(wallL, yy + 4 > yFloor ? yFloor : yy + 4, wallR, yy, MUTED, 0.2);
  p.line(wallR, yFloor, x0 + 178, yFloor, INK, 0.5);
  p.text(opts.roomLabel, x0 + 2, yFloor + 4.5, 7, MUTED);

  // Pipes: insulation first, then the copper on top
  const suction: Array<[number, number]> = [[x0 + 60, ySuc], [x0 + 80, ySuc], [x0 + 146, ySuc + 1.2], [x0 + 146, y0 + 25]];
  p.poly(suction, INSUL, 2.6);
  p.poly(suction, OLIVE, 0.6);
  const liquid: Array<[number, number]> = [[unitX, yLiq], [x0 + 44, yLiq], [x0 + 44, y0 + 23]];
  p.poly(liquid, INK, 0.55);
  const drain: Array<[number, number]> = [[x0 + 28, y0 + 23], [x0 + 28, yDrain], [x0 + 88, yDrain]];
  p.poly(drain, MUTED, 0.45);
  if (heater) {
    p.dashed(true);
    p.poly([[x0 + 30, y0 + 25], [x0 + 30, yDrain - 2], [x0 + 88, yDrain - 2]], AMBER, 0.3);
    p.dashed(false);
  }
  p.arrow(x0 + 84, yDrain, x0 + 90, yDrain, MUTED);

  // Wall sleeve around the suction and liquid lines
  p.rect(wallL - 1, ySuc - 3.2, wallR - wallL + 2, 6.4, null, INK, 0.3);
  p.rect(wallL - 1, yLiq - 2.2, wallR - wallL + 2, 4.4, null, INK, 0.3);
  p.text('Wall Sleeve', wallR + 5, y0 + 4.5, 7, INK);
  p.line(wallR + 4, y0 + 5.4, wallR, ySuc - 3.4, MUTED, 0.25);

  // Evaporator (fan coil) high on the inside wall
  p.rect(x0 + 18, y0 + 10, 42, 13);
  for (let i = 1; i < 10; i += 1) p.line(x0 + 18 + i * 4.2, y0 + 10, x0 + 18 + i * 4.2, y0 + 23, INK, 0.2);
  p.text('Evaporator (Fan Coil)', x0 + 39, y0 + 7.5, 7, INK, 'bold', 'center');
  p.line(x0 + 60, ySuc, x0 + 64, ySuc, OLIVE, 0.6);

  // Thermostatic expansion valve, sensing bulb and capillary
  doc.setFillColor(...OFFWHITE);
  doc.setDrawColor(...INK);
  doc.setLineWidth(0.35);
  doc.triangle(x0 + 41.6, y0 + 33, x0 + 46.4, y0 + 33, x0 + 44, y0 + 36.5, 'FD');
  doc.triangle(x0 + 41.6, y0 + 40, x0 + 46.4, y0 + 40, x0 + 44, y0 + 36.5, 'FD');
  p.text('TXV', x0 + 41, y0 + 37.5, 7, INK, 'normal', 'right');
  p.circle(x0 + 65, ySuc + 3.6, 1.1, INK);
  p.dashed(true);
  p.poly([[x0 + 65, ySuc + 4.7], [x0 + 65, y0 + 28], [x0 + 46.5, y0 + 28]], MUTED, 0.25);
  p.dashed(false);
  p.text('Sensing Bulb', x0 + 63, y0 + 26.2, 7, MUTED, 'normal', 'right');

  // Filter drier and sight glass on the liquid line near the evaporator
  p.rect(x0 + 50, yLiq - 2.5, 9, 5);
  p.line(x0 + 50, yLiq + 2.5, x0 + 59, yLiq - 2.5, INK, 0.3);
  p.text('Filter Drier', x0 + 54.5, yLiq - 4.2, 7, INK, 'normal', 'center');
  p.circle(x0 + 65, yLiq, 2.4);
  p.line(x0 + 63.6, yLiq, x0 + 66.4, yLiq, INK, 0.3);
  p.text('Sight Glass', x0 + 68.5, yLiq + 5, 7, INK, 'normal', 'right');

  // Drain label
  p.text('Condensate Drain', x0 + 33, yDrain + 3.6, 7, MUTED);
  if (heater) p.text('Heater tape (room below 2°C)', x0 + 33, yDrain - 3.2, 7, AMBER);

  // Riser trap detail
  p.rect(x0 + 92, y0 + 46, 44, 17, null, BORDER, 0.3);
  p.poly([[x0 + 94, y0 + 59], [x0 + 99, y0 + 59], [x0 + 99, y0 + 61.5], [x0 + 104, y0 + 61.5], [x0 + 104, y0 + 50]], INSUL, 2);
  p.poly([[x0 + 94, y0 + 59], [x0 + 99, y0 + 59], [x0 + 99, y0 + 61.5], [x0 + 104, y0 + 61.5], [x0 + 104, y0 + 50]], OLIVE, 0.5);
  p.text('Trap at base of', x0 + 107, y0 + 52.5, 7, INK);
  p.text('each riser over 3 m', x0 + 107, y0 + 56.5, 7, INK);
  p.text('Riser trap', x0 + 107, y0 + 60.5, 7, MUTED);

  // Outdoor condensing unit
  p.rect(unitX, y0 + 25, 38, yFloor - y0 - 25);
  p.circle(unitX + 19, y0 + 36, 7);
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI) / 3;
    p.line(unitX + 19 - 6.4 * Math.cos(a), y0 + 36 - 6.4 * Math.sin(a), unitX + 19 + 6.4 * Math.cos(a), y0 + 36 + 6.4 * Math.sin(a), INK, 0.25);
  }
  p.circle(unitX + 19, y0 + 53, 5);
  p.text('C', unitX + 19, y0 + 54.4, 8, INK, 'bold', 'center');
  p.text(`Condensing Unit, ${hp}`, unitX + 19, yFloor + 4.5, 7, INK, 'bold', 'center');

  // Line labels
  p.text(`Suction ${eq.lines.suction.size}`, x0 + 84, ySuc - 4, 7, OLIVE, 'bold');
  p.text(`Insulated ${ins.label}, fall 1:200 to compressor`, x0 + 84, ySuc + 7, 7, MUTED);
  p.text(`Liquid ${eq.lines.liquid.size}`, x0 + 84, yLiq - 3.2, 7, INK, 'bold');

  // Legend
  const ly = y0 + 74;
  const swatch = (x: number, color: Rgb, width: number, label: string, insulated = false, dash = false) => {
    if (insulated) p.line(x, ly - 1, x + 8, ly - 1, INSUL, 2.6);
    p.dashed(dash);
    p.line(x, ly - 1, x + 8, ly - 1, color, insulated ? 0.6 : 0.5);
    p.dashed(false);
    p.text(label, x + 10, ly, 7, MUTED);
    void width;
  };
  swatch(x0, OLIVE, 0.6, 'Suction, insulated', true);
  swatch(x0 + 42, INK, 0.5, 'Liquid');
  swatch(x0 + 66, MUTED, 0.5, 'Drain');
  swatch(x0 + 90, MUTED, 0.5, 'Capillary To Bulb', false, true);
  if (heater) swatch(x0 + 130, AMBER, 0.3, 'Heater Tape', false, true);
  p.text('Indicative installation sketch, not to scale. Keep the liquid line clear of hot surfaces.', x0, y0 + 79.5, 7, MUTED);
  return 84;
}

/** Cross-sections of the three lines drawn to a common scale, with the suction insulation ring. */
export function drawPipeSections(doc: jsPDF, font: string, x0: number, y0: number, eq: EquipmentSelection, roomTempC: number): number {
  const p = pen(doc, font);
  const ins = suctionInsulation(roomTempC);
  const lines = [
    { name: 'Suction', size: eq.lines.suction.size, color: OLIVE, insMm: ins.mm, note: `Insulated, ${ins.label}` },
    { name: 'Discharge', size: eq.lines.discharge.size, color: AMBER, insMm: 0, note: 'Bare, hot to touch' },
    { name: 'Liquid', size: eq.lines.liquid.size, color: INK, insMm: 0, note: 'Bare in cool spaces' },
  ];
  const maxR = Math.max(...lines.map((l) => pipeOdMm(l.size) / 2 + l.insMm));
  const scale = Math.min(0.7, 12 / maxR);
  const colW = 178 / 3;
  const cy = y0 + 13;
  lines.forEach((l, i) => {
    const cx = x0 + colW * i + colW / 2;
    const od = pipeOdMm(l.size);
    const rOut = (od / 2) * scale;
    const rIn = (od / 2 - pipeWallMm(od)) * scale;
    if (l.insMm > 0) p.circle(cx, cy, rOut + l.insMm * scale, INSUL, MUTED, 0.3);
    p.circle(cx, cy, rOut, AMBER, AMBER, 0.3);
    p.circle(cx, cy, rIn, OFFWHITE, AMBER, 0.2);
    p.text(`${l.name} ${l.size}`, cx, y0 + 29.5, 7, l.color, 'bold', 'center');
    p.text(`${od.toFixed(1)} mm OD. ${l.note}`, cx, y0 + 33.2, 7, MUTED, 'normal', 'center');
  });
  return 37;
}
