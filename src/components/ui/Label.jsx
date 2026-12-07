import { cn } from "../../lib/util";

// Reusable form label with optional required field indicator.
function Label({
  className,
  children,
  required = false,
  ...props
}) {
  return (
    <label
      {...props}
      data-slot="label"
      className={cn(
        "flex items-center gap-1.5",
        "text-sm font-medium leading-normal text-foreground",
        "select-none",
        "transition-colors duration-200 ease-smooth",

        // Reflect disabled states from associated form controls.
        "group-data-[disabled=true]:pointer-events-none",
        "group-data-[disabled=true]:opacity-50",
        "peer-disabled:cursor-not-allowed",
        "peer-disabled:opacity-50",

        className
      )}
    >
      {children}

      {/* Indicate mandatory fields without affecting the label text. */}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export { Label };