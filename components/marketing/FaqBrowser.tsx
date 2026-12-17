'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { FAQS, FAQ_CATEGORIES, type FaqCategory, type FaqItem } from '@/components/marketing/faq-data';

type Filter = FaqCategory | 'all';

const slug = (q: string) =>
  q
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const ITEMS = FAQS.map((f) => ({ ...f, id: `${f.category}-${slug(f.question)}` }));
type Item = FaqItem & { id: string };

const MONO = 'font-mono text-[11px] uppercase tracking-wide';

export function FaqBrowser() {
  const [filter, setFilter] = useState<Filter | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());

  const q = query.trim().toLowerCase();
  const matches: Item[] = useMemo(
    () => (q ? ITEMS.filter((f) => `${f.question} ${f.answer}`.toLowerCase().includes(q)) : ITEMS),
    [q],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: matches.length };
    for (const m of matches) c[m.category] = (c[m.category] ?? 0) + 1;
    return c;
  }, [matches]);

  // Searching looks across every role; otherwise questions show once a role is chosen.
  const groups = FAQ_CATEGORIES.filter((c) => (q ? true : filter === 'all' || filter === c.id))
    .map((c) => ({ ...c, items: matches.filter((m) => m.category === c.id) }))
    .filter((g) => g.items.length > 0);
  const visible = groups.flatMap((g) => g.items);
  const allOpen = visible.length > 0 && visible.every((v) => open.has(v.id));

  const openFromHash = useCallback(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = ITEMS.find((i) => i.id === id);
    if (!target) return;
    setQuery('');
    setFilter(target.category);
    setOpen((prev) => new Set(prev).add(id));
    requestAnimationFrame(() => document.getElementById(`faq-${id}`)?.scrollIntoView({ block: 'start' }));
  }, []);

  useEffect(() => {
    const t = window.setTimeout(openFromHash, 0);
    window.addEventListener('hashchange', openFromHash);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('hashchange', openFromHash);
    };
  }, [openFromHash]);

  function toggle(id: string) {
    const isOpen = open.has(id);
    setOpen((prev) => {
      const next = new Set(prev);
      if (isOpen) next.delete(id);
      else next.add(id);
      return next;
    });
    const url = isOpen
      ? window.location.hash === `#${id}` ? window.location.pathname + window.location.search : null
      : `#${id}`;
    if (url !== null) window.history.replaceState(null, '', url);
  }

  // Typing opens every matching answer, so a hit inside an answer is visible without another click.
  function search(value: string) {
    setQuery(value);
    const term = value.trim().toLowerCase();
    setOpen(term ? new Set(ITEMS.filter((f) => `${f.question} ${f.answer}`.toLowerCase().includes(term)).map((f) => f.id)) : new Set());
  }

  function toggleAll() {
    setOpen((prev) => {
      const next = new Set(prev);
      for (const v of visible) {
        if (allOpen) next.delete(v.id);
        else next.add(v.id);
      }
      return next;
    });
  }

  const tabs: { id: Filter; label: string }[] = [{ id: 'all', label: 'All' }, ...FAQ_CATEGORIES];

  return (
    <div className="bg-white">
      <section className="border-b border-[#E7E5E4] pt-28 pb-10 sm:pt-32 sm:pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className={`${MONO} text-[#B45309]`}>FAQ</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl md:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#57534E] sm:text-lg">
            Answers on registration, review, certification and verification, for every role on the platform.
          </p>
          <div className="relative mt-8 max-w-xl">
            <label htmlFor="faq-search" className="sr-only">
              Search questions
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search Questions and Answers"
              className="min-h-11 w-full border border-[#E7E5E4] bg-white py-2.5 pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1C1917] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2"
            />
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl font-semibold text-[#1C1917] sm:text-2xl">Choose Your Role</h2>
          <p className="mt-1 text-sm text-[#78716C]">Tap a role to see its questions.</p>
          <ul className="mt-5 grid grid-cols-2 gap-px border border-[#E5E0DB] bg-[#E5E0DB] sm:grid-cols-3">
            {tabs.map((t) => {
              const active = !q && filter === t.id;
              const total = q ? counts[t.id] ?? 0 : ITEMS.filter((i) => t.id === 'all' || i.category === t.id).length;
              const blurb = 'blurb' in t ? (t as { blurb: string }).blurb : 'Every question, for every role.';
              return (
                <li key={t.id} className={`flex ${t.id === 'all' ? 'col-span-2 sm:col-span-1' : ''}`}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      search('');
                      setFilter(t.id);
                      requestAnimationFrame(() => document.getElementById('faq-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                    }}
                    className={`flex w-full min-w-0 flex-col items-start gap-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706] p-6 sm:p-7 ${
                      active ? 'bg-[#1C1917] text-white' : 'bg-white text-[#1C1917] hover:bg-[#FAFAF9]'
                    }`}
                  >
                    <span className={`${MONO} ${active ? 'text-[#D6D3D1]' : 'text-[#B45309]'}`}>
                      {total} {total === 1 ? 'Question' : 'Questions'}
                    </span>
                    <span className="text-base font-semibold leading-snug">{t.label}</span>
                    <span className={`text-xs leading-5 ${active ? 'text-[#D6D3D1]' : 'text-[#78716C]'}`}>{blurb}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div id="faq-results" className="mt-10 scroll-mt-24">
            {visible.length > 0 && (
              <div className="mb-6 flex items-center justify-between gap-4">
                <p className={`${MONO} text-[#78716C]`} aria-live="polite">
                  {visible.length} {visible.length === 1 ? 'Question' : 'Questions'}
                </p>
                <button
                  type="button"
                  onClick={toggleAll}
                  className={`${MONO} min-h-9 border border-[#E7E5E4] bg-white px-3 text-[#44403C] hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]`}
                >
                  {allOpen ? 'Collapse All' : 'Expand All'}
                </button>
              </div>
            )}

            {!q && filter === null ? null : visible.length === 0 ? (
              <div className="border border-[#E7E5E4] bg-[#FAFAF9] p-6 sm:p-8">
                <p className="font-semibold text-[#1C1917]">No questions match</p>
                <p className="mt-2 text-sm leading-6 text-[#44403C]">
                  Nothing found for &ldquo;{query.trim()}&rdquo;. Try a different word, or{' '}
                  <Link href="/contact" className="font-semibold text-[#B45309] underline underline-offset-4">
                    contact us
                  </Link>{' '}
                  and we will help.
                </p>
              </div>
            ) : (
              <div className="space-y-10">
                {groups.map((g) => (
                  <section key={g.id} aria-labelledby={`faq-group-${g.id}`}>
                    <header className="mb-3">
                      <h2 id={`faq-group-${g.id}`} className="text-xl font-semibold text-[#1C1917]">
                        {g.label}
                      </h2>
                      <p className="mt-1 text-sm text-[#78716C]">{g.blurb}</p>
                    </header>
                    <ul className="flex flex-col gap-px border border-[#E7E5E4] bg-[#E7E5E4]">
                      {g.items.map((faq) => {
                        const isOpen = open.has(faq.id);
                        return (
                          <li key={faq.id} id={`faq-${faq.id}`} className="scroll-mt-24 bg-white">
                            <h3>
                              <button
                                type="button"
                                id={`faq-btn-${faq.id}`}
                                aria-expanded={isOpen}
                                aria-controls={`faq-panel-${faq.id}`}
                                onClick={() => toggle(faq.id)}
                                className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309] sm:px-6 sm:py-5"
                              >
                                <span className="text-base font-semibold leading-snug text-[#1C1917]">{faq.question}</span>
                                <span aria-hidden="true" className="mt-0.5 shrink-0 text-[#1C1917]">
                                  {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                </span>
                              </button>
                            </h3>
                            <div
                              id={`faq-panel-${faq.id}`}
                              role="region"
                              aria-labelledby={`faq-btn-${faq.id}`}
                              className={`grid transition-[grid-template-rows,visibility] duration-200 motion-reduce:transition-none ${
                                isOpen ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
                              }`}
                            >
                              <div className="overflow-hidden">
                                <p className="px-4 pb-5 text-sm leading-6 text-[#44403C] sm:px-6">{faq.answer}</p>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}

            <aside className="mt-12 border border-[#E7E5E4] bg-white p-6 sm:p-8">
              <p className={`${MONO} text-[#78716C]`}>Support</p>
              <h2 className="mt-2 text-xl font-semibold text-[#1C1917]">Still Have a Question?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#44403C]">
                Send us a message, or check a technician&rsquo;s registration yourself.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/contact">Contact Us</ButtonLink>
                <ButtonLink href="/verify-technician" variant="secondary">
                  Find a Certified Technician
                </ButtonLink>
              </div>
              <dl className="mt-6 grid gap-px border border-[#E7E5E4] bg-[#E7E5E4] text-sm sm:grid-cols-2">
                <div className="bg-[#FAFAF9] p-4">
                  <dt className={`${MONO} text-[#78716C]`}>NOU</dt>
                  <dd className="mt-1 break-all">
                    <a href="mailto:nouzimbabwe@gmail.com" className="font-semibold text-[#B45309] underline underline-offset-4">
                      nouzimbabwe@gmail.com
                    </a>
                  </dd>
                </div>
                <div className="bg-[#FAFAF9] p-4">
                  <dt className={`${MONO} text-[#78716C]`}>HEVACRAZ</dt>
                  <dd className="mt-1 break-all">
                    <a href="mailto:info@hevacraz.co.zw" className="font-semibold text-[#B45309] underline underline-offset-4">
                      info@hevacraz.co.zw
                    </a>
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
