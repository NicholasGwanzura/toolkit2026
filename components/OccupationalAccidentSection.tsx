'use client';

import React, { useMemo, useState } from 'react';
import { ReviewModal } from '@/components/admin/ReviewModal';
import {
    ArrowLeft,
    ArrowRight,
    ChevronDown,
    ClipboardCheck,
    Download,
    Eye,
    FileWarning,
    Filter,
    Info,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { OccupationalAccident, RootCauseCategories, SeverityCategories } from '../types';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { submitAccidentInvestigation, useOccupationalAccidents } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { MIN_INCIDENT_DESCRIPTION, useIncidentQueue } from '@/lib/incident-queue';
import { WaitingToSync } from '@/components/field-toolkit/WaitingToSync';
import { useToast } from '@/components/ui/Toast';
import { controlClass } from '@/components/ui/field-styles';
import { BADGE_SIZE, COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { Drawer } from '@/components/ui/Drawer';
import { Modal } from '@/components/ui/Modal';
import { Steps } from '@/components/ui/Steps';
import { DetailList } from '@/components/ui/DetailList';
import { EmptyState } from '@/components/ui/EmptyState';
import { Checkbox, FieldGrid, Input, Select, Textarea } from '@/components/ui/Field';

type InvestigationStatus = 'Open' | 'Under Investigation' | 'Closed';

interface InvestigationData {
    rootCause: keyof typeof RootCauseCategories;
    investigationDate: string;
    investigatorName: string;
    correctiveActions: string;
    preventiveMeasures: string;
    status: InvestigationStatus;
}

interface OccupationalAccidentSectionProps {
    isAdmin?: boolean;
}

export type IncidentPeriod = 'all' | '7d' | '30d' | '90d' | 'year';

export const INCIDENT_PERIODS: { value: IncidentPeriod; label: string }[] = [
    { value: 'all', label: 'All Time' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 3 Months' },
    { value: 'year', label: 'This Year' },
];

/** Whether an incident date (YYYY-MM-DD or ISO) falls in the chosen period, counted back from now. */
export function withinPeriod(date: string, period: IncidentPeriod, now: Date = new Date()): boolean {
    if (period === 'all') return true;
    const when = new Date(date);
    if (Number.isNaN(when.getTime())) return false;
    if (period === 'year') return when.getFullYear() === now.getFullYear() && when <= now;
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));
    return when >= from && when <= now;
}

const INCIDENT_STEPS = [
    { id: 'what', label: 'What Happened' },
    { id: 'refrigerant', label: 'Refrigerant and Notification' },
    { id: 'review', label: 'Review' },
] as const;

const severityOrder: Record<OccupationalAccident['severity'], number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
};

const severityStyles: Record<OccupationalAccident['severity'], string> = {
    Critical: 'border-red-200 bg-red-50 text-red-700',
    High: 'border-[#B45309]/30 bg-[#FEF3C7] text-[#92400E]',
    Medium: 'border-amber-200 bg-amber-50 text-amber-700',
    Low: 'border-[#7A6A54]/30 bg-[#F1ECE4] text-[#5C4F3C]',
};

function emptyInvestigation(): InvestigationData {
    return {
        rootCause: 'NEGLIGENCE',
        investigationDate: new Date().toISOString().split('T')[0],
        investigatorName: '',
        correctiveActions: '',
        preventiveMeasures: '',
        status: 'Open',
    };
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value));
}

function accidentStatus(accident: OccupationalAccident): InvestigationStatus {
    return accident.status ?? 'Open';
}

function getRegionForAccident(accident: OccupationalAccident) {
    const haystack = `${accident.jobSite} ${accident.clientName}`.toLowerCase();

    for (const province of ZIMBABWE_PROVINCES) {
        if (haystack.includes(province.name.toLowerCase())) return province.name;
        const district = province.districts.find(item => haystack.includes(item.toLowerCase()));
        if (district) return province.name;
    }

    return 'Other';
}

function investigationFromAccident(accident: OccupationalAccident): InvestigationData {
    return {
        rootCause: (accident.rootCause as keyof typeof RootCauseCategories) || 'NEGLIGENCE',
        investigationDate: accident.investigationDate || new Date().toISOString().split('T')[0],
        investigatorName: accident.investigatorName || '',
        correctiveActions: accident.correctiveActions || '',
        preventiveMeasures: accident.preventiveMeasures || '',
        status: accidentStatus(accident),
    };
}

export default function OccupationalAccidentSection({ isAdmin = false }: OccupationalAccidentSectionProps) {
    const { success, error: toastError } = useToast();
    const { data: accidents = [] } = useOccupationalAccidents();
    const [showForm, setShowForm] = useState(false);
    const [formStep, setFormStep] = useState(0);
    const [formErrors, setFormErrors] = useState<IncidentFormErrors>({});
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const { user } = useAuth();
    const queue = useIncidentQueue(user?.id);
    const [isInvestigating, setIsInvestigating] = useState(false);
    const [selectedAccident, setSelectedAccident] = useState<OccupationalAccident | null>(null);
    const [closing, setClosing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRegion, setSelectedRegion] = useState('all');
    const [selectedSeverity, setSelectedSeverity] = useState<'all' | OccupationalAccident['severity']>('all');
    const [selectedStatus, setSelectedStatus] = useState<'all' | InvestigationStatus>('all');
    const [selectedPeriod, setSelectedPeriod] = useState<IncidentPeriod>('all');
    const [investigationData, setInvestigationData] = useState<InvestigationData>(emptyInvestigation);
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        jobSite: '',
        clientName: '',
        severity: 'Medium' as OccupationalAccident['severity'],
        description: '',
        refrigerantInvolved: '',
        nearMissFlag: false,
        nouNotified: false,
    });

    const filteredAccidents = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();

        return accidents
            .filter(accident => {
                const region = getRegionForAccident(accident);
                const status = accidentStatus(accident);
                const matchesSearch =
                    !term ||
                    [
                        accident.jobSite,
                        accident.clientName,
                        accident.description,
                        accident.technicianName,
                        accident.refrigerantInvolved,
                        region,
                    ]
                        .join(' ')
                        .toLowerCase()
                        .includes(term);

                return (
                    matchesSearch &&
                    (selectedRegion === 'all' || region === selectedRegion) &&
                    (selectedSeverity === 'all' || accident.severity === selectedSeverity) &&
                    (selectedStatus === 'all' || status === selectedStatus) &&
                    withinPeriod(accident.date, selectedPeriod)
                );
            })
            .sort((a, b) => {
                const severityDelta = severityOrder[a.severity] - severityOrder[b.severity];
                if (severityDelta !== 0) return severityDelta;
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            });
    }, [accidents, searchTerm, selectedRegion, selectedSeverity, selectedStatus, selectedPeriod]);

    const summary = useMemo(() => {
        const open = filteredAccidents.filter(item => accidentStatus(item) !== 'Closed');
        return {
            total: filteredAccidents.length,
            urgent: filteredAccidents.filter(item => item.severity === 'Critical' || item.severity === 'High').length,
            open: open.length,
            nearMisses: filteredAccidents.filter(item => item.nearMissFlag).length,
            nouNotified: filteredAccidents.filter(item => item.nouNotified).length,
        };
    }, [filteredAccidents]);

    const newestOpen = filteredAccidents.filter(item => accidentStatus(item) !== 'Closed').slice(0, 8);

    function validateWhatHappened(): boolean {
        const errors: IncidentFormErrors = {};
        if (!formData.date) errors.date = 'Enter the incident date.';
        if (!formData.jobSite.trim()) errors.jobSite = 'Enter the job site or location.';
        if (!formData.clientName.trim()) errors.clientName = 'Enter the client or site owner.';
        if (formData.description.trim().length < MIN_INCIDENT_DESCRIPTION) {
            errors.description = `Add at least ${MIN_INCIDENT_DESCRIPTION} characters describing what happened.`;
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    }

    function openForm() {
        setFormStep(0);
        setFormErrors({});
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
    }

    function goNext() {
        if (formStep === 0 && !validateWhatHappened()) return;
        setFormErrors({});
        setFormStep(step => Math.min(step + 1, INCIDENT_STEPS.length - 1));
    }

    function handleSubmit() {
        if (!validateWhatHappened()) {
            setFormStep(0);
            toastError(`Add at least ${MIN_INCIDENT_DESCRIPTION} characters describing what happened.`);
            return;
        }

        // Saved on this device first. It sends now if online, otherwise when the connection returns.
        queue.submit({
            date: formData.date,
            jobSite: formData.jobSite.trim(),
            clientName: formData.clientName.trim(),
            severity: formData.severity,
            description: formData.description.trim(),
            refrigerantInvolved: formData.refrigerantInvolved.trim() || undefined,
            nearMissFlag: formData.nearMissFlag,
            nouNotified: formData.nouNotified,
        });
        success(navigator.onLine ? 'Incident report saved. Sending it now.' : 'Incident report saved on this device. It will send when you are back online.');
        setShowForm(false);
        setFormStep(0);
        setFormData({
            date: new Date().toISOString().split('T')[0],
            jobSite: '',
            clientName: '',
            severity: 'Medium',
            description: '',
            refrigerantInvolved: '',
            nearMissFlag: false,
            nouNotified: false,
        });
    }

    async function handleInvestigationSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedAccident) return;
        if (
            investigationData.status === 'Closed' &&
            (!investigationData.investigatorName.trim() ||
                !investigationData.correctiveActions.trim() ||
                !investigationData.preventiveMeasures.trim())
        ) {
            toastError('Add investigator, corrective actions, and preventive measures before closing.');
            return;
        }

        // Closing an open accident goes through the shared review modal so the reason is recorded.
        if (investigationData.status === 'Closed' && selectedAccident.status !== 'Closed') {
            setClosing(true);
            return;
        }
        await saveInvestigation(investigationData.status);
    }

    async function saveInvestigation(status: InvestigationStatus, reason?: string) {
        if (!selectedAccident) return;
        setIsInvestigating(true);
        try {
            await submitAccidentInvestigation(selectedAccident.id, {
                ...investigationData,
                status,
                investigatorName: investigationData.investigatorName.trim(),
                correctiveActions: investigationData.correctiveActions.trim(),
                preventiveMeasures: investigationData.preventiveMeasures.trim(),
                reason,
            });
            success('Investigation report saved.');
            setSelectedAccident(null);
            setClosing(false);
        } catch (err) {
            toastError(err instanceof Error ? err.message : 'Failed to save investigation report.');
        } finally {
            setIsInvestigating(false);
        }
    }

    async function exportPDF() {
        const { jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text('HEVACRAZ Occupational Accident Triage Report', 14, 18);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleString('en-GB')}`, 14, 26);
        doc.text(`Filtered incidents: ${filteredAccidents.length}`, 14, 32);

        autoTable(doc, {
            startY: 42,
            head: [['Date', 'Severity', 'Status', 'Region', 'Site', 'Client', 'Reported By', 'NOU']],
            body: filteredAccidents.map(accident => [
                accident.date,
                accident.severity,
                accidentStatus(accident),
                getRegionForAccident(accident),
                accident.jobSite,
                accident.clientName,
                accident.technicianName,
                accident.nouNotified ? 'Yes' : 'No',
            ]),
            headStyles: { fillColor: [44, 36, 32] },
        });

        doc.save(`occupational-accidents-${Date.now()}.pdf`);
    }

    function openInvestigation(accident: OccupationalAccident) {
        setSelectedAccident(accident);
        setInvestigationData(investigationFromAccident(accident));
    }

    const filterCount =
        (selectedSeverity !== 'all' ? 1 : 0) +
        (selectedPeriod !== 'all' ? 1 : 0) +
        (isAdmin && selectedRegion !== 'all' ? 1 : 0) +
        (isAdmin && selectedStatus !== 'all' ? 1 : 0);
    const periodLabel = INCIDENT_PERIODS.find(option => option.value === selectedPeriod)?.label ?? '';
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (selectedSeverity !== 'all') chips.push({ key: 'severity', label: `Severity: ${selectedSeverity}`, clear: () => setSelectedSeverity('all') });
    if (selectedPeriod !== 'all') chips.push({ key: 'period', label: `Time: ${periodLabel}`, clear: () => setSelectedPeriod('all') });
    if (isAdmin && selectedRegion !== 'all') chips.push({ key: 'region', label: `Region: ${selectedRegion}`, clear: () => setSelectedRegion('all') });
    if (isAdmin && selectedStatus !== 'all') chips.push({ key: 'status', label: `Status: ${selectedStatus}`, clear: () => setSelectedStatus('all') });

    function clearFilters() {
        setSearchTerm('');
        setSelectedRegion('all');
        setSelectedSeverity('all');
        setSelectedStatus('all');
        setSelectedPeriod('all');
    }

    const reportButton = (
        <button
            type="button"
            onClick={openForm}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 border border-[#1C1917] bg-[#1C1917] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-1 sm:w-auto"
        >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Report Incident
        </button>
    );

    const totalSteps = INCIDENT_STEPS.length;
    const isLastStep = formStep === totalSteps - 1;

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-[#1C1917]">{isAdmin ? 'Incident Reports' : 'My Incident Reports'}</h2>
                    <p className="mt-0.5 text-sm text-[#57534E]">
                        {isAdmin
                            ? 'Triage accidents and near misses, and track open investigations.'
                            : 'Log accidents and near misses on site, including any refrigerant involved.'}
                    </p>
                </div>
                <div className="flex gap-2 sm:shrink-0">
                    {isAdmin && accidents.length > 0 && (
                        <button type="button" onClick={exportPDF} className={`${COMPACT_BUTTON} h-8 flex-1 sm:flex-none`}>
                            <Download className={COMPACT_ICON} aria-hidden="true" />
                            Export
                        </button>
                    )}
                    {!isAdmin && reportButton}
                </div>
            </div>

            {isAdmin && (
                <div className="grid grid-cols-2 gap-px border border-[#E5E0DB] bg-[#E5E0DB] sm:grid-cols-3 lg:grid-cols-5">
                    <SummaryTile label="Incidents" value={summary.total} />
                    <SummaryTile label="Critical / High" value={summary.urgent} />
                    <SummaryTile label="Open Cases" value={summary.open} />
                    <SummaryTile label="Near Misses" value={summary.nearMisses} />
                    <SummaryTile label="NOU Notified" value={summary.nouNotified} />
                </div>
            )}

            {!isAdmin && (queue.items.length > 0 || queue.storageProblem) && (
                <WaitingToSync
                    label="Incident Reports"
                    items={queue.items.map(item => ({ ref: item.ref, title: item.payload.jobSite, detail: `${item.payload.severity}, ${item.payload.clientName}`, savedAt: item.savedAt, problem: queue.failed[item.ref] }))}
                    isOnline={queue.isOnline}
                    syncing={queue.syncing}
                    storageProblem={queue.storageProblem}
                    onRetry={queue.retry}
                    onRetryItem={queue.retryFailed}
                    onDiscard={queue.discard}
                />
            )}

            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
                        <input
                            type="search"
                            aria-label="Search incidents"
                            value={searchTerm}
                            onChange={event => setSearchTerm(event.target.value)}
                            placeholder="Search site, client, refrigerant"
                            className={controlClass('input', { size: 'sm', className: 'pl-8 pr-2.5' })}
                        />
                    </div>
                    <button
                        type="button"
                        aria-expanded={filtersOpen}
                        aria-controls="incident-filters"
                        onClick={() => setFiltersOpen(open => !open)}
                        className={`${COMPACT_BUTTON} ${filtersOpen ? 'border-[#1C1917]' : ''}`}
                    >
                        <Filter className={COMPACT_ICON} aria-hidden="true" />
                        Filters
                        {filterCount > 0 && (
                            <span className="bg-[#1C1917] px-1 font-mono text-[11px] leading-4 text-white">{filterCount}</span>
                        )}
                    </button>
                </div>

                {filtersOpen && (
                    <div id="incident-filters" className="grid grid-cols-2 gap-3 border border-[#E5E0DB] bg-[#F7F4EF] p-3 lg:grid-cols-4">
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-[#78716C]">Severity</span>
                                <button
                                    type="button"
                                    onClick={() => setGuideOpen(true)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] underline-offset-2 hover:text-[#1C1917] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
                                >
                                    <Info className="h-3 w-3" aria-hidden="true" />
                                    Guide
                                </button>
                            </div>
                            <select
                                aria-label="Severity"
                                value={selectedSeverity}
                                onChange={event => setSelectedSeverity(event.target.value as 'all' | OccupationalAccident['severity'])}
                                className={`${controlClass('select', { size: 'sm' })} mt-1`}
                            >
                                {['all', 'Critical', 'High', 'Medium', 'Low'].map(option => (
                                    <option key={option} value={option}>{option === 'all' ? 'All Severities' : option}</option>
                                ))}
                            </select>
                        </div>
                        <label className="block">
                            <span className="text-xs font-medium text-[#78716C]">Time</span>
                            <select
                                value={selectedPeriod}
                                onChange={event => setSelectedPeriod(event.target.value as IncidentPeriod)}
                                className={`${controlClass('select', { size: 'sm' })} mt-1`}
                            >
                                {INCIDENT_PERIODS.map(option => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                        {isAdmin && (
                            <FilterSelect
                                label="Region"
                                value={selectedRegion}
                                onChange={setSelectedRegion}
                                options={['all', ...ZIMBABWE_PROVINCES.map(province => province.name), 'Other']}
                            />
                        )}
                        {isAdmin && (
                            <FilterSelect
                                label="Status"
                                value={selectedStatus}
                                onChange={value => setSelectedStatus(value as 'all' | InvestigationStatus)}
                                options={['all', 'Open', 'Under Investigation', 'Closed']}
                            />
                        )}
                    </div>
                )}

                {(chips.length > 0 || searchTerm.trim()) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {chips.map(chip => (
                            <button
                                key={chip.key}
                                type="button"
                                onClick={chip.clear}
                                aria-label={`Remove filter ${chip.label}`}
                                className="inline-flex h-6 items-center gap-1 border border-[#E5E0DB] bg-white px-2 text-xs text-[#44403C] hover:border-[#1C1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
                            >
                                {chip.label}
                                <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="inline-flex h-6 items-center px-1.5 text-xs font-medium text-[#57534E] underline-offset-2 hover:text-[#1C1917] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]"
                        >
                            Clear All
                        </button>
                    </div>
                )}

                <p className="font-mono text-xs text-[#57534E]" aria-live="polite">
                    {filteredAccidents.length} {filteredAccidents.length === 1 ? 'incident' : 'incidents'}
                </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
                <div className="min-w-0">
                    {filteredAccidents.length === 0 ? (
                        <div className="border border-[#E5E0DB] bg-white">
                            {accidents.length === 0 ? (
                                <EmptyState
                                    icon={FileWarning}
                                    title="No incidents reported yet."
                                    action={!isAdmin ? reportButton : undefined}
                                />
                            ) : (
                                <EmptyState
                                    icon={FileWarning}
                                    title="No incidents match these filters."
                                    action={
                                        <button type="button" onClick={clearFilters} className={`${COMPACT_BUTTON} h-8`}>
                                            Clear Filters
                                        </button>
                                    }
                                />
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
                            {filteredAccidents.map(accident => (
                                <AccidentRow
                                    key={accident.id}
                                    accident={accident}
                                    isAdmin={isAdmin}
                                    onInvestigate={() => openInvestigation(accident)}
                                />
                            ))}
                        </div>
                    )}

                    <details className="group mt-4 border border-[#E5E0DB] bg-white">
                        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium text-[#1C1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309] [&::-webkit-details-marker]:hidden">
                            What Do the Severity Levels Mean?
                            <ChevronDown className="h-4 w-4 text-[#78716C] transition-transform group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <div className="border-t border-[#E5E0DB] p-3">
                            <SeverityGuide />
                        </div>
                    </details>
                </div>

                {isAdmin && (
                    <aside className="border border-[#E5E0DB] bg-white">
                        <h3 className="border-b border-[#E5E0DB] px-3 py-2 text-sm font-semibold text-[#1C1917]">Open Priority Queue</h3>
                        {newestOpen.length === 0 ? (
                            <p className="px-3 py-3 text-sm text-[#57534E]">No open investigations in this view.</p>
                        ) : (
                            <ul className="divide-y divide-[#E5E0DB]">
                                {newestOpen.map(accident => (
                                    <li key={accident.id}>
                                        <button
                                            type="button"
                                            onClick={() => openInvestigation(accident)}
                                            className="block min-h-11 w-full px-3 py-2 text-left transition-colors hover:bg-[#F7F4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]"
                                        >
                                            <span className={`${BADGE_SIZE} ${severityStyles[accident.severity]}`}>{accident.severity}</span>
                                            <span className="mt-1.5 block truncate text-sm font-semibold text-[#1C1917]">{accident.jobSite}</span>
                                            <span className="mt-0.5 block text-xs text-[#57534E]">
                                                <span className="font-mono">{formatDate(accident.date)}</span> · {accidentStatus(accident)}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </aside>
                )}
            </div>

            <Modal open={guideOpen} onClose={() => setGuideOpen(false)} title="Severity Levels" size="md">
                <SeverityGuide />
            </Modal>

            <Drawer
                open={showForm}
                onClose={closeForm}
                title="Report Incident"
                description={`Step ${formStep + 1} of ${totalSteps}`}
                size="lg"
                footer={
                    <div className="flex items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={formStep === 0 ? closeForm : () => { setFormErrors({}); setFormStep(formStep - 1); }}
                            className={`${COMPACT_BUTTON} h-9 px-3`}
                        >
                            {formStep === 0 ? 'Cancel' : (<><ArrowLeft className={COMPACT_ICON} aria-hidden="true" />Back</>)}
                        </button>
                        {isLastStep ? (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                className="inline-flex h-9 items-center justify-center gap-1.5 border border-[#1C1917] bg-[#1C1917] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-1"
                            >
                                <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
                                Submit Report
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={goNext}
                                className="inline-flex h-9 items-center justify-center gap-1.5 border border-[#1C1917] bg-[#1C1917] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-1"
                            >
                                Next
                                <ArrowRight className={COMPACT_ICON} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                }
            >
                <div className="space-y-6">
                    <Steps
                        steps={INCIDENT_STEPS}
                        current={formStep}
                        onStepClick={index => { setFormErrors({}); setFormStep(index); }}
                    />
                    <IncidentFormSteps
                        step={formStep}
                        formData={formData}
                        setFormData={setFormData}
                        errors={formErrors}
                        clearError={key => setFormErrors(current => ({ ...current, [key]: undefined }))}
                    />
                </div>
            </Drawer>

            {selectedAccident && closing && (
                <ReviewModal
                    open
                    onClose={() => setClosing(false)}
                    title={`Close Accident At ${selectedAccident.jobSite}`}
                    subtitle={`${formatDate(selectedAccident.date)}, ${selectedAccident.severity}`}
                    waitingReason={`Reported ${formatDate(selectedAccident.date)} and still ${(selectedAccident.status ?? 'open').toLowerCase()}. Closing it ends the investigation.`}
                    details={[
                        { label: 'Technician', value: selectedAccident.technicianName },
                        { label: 'Client', value: selectedAccident.clientName },
                        { label: 'Severity', value: selectedAccident.severity },
                        { label: 'Root Cause', value: investigationData.rootCause || 'Not set' },
                        { label: 'Investigator', value: investigationData.investigatorName },
                        { label: 'Corrective Actions', value: investigationData.correctiveActions },
                        { label: 'Preventive Measures', value: investigationData.preventiveMeasures },
                    ]}
                    checks={[
                        { id: 'cause', label: 'The root cause is identified.' },
                        { id: 'actions', label: 'Corrective and preventive actions are recorded.' },
                        ...(selectedAccident.nouNotified ? [] : [{ id: 'nou', label: 'NOU has been notified, or notification is not required.' }]),
                    ]}
                    approveLabel="Close Accident"
                    rejectLabel="Keep Investigating"
                    rejectHint=""
                    onDecision={(decision, reason) => saveInvestigation(decision === 'approve' ? 'Closed' : 'Under Investigation', reason)}
                />
            )}

            {selectedAccident && (
                <InvestigationModal
                    accident={selectedAccident}
                    data={investigationData}
                    setData={setInvestigationData}
                    isSubmitting={isInvestigating}
                    onSubmit={handleInvestigationSubmit}
                    onClose={() => setSelectedAccident(null)}
                />
            )}
        </section>
    );
}

function SeverityGuide() {
    return (
        <div className="grid gap-px border border-[#E5E0DB] bg-[#E5E0DB] sm:grid-cols-2">
            {Object.entries(SeverityCategories).map(([key, category]) => (
                <div key={key} className="bg-white p-3">
                    <p className="text-sm font-semibold" style={{ color: category.color }}>{category.label}</p>
                    <p className="mt-1 text-xs leading-5 text-[#57534E]">{category.description}</p>
                </div>
            ))}
        </div>
    );
}

function SummaryTile({ label, value }: { label: string; value: number }) {
    return (
        <div className="bg-white px-3 py-2.5">
            <p className="text-xs font-medium text-[#78716C]">{label}</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#1C1917]">{value}</p>
        </div>
    );
}

function FilterSelect({
    label,
    value,
    onChange,
    options,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: string[];
}) {
    return (
        <label className="block">
            <span className="text-xs font-medium text-[#78716C]">{label}</span>
            <select
                value={value}
                onChange={event => onChange(event.target.value)}
                className={`${controlClass('select', { size: 'sm' })} mt-1`}
            >
                {options.map(option => (
                    <option key={option} value={option}>
                        {option === 'all' ? `All ${label}` : option}
                    </option>
                ))}
            </select>
        </label>
    );
}

type IncidentFormData = {
    date: string;
    jobSite: string;
    clientName: string;
    severity: OccupationalAccident['severity'];
    description: string;
    refrigerantInvolved: string;
    nearMissFlag: boolean;
    nouNotified: boolean;
};

type IncidentFormErrors = Partial<Record<'date' | 'jobSite' | 'clientName' | 'description', string>>;

function IncidentFormSteps({
    step,
    formData,
    setFormData,
    errors,
    clearError,
}: {
    step: number;
    formData: IncidentFormData;
    setFormData: React.Dispatch<React.SetStateAction<IncidentFormData>>;
    errors: IncidentFormErrors;
    clearError: (key: keyof IncidentFormErrors) => void;
}) {
    const length = formData.description.trim().length;

    if (step === 0) {
        return (
            <div className="space-y-4">
                <p className="text-sm text-[#57534E]">Capture only factual details: what happened, who was affected and the first response taken.</p>
                <FieldGrid cols={2}>
                    <Input
                        label="Incident Date"
                        type="date"
                        value={formData.date}
                        error={errors.date}
                        onChange={event => { clearError('date'); setFormData(current => ({ ...current, date: event.target.value })); }}
                    />
                    <Select
                        label="Severity"
                        hint={SeverityCategories[formData.severity]?.description}
                        value={formData.severity}
                        onChange={event => setFormData(current => ({ ...current, severity: event.target.value as OccupationalAccident['severity'] }))}
                    >
                        {Object.keys(SeverityCategories).map(key => (
                            <option key={key} value={key}>{key}</option>
                        ))}
                    </Select>
                    <Input
                        label="Job Site / Location"
                        value={formData.jobSite}
                        error={errors.jobSite}
                        placeholder="Harare cold-room site"
                        onChange={event => { clearError('jobSite'); setFormData(current => ({ ...current, jobSite: event.target.value })); }}
                    />
                    <Input
                        label="Client / Site Owner"
                        value={formData.clientName}
                        error={errors.clientName}
                        placeholder="Client name"
                        onChange={event => { clearError('clientName'); setFormData(current => ({ ...current, clientName: event.target.value })); }}
                    />
                </FieldGrid>
                <Textarea
                    label="Description"
                    rows={5}
                    value={formData.description}
                    error={errors.description}
                    hint={length >= MIN_INCIDENT_DESCRIPTION ? `${length} characters` : `At least ${MIN_INCIDENT_DESCRIPTION} characters (${length} so far)`}
                    placeholder="What happened, who was affected, what equipment was involved, and what immediate action was taken?"
                    onChange={event => { clearError('description'); setFormData(current => ({ ...current, description: event.target.value })); }}
                />
            </div>
        );
    }

    if (step === 1) {
        return (
            <div className="space-y-4">
                <Input
                    label="Refrigerant Involved"
                    optional
                    value={formData.refrigerantInvolved}
                    placeholder="R-32, R-290"
                    onChange={event => setFormData(current => ({ ...current, refrigerantInvolved: event.target.value }))}
                />
                <div className="space-y-3 border border-[#E5E0DB] bg-[#F7F4EF] p-3">
                    <Checkbox
                        label="Near miss, no injury"
                        checked={formData.nearMissFlag}
                        onChange={event => setFormData(current => ({ ...current, nearMissFlag: event.target.checked }))}
                    />
                    <Checkbox
                        label="NOU has been notified"
                        checked={formData.nouNotified}
                        onChange={event => setFormData(current => ({ ...current, nouNotified: event.target.checked }))}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <DetailList
                columns={2}
                items={[
                    { label: 'Incident Date', value: formatDate(formData.date), mono: true },
                    { label: 'Severity', value: formData.severity },
                    { label: 'Job Site / Location', value: formData.jobSite.trim() },
                    { label: 'Client / Site Owner', value: formData.clientName.trim() },
                    { label: 'Refrigerant Involved', value: formData.refrigerantInvolved.trim() || 'None given' },
                    { label: 'Near Miss', value: formData.nearMissFlag ? 'Yes, no injury' : 'No' },
                    { label: 'NOU Notified', value: formData.nouNotified ? 'Yes' : 'No' },
                ]}
            />
            <DetailList columns={1} items={[{ label: 'Description', value: <span className="whitespace-pre-wrap">{formData.description.trim()}</span> }]} />
            <p className="text-xs text-[#57534E]">The report is saved on this device first and sent when you are online.</p>
        </div>
    );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1">
            <span className="text-xs font-semibold text-stone-600">{label}</span>
            {children}
            {hint && <span className="block text-xs leading-5 text-stone-600">{hint}</span>}
        </label>
    );
}

function AccidentRow({
    accident,
    isAdmin,
    onInvestigate,
}: {
    accident: OccupationalAccident;
    isAdmin: boolean;
    onInvestigate: () => void;
}) {
    const status = accidentStatus(accident);
    const region = getRegionForAccident(accident);

    return (
        <article className="px-3 py-3 transition-colors hover:bg-[#F7F4EF] sm:px-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`${BADGE_SIZE} ${severityStyles[accident.severity]}`}>{accident.severity}</span>
                        <span className={`${BADGE_SIZE} border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]`}>{status}</span>
                        {accident.nearMissFlag && (
                            <span className={`${BADGE_SIZE} border-[#E5E0DB] bg-white text-[#44403C]`}>Near Miss</span>
                        )}
                        {accident.nouNotified && (
                            <span className={`${BADGE_SIZE} border-[#7A6A54]/30 bg-[#F1ECE4] text-[#5C4F3C]`}>NOU Notified</span>
                        )}
                    </div>
                    <h3 className="mt-2 truncate text-sm font-semibold text-[#1C1917]">{accident.jobSite}</h3>
                    <p className="mt-0.5 line-clamp-2 text-sm text-[#57534E]">{accident.description}</p>
                    <p className="mt-1.5 break-words text-xs text-[#78716C]">
                        <span className="font-mono">{formatDate(accident.date)}</span>
                        {' · '}{region}
                        {' · '}{isAdmin ? accident.technicianName : accident.clientName}
                        {accident.refrigerantInvolved && <> · <span className="font-mono">{accident.refrigerantInvolved}</span></>}
                    </p>
                </div>

                {isAdmin && (
                    <button type="button" onClick={onInvestigate} className={`${COMPACT_BUTTON} self-start`}>
                        {status === 'Closed' ? <Eye className={COMPACT_ICON} aria-hidden="true" /> : <ClipboardCheck className={COMPACT_ICON} aria-hidden="true" />}
                        {status === 'Closed' ? 'Review' : 'Investigate'}
                    </button>
                )}
            </div>
        </article>
    );
}

function InvestigationModal({
    accident,
    data,
    setData,
    isSubmitting,
    onSubmit,
    onClose,
}: {
    accident: OccupationalAccident;
    data: InvestigationData;
    setData: React.Dispatch<React.SetStateAction<InvestigationData>>;
    isSubmitting: boolean;
    onSubmit: (event: React.FormEvent) => void;
    onClose: () => void;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
            <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white shadow-sm">
                <div className="sticky top-0 z-10 border-b border-stone-200 bg-white px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold text-stone-500">Investigation file</p>
                            <h3 className="mt-1 text-lg font-semibold text-stone-950">{accident.jobSite}</h3>
                            <p className="mt-1 text-sm text-stone-500">
                                {formatDate(accident.date)} · {accident.clientName} · {accident.severity}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-200"
                            aria-label="Close investigation"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <form onSubmit={onSubmit} className="space-y-5 p-5">
                    <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
                        <p className="text-sm font-semibold text-stone-900">Reported incident</p>
                        <p className="mt-2 text-sm leading-6 text-stone-600">{accident.description}</p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Investigation Date">
                            <input
                                type="date"
                                value={data.investigationDate}
                                onChange={event => setData(current => ({ ...current, investigationDate: event.target.value }))}
                                className={controlClass('input')}
                            />
                        </Field>
                        <Field label="Status">
                            <select
                                value={data.status}
                                onChange={event => setData(current => ({ ...current, status: event.target.value as InvestigationStatus }))}
                                className={controlClass('select')}
                            >
                                <option value="Open">Open</option>
                                <option value="Under Investigation">Under Investigation</option>
                                <option value="Closed">Closed</option>
                            </select>
                        </Field>
                    </div>

                    <Field label="Investigator Name">
                        <input
                            value={data.investigatorName}
                            onChange={event => setData(current => ({ ...current, investigatorName: event.target.value }))}
                            placeholder="Safety officer or reviewer"
                            className={controlClass('input')}
                        />
                    </Field>

                    <div>
                        <p className="text-xs font-semibold text-stone-600">Root Cause</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            {Object.entries(RootCauseCategories).map(([key, category]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setData(current => ({ ...current, rootCause: key as keyof typeof RootCauseCategories }))}
                                    className={`min-h-11 rounded-lg border p-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#E5E0DB] ${
                                        data.rootCause === key
                                            ? 'border-[#E5E0DB] bg-[#F5F5F4]'
                                            : 'border-stone-200 bg-white hover:border-stone-300'
                                    }`}
                                >
                                    <span className="block text-sm font-semibold" style={{ color: category.color }}>
                                        {category.label}
                                    </span>
                                    <span className="mt-1 block text-xs leading-5 text-stone-500">{category.description}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <Field label="Corrective Actions">
                        <textarea
                            rows={4}
                            value={data.correctiveActions}
                            onChange={event => setData(current => ({ ...current, correctiveActions: event.target.value }))}
                            placeholder="Immediate controls, repairs, medical response, isolation, or retraining already done."
                            className={controlClass('textarea')}
                        />
                    </Field>

                    <Field label="Preventive Measures">
                        <textarea
                            rows={4}
                            value={data.preventiveMeasures}
                            onChange={event => setData(current => ({ ...current, preventiveMeasures: event.target.value }))}
                            placeholder="Longer-term process, training, PPE, equipment, or supervision changes."
                            className={controlClass('textarea')}
                        />
                    </Field>

                    <div className="flex flex-col-reverse gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#44403C] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <ClipboardCheck className="h-4 w-4" />
                            {isSubmitting ? 'Saving...' : 'Save Investigation'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
