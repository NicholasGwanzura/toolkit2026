import Image from 'next/image';
import { ShieldCheck, Users, Scale } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import { FinalCTA } from '@/components/marketing/FinalCTA';

const CARDS = [
  {
    icon: <ShieldCheck />,
    title: 'Verify Technicians',
    description:
      'Search the National RAC Technician Registry by name, registration number or QR code before awarding any installation or maintenance contract. Every result shows live certification status.',
    cta: 'Search the Registry',
    href: '/verify-technician',
  },
  {
    icon: <Users />,
    title: 'Enterprise Team Management',
    description:
      'Enrol your workforce, track CPD credits, manage bulk certification renewals and generate compliance reports from one dashboard. Custom pricing applies for teams of 5 or more.',
    cta: 'Contact Sales',
    href: '/contact',
  },
  {
    icon: <Scale />,
    title: 'NOU Compliance Alignment',
    description:
      'Keep refrigerant procurement and disposal in line with National Ozone Unit requirements. The platform provides audit trails, signed declarations and NOU-linked reporting.',
    cta: 'Ask About Compliance',
    href: '/contact',
  },
];

export default function ForBusinessesPage() {
  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Hero */}
      <section className="pt-28 sm:pt-32 pb-16 sm:pb-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
          <div>
          <p className="text-[#D97706] text-xs font-semibold tracking-[0.24em] uppercase mb-4">
            For Businesses
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight max-w-3xl">
            Check Technician Registration Before You Hire
          </h1>
          <p className="mt-5 text-white/75 text-base sm:text-lg max-w-2xl leading-relaxed">
            HEVACRAZ lets businesses verify the technicians they hire, manage team certifications
            and keep records for Zimbabwe&apos;s refrigerant regulations.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <ButtonLink href="/verify-technician" variant="inverse">
              Verify a Technician
            </ButtonLink>
            <ButtonLink
              href="/contact"
              variant="inverse-outline"
            >
              Contact Sales
            </ButtonLink>
          </div>
          </div>
          <Image
              src="/images/site/business-manager-technician.webp"
              alt="A supermarket manager and a refrigeration technician standing in front of display fridges while the technician shows a registration on a phone"
              width={1920}
              height={1071}
              sizes="(min-width: 1024px) 560px, 100vw"
              priority
              className="w-full rounded-lg border border-white/15 object-cover aspect-[16/10]"
            />
        </div>
      </section>

      {/* 3-card grid */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              What Businesses Can Do
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CARDS.map((card, i) => (
              <Card key={i}>
                <CardIcon>{card.icon}</CardIcon>
                <CardTitle>{card.title}</CardTitle>
                <CardBody className="mb-6">{card.description}</CardBody>
                <ButtonLink href={card.href} variant="secondary" className="mt-auto self-start">
                  {card.cta}
                </ButtonLink>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise */}
      <section className="py-16 sm:py-20 border-t" style={{ backgroundColor: '#FAFAF9', borderColor: '#E5E0DB' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight" style={{ color: '#1C1917' }}>
            Enterprise Accounts
          </h2>
          <p className="text-gray-600 text-base mb-8 leading-relaxed max-w-2xl mx-auto">
            Enterprise accounts include bulk certification management, a dedicated account contact
            and custom reporting exports.
          </p>
          <ButtonLink href="/contact" size="lg">
            Request an Enterprise Quote
          </ButtonLink>
        </div>
      </section>

      <FinalCTA
        title="Hiring an HVAC-R Technician?"
        body="Check their registration before you award the work."
        ctaLabel="Verify a Technician"
        href="/verify-technician"
      />
    </div>
  );
}
