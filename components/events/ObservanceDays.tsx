'use client';

import { useState } from 'react';
import { Card, CardGrid } from '@/components/marketing/Card';
import { KEY_DATES } from '@/lib/key-dates';

const DAY_MS = 86_400_000;

function nextOccurrence(month: number, day: number, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let date = new Date(now.getFullYear(), month - 1, day);
  if (date < today) date = new Date(now.getFullYear() + 1, month - 1, day);
  return { date, daysAway: Math.round((date.getTime() - today.getTime()) / DAY_MS) };
}

function countdown(daysAway: number) {
  if (daysAway === 0) return 'Today';
  if (daysAway === 1) return 'Tomorrow';
  return `In ${daysAway} days`;
}

export default function ObservanceDays() {
  const [now] = useState(() => new Date());
  const items = KEY_DATES.map((o) => ({ ...o, ...nextOccurrence(o.month, o.day, now) })).sort(
    (a, b) => a.daysAway - b.daysAway,
  );

  return (
    <section aria-labelledby="observance-days" className="py-12 sm:py-16">
      <h2 id="observance-days" className="text-2xl font-bold tracking-tight text-[#1C1917] sm:text-3xl">
        International Days
      </h2>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#57534E]">
        Days the refrigeration and air-conditioning sector marks every year, in the order they next fall.
      </p>

      <CardGrid as="ul" cols={3} className="mt-8">
        {items.map((item) => (
          <Card as="li" key={item.name} cell>
            <div className="flex gap-4">
              <div className="card-icon flex h-16 w-16 shrink-0 flex-col items-center justify-center border border-[#E5E0DB] bg-[#F7F4EF]">
                <span className="font-mono text-[11px] text-[#B45309]">
                  {item.date.toLocaleDateString('en-GB', { month: 'short' })}
                </span>
                <span className="font-mono text-2xl font-bold leading-none text-[#1C1917]">{item.day}</span>
              </div>
              <div className="min-w-0">
                <p className="font-mono text-xs text-[#78716C]">{countdown(item.daysAway)}</p>
                <h3 className="mt-0.5 text-base font-semibold leading-snug text-[#1C1917]">{item.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">{item.body}</p>
              </div>
            </div>
          </Card>
        ))}
      </CardGrid>
    </section>
  );
}
