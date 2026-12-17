'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, FileDown, ImagePlus, MapPin, Plus, Save, Trash2 } from 'lucide-react';
import { useFieldImageRecords, usePlannerJobs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { migrateLegacyLocalImages } from '@/lib/legacy-local-migration';
import { useFieldImageQueue } from '@/lib/field-queues';
import { WaitingToSync } from '@/components/field-toolkit/WaitingToSync';
import type { ImageRecord } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';
import { COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { downloadFieldImagePdf, type FieldImageReportJob } from '@/lib/field-image-pdf';
import { TAG_LABELS } from '@/lib/field-image-report';

type DraftAnnotation = {
    id: string;
    x: number;
    y: number;
    label: string;
};

const OTHER_JOB = '__other__';
const UPLOAD_BUTTON = 'inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 text-sm font-semibold text-[#44403C] transition hover:bg-[#FAFAF9] focus-within:ring-2 focus-within:ring-[#D97706]';

export function ImageAnnotationWorkbench() {
    const imageRef = useRef<HTMLDivElement>(null);
    const [imageDataUrl, setImageDataUrl] = useState('');
    const [jobChoice, setJobChoice] = useState('');
    const [otherReference, setOtherReference] = useState('');
    const [locating, setLocating] = useState(false);
    const { data: plannerJobs = [] } = usePlannerJobs();
    const jobId = jobChoice === OTHER_JOB ? otherReference : jobChoice;
    const jobName = (id: string) => {
        const job = plannerJobs.find((item) => item.id === id);
        return job ? `${job.clientName}, ${job.scheduledDate}` : id;
    };
    const [beforeAfter, setBeforeAfter] = useState<ImageRecord['beforeAfter']>('inspection');
    const [gpsTag, setGpsTag] = useState('');
    const [annotations, setAnnotations] = useState<DraftAnnotation[]>([]);
    const [notice, setNotice] = useState('');
    const { data: savedRecords = [], error: savedRecordsError } = useFieldImageRecords(5);
    const { user } = useAuth();
    const offline = useFieldImageQueue(user?.id);
    const [pdfBusy, setPdfBusy] = useState<string | null>(null);

    const reportJob = (id: string): FieldImageReportJob => {
        const job = plannerJobs.find((item) => item.id === id);
        if (!job) return { reference: id, label: id };
        return {
            reference: job.id, label: jobName(id), clientName: job.clientName, location: job.location,
            province: job.province, district: job.district, scheduledDate: job.scheduledDate, status: job.status,
        };
    };

    // Every saved photo gets a branded PDF, whatever its tag and whatever stage the job is at.
    const downloadPdf = async (key: string, report: Omit<Parameters<typeof downloadFieldImagePdf>[0], 'technicianName' | 'technicianId'>) => {
        setPdfBusy(key);
        try {
            await downloadFieldImagePdf({ ...report, technicianName: user?.name || 'Field technician', technicianId: user?.id });
            return true;
        } catch (error) {
            setNotice(error instanceof Error ? `The PDF could not be made: ${error.message}` : 'The PDF could not be made. Try again from Recently Saved Evidence.');
            return false;
        } finally {
            setPdfBusy(null);
        }
    };

    // Photos older versions kept only in this browser's localStorage are sent to the server once.
    useEffect(() => {
        if (user?.id) void migrateLegacyLocalImages();
    }, [user?.id]);

    const addMarker = (x: number, y: number) => {
        setAnnotations((current) => [
            ...current,
            { id: `annotation-${Date.now()}-${current.length}`, x, y, label: `Issue ${current.length + 1}` },
        ]);
    };

    const useMyLocation = () => {
        if (!navigator.geolocation) return setNotice('This device cannot share its location. Type it instead.');
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setGpsTag(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`);
                setLocating(false);
            },
            () => {
                setNotice('Could not get your location. Check the permission, or type it.');
                setLocating(false);
            },
            { timeout: 10000 },
        );
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) {
            return;
        }

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setNotice('Choose a JPG, PNG, or WebP image.');
            event.target.value = '';
            return;
        }
        setNotice('Preparing image…');
        const objectUrl = URL.createObjectURL(file);
        try {
            const image = new Image();
            image.src = objectUrl;
            await image.decode();
            if (!image.naturalWidth || !image.naturalHeight) throw new Error('Could not read this image. Choose another file.');
            const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            const context = canvas.getContext('2d');
            if (!context) throw new Error('This browser cannot prepare the image.');
            context.fillStyle = '#fff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            const prepared = canvas.toDataURL('image/jpeg', 0.78);
            if (prepared.length > 1_200_000) throw new Error('This image is still too large after compression. Choose a smaller image.');
            setImageDataUrl(prepared);
            setAnnotations([]);
            setNotice('Image ready to annotate.');
        } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Could not read this image. Choose another file.');
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    };

    const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
        if (!imageRef.current || !imageDataUrl) {
            return;
        }

        const bounds = imageRef.current.getBoundingClientRect();
        const x = Number((((event.clientX - bounds.left) / bounds.width) * 100).toFixed(2));
        const y = Number((((event.clientY - bounds.top) / bounds.height) * 100).toFixed(2));

        addMarker(x, y);
    };

    const saveImageRecord = async () => {
        if (!imageDataUrl) {
            setNotice('Upload an image before saving annotations.');
            return;
        }
        if (!jobId.trim()) {
            setNotice('Choose the job this photo belongs to.');
            return;
        }

        const record = {
            jobId: jobId.trim(),
            beforeAfter,
            annotationsJson: annotations.map((item, index) => ({ ...item, label: item.label.trim() || `Issue ${index + 1}` })),
            gpsTag: gpsTag.trim() || undefined,
            imageDataUrl,
        };
        // Saved on this device first, so a dropped signal never loses the photo. It sends when online.
        offline.submit(record);
        const saved = navigator.onLine
            ? `Saved ${record.annotationsJson.length} annotations for ${jobName(record.jobId)}.`
            : `Saved on this device for ${jobName(record.jobId)}. It will sync when you are back online.`;
        setNotice(`${saved} Preparing the PDF…`);
        setImageDataUrl('');
        setAnnotations([]);
        const made = await downloadPdf('new', {
            imageSrc: record.imageDataUrl,
            tag: record.beforeAfter,
            annotations: record.annotationsJson,
            gpsTag: record.gpsTag,
            capturedAt: new Date().toISOString(),
            job: reportJob(record.jobId),
        });
        if (made) setNotice(`${saved} The PDF has downloaded.`);
    };

    return (
        <section className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <h2 className="mt-2 text-xl font-bold text-[#1C1917]">Annotate Field Images</h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#57534E]">
                        Tag before/after evidence, drop issue markers, and link each image to a job record with optional GPS metadata.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <label className={UPLOAD_BUTTON}>
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        Take photo
                        <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => void handleFileChange(event)} className="sr-only" />
                    </label>
                    <label className={UPLOAD_BUTTON}>
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        Upload image
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void handleFileChange(event)} className="sr-only" />
                    </label>
                </div>
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
                <div className="self-start border border-[#E5E0DB] bg-[#FAFAF9]">
                    {imageDataUrl ? (
                        // The box is exactly the size of the image, so markers stay where they were placed.
                        <div ref={imageRef} onClick={handleCanvasClick} className="relative">
                            <img src={imageDataUrl} alt="Annotation target" className="block h-auto w-full" />
                            {annotations.map((annotation, index) => (
                                <button
                                    key={annotation.id}
                                    type="button"
                                    aria-label={`Edit note for marker ${index + 1}`}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        document.getElementById(`note-${annotation.id}`)?.focus();
                                    }}
                                    className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#B45309] text-xs font-bold text-white shadow-sm"
                                    style={{ left: `${annotation.x}%`, top: `${annotation.y}%` }}
                                >
                                    {index + 1}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="flex min-h-[320px] items-center justify-center px-4 text-center text-sm text-[#57534E]">
                            Take or upload a photo, then tap it to place markers.
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 text-sm">
                            <label className="block space-y-2">
                                <span className="font-semibold text-[#44403C]">Job</span>
                                <select
                                    value={jobChoice}
                                    onChange={(event) => setJobChoice(event.target.value)}
                                    className={controlClass('select')}
                                >
                                    <option value="">Choose a job</option>
                                    {plannerJobs.filter((job) => job.status !== 'cancelled').map((job) => (
                                        <option key={job.id} value={job.id}>{job.clientName}, {job.scheduledDate}</option>
                                    ))}
                                    <option value={OTHER_JOB}>Not in the planner</option>
                                </select>
                            </label>
                            {jobChoice === OTHER_JOB && (
                                <input
                                    aria-label="Job or site reference"
                                    value={otherReference}
                                    maxLength={100}
                                    onChange={(event) => setOtherReference(event.target.value)}
                                    placeholder="Job or site reference"
                                    className={controlClass('input')}
                                />
                            )}
                        </div>
                        <label className="space-y-2 text-sm">
                            <span className="font-semibold text-[#44403C]">Tag</span>
                            <select
                                value={beforeAfter}
                                onChange={(event) => setBeforeAfter(event.target.value as ImageRecord['beforeAfter'])}
                                className={controlClass('select')}
                            >
                                <option value="before">Before</option>
                                <option value="after">After</option>
                                <option value="inspection">Inspection</option>
                            </select>
                        </label>
                    </div>

                    <label className="space-y-2 text-sm">
                        <span className="flex items-center gap-2 font-semibold text-[#44403C]">
                            <MapPin className="h-4 w-4" />
                            GPS tag
                        </span>
                        <input
                            value={gpsTag}
                            onChange={(event) => setGpsTag(event.target.value)}
                            placeholder="-17.8292, 31.0522"
                            className={controlClass('input')}
                        />
                    </label>
                    <button type="button" onClick={useMyLocation} disabled={locating} className="min-h-11 rounded-lg border border-[#D6D3D1] bg-white px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9] disabled:opacity-60">
                        {locating ? 'Finding Location…' : 'Use My Location'}
                    </button>

                    <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                        <p className="text-xs font-semibold text-[#57534E]">Current markers</p>
                        <div className="mt-3 space-y-2">
                            {annotations.length === 0 ? (
                                <p className="text-sm text-[#57534E]">No markers yet.</p>
                            ) : annotations.map((annotation, index) => (
                                <div key={annotation.id} className="flex items-center gap-2 rounded-lg border border-[#E5E0DB] bg-white p-2 text-sm text-[#44403C]">
                                    <span className="w-6 text-center font-bold">{index + 1}</span>
                                    <input
                                        id={`note-${annotation.id}`}
                                        aria-label={`Note for marker ${index + 1}`}
                                        value={annotation.label}
                                        maxLength={60}
                                        onChange={(event) => setAnnotations((current) => current.map((item) => item.id === annotation.id ? { ...item, label: event.target.value } : item))}
                                        className={controlClass('input', { className: 'flex-1' })}
                                    />
                                    <button type="button" aria-label={`Remove marker ${index + 1}`} onClick={() => setAnnotations((current) => current.filter((item) => item.id !== annotation.id))} className="flex h-11 w-11 items-center justify-center rounded text-red-700 hover:bg-red-50">
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                            {imageDataUrl && (
                                <button type="button" onClick={() => addMarker(50, 50)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#b45309]">
                                    <Plus className="h-4 w-4" aria-hidden="true" /> Add Marker at Centre
                                </button>
                            )}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => void saveImageRecord()}
                        disabled={!imageDataUrl || !jobId.trim() || pdfBusy !== null}
                        className="inline-flex items-center gap-2 bg-[#1C1917] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#292524] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Save className="h-4 w-4" />
                        {pdfBusy === 'new' ? 'Preparing PDF…' : 'Save Image And PDF'}
                    </button>
                    <p className="text-xs text-[#78716C]">Saves the photo and downloads a branded PDF with the markers, date, coordinates and signature fields. Works for before, after and inspection photos.</p>

                    {notice && (
                        <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#44403C]">
                            {notice}
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-6">
                <WaitingToSync
                    label="Photos"
                    items={offline.items.map((item) => ({ ref: item.ref, title: jobName(item.payload.jobId), detail: `${item.payload.beforeAfter}, ${item.payload.annotationsJson.length} markers`, savedAt: item.savedAt, problem: offline.failed[item.ref] }))}
                    isOnline={offline.isOnline}
                    syncing={offline.syncing}
                    storageProblem={offline.storageProblem}
                    onRetry={offline.retry}
                    onRetryItem={offline.retryFailed}
                    onDiscard={offline.discard}
                />
            </div>
            <div className="mt-6 border-t border-[#E5E0DB] pt-5">
                <h3 className="text-sm font-semibold text-[#1C1917]">Recently Saved Evidence</h3>
                {savedRecordsError ? (
                    <p className="mt-2 text-sm text-red-700">Could not load saved evidence. Check your connection and refresh.</p>
                ) : savedRecords.length === 0 ? (
                    <p className="mt-2 text-sm text-[#78716C]">Your saved field images will appear here on any signed-in device.</p>
                ) : (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {savedRecords.map((record) => (
                            <article key={record.id} className="flex gap-3 rounded-lg border border-[#E5E0DB] p-2">
                                <img src={record.imageDataUrl} alt={`${record.beforeAfter} evidence for ${jobName(record.jobId)}`} className="h-20 w-24 shrink-0 rounded object-cover" />
                                <div className="min-w-0 flex-1 py-1 text-sm">
                                    <p className="truncate font-semibold text-[#1C1917]">{jobName(record.jobId)}</p>
                                    <p className="text-[#57534E]">{TAG_LABELS[record.beforeAfter]} · {record.annotationsJson.length} markers</p>
                                    <p className="mt-1 font-mono text-xs text-[#78716C]">{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(record.createdAt))}</p>
                                    <button
                                        type="button"
                                        disabled={pdfBusy !== null}
                                        onClick={() => void downloadPdf(record.id, {
                                            imageSrc: `/api/field-images/${record.id}/image`,
                                            tag: record.beforeAfter,
                                            annotations: record.annotationsJson,
                                            gpsTag: record.gpsTag,
                                            capturedAt: record.createdAt,
                                            job: reportJob(record.jobId),
                                        })}
                                        className={`${COMPACT_BUTTON} mt-2`}
                                    >
                                        <FileDown className={COMPACT_ICON} aria-hidden="true" />
                                        {pdfBusy === record.id ? 'Preparing…' : 'PDF'}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
