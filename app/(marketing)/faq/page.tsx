import type { Metadata } from 'next';
import { FaqBrowser } from '@/components/marketing/FaqBrowser';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description:
    'Answers for technicians, contractors, suppliers, students, trainers, lecturers and clients on registration, review, certification and verification.',
};

export default function FaqPage() {
  return <FaqBrowser />;
}
