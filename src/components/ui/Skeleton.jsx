import { cn } from "../../lib/util";

// Display a placeholder while application data is loading.
function Skeleton({ className, ...props }) {
  return (
    <div
      {...props}
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "rounded-control bg-muted",
        "animate-pulse motion-reduce:animate-none",
        className
      )}
    />
  );
}

// Loading placeholder for dashboard statistics.
function StatCardSkeleton({ className }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-4 rounded-card",
        "border border-border bg-card p-5 shadow-card",
        className
      )}
    >
      <span className="sr-only">Loading statistics</span>

      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="size-9" />
      </div>

      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-3 w-24" />
    </div>
  );
}

// Loading placeholder for tables and transaction lists.
function TableSkeleton({
  rows = 5,
  columns = 4,
  className,
}) {
  return (
    <div
      role="status"
      className={cn("w-full overflow-hidden", className)}
    >
      <span className="sr-only">Loading records</span>

      <div className="flex gap-4 border-b border-border bg-muted/50 p-4">
        {Array.from({ length: columns }, (_, index) => (
          <div key={index} className="min-w-0 flex-1">
            <Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </div>

      {Array.from({ length: rows }, (_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex gap-4 border-b border-border p-4 last:border-b-0"
        >
          {Array.from({ length: columns }, (_, columnIndex) => (
            <div key={columnIndex} className="min-w-0 flex-1">
              <Skeleton
                className={cn(
                  "h-4",
                  columnIndex === 0 ? "w-full" : "w-2/3"
                )}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// Loading placeholder for dashboard charts.
function ChartSkeleton({ className }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-5 rounded-card",
        "border border-border bg-card p-5 shadow-card",
        className
      )}
    >
      <span className="sr-only">Loading chart</span>

      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-3 w-24" />
      </div>

      <Skeleton className="h-56 w-full" />

      <div className="flex justify-between gap-3">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-3 w-8" />
        ))}
      </div>
    </div>
  );
}

export {
  Skeleton,
  StatCardSkeleton,
  TableSkeleton,
  ChartSkeleton,
};