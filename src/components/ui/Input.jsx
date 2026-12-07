import { cn } from "../../lib/util";

// Maintain consistent input dimensions across forms and filters.
const sizes = {
  sm: "h-8 px-3 text-sm",
  default: "h-10 px-3.5 text-sm",
  lg: "h-11 px-4 text-base",
};

// Reusable input with support for validation, disabled states,
// different input types and configurable sizes.
function Input({
  className,
  type = "text",
  size = "default",
  ...props
}) {
  return (
    <input
      {...props}
      type={type}
      data-slot="input"
      data-size={size}
      className={cn(
        // Layout and appearance
        "w-full min-w-0 rounded-control border border-input",
        "bg-surface text-foreground shadow-xs",
        "placeholder:text-muted-foreground",

        // Smooth interaction feedback
        "transition-[background-color,border-color,box-shadow]",
        "duration-200 ease-smooth",
        "hover:not-disabled:border-muted-foreground/50",

        // Focus and keyboard accessibility
        "outline-none",
        "focus:border-primary focus:ring-3 focus:ring-primary/10",

        // Disabled and read-only states
        "disabled:cursor-not-allowed disabled:bg-muted",
        "disabled:opacity-60",
        "read-only:bg-muted/50",

        // Validation states
        "aria-invalid:border-destructive",
        "aria-invalid:focus:border-destructive",
        "aria-invalid:focus:ring-destructive/10",

        // File input styling
        "file:mr-3 file:border-0 file:bg-transparent",
        "file:text-sm file:font-medium file:text-primary",
        "file:cursor-pointer",

        // Apply the selected input size
        sizes[size] ?? sizes.default,
        className
      )}
    />
  );
}

export { Input };