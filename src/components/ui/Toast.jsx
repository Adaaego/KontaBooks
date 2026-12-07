import { Toaster as Sonner, toast } from "sonner";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  LoaderCircle,
  X,
} from "lucide-react";

// Provide consistent notifications across the application.
function Toaster(props) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      duration={4000}
      visibleToasts={3}
      gap={8}
      closeButton
      icons={{
        success: <CheckCircle2 className="size-5 text-success" />,
        error: <AlertCircle className="size-5 text-destructive" />,
        warning: <AlertTriangle className="size-5 text-warning" />,
        info: <Info className="size-5 text-info" />,
        loading: (
          <LoaderCircle className="size-5 animate-spin text-primary" />
        ),
        close: <X className="size-3.5" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: [
            "relative flex w-full items-start gap-3",
            "rounded-card border border-border bg-surface",
            "p-4 text-sm text-foreground shadow-dropdown",
          ].join(" "),

          content: "flex min-w-0 flex-1 flex-col gap-1",

          title: "text-sm font-semibold leading-tight",

          description: "text-sm leading-relaxed text-muted-foreground",

          icon: "mt-0.5 flex shrink-0 items-center justify-center",

          success: "border-l-4 border-l-success",

          error: "border-l-4 border-l-destructive",

          warning: "border-l-4 border-l-warning",

          info: "border-l-4 border-l-info",

          loading: "border-l-4 border-l-primary",

          closeButton: [
            "absolute -right-2 -top-2 flex size-6",
            "items-center justify-center rounded-full",
            "border border-border bg-surface",
            "text-muted-foreground shadow-xs",
            "transition-colors duration-200",
            "hover:bg-muted hover:text-foreground",
          ].join(" "),

          actionButton: [
            "rounded-control bg-primary px-3 py-1.5",
            "text-xs font-medium text-primary-foreground",
            "transition-colors hover:bg-primary-hover",
          ].join(" "),

          cancelButton: [
            "rounded-control bg-muted px-3 py-1.5",
            "text-xs font-medium text-muted-foreground",
            "transition-colors hover:bg-secondary",
          ].join(" "),
        },
      }}
      {...props}
    />
  );
}

export { Toaster, toast };