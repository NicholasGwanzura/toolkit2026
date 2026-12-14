export default function Loading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <div className="h-8 w-56 animate-pulse rounded bg-[#F5F5F4]" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[#F5F5F4]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-32 animate-pulse rounded-lg bg-[#F5F5F4]" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
