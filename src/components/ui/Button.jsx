import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/util";

// Define the visual appearance of each button variant.
const variants = {
  default:
    "bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs",

  secondary:
    "bg-secondary text-secondary-foreground hover:bg-slate-200",

  outline:
    "border-border bg-surface text-foreground hover:bg-muted hover:border-input",

  ghost:
    "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",

  destructive:
    "bg-destructive-light text-destructive hover:bg-destructive/15",

  link:
    "bg-transparent text-primary underline-offset-4 hover:underline hover:text-primary-hover",
};

// Maintain consistent button dimensions throughout the application.
const sizes = {
  xs: "h-7 gap-1 px-2.5 text-xs",

  sm: "h-8 gap-1.5 px-3 text-xs",

  default: "h-10 gap-2 px-4 text-sm",

  lg: "h-11 gap-2 px-5 text-sm",

  xl: "h-12 gap-2.5 px-6 text-base",

  icon: "size-10",

  "icon-xs": "size-7",

  "icon-sm": "size-8",

  "icon-lg": "size-11",

  "icon-xl": "size-12",
};

// Combine shared button styles with the selected variant and size.
// Exported separately so links and other elements can reuse button styles.
function buttonVariants({
  variant = "default",
  size = "default",
  className,
} = {}) {
  return cn(
    // Layout and alignment
    "inline-flex shrink-0 items-center justify-center",
    "whitespace-nowrap select-none",

    // Appearance
    "rounded-control border border-transparent",
    "font-medium leading-none",

    // Smooth interaction feedback
    "transition-[background-color,border-color,color,box-shadow,transform,opacity]",
    "duration-200 ease-smooth",
    "active:not-disabled:scale-[0.98]",

    // Keyboard accessibility
    "focus-visible:outline-none",
    "focus-visible:ring-2 focus-visible:ring-ring/40",
    "focus-visible:ring-offset-2 focus-visible:ring-offset-background",

    // Disabled and validation states
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-invalid:border-destructive",
    "aria-invalid:ring-2 aria-invalid:ring-destructive/20",

    // Keep icons aligned and consistently sized
    "[&_svg]:pointer-events-none",
    "[&_svg]:shrink-0",
    "[&_svg:not([class*='size-'])]:size-4",

    // Apply the selected variant and size
    variants[variant] ?? variants.default,
    sizes[size] ?? sizes.default,

    // Allow individual components to override default styles
    className
  );
}

// Reusable button with support for icons, loading states,
// disabled states and full-width layouts.
function Button({
  children,
  className,
  variant = "default",
  size = "default",
  type = "button",
  disabled = false,
  loading = false,
  loadingText,
  fullWidth = false,
  ...props
}) {
  // Prevent repeated interactions while an operation is in progress.
  const isDisabled = disabled || loading;

  return (
    <button
      {...props}
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={buttonVariants({
        variant,
        size,
        className: cn(
          fullWidth && "w-full",
          loading && "disabled:opacity-80",
          className
        ),
      })}
    >
      {/* Display a spinner while an operation is in progress. */}
      {loading && (
        <LoaderCircle
          className="size-4 animate-spin"
          aria-hidden="true"
        />
      )}

      {/* Preserve the original label unless a loading label is provided. */}
      {loading && loadingText != null ? loadingText : children}
    </button>
  );
}

export { Button, buttonVariants };