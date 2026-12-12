import { ButtonLink } from '@/components/marketing/Button';

export function FinalCTA({
  title = 'Join HEVACRAZ',
  body = 'Apply for HEVACRAZ membership online.',
  ctaLabel = 'Apply to join',
  href = '/join',
}: {
  title?: string;
  body?: string;
  ctaLabel?: string;
  href?: string;
} = {}) {
  return (
    <section className="py-16 sm:py-20 text-white" style={{ backgroundColor: '#1C1917' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight">{title}</h2>
        <p className="text-base text-gray-300 mb-8 max-w-xl mx-auto leading-relaxed">{body}</p>
        <ButtonLink href={href} variant="inverse" size="lg">
          {ctaLabel}
        </ButtonLink>
      </div>
    </section>
  );
}
