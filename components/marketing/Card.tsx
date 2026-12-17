import Link from 'next/link';
import type { ComponentProps, ElementType, ReactNode } from 'react';

export type CardPadding = 'md' | 'lg';
export type CardTone = 'default' | 'muted' | 'dark';

const TONES: Record<CardTone, string> = {
  default: 'bg-white border-[#E5E0DB] text-[#1C1917]',
  muted: 'bg-[#FAFAF9] border-[#E5E0DB] text-[#1C1917]',
  dark: 'bg-[#1C1917] border-[#1C1917] text-white',
};

const PADDING: Record<CardPadding, string> = {
  md: 'p-6 sm:p-7',
  lg: 'p-8',
};

/** Hover/focus: surface lifts to off-white, icon square turns ink, amber bar grows in. */
const INTERACTIVE =
  'transition-colors duration-150 hover:bg-[#FAFAF9] focus-visible:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706] [&:hover>.card-bar]:scale-x-100 [&:focus-visible>.card-bar]:scale-x-100 [&:hover_.card-icon]:bg-[#1C1917] [&:hover_.card-icon]:text-white [&:focus-visible_.card-icon]:bg-[#1C1917] [&:focus-visible_.card-icon]:text-white';

const INTERACTIVE_DARK =
  'transition-colors duration-150 hover:bg-[#292524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706] [&:hover>.card-bar]:scale-x-100 [&:focus-visible>.card-bar]:scale-x-100';

export function cardClasses({
  padding = 'md',
  tone = 'default',
  interactive = false,
  cell = false,
  className = '',
}: {
  padding?: CardPadding;
  tone?: CardTone;
  interactive?: boolean;
  /** Cell inside a CardGrid: the grid draws the borders. */
  cell?: boolean;
  className?: string;
} = {}) {
  return [
    'relative flex h-full min-w-0 flex-col',
    cell ? 'bg-white text-[#1C1917]' : `border ${TONES[tone]}`,
    PADDING[padding],
    interactive || cell ? (tone === 'dark' ? INTERACTIVE_DARK : INTERACTIVE) : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

type CardOwnProps = {
  padding?: CardPadding;
  tone?: CardTone;
  interactive?: boolean;
  cell?: boolean;
  className?: string;
  children?: ReactNode;
};

/** Amber top bar that grows in on hover/focus of an interactive card. */
function CardBar() {
  return (
    <span
      aria-hidden="true"
      className="card-bar pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-[#D97706] transition-transform duration-200 ease-out"
    />
  );
}

/** Generic card. Pass `as` for a different element (li, article, section, a ...). */
export function Card<T extends ElementType = 'div'>({
  as,
  padding,
  tone,
  interactive,
  cell,
  className,
  children,
  ...rest
}: CardOwnProps & { as?: T } & Omit<ComponentProps<T>, keyof CardOwnProps | 'as'>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag {...rest} className={cardClasses({ padding, tone, interactive, cell, className })}>
      {interactive || cell ? <CardBar /> : null}
      {children}
    </Tag>
  );
}

/** Whole-card link built on next/link. The whole card is the focus target. */
export function CardLink({
  padding,
  tone,
  cell,
  className,
  children,
  ...rest
}: Omit<CardOwnProps, 'interactive'> & ComponentProps<typeof Link>) {
  return (
    <Link
      {...rest}
      className={cardClasses({ padding, tone, cell, interactive: true, className: `no-underline ${className ?? ''}` })}
    >
      <CardBar />
      {children}
    </Link>
  );
}

const GRID_COLS = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
} as const;

/** Shared-border grid: 1px lines between cells, no floating boxes. Children should be cells. */
export function CardGrid<T extends ElementType = 'div'>({
  as,
  cols = 3,
  className = '',
  children,
  ...rest
}: {
  as?: T;
  cols?: 1 | 2 | 3 | 4;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentProps<T>, 'as' | 'cols' | 'className' | 'children'>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag {...rest} className={`grid gap-px border border-[#E5E0DB] bg-[#E5E0DB] ${GRID_COLS[cols]} ${className}`}>
      {children}
    </Tag>
  );
}

/** Header row: icon on the left, optional mono index on the right. */
export function CardHeader({
  icon,
  index,
  tone = 'default',
  className = 'mb-5',
}: {
  icon?: ReactNode;
  index?: string | number;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      {icon ? <CardIcon tone={tone} className="">{icon}</CardIcon> : <span />}
      {index !== undefined ? <CardIndex tone={tone}>{index}</CardIndex> : null}
    </div>
  );
}

/** 40px olive-tint icon square (the single icon treatment for cards). */
export function CardIcon({
  children,
  tone = 'default',
  className = 'mb-4',
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`card-icon ${className} inline-flex h-10 w-10 shrink-0 items-center justify-center transition-colors duration-150 [&>svg]:h-5 [&>svg]:w-5 ${
        tone === 'dark' ? 'bg-white/10 text-white' : 'bg-[#5A7D5A]/10 text-[#5A7D5A]'
      }`}
    >
      {children}
    </span>
  );
}

/** Small mono index ("01", "02") for numbered card lists. */
export function CardIndex({
  children,
  tone = 'default',
  className = '',
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
}) {
  const text = typeof children === 'number' ? String(children).padStart(2, '0') : children;
  return (
    <span
      className={`font-mono text-xs ${tone === 'dark' ? 'text-white/50' : 'text-[#A8A29E]'} ${className}`}
    >
      {text}
    </span>
  );
}

/** Footer line separated by a thin top border: mono meta tag and/or a link-style label. */
export function CardMeta({
  children,
  arrow = false,
  tone = 'default',
  className = '',
}: {
  children: ReactNode;
  /** Show an ArrowUpRight at the right (link cards). */
  arrow?: boolean;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <div
      className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 font-mono text-xs ${
        tone === 'dark' ? 'border-white/15 text-white/60' : 'border-[#E5E0DB] text-[#78716C]'
      } ${className}`}
    >
      <span className="min-w-0">{children}</span>
      {arrow ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          className="shrink-0"
        >
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      ) : null}
    </div>
  );
}

export function CardEyebrow({
  children,
  tone = 'default',
  className = '',
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <p
      className={`mb-2 text-xs font-medium ${
        tone === 'dark' ? 'text-white/70' : 'text-[#5A7D5A]'
      } ${className}`}
    >
      {children}
    </p>
  );
}

export function CardTitle({
  as: Tag = 'h3',
  children,
  tone = 'default',
  className = '',
}: {
  as?: 'h2' | 'h3' | 'h4' | 'p' | 'span';
  children: ReactNode;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <Tag
      className={`text-base font-semibold leading-snug sm:text-lg ${
        tone === 'dark' ? 'text-white' : 'text-[#1C1917]'
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

export function CardBody({
  children,
  tone = 'default',
  className = '',
}: {
  children: ReactNode;
  tone?: CardTone;
  className?: string;
}) {
  return (
    <p className={`mt-2 flex-1 text-sm leading-relaxed ${tone === 'dark' ? 'text-white/75' : 'text-[#57534E]'} ${className}`}>
      {children}
    </p>
  );
}
