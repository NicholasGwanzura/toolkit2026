'use client';

import { useState } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle } from 'lucide-react';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      <section className="pt-28 sm:pt-32 pb-14 sm:pb-16 relative overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        <div
          aria-hidden
          className="absolute top-0 right-0 w-[420px] h-[280px] opacity-[0.08] pointer-events-none blur-3xl"
          style={{ background: 'radial-gradient(closest-side, #5A7D5A, transparent 70%)' }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[#D97706] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Get in touch</p>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08]" style={{ color: '#1C1917' }}>
            Contact HEVACRAZ
          </h1>
          <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Membership enquiries, supplier onboarding, training bookings, compliance questions. We
            typically reply within one working day.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Contact details */}
            <div className="lg:col-span-1 space-y-6">
              <div className="p-6 border" style={{ borderColor: '#E5E0DB' }}>
                <div className="flex items-start gap-3">
                  <div className="p-2" style={{ backgroundColor: 'rgba(217,119,6,0.1)', color: '#D97706' }}>
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#1C1917' }}>Head office</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                      661 Lorraine Drive<br />
                      Bluff Hill, Harare, Zimbabwe
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 border" style={{ borderColor: '#E5E0DB' }}>
                <div className="flex items-start gap-3">
                  <div className="p-2" style={{ backgroundColor: 'rgba(90,125,90,0.1)', color: '#5A7D5A' }}>
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#1C1917' }}>Email</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      <a href="mailto:info@hevacraz.co.zw" className="hover:underline">info@hevacraz.co.zw</a>
                    </p>
                    <p className="text-sm text-gray-600">
                      <a href="mailto:compliance@hevacraz.co.zw" className="hover:underline">compliance@hevacraz.co.zw</a>
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 border" style={{ borderColor: '#E5E0DB' }}>
                <div className="flex items-start gap-3">
                  <div className="p-2" style={{ backgroundColor: 'rgba(28,25,23,0.08)', color: '#1C1917' }}>
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#1C1917' }}>Phone</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      <a href="tel:+263772630517" className="hover:underline">+263 772 630 517</a>
                    </p>
                    <p className="text-sm text-gray-600">
                      <a href="tel:+263773034528" className="hover:underline">+263 773 034 528</a>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Mon-Fri · 08:00-17:00 CAT</p>
                  </div>
                </div>
              </div>

              <div className="p-6 border" style={{ borderColor: '#E5E0DB' }}>
                <div className="flex items-start gap-3">
                  <div className="p-2" style={{ backgroundColor: 'rgba(90,125,90,0.1)', color: '#5A7D5A' }}>
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: '#1C1917' }}>National Ozone Unit</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                      Ministry of Environment, Water and Climate<br />
                      12th Floor, Kaguvi Building, Central Avenue<br />
                      Private Bag 7753 Causeway<br />
                      Harare, Zimbabwe
                    </p>
                    <p className="text-sm text-gray-600 mt-2">Tel: (263) 4 701551/701691/2</p>
                    <p className="text-sm text-gray-600">
                      <a href="tel:+263778410281" className="hover:underline">+263 778 410 281</a>
                    </p>
                    <p className="text-sm text-gray-600">
                      <a href="mailto:nou@environment.gov.zw" className="hover:underline">nou@environment.gov.zw</a>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="lg:col-span-2">
              <div className="p-8 border" style={{ backgroundColor: 'white', borderColor: '#E5E0DB' }}>
                {submitted ? (
                  <div className="text-center py-12">
                    <div className="inline-flex p-3 mb-4" style={{ backgroundColor: 'rgba(90,125,90,0.1)' }}>
                      <CheckCircle className="h-10 w-10" style={{ color: '#5A7D5A' }} />
                    </div>
                    <h2 className="text-2xl font-bold" style={{ color: '#1C1917' }}>Message received</h2>
                    <p className="mt-3 text-gray-600 max-w-md mx-auto">
                      Thanks {form.name || 'for reaching out'}. A member of the HEVACRAZ team will respond to <strong>{form.email}</strong> within one working day.
                    </p>
                    <button
                      onClick={() => {
                        setSubmitted(false);
                        setError('');
                        setForm({ name: '', email: '', subject: '', message: '' });
                      }}
                      className="mt-6 text-sm font-semibold"
                      style={{ color: '#D97706' }}
                    >
                      Send another message →
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <h2 className="text-2xl font-bold mb-6" style={{ color: '#1C1917' }}>Send us a message</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {error && (
                      <div className="border px-4 py-3 text-sm font-medium" style={{ borderColor: '#FCA5A5', backgroundColor: '#FEF2F2', color: '#991B1B' }}>
                        {error === 'Email service unavailable'
                          ? 'Email is not configured yet. Please use info@hevacraz.co.zw for now.'
                          : error}
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: '#1C1917' }}>Name</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          className="w-full px-4 py-3 border focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                          style={{ borderColor: '#E5E0DB' }}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2" style={{ color: '#1C1917' }}>Email</label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          className="w-full px-4 py-3 border focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                          style={{ borderColor: '#E5E0DB' }}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: '#1C1917' }}>Subject</label>
                      <select
                        required
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="w-full px-4 py-3 border focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-transparent bg-white"
                        style={{ borderColor: '#E5E0DB' }}
                      >
                        <option value="">Select a topic</option>
                        <option value="membership">Membership enquiry</option>
                        <option value="supplier">Supplier onboarding</option>
                        <option value="training">Training booking</option>
                        <option value="compliance">Compliance / NOU</option>
                        <option value="enterprise">Enterprise sales</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: '#1C1917' }}>Message</label>
                      <textarea
                        required
                        rows={6}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        className="w-full px-4 py-3 border focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-transparent"
                        style={{ borderColor: '#E5E0DB' }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSending}
                      className="inline-flex items-center gap-2 px-6 py-3 font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                      style={{ backgroundColor: isSending ? '#A8A29E' : '#D97706' }}
                    >
                      {isSending ? 'Sending...' : 'Send message'}
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter strip */}
      <section className="py-16 text-white" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold">Stay in the loop</h2>
          <p className="mt-3 text-gray-300">Monthly updates on certification changes, training dates, and NOU compliance news.</p>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              placeholder="you@example.com"
              className="flex-1 px-4 py-3 text-gray-900 focus:outline-none"
            />
            <button
              type="submit"
              className="px-6 py-3 font-semibold text-white"
              style={{ backgroundColor: '#D97706' }}
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
