import { Search, X } from "lucide-react";
import { cn } from "../../lib/util";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

// Provide a consistent search control across application modules.
function SearchBar({
  value = "",
  onChange,
  placeholder = "Search...",
  disabled = false,
  className,
  inputClassName,
  ariaLabel = "Search",
}) {
  return (
    <div
      data-slot="search-bar"
      className={cn(
        "relative w-full sm:max-w-xs",
        className
      )}
    >
      {/* Search indicator */}
      <Search
        aria-hidden="true"
        className="
          pointer-events-none absolute left-3 top-1/2
          size-4 -translate-y-1/2
          text-muted-foreground
        "
        strokeWidth={1.8}
      />

      {/* Search input */}
      <Input
        type="text"
        inputMode="search"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        autoComplete="off"
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange?.("");
          }
        }}
        className={cn(
          "pl-9 pr-10",
          inputClassName
        )}
      />

      {/* Clear the current search */}
      {value && (
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={disabled}
          onClick={() => onChange?.("")}
          aria-label="Clear search"
          title="Clear search"
          className="
            absolute right-2 top-1/2
            -translate-y-1/2
            text-muted-foreground
            hover:text-foreground
          "
        >
          <X className="size-3.5" />
        </Button>
      )}
    </div>
  );
}

export { SearchBar };