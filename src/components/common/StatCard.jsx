import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { cn } from "../../lib/util";
import { Card } from "../ui/Card";

const iconVariants = {
  default: "bg-muted text-muted-foreground",
  primary: "bg-primary-light text-primary",
  success: "bg-success-light text-success",
  warning: "bg-warning-light text-warning",
  destructive: "bg-destructive-light text-destructive",
  info: "bg-info-light text-info",
};

// Display a key performance indicator with optional trend information.
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  variant = "primary",
  trend,
  className,
}) {
  const TrendIcon =
    trend?.direction === "up"
      ? ArrowUpRight
      : trend?.direction === "down"
        ? ArrowDownRight
        : Minus;

  const trendColor =
    trend?.sentiment === "positive"
      ? "text-success"
      : trend?.sentiment === "negative"
        ? "text-destructive"
        : "text-muted-foreground";

  return (
    <Card
      className={cn(
        "flex min-w-0 flex-col gap-4 p-5 sm:p-6",
        "transition-shadow duration-200 ease-smooth",
        "hover:shadow-dropdown",
        className
      )}
    >
      {/* Metric title and icon */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">
          {title}
        </p>

        {Icon && (
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-control",
              iconVariants[variant] ?? iconVariants.default
            )}
          >
            <Icon
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </div>
        )}
      </div>

      {/* Metric value */}
      <div className="space-y-2">
        <p className="break-words text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-[28px]">
          {value ?? "—"}
        </p>

        {/* Optional trend and supporting description */}
        {(trend || description) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {trend && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-xs font-semibold",
                  trendColor
                )}
              >
                <TrendIcon
                  aria-hidden="true"
                  className="size-3.5"
                />

                {trend.value}
              </span>
            )}

            {description && (
              <span className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

export { StatCard };