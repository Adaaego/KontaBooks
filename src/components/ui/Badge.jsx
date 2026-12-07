import { cn } from "../../lib/util";

// Define the visual styles for each badge variant.
// Semantic variants communicate business and transaction statuses.
const variants = {
  default: "bg-primary text-primary-foreground",

  secondary: "bg-secondary text-secondary-foreground",

  destructive: "bg-destructive-light text-destructive",

  outline: "border-border bg-transparent text-foreground",

  ghost: "bg-transparent text-muted-foreground",

  link: "bg-transparent text-primary underline-offset-4",

  success: "bg-success-light text-success",

  warning: "bg-warning-light text-warning",

  info: "bg-info-light text-info",

  neutral: "bg-muted text-muted-foreground",
};

// Support different badge sizes without duplicating the component.
const sizes = {
  sm: "min-h-5 px-2 py-0.5 text-[11px]",
  md: "min-h-6 px-2.5 py-0.5 text-xs",
  lg: "min-h-7 px-3 py-1 text-sm",
};

// Combine shared styles with the selected variant and size.
// Exported separately so other components can reuse badge styles.
function badgeVariants({
  variant = "default",
  size = "md",
  className,
} = {}) {
  return cn(
    "inline-flex w-fit shrink-0 items-center justify-center",
    "gap-1.5 whitespace-nowrap rounded-full border border-transparent",
    "font-medium leading-none",
    "transition-colors duration-200 ease-smooth",
    "[&>svg]:pointer-events-none [&>svg]:size-3 [&>svg]:shrink-0",
    variants[variant] ?? variants.default,
    sizes[size] ?? sizes.md,
    className
  );
}

// Badges are non-interactive by default.
// The optional 'as' prop allows rendering a link or button when needed.
function Badge({
  children,
  className,
  variant = "default",
  size = "md",
  as: Component = "span",
  ...props
}) {
  return (
    <Component
      {...props}
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={badgeVariants({
        variant,
        size,
        className,
      })}
    >
      {children}
    </Component>
  );
}

export { Badge, badgeVariants };