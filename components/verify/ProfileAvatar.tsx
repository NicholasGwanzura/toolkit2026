import { Building2 } from 'lucide-react';

const SIZES = { sm: 'h-14 w-14 text-lg', lg: 'h-24 w-24 text-3xl' } as const;

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '')).toUpperCase();
}

/**
 * Square profile picture. A person falls back to initials on an olive tint; a company logo sits
 * object-contain on white with a border, and falls back to a building mark.
 */
export function ProfileAvatar({
  src,
  name,
  kind = 'person',
  size = 'sm',
}: {
  src?: string | null;
  name: string;
  kind?: 'person' | 'company';
  size?: keyof typeof SIZES;
}) {
  const box = `${SIZES[size]} shrink-0 overflow-hidden`;
  if (src) {
    return kind === 'company' ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={`${name} logo`} className={`${box} border border-[#E5E0DB] bg-white object-contain p-1`} />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={`${name} profile photo`} className={`${box} object-cover`} />
    );
  }
  if (kind === 'company') {
    return (
      <span aria-hidden="true" className={`${box} flex items-center justify-center border border-[#E5E0DB] bg-[#F7F4EF] text-[#57534E]`}>
        <Building2 className={size === 'lg' ? 'h-9 w-9' : 'h-6 w-6'} />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={`${box} flex items-center justify-center bg-[#7A6A54]/10 font-semibold text-[#7A6A54]`}>
      {initialsOf(name)}
    </span>
  );
}
