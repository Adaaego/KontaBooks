import { Store, LoaderCircle } from "lucide-react";
import { cn } from "../../lib/util";

// Display a consistent loading screen during application initialization.
function LoadingScreen({
  title = "Loading KontaBooks",
  description = "Getting your workspace ready...",
  fullScreen = true,
  className,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-slot="loading-screen"
      className={cn(
        "flex w-full flex-col items-center justify-center",
        "bg-background px-6 py-12",
        fullScreen ? "min-h-dvh" : "min-h-64",
        className
      )}
    >
      <div className="flex max-w-sm animate-fade-in flex-col items-center text-center">
        {/* Application branding */}
        <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-card">
          <Store
            aria-hidden="true"
            className="size-8"
            strokeWidth={1.8}
          />
        </div>

        {/* Loading indicator */}
        <LoaderCircle
          aria-hidden="true"
          className="mb-4 size-6 animate-spin text-primary motion-reduce:animate-none"
          strokeWidth={2}
        />

        {/* Loading message */}
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h2>

        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

export { LoadingScreen };