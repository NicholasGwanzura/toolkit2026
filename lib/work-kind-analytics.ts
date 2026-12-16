// Gas use split by the kind of work it was logged against: installation or servicing,
// nationally and per province. Pure functions; the API route supplies the rows. No 'use client'.

export type WorkKind = 'installation' | 'servicing';

export const NOT_RECORDED = 'Not recorded';

/** One gas log, joined to its planner job (if any) and to the technician who logged it. */
export interface WorkKindLogRow {
    actionType: string;
    refrigerant: string;
    kg: number;
    /** GWP stored on the log; the catalogue figure wins when there is one. */
    gwp: number | null;
    firstCharge: boolean;
    /** The linked planner job's newSystem flag, or null when the log has no job. */
    jobNewSystem: boolean | null;
    jobProvince: string | null;
    /** The province on the technician's account. */
    technicianProvince: string | null;
}

export interface WorkKindTotals {
    /** Gas charged or used on leak repairs: every log except recovery. */
    usedKg: number;
    /** t CO₂e of the gas used, where a GWP is on file. */
    usedTco2e: number;
    recoveredKg: number;
    logs: number;
}

export interface ProvinceWorkKind {
    province: string;
    installation: WorkKindTotals;
    servicing: WorkKindTotals;
}

export interface WorkKindAnalytics {
    national: Record<WorkKind, WorkKindTotals>;
    provinces: ProvinceWorkKind[];
    /** How each log was placed, so the page can say how much rests on the fallbacks. */
    basis: { fromJob: number; fromLog: number; provinceFromJob: number; provinceFromTechnician: number; provinceNotRecorded: number };
}

/**
 * A log linked to a planner job takes the job's work kind. Without a job, a first charge into a new
 * system is an installation; top-ups, leak repairs and recoveries are servicing.
 */
export function classifyWorkKind(row: Pick<WorkKindLogRow, 'jobNewSystem' | 'firstCharge'>): WorkKind {
    if (row.jobNewSystem !== null) return row.jobNewSystem ? 'installation' : 'servicing';
    return row.firstCharge ? 'installation' : 'servicing';
}

/** The job's site province first, then the technician's own province. */
export function provinceFor(row: Pick<WorkKindLogRow, 'jobProvince' | 'technicianProvince'>): string {
    return row.jobProvince?.trim() || row.technicianProvince?.trim() || NOT_RECORDED;
}

const isRecovery = (actionType: string) => actionType.trim().toLowerCase() === 'recovery';

const empty = (): WorkKindTotals => ({ usedKg: 0, usedTco2e: 0, recoveredKg: 0, logs: 0 });

const round = (n: number, digits: number) => {
    const f = 10 ** digits;
    return Math.round(n * f) / f;
};

function add(totals: WorkKindTotals, row: WorkKindLogRow, gwp: number | undefined) {
    const kg = Number.isFinite(row.kg) && row.kg > 0 ? row.kg : 0;
    totals.logs += 1;
    if (isRecovery(row.actionType)) {
        totals.recoveredKg += kg;
        return;
    }
    totals.usedKg += kg;
    if (gwp !== undefined && gwp > 0) totals.usedTco2e += (kg * gwp) / 1000;
}

function tidy(t: WorkKindTotals): WorkKindTotals {
    return { usedKg: round(t.usedKg, 3), usedTco2e: round(t.usedTco2e, 3), recoveredKg: round(t.recoveredKg, 3), logs: t.logs };
}

/**
 * Totals by work kind, nationally and for every province in `provinceOrder` (listed even at zero),
 * followed by any other province names found and finally "Not recorded" when it has logs.
 */
export function aggregateByWorkKind(
    rows: readonly WorkKindLogRow[],
    lookupGwp: (refrigerant: string) => number | undefined,
    provinceOrder: readonly string[] = [],
): WorkKindAnalytics {
    const national: Record<WorkKind, WorkKindTotals> = { installation: empty(), servicing: empty() };
    const byProvince = new Map<string, Record<WorkKind, WorkKindTotals>>();
    for (const name of provinceOrder) byProvince.set(name, { installation: empty(), servicing: empty() });
    const basis = { fromJob: 0, fromLog: 0, provinceFromJob: 0, provinceFromTechnician: 0, provinceNotRecorded: 0 };

    for (const row of rows) {
        const kind = classifyWorkKind(row);
        const province = provinceFor(row);
        const gwp = lookupGwp(row.refrigerant) ?? (row.gwp !== null && Number.isFinite(row.gwp) ? row.gwp : undefined);

        if (row.jobNewSystem !== null) basis.fromJob += 1; else basis.fromLog += 1;
        if (row.jobProvince?.trim()) basis.provinceFromJob += 1;
        else if (province !== NOT_RECORDED) basis.provinceFromTechnician += 1;
        else basis.provinceNotRecorded += 1;

        add(national[kind], row, gwp);
        // Match the canonical spelling regardless of case, so "harare" joins "Harare".
        const key = provinceOrder.find((p) => p.toLowerCase() === province.toLowerCase()) ?? province;
        if (!byProvince.has(key)) byProvince.set(key, { installation: empty(), servicing: empty() });
        add(byProvince.get(key)![kind], row, gwp);
    }

    const known = new Set(provinceOrder);
    const extras = [...byProvince.keys()].filter((p) => !known.has(p) && p !== NOT_RECORDED).sort((a, b) => a.localeCompare(b));
    const order = [...provinceOrder, ...extras, ...(byProvince.has(NOT_RECORDED) ? [NOT_RECORDED] : [])];

    return {
        national: { installation: tidy(national.installation), servicing: tidy(national.servicing) },
        provinces: order.map((province) => {
            const t = byProvince.get(province)!;
            return { province, installation: tidy(t.installation), servicing: tidy(t.servicing) };
        }),
        basis,
    };
}
