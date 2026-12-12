import Link from 'next/link';
import type { ElementType, ReactNode } from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';

/**
 * Shared building blocks for every role's dashboard, so cards, stat tiles, headings, notices and empty
 * states look and behave the same everywhere. Visual language follows components/marketing/Card.tsx:
 * ink #1C1917, olive #5A7D5A, amber #B45309, border #E5E0DB, off-white #FAFAF9, no shadows or gradients.
 */

export const PANEL = 'overflow-hidden rounded-lg border border-[#E5E0DB] bg-white';
export const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2';

/** Small text link used in a panel header or a row ("Manage", "Open Full Calendar"). */
export function TextLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#B45309] hover:text-[#92400E] hover:underline ${FOCUS_RING} ${className}`}>
      {children} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/** A titled panel. `as` lets a page choose the heading level so the outline stays in order. */
export function Panel({
  title,
  subtitle,
  action,
  children,
  id,
  headingLevel = 2,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
  children: ReactNode;
  id?: string;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading: ElementType = `h${headingLevel}`;
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={`${PANEL} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#E5E0DB] px-5 py-3 sm:px-6">
        <div className="min-w-0">
          <Heading id={headingId} className="text-base font-semibold text-[#1C1917]">{title}</Heading>
          {subtitle && <p className="mt-0.5 text-xs text-[#57534E]">{subtitle}</p>}
        </div>
        {action && <TextLink href={action.href}>{action.label}</TextLink>}
      </div>
      {children}
    </section>
  );
}

/** The empty state inside a panel: one sentence and, where it helps, one next step. */
export function PanelEmpty({ icon: Icon, children, action }: { icon?: LucideIcon; children: ReactNode; action?: { href: string; label: string } }) {
  return (
    <div className="px-6 py-8 text-center">
      {Icon && <Icon className="mx-auto mb-2 h-7 w-7 text-[#A8A29E]" aria-hidden="true" />}
      <p className="text-sm text-[#57534E]">{children}</p>
      {action && <TextLink href={action.href} className="mt-1">{action.label}</TextLink>}
    </div>
  );
}

/** Loading placeholder with an accessible name. */
export function PanelLoading({ label, className = 'h-24' }: { label: string; className?: string }) {
  return <div role="status" aria-label={label} className={`animate-pulse rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] ${className}`} />;
}

/** A figure with its label and a short note. `attention` marks a queue that needs someone to act. */
export function StatTile({
  label,
  value,
  note,
  icon: Icon,
  attention = false,
  children,
}: {
  label: string;
  value: string | number;
  note?: string;
  icon?: LucideIcon;
  attention?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col rounded-lg border border-[#E5E0DB] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#57534E]">{label}</p>
        {Icon && (
          <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[420px]:flex ${attention ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#EEF3EE] text-[#5A7D5A]'}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums sm:text-3xl ${attention ? 'text-[#B45309]' : 'text-[#1C1917]'}`} aria-live="polite">{value}</p>
      {note && <p className="mt-1 text-xs text-[#57534E]">{note}</p>}
      {children && <div className="mt-auto pt-3">{children}</div>}
    </div>
  );
}

/** A link tile for a shortcut. */
export function ActionTile({ href, title, detail, icon: Icon, offline, compact }: { href: string; title: string; detail: string; icon: LucideIcon; offline?: ReactNode; compact?: boolean }) {
  return (
    <Link href={href} className={`group flex min-h-14 items-center gap-3 sm:min-h-20 sm:items-start rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 transition-colors hover:border-[#1C1917] hover:bg-white ${FOCUS_RING}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF3EE] text-[#5A7D5A]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#1C1917]">{title}</span>
        <span className={`${compact ? 'hidden sm:block' : 'block'} text-xs leading-5 text-[#57534E]`}>{detail}</span>
        {offline}
      </span>
    </Link>
  );
}

export type NoticeTone = 'warning' | 'danger' | 'success' | 'info';
const NOTICE: Record<NoticeTone, string> = {
  warning: 'border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]',
  danger: 'border-red-300 bg-red-50 text-red-900',
  success: 'border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]',
  info: 'border-[#E5E0DB] bg-[#FAFAF9] text-[#1C1917]',
};

/** A banner for something the user should know or do. Pass `href` to make the whole banner a link. */
export function Notice({ tone, icon: Icon, children, href, action, role }: { tone: NoticeTone; icon?: LucideIcon; children: ReactNode; href?: string; action?: string; role?: 'alert' | 'status' }) {
  const base = `flex flex-col gap-1 rounded-lg border p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${NOTICE[tone]}`;
  const body = (
    <>
      <span className="flex items-start gap-2 font-semibold">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
        <span>{children}</span>
      </span>
      {action && <span className="shrink-0 text-xs font-semibold">{action} <ArrowRight className="ml-1 inline h-3 w-3" aria-hidden="true" /></span>}
    </>
  );
  if (href) return <Link href={href} className={`${base} transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}>{body}</Link>;
  return <div role={role} className={base}>{body}</div>;
}

export type PillTone = 'ok' | 'warning' | 'danger' | 'neutral';
const PILL: Record<PillTone, string> = {
  ok: 'border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]',
  warning: 'border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]',
  danger: 'border-red-300 bg-red-50 text-red-800',
  neutral: 'border-[#E5E0DB] bg-[#FAFAF9] text-[#44403C]',
};

/** A status label. Colour is never the only signal: the text always says the state. */
export function StatusPill({ tone, children, className = '' }: { tone: PillTone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PILL[tone]} ${className}`}>{children}</span>;
}

/** Page title block used by every dashboard. */
export function DashboardHeader({ title, subtitle, children, eyebrow }: { title: string; subtitle?: string; children?: ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-semibold text-[#57534E]">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold text-[#1C1917]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[#57534E]">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}
