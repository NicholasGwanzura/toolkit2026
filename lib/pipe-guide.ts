// Indicative refrigerant pipe guidance shared by the sizing report and the equipment panel.
// General practice only: follow the equipment manufacturer and local codes.

// ACR copper tube outside diameter and wall, in mm, keyed by the labels used for line sizes.
const OD_MM: Record<string, number> = {
  '3/8"': 9.52, '1/2"': 12.7, '5/8"': 15.88, '3/4"': 19.05, '7/8"': 22.22, '1-1/8"': 28.58, '1-3/8"': 34.92,
  '1-5/8"': 41.28, '2-1/8"': 53.98, '2-5/8"': 66.68, '3-1/8"': 79.38, '3-5/8"': 92.08, '4-1/8"': 104.78,
};

export const pipeOdMm = (label: string): number => OD_MM[label] ?? 22.22;
export const pipeWallMm = (od: number): number => (od <= 22.5 ? 0.89 : od <= 36 ? 1.0 : od <= 42 ? 1.1 : od <= 55 ? 1.4 : 1.7);

/** Closed-cell elastomeric suction insulation: thickness to draw (mm) and the wording to print. */
export function suctionInsulation(roomTempC: number): { mm: number; label: string } {
  return roomTempC > 0 ? { mm: 13, label: '13 mm' } : { mm: 22, label: '19 to 25 mm' };
}

export const PIPE_MATERIAL = 'ACR copper tube, cleaned and capped (EN 12735-1 / ASTM B280). Hard-drawn straight lengths for runs, soft-annealed coil for small sizes up to 3/4".';
export const PIPE_JOINTS = 'Brazed with silver or phosphor-copper alloy while purging with dry nitrogen. Flare joints only at equipment that requires them.';
export const PIPE_TESTING = 'Pressure test with dry nitrogen, then evacuate to 500 microns (about 67 Pa) before charging.';

export function pipeTypeRows(roomTempC: number): Array<[string, string]> {
  const ins = suctionInsulation(roomTempC);
  return [
    ['Material', PIPE_MATERIAL],
    ['Joints', PIPE_JOINTS],
    ['Suction Insulation', `Closed-cell elastomeric, ${ins.label} for ${roomTempC > 0 ? 'chillers and cold rooms above 0°C' : 'freezers'}. UV-protected outdoors.`],
    ['Liquid Line', 'Insulate where it runs through hot spaces or roof voids.'],
    ['Supports', 'Clips every 1 to 1.5 m on horizontal runs, and at each bend.'],
    ['Testing', PIPE_TESTING],
  ];
}
