import Image from 'next/image';
import { ButtonLink } from '@/components/marketing/Button';
import { Card, CardGrid, CardIndex } from '@/components/marketing/Card';

export type RoleItem = { title: string; body: string };

export type RolePageProps = {
  roleLabel: string;
  heading: string;
  lead: string;
  image: { src: string; alt: string };
  register: { href: string; label: string };
  signInHref: string;
  features: RoleItem[];
  benefits: RoleItem[];
  steps: RoleItem[];
  stepsNote?: string;
  closing: { title: string; body: string };
};

function Section({ title, children, tone = 'white' }: { title: string; children: React.ReactNode; tone?: 'white' | 'muted' }) {
  return (
    <section
      className={`py-16 sm:py-20 ${tone === 'muted' ? 'border-y' : ''}`}
      style={{ backgroundColor: tone === 'muted' ? '#FAFAF9' : '#ffffff', borderColor: '#E5E0DB' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="mb-8 sm:mb-10 text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

export function RoleSections({
  features,
  benefits,
  steps,
  stepsNote,
  register,
  signInHref,
  showActions = false,
  titles = {
    benefits: 'Benefits',
    steps: 'How You Can Register',
  },
}: Pick<RolePageProps, 'features' | 'benefits' | 'steps' | 'stepsNote' | 'register' | 'signInHref'> & {
  showActions?: boolean;
  titles?: { benefits: string; steps: string };
}) {
  const allBenefits = [...features, ...benefits];
  return (
    <>
      {/* One "Benefits" section: the platform features first, then the compliance benefits (SI 49 and others). */}
      <Section title={titles.benefits}>
        <CardGrid as="dl" cols={3}>
          {allBenefits.map((item, i) => {
            const rem3 = allBenefits.length % 3;
            const last = i === allBenefits.length - 1;
            const span = last
              ? `${allBenefits.length % 2 === 1 ? 'sm:col-span-2' : ''} ${rem3 === 1 ? 'lg:col-span-3' : rem3 === 2 ? 'lg:col-span-2' : 'lg:col-span-1'}`
              : '';
            return (
              <Card key={item.title} cell className={span}>
                <CardIndex className="mb-4 block">{i + 1}</CardIndex>
                <dt className="text-base font-semibold leading-snug text-[#1C1917] sm:text-lg">{item.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-[#57534E]">{item.body}</dd>
              </Card>
            );
          })}
        </CardGrid>
      </Section>

      <Section title={titles.steps}>
        <CardGrid as="ol" cols={1} className="md:grid-cols-3">
          {steps.map((step, i) => (
            <Card as="li" key={step.title} cell>
              <CardIndex className="mb-4 block">{`Step ${i + 1}`}</CardIndex>
              <p className="text-base font-semibold leading-snug text-[#1C1917] sm:text-lg">{step.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{step.body}</p>
            </Card>
          ))}
        </CardGrid>
        {stepsNote ? <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gray-600">{stepsNote}</p> : null}
        {showActions ? (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <ButtonLink href={register.href} size="lg">
              {register.label}
            </ButtonLink>
            <ButtonLink href={signInHref} variant="secondary" size="lg">
              Sign In
            </ButtonLink>
          </div>
        ) : null}
      </Section>
    </>
  );
}

export function RolePage({
  roleLabel,
  heading,
  lead,
  image,
  register,
  signInHref,
  features,
  benefits,
  steps,
  stepsNote,
  closing,
}: RolePageProps) {
  const actions = (
    <>
      <ButtonLink href={register.href} variant="inverse" size="lg">
        {register.label}
      </ButtonLink>
      <ButtonLink href={signInHref} variant="inverse-outline" size="lg">
        Sign In
      </ButtonLink>
    </>
  );

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      <section className="pt-28 sm:pt-32 pb-16 sm:pb-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D97706]/60 bg-[#D97706]/15 px-3 py-1 text-xs font-semibold text-[#FBBF24]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              {roleLabel}
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight max-w-3xl">
              {heading}
            </h1>
            <p className="mt-5 text-white/75 text-base sm:text-lg max-w-2xl leading-relaxed">{lead}</p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">{actions}</div>
          </div>
          <Image
            src={image.src}
            alt={image.alt}
            width={1920}
            height={1071}
            sizes="(min-width: 1024px) 560px, 100vw"
            priority
            className="w-full border border-white/15 object-cover aspect-[16/10]"
          />
        </div>
      </section>

      <RoleSections
        features={features}
        benefits={benefits}
        steps={steps}
        stepsNote={stepsNote}
        register={register}
        signInHref={signInHref}
      />

      <section className="py-16 sm:py-20 text-white" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight">{closing.title}</h2>
          <p className="text-base text-gray-300 mb-8 max-w-xl mx-auto leading-relaxed">{closing.body}</p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">{actions}</div>
        </div>
      </section>
    </div>
  );
}
