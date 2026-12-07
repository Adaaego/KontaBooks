import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/util";
import { Button } from "./Button";

// Manage dialog state and accessibility through Base UI.
function Dialog(props) {
  return <DialogPrimitive.Root {...props} />;
}

function DialogTrigger(props) {
  return (
    <DialogPrimitive.Trigger
      data-slot="dialog-trigger"
      {...props}
    />
  );
}

function DialogPortal(props) {
  return <DialogPrimitive.Portal {...props} />;
}

function DialogClose(props) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      {...props}
    />
  );
}

// Dim and softly blur the background when a dialog is open.
function DialogOverlay({ className, ...props }) {
  return (
    <DialogPrimitive.Backdrop
      {...props}
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-foreground/30 backdrop-blur-[2px]",
        "transition-opacity duration-200 ease-smooth",
        "data-[starting-style]:opacity-0",
        "data-[ending-style]:opacity-0",
        className
      )}
    />
  );
}

// Support consistent dialog widths across different workflows.
const dialogSizes = {
  sm: "sm:max-w-sm",
  default: "sm:max-w-md",
  lg: "sm:max-w-lg",
  xl: "sm:max-w-xl",
  "2xl": "sm:max-w-2xl",
  "3xl": "sm:max-w-3xl",
};

// Render the dialog above the application with responsive sizing
// and smooth entrance and exit transitions.
function DialogContent({
  className,
  children,
  size = "default",
  showCloseButton = true,
  ...props
}) {
  return (
    <DialogPortal>
      <DialogOverlay />

      <DialogPrimitive.Popup
        {...props}
        data-slot="dialog-content"
        className={cn(
          // Positioning and responsive dimensions
          "fixed top-1/2 left-1/2 z-50",
          "w-[calc(100%-2rem)]",
          "max-h-[calc(100dvh-2rem)]",
          "-translate-x-1/2 -translate-y-1/2",
          "overflow-y-auto overscroll-contain",

          // Appearance
          "grid gap-5 rounded-dialog border border-border",
          "bg-surface p-6 text-sm text-foreground",
          "shadow-dialog outline-none",

          // Smooth opening and closing transitions
          "transition-[opacity,scale] duration-200 ease-smooth",
          "data-[starting-style]:opacity-0",
          "data-[starting-style]:scale-95",
          "data-[ending-style]:opacity-0",
          "data-[ending-style]:scale-95",

          dialogSizes[size] ?? dialogSizes.default,
          className
        )}
      >
        {children}

        {showCloseButton && (
          <DialogPrimitive.Close
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-4 right-4"
                aria-label="Close dialog"
              />
            }
          >
            <X />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

// Keep dialog headings consistently spaced and clear of the close button.
function DialogHeader({ className, ...props }) {
  return (
    <div
      {...props}
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-1.5 pr-8",
        className
      )}
    />
  );
}

// Group dialog actions in a visually separated footer.
// Stack actions vertically on smaller screens.
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}) {
  return (
    <div
      {...props}
      data-slot="dialog-footer"
      className={cn(
        "-mx-6 -mb-6 mt-1",
        "flex flex-col-reverse gap-2",
        "rounded-b-dialog border-t border-border",
        "bg-muted/40 px-6 py-4",
        "sm:flex-row sm:items-center sm:justify-end",
        "[&>button]:w-full sm:[&>button]:w-auto",
        className
      )}
    >
      {showCloseButton && (
        <DialogPrimitive.Close
          render={<Button variant="outline" />}
        >
          Close
        </DialogPrimitive.Close>
      )}

      {children}
    </div>
  );
}

// Provide an accessible title for the dialog.
function DialogTitle({ className, ...props }) {
  return (
    <DialogPrimitive.Title
      {...props}
      data-slot="dialog-title"
      className={cn(
        "text-lg font-semibold leading-tight",
        "tracking-tight text-foreground",
        className
      )}
    />
  );
}

// Provide supporting information about the dialog's purpose.
function DialogDescription({ className, ...props }) {
  return (
    <DialogPrimitive.Description
      {...props}
      data-slot="dialog-description"
      className={cn(
        "text-sm leading-relaxed text-muted-foreground",
        "[&_a]:text-primary [&_a]:underline",
        "[&_a]:underline-offset-4",
        "[&_a]:hover:text-primary-hover",
        className
      )}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};