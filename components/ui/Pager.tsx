'use client';

import { pageCount } from '@/lib/paging';

/** Previous / Next bar for server-paged lists. Renders nothing when everything fits on one page. */
export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = pageCount(total, pageSize);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-[#E5E0DB] px-4 py-3 text-sm">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button>
      <span className="text-[#57534E]">Page {page} of {pages} · {total} total</span>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="border border-[#E5E0DB] px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
    </div>
  );
}
