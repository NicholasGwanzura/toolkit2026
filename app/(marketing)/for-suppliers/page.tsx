import Image from 'next/image';
import { ShieldCheck, RefreshCw, BookOpen, CheckCircle } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';

const APPLY = SELF_SIGNUP_OPEN.supplier
  ? { href: '/supplier-register', label: 'Register as a Supplier' }
  : { href: '/contact', label: 'Request Supplier Onboarding' };

const CARDS = [
  {
    icon: <ShieldCheck />,
    title: 'Verify the Buyer Before Sale',
    description:
      'Before dispensing any regulated refrigerant, look up the buyer by registration number, QR code or full name. The tool returns live certification status, authorised refrigerant classes and standing with the NOU.',
  },
  {
    icon: <RefreshCw />,
    title: 'Reorders with an Audit Trail',
    description:
      'Place refrigerant reorders through the HEVACRAZ platform. Each order is approved first by HEVACRAZ, then by the NOU, and is logged immutably, so you have records for any inspection or EPR audit.',
  },
  {
    icon: <BookOpen />,
    title: 'Supplier Directory Listing',
    description:
      'Registered suppliers appear in the HEVACRAZ supplier directory, visible to signed-in technicians on the platform.',
  },
];

const TRUST_ITEMS = [
  {
    heading: 'Verification Is Recorded',
    body: 'The buyer check is part of every transaction, and HEVACRAZ keeps the verification trail.',
  },
  {
    heading: 'Every Reorder Is Tracked',
    body: 'HEVACRAZ and the NOU approve each reorder, so stock movements are recorded from the start.',
  },
  {
    heading: 'Sales Are Recorded',
    body: 'Each sale has a timestamped, signed record that can be consulted if a dispute arises.',
  },
];

export default function ForSuppliersPage() {
  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Hero */}
      <section className="pt-28 sm:pt-32 pb-16 sm:pb-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
          <div>
          <p className="text-[#D97706] text-xs font-semibold tracking-[0.24em] uppercase mb-4">
            For Suppliers
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight max-w-3xl">
            Verify Every Buyer Before You Sell Refrigerant
          </h1>
          <p className="mt-5 text-white/75 text-base sm:text-lg max-w-2xl leading-relaxed">
            Registered suppliers on HEVACRAZ must verify buyer certification before any refrigerant
            sale. The check reduces the risk of selling to unregistered buyers and of NOU
            sanctions, and it is recorded automatically.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <ButtonLink href={APPLY.href} variant="inverse">
              {APPLY.label}
            </ButtonLink>
            <ButtonLink
              href="/contact"
              variant="inverse-outline"
            >
              Contact Us
            </ButtonLink>
          </div>
          </div>
          <Image
              src="/images/site/supplier-id-check.webp"
              alt="A shop assistant at a refrigerant supply counter checking a technician's digital ID on a tablet"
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
              What Suppliers Can Do
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CARDS.map((card, i) => (
              <Card key={i}>
                <CardIcon>{card.icon}</CardIcon>
                <CardTitle>{card.title}</CardTitle>
                <CardBody>{card.description}</CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust block */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              How the Supplier Process Works
            </h2>
          </div>
          <ul className="space-y-6">
            {TRUST_ITEMS.map((item, i) => (
              <Card key={i} as="li" className="!h-auto flex-row items-start gap-4">
                <CardIcon className="mb-0">
                  <CheckCircle />
                </CardIcon>
                <div>
                  <CardTitle>{item.heading}</CardTitle>
                  <CardBody>{item.body}</CardBody>
                </div>
              </Card>
            ))}
          </ul>

          <div className="mt-10 sm:mt-12">
            <ButtonLink href={APPLY.href} size="lg">
              {APPLY.label}
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
