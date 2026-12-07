import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/util";

// Maintain consistent dimensions with the Input component.
const sizes = {
  sm: "h-8 pl-3 pr-8 text-sm",
  default: "h-10 pl-3.5 pr-10 text-sm",
  lg: "h-11 pl-4 pr-10 text-base",
};

// Reusable select with native keyboard and mobile support.
function Select({
  className,
  containerClassName,
  children,
  options = [],
  placeholder,
  size = "default",
  disabled = false,
  ...props
}) {
  return (
    <div
      data-slot="select-container"
      className={cn(
        "relative w-full min-w-0",
        containerClassName
      )}
    >
      <select
        {...props}
        disabled={disabled}
        data-slot="select"
        data-size={size}
        className={cn(
          // Layout and appearance
          "w-full min-w-0 appearance-none rounded-control",
          "border border-input bg-surface text-foreground shadow-xs",
          "cursor-pointer outline-none",

          // Smooth interaction feedback
          "transition-[background-color,border-color,box-shadow]",
          "duration-200 ease-smooth",
          "hover:not-disabled:border-muted-foreground/50",

          // Focus states
          "focus:border-primary focus:ring-3 focus:ring-primary/10",

          // Disabled states
          "disabled:cursor-not-allowed disabled:bg-muted",
          "disabled:opacity-60",

          // Validation states
          "aria-invalid:border-destructive",
          "aria-invalid:focus:border-destructive",
          "aria-invalid:focus:ring-destructive/10",

          sizes[size] ?? sizes.default,
          className
        )}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}

        {children}
      </select>

      <ChevronDown
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-3 top-1/2",
          "size-4 -translate-y-1/2 text-muted-foreground",
          disabled && "opacity-50"
        )}
      />
    </div>
  );
}

export { Select };