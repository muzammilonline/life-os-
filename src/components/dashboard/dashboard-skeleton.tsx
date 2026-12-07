const spans = [
  "xl:col-span-3",
  "xl:col-span-3",
  "xl:col-span-2",
  "xl:col-span-2",
  "sm:col-span-2 xl:col-span-2 xl:row-span-2",
  "sm:col-span-2 xl:col-span-4",
];

export function DashboardSkeleton() {
  return (
    <div className="bento" aria-busy="true" aria-label="Loading dashboard">
      {spans.map((span, index) => (
        <div
          key={`${span}-${index}`}
          className={`h-56 animate-pulse glass ${span}`}
        />
      ))}
    </div>
  );
}
