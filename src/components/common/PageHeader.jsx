import { cn } from "../../lib/util";

// Provide a consistent heading and action area across application pages.
function PageHeader({
  title,
  description,
  actions,
  children,
  className,
}) {
  return (
    <div
      data-slot="page-header"
      className={cn(
        "flex flex-col gap-4",
        "sm:flex-row sm:items-start sm:justify-between",
        className
      )}
    >
      {/* Page title and supporting description */}
      <div className="min-w-0 flex-1 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          {title}
        </h1>

        {description && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}

        {children}
      </div>

      {/* Page-specific actions and controls */}
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export { PageHeader };