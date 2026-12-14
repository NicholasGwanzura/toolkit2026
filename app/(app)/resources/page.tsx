'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Download, ExternalLink, Search } from 'lucide-react';
import {
  filterResources,
  RESOURCE_CATEGORIES,
  TOOLKIT_RESOURCES,
  type ResourceCategory,
  type ToolkitTool,
} from '@/lib/toolkit-resources';
import { controlClass } from '@/components/ui/field-styles';

const TOOLS: ToolkitTool[] = ['Commercial Refrigeration Sizing Tool', 'Field Toolkit', 'WhatGas', 'Safety Center'];
const field = controlClass('input', { className: 'mt-1' });

export default function ResourcesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ResourceCategory | 'all'>('all');
  const [tool, setTool] = useState<ToolkitTool | 'all'>('all');

  const visible = useMemo(() => filterResources(TOOLKIT_RESOURCES, { query, category, tool }), [query, category, tool]);
  const groups = RESOURCE_CATEGORIES.map((name) => ({ name, items: visible.filter((r) => r.category === name) })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Resources</h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-[#57534E]">
          The standards, handbooks and tools behind the Commercial Refrigeration Sizing Tool, Field Toolkit and WhatGas. Links open the publisher&apos;s own site, and some standards must be bought.
          Always check you are using the current edition.
        </p>
      </div>

      <div className="flex flex-col gap-4 border border-[#E5E0DB] bg-white p-4 sm:flex-row sm:items-center">
        <Image
          src="/downloads/commercial-refrigeration-field-guide-cover.jpg"
          alt="Cover of the Commercial Refrigeration Installation & Local Assembly technician field guide"
          width={80}
          height={103}
          className="h-auto w-20 shrink-0 border border-[#E5E0DB]"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#1C1917]">Commercial Refrigeration Installation &amp; Local Assembly — technician field guide (PDF, 3.5 MB)</p>
          <p className="mt-1 text-xs leading-5 text-[#57534E]">A practical sequence from cooling load and sizing through installation, testing, charging, commissioning and records.</p>
        </div>
        <a
          href="/downloads/commercial-refrigeration-installation-field-guide-zimbabwe.pdf"
          download
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#B45309] hover:text-[#B45309] sm:min-h-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" /> Download PDF
        </a>
      </div>

      <div className="grid grid-cols-1 gap-3 border border-[#E5E0DB] bg-white p-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-[#1C1917]">Search
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" aria-hidden="true" />
            <input type="search" className={`${field} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. ASHRAE, SANS, Copeland" />
          </span>
        </label>
        <label className="block text-sm font-medium text-[#1C1917]">Topic
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as ResourceCategory | 'all')}>
            <option value="all">All topics</option>
            {RESOURCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-[#1C1917]">Used in
          <select className={field} value={tool} onChange={(e) => setTool(e.target.value as ToolkitTool | 'all')}>
            <option value="all">Every tool</option>
            {TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>

      {groups.length === 0 ? (
        <p className="border border-[#E5E0DB] bg-white p-6 text-sm text-[#57534E]">Nothing matches. Clear the search or choose another topic.</p>
      ) : (
        groups.map((group) => (
          <section key={group.name} aria-labelledby={`res-${group.name}`} className="space-y-3">
            <h2 id={`res-${group.name}`} className="text-sm font-bold text-[#78716C]">{group.name}</h2>
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {group.items.map((r) => (
                <li key={r.id} className="flex flex-col justify-between gap-3 border border-[#E5E0DB] bg-white p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1C1917]">{r.name}</p>
                    <p className="mt-1 text-xs leading-5 text-[#57534E]">{r.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {r.usedIn.map((t) => (
                        <span key={t} className="border border-[#5A7D5A]/30 bg-[#EEF3EE] px-2 py-0.5 text-xs font-semibold text-[#2F4A2F]">{t}</span>
                      ))}
                    </div>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-[#B45309] hover:text-[#B45309] sm:min-h-0"
                    >
                      Open <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">{r.name} (opens in a new tab)</span>
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
