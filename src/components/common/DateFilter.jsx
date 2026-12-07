import { CalendarDays } from "lucide-react";
import { cn } from "../../lib/util";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";

export const datePresets = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last7days", label: "Last 7 days" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "custom", label: "Custom" },
];

// Format a date using the user's local timezone.
function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Resolve the inclusive date range for a selected preset.
export function getDateRange(preset, referenceDate = new Date()) {
  const start = new Date(referenceDate);
  const end = new Date(referenceDate);

  switch (preset) {
    case "yesterday":
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
      break;

    case "last7days":
      start.setDate(start.getDate() - 6);
      break;

    case "thisMonth":
      start.setDate(1);
      break;

    case "lastMonth":
      start.setDate(1);
      start.setMonth(start.getMonth() - 1);
      end.setDate(0);
      break;

    case "today":
    default:
      break;
  }

  return {
    preset,
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

// Provide consistent date filtering across application modules.
function DateFilter({
  value,
  onChange,
  className,
  disabled = false,
}) {
  const selected = value ?? getDateRange("today");
  const today = formatLocalDate(new Date());

  function handlePresetChange(preset) {
    if (preset === "custom") {
      onChange?.({
        ...selected,
        preset: "custom",
      });

      return;
    }

    onChange?.(getDateRange(preset));
  }

  function handleStartDateChange(startDate) {
    if (!startDate || startDate > today) return;

    onChange?.({
      preset: "custom",
      startDate,
      endDate:
        startDate > selected.endDate
          ? startDate
          : selected.endDate,
    });
  }

  function handleEndDateChange(endDate) {
    if (
      !endDate ||
      endDate < selected.startDate ||
      endDate > today
    ) {
      return;
    }

    onChange?.({
      ...selected,
      preset: "custom",
      endDate,
    });
  }

  return (
    <div
      data-slot="date-filter"
      className={cn("flex flex-col gap-3", className)}
    >
      {/* Quick date range presets */}
      <div
        role="group"
        aria-label="Date range"
        className={cn(
          "inline-flex w-fit max-w-full flex-wrap items-center gap-1",
          "rounded-control border border-border bg-surface p-1"
        )}
      >
        <CalendarDays
          aria-hidden="true"
          className="mx-2 hidden size-4 shrink-0 text-muted-foreground sm:block"
          strokeWidth={1.8}
        />

        {datePresets.map((preset) => {
          const isActive = selected.preset === preset.value;

          return (
            <button
              key={preset.value}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => handlePresetChange(preset.value)}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-2",
                "text-xs font-medium",
                "transition-colors duration-200 ease-smooth",
                "disabled:opacity-50",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Custom date range controls */}
      {selected.preset === "custom" && (
        <div className="grid animate-slide-up grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>
              Start date

              <Input
                type="date"
                className="mt-1.5"
                value={selected.startDate}
                max={today}
                disabled={disabled}
                onChange={(event) =>
                  handleStartDateChange(event.target.value)
                }
              />
            </Label>
          </div>

          <div className="space-y-1.5">
            <Label>
              End date

              <Input
                type="date"
                className="mt-1.5"
                value={selected.endDate}
                min={selected.startDate}
                max={today}
                disabled={disabled}
                onChange={(event) =>
                  handleEndDateChange(event.target.value)
                }
              />
            </Label>
          </div>
        </div>
      )}
    </div>
  );
}

export { DateFilter };