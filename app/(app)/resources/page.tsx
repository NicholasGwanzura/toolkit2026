'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Download, ExternalLink, FileText, Search } from 'lucide-react';
import {
  filterResources,
  RESOURCE_CATEGORIES,
  TOOLKIT_RESOURCES,
  type ResourceCategory,
  type ToolkitTool,
} from '@/lib/toolkit-resources';
import { controlClass } from '@/components/ui/field-styles';

const TOOLS: ToolkitTool[] = ['Commercial Refrigeration Sizing Tool', 'Field Toolkit', 'Refrigerant Database', 'Safety and Incident Reports'];
const field = controlClass('input', { size: 'sm' });

const GUIDE_TEXT = 'commercial refrigeration installation local assembly technician field guide handbook pdf sizing charging commissioning hevacraz';

function isPdf(url: string) {
  return /\.pdf($|[?#])/i.test(url);
}

/** The bundled field guide is a load-and-sizing handbook used by the Sizing Tool and Field Toolkit. */
function showGuide(query: string, category: ResourceCategory | 'all', tool: ToolkitTool | 'all') {
  const q = query.trim().toLowerCase();
  if (q && !q.split(/\s+/).every((w) => GUIDE_TEXT.includes(w))) return false;
  if (category !== 'all' && category !== 'Load and sizing') return false;
  if (tool !== 'all' && tool !== 'Commercial Refrigeration Sizing Tool' && tool !== 'Field Toolkit') return false;
  return true;
}

export default function ResourcesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ResourceCategory | 'all'>('all');
  const [tool, setTool] = useState<ToolkitTool | 'all'>('all');

  const visible = useMemo(() => filterResources(TOOLKIT_RESOURCES, { query, category, tool }), [query, category, tool]);
  const documents = visible.filter((r) => isPdf(r.url));
  const references = visible.filter((r) => !isPdf(r.url));
  const groups = RESOURCE_CATEGORIES.map((name) => ({ name, items: references.filter((r) => r.category === name) })).filter((g) => g.items.length > 0);
  const filtering = query.trim() !== '' || category !== 'all' || tool !== 'all';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">Resources</h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-[#57534E]">
          Handbooks to download, and the standards and references behind the Commercial Refrigeration Sizing Tool and Field Toolkit.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs font-semibold text-[#57534E]">Search
          <span className="relative mt-1 block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A8A29E]" aria-hidden="true" />
            <input type="search" className={`${field} pl-8`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. ASHRAE, SANS, Copeland" />
          </span>
        </label>
        <label className="block text-xs font-semibold text-[#57534E]">Topic
          <select className={`${field} mt-1`} value={category} onChange={(e) => setCategory(e.target.value as ResourceCategory | 'all')}>
            <option value="all">All Topics</option>
            {RESOURCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-[#57534E]">Used In
          <select className={`${field} mt-1`} value={tool} onChange={(e) => setTool(e.target.value as ToolkitTool | 'all')}>
            <option value="all">Every Tool</option>
            {TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>

      <section aria-labelledby="res-handbooks" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#E5E0DB] pb-2">
          <h2 id="res-handbooks" className="text-base font-semibold text-[#1C1917]">Handbooks and PDFs</h2>
          <span className="font-mono text-xs text-[#78716C]">{documents.length + (showGuide(query, category, tool) ? 1 : 0)}</span>
        </div>
        <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
          {showGuide(query, category, tool) && (
            <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Image
                src="/downloads/commercial-refrigeration-field-guide-cover.jpg"
                alt="Cover of the Commercial Refrigeration Installation & Local Assembly technician field guide"
                width={56}
                height={72}
                className="h-auto w-14 shrink-0 border border-[#E5E0DB]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1C1917]">Commercial Refrigeration Installation and Local Assembly: Technician Field Guide</p>
                <p className="mt-1 text-xs leading-5 text-[#57534E]">A practical sequence from cooling load and sizing through installation, testing, charging, commissioning and records.</p>
                <p className="mt-1 font-mono text-xs text-[#78716C]">PDF · 3.5 MB · HEVACRAZ</p>
              </div>
              <a
                href="/downloads/commercial-refrigeration-installation-field-guide-zimbabwe.pdf"
                download
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 bg-[#1C1917] px-3 text-xs font-medium text-white hover:bg-[#44403C]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download
              </a>
            </li>
          )}
          {documents.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#E5E0DB] bg-[#FAFAF9]" aria-hidden="true">
                <FileText className="h-5 w-5 text-[#78716C]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1C1917]">{r.name}</p>
                <p className="mt-1 text-xs leading-5 text-[#57534E]">{r.description}</p>
                <p className="mt-1 font-mono text-xs text-[#78716C]">PDF · {r.category}</p>
              </div>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border border-[#E5E0DB] bg-white px-3 text-xs font-medium text-[#1C1917] hover:bg-[#FAFAF9]"
              >
                Open PDF <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">{r.name} (opens in a new tab)</span>
              </a>
            </li>
          ))}
          {documents.length === 0 && !showGuide(query, category, tool) && (
            <li className="p-4 text-sm text-[#57534E]">No handbooks match. Clear the search or choose another topic.</li>
          )}
        </ul>
      </section>

      <section aria-labelledby="res-references" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3 border-b border-[#E5E0DB] pb-2">
          <div>
            <h2 id="res-references" className="text-base font-semibold text-[#1C1917]">References</h2>
            <p className="mt-0.5 text-xs text-[#57534E]">Links open the publisher&apos;s own site. Some standards must be bought; check you have the current edition.</p>
          </div>
          <span className="font-mono text-xs text-[#78716C]">{references.length}</span>
        </div>
        {groups.length === 0 ? (
          <p className="border border-[#E5E0DB] bg-white p-4 text-sm text-[#57534E]">{filtering ? 'No references match. Clear the search or choose another topic.' : 'No references yet.'}</p>
        ) : (
          groups.map((group) => (
            <div key={group.name} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#78716C]">{group.name}</h3>
              <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
                {group.items.map((r) => (
                  <li key={r.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917]">{r.name}</p>
                      <p className="mt-1 text-xs leading-5 text-[#57534E]">{r.description}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {r.usedIn.map((t) => (
                          <span key={t} className="border border-[#E5E0DB] bg-[#FAFAF9] px-1.5 py-0.5 text-[11px] font-medium text-[#57534E]">{t}</span>
                        ))}
                      </div>
                    </div>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start text-xs font-semibold text-[#B45309] hover:underline"
                    >
                      Open <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">{r.name} (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
