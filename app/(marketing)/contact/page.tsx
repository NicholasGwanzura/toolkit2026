'use client';

import { useState } from 'react';
import { Mail, MapPin, Phone, CheckCircle } from 'lucide-react';
import { Button } from '@/components/marketing/Button';
import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import { FormField, FormProblems, useFieldErrors } from '@/components/marketing/FormField';
import { emailError, required } from '@/lib/form-validation';

const inputClass = 'w-full rounded-md border border-[#D6D3D1] bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const fields = useFieldErrors({
    'contact-name': required(form.name, 'Enter your name.'),
    'contact-email': emailError(form.email),
    'contact-subject': required(form.subject, 'Choose a topic.'),
    'contact-message': required(form.message, 'Write your message.'),
  });
  const field = (id: string) => ({ id, required: true, error: fields.errorFor(id) });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.check()) return;
    setError('');
    setIsSending(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to send message');
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      <section className="pt-28 sm:pt-32 pb-14 sm:pb-16 " style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[#B45309] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Contact</p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            Contact HEVACRAZ
          </h1>
          <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Membership enquiries, supplier onboarding, training bookings and compliance questions. We
            typically reply within one working day.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Contact details */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="!h-auto flex-row items-start gap-4">
                <CardIcon className="">
                  <MapPin />
                </CardIcon>
                <div>
                  <CardTitle>Head Office</CardTitle>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  661 Lorraine Drive<br />
                  Bluff Hill, Harare, Zimbabwe
                </p>
                </div>
              </Card>

              <Card className="!h-auto flex-row items-start gap-4">
                <CardIcon className="">
                  <Mail />
                </CardIcon>
                <div>
                  <CardTitle>Email</CardTitle>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  <a href="mailto:info@hevacraz.co.zw" className="hover:underline">info@hevacraz.co.zw</a>
                </p>
                <p className="text-sm leading-6 text-gray-600">
                  <a href="mailto:compliance@hevacraz.co.zw" className="hover:underline">compliance@hevacraz.co.zw</a>
                </p>
                </div>
              </Card>

              <Card className="!h-auto flex-row items-start gap-4">
                <CardIcon className="">
                  <Phone />
                </CardIcon>
                <div>
                  <CardTitle>Phone</CardTitle>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  <a href="tel:+263772630517" className="hover:underline">+263 772 630 517</a>
                </p>
                <p className="text-sm leading-6 text-gray-600">
                  <a href="tel:+263773034528" className="hover:underline">+263 773 034 528</a>
                </p>
                <p className="mt-1 text-xs text-gray-500">Mon-Fri, 08:00-17:00 CAT</p>
                </div>
              </Card>

              <Card className="!h-auto flex-row items-start gap-4">
                <CardIcon className="">
                  <MapPin />
                </CardIcon>
                <div>
                  <CardTitle>National Ozone Unit</CardTitle>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Ministry of Environment, Climate and Wildlife<br />
                  12th Floor, Kaguvi Building, Central Avenue<br />
                  Private Bag 7753 Causeway<br />
                  Harare, Zimbabwe
                </p>
                <p className="mt-2 text-sm leading-6 text-gray-600">Tel: (263) 4 701551/701691/2</p>
                <p className="text-sm leading-6 text-gray-600">
                  <a href="tel:+263778410281" className="hover:underline">+263 778 410 281</a>
                </p>
                <p className="text-sm leading-6 text-gray-600">
                  <a href="mailto:nou@environment.gov.zw" className="hover:underline">nou@environment.gov.zw</a>
                </p>
                </div>
              </Card>
            </div>

            {/* Form */}
            <div className="lg:col-span-2">
              <Card padding="lg" className="!h-auto">
                {submitted ? (
                  <div className="text-center py-12">
                    <div className="inline-flex p-3 mb-4" style={{ backgroundColor: 'rgba(90,125,90,0.1)' }}>
                      <CheckCircle className="h-10 w-10" style={{ color: '#5A7D5A' }} />
                    </div>
                    <h2 className="text-2xl font-bold" style={{ color: '#1C1917' }}>Message Received</h2>
                    <p className="mt-3 text-gray-600 max-w-md mx-auto">
                      Thanks {form.name || 'for reaching out'}. A member of the HEVACRAZ team will respond to <strong>{form.email}</strong> within one working day.
                    </p>
                    <Button
                      variant="secondary"
                      className="mt-6"
                      onClick={() => {
                        setSubmitted(false);
                        setError('');
                        setForm({ name: '', email: '', subject: '', message: '' });
                      }}
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} onBlur={fields.onBlur} noValidate className="space-y-5">
                    <h2 className="text-2xl font-bold mb-6" style={{ color: '#1C1917' }}>Send Us a Message</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <FormField {...field('contact-name')} label="Name">
                        <input type="text" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
                      </FormField>
                      <FormField {...field('contact-email')} label="Email">
                        <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
                      </FormField>
                    </div>
                    <FormField {...field('contact-subject')} label="Subject">
                      <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass}>
                        <option value="">Select a topic</option>
                        <option value="membership">Membership enquiry</option>
                        <option value="supplier">Supplier onboarding</option>
                        <option value="training">Training booking</option>
                        <option value="compliance">Compliance / NOU</option>
                        <option value="enterprise">Enterprise sales</option>
                        <option value="other">Other</option>
                      </select>
                    </FormField>
                    <FormField {...field('contact-message')} label="Message">
                      <textarea rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={inputClass} />
                    </FormField>
                    <FormProblems
                      count={fields.invalidCount}
                      error={error === 'Email service unavailable' ? 'Email is not configured yet. Please use info@hevacraz.co.zw for now.' : error || null}
                    />
                    <Button type="submit" disabled={isSending}>
                      {isSending ? 'Sending...' : 'Send Message'}
                    </Button>
                  </form>
                )}
              </Card>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
