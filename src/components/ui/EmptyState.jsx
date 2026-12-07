import { Inbox } from "lucide-react";
import { cn } from "../../lib/util";

// Display consistent empty states across dashboards, tables and lists.
function EmptyState({
  icon: Icon = Inbox,
  title = "No records yet",
  description,
  action,
  className,
  compact = false,
  ...props
}) {
  return (
    <div
      {...props}
      data-slot="empty-state"
      className={cn(
        "flex w-full flex-col items-center justify-center",
        "text-center animate-fade-in",
        compact ? "gap-3 px-4 py-8" : "gap-4 px-6 py-14",
        className
      )}
    >
      {/* Visual indicator for the empty state. */}
      {Icon && (
        <div
          className={cn(
            "flex items-center justify-center",
            "rounded-xl bg-muted text-muted-foreground",
            compact ? "size-10" : "size-14"
          )}
        >
          <Icon
            aria-hidden="true"
            className={compact ? "size-5" : "size-6"}
            strokeWidth={1.5}
          />
        </div>
      )}

      {/* Explain why there is no content and what to do next. */}
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3
          className={cn(
            "font-semibold text-foreground",
            compact ? "text-sm" : "text-base"
          )}
        >
          {title}
        </h3>

        {description && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      {/* Optional action to help the user get started. */}
      {action && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action}
        </div>
      )}
    </div>
  );
}

export { EmptyState };