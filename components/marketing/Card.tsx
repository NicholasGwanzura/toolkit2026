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
  md: 'p-6',
  lg: 'p-8',
};

const INTERACTIVE =
  'transition-colors duration-150 hover:border-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2';

export function cardClasses({
  padding = 'md',
  tone = 'default',
  interactive = false,
  className = '',
}: {
  padding?: CardPadding;
  tone?: CardTone;
  interactive?: boolean;
  className?: string;
} = {}) {
  return [
    'flex h-full flex-col rounded-lg border',
    TONES[tone],
    PADDING[padding],
    interactive ? INTERACTIVE : '',
    interactive && tone === 'dark' ? 'focus-visible:ring-offset-[#1C1917]' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

type CardOwnProps = {
  padding?: CardPadding;
  tone?: CardTone;
  interactive?: boolean;
  className?: string;
  children?: ReactNode;
};

/** Generic card. Pass `as` for a different element (li, article, section, a ...). */
export function Card<T extends ElementType = 'div'>({
  as,
  padding,
  tone,
  interactive,
  className,
  children,
  ...rest
}: CardOwnProps & { as?: T } & Omit<ComponentProps<T>, keyof CardOwnProps | 'as'>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag {...rest} className={cardClasses({ padding, tone, interactive, className })}>
      {children}
    </Tag>
  );
}

/** Whole-card link built on next/link. */
export function CardLink({
  padding,
  tone,
  className,
  children,
  ...rest
}: Omit<CardOwnProps, 'interactive'> & ComponentProps<typeof Link>) {
  return (
    <Link
      {...rest}
      className={cardClasses({ padding, tone, interactive: true, className: `no-underline ${className ?? ''}` })}
    >
      {children}
    </Link>
  );
}

/** 40px olive-tint icon tile (the single icon treatment for cards). */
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
      className={`${className} inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md [&>svg]:h-5 [&>svg]:w-5 ${
        tone === 'dark' ? 'bg-white/10 text-white' : 'bg-[#5A7D5A]/10 text-[#5A7D5A]'
      }`}
    >
      {children}
    </span>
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
      className={`mb-2 text-xs font-semibold uppercase tracking-wider ${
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
      className={`text-lg font-semibold leading-snug ${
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
    <p className={`mt-2 text-sm leading-6 ${tone === 'dark' ? 'text-white/75' : 'text-gray-600'} ${className}`}>
      {children}
    </p>
  );
}
