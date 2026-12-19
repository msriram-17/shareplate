export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card-surface animate-pulse overflow-hidden">
          <div className="aspect-[16/10] bg-cream-200" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-3/4 rounded bg-cream-200" />
            <div className="h-4 w-full rounded bg-cream-200" />
            <div className="h-4 w-2/3 rounded bg-cream-200" />
            <div className="pt-2">
              <div className="h-2 w-full rounded-full bg-cream-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
