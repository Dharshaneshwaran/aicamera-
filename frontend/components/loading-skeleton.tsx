export function DashboardSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-20 animate-pulse rounded-xl border border-white/10 bg-white/5" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5 xl:col-span-2" />
        <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
      </div>
    </div>
  );
}



