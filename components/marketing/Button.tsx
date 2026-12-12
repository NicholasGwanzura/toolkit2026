import Link from 'next/link';
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ComponentProps,
  ReactNode,
} from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'inverse' | 'inverse-outline' | 'ghost';
export type ButtonSize = 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md border font-semibold leading-tight text-center whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-[#1C1917] bg-[#1C1917] text-white hover:bg-[#292524] hover:border-[#292524]',
  secondary: 'border-[#E5E0DB] bg-white text-[#1C1917] hover:bg-[#FAFAF9]',
  inverse:
    'border-white bg-white text-[#1C1917] hover:bg-[#F5F5F4] focus-visible:ring-offset-[#1C1917]',
  'inverse-outline':
    'border-white/50 bg-transparent text-white hover:bg-white/10 hover:border-white focus-visible:ring-offset-[#1C1917]',
  ghost:
    'border-transparent bg-transparent text-[#1C1917] underline-offset-4 hover:underline px-0',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 py-2.5 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  return [
    BASE,
    VARIANTS[variant],
    variant === 'ghost' ? SIZES[size].replace('px-5', '').replace('px-6', '') : SIZES[size],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Optional static trailing icon (no animation). */
  trailingIcon?: ReactNode;
  children?: ReactNode;
};

export function ButtonLink({
  variant,
  size,
  fullWidth,
  trailingIcon,
  className,
  children,
  ...rest
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link {...rest} className={buttonClasses({ variant, size, fullWidth, className })}>
      {children}
      {trailingIcon}
    </Link>
  );
}

export function AnchorButton({
  variant,
  size,
  fullWidth,
  trailingIcon,
  className,
  children,
  ...rest
}: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a {...rest} className={buttonClasses({ variant, size, fullWidth, className })}>
      {children}
      {trailingIcon}
    </a>
  );
}

export function Button({
  variant,
  size,
  fullWidth,
  trailingIcon,
  className,
  children,
  type = 'button',
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
    >
      {children}
      {trailingIcon}
    </button>
  );
}
