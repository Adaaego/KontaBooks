import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/util";
import { Button } from "./Button";

// Manage sheet state and accessibility through Base UI.
function Sheet(props) {
  return <SheetPrimitive.Root {...props} />;
}

function SheetTrigger(props) {
  return (
    <SheetPrimitive.Trigger
      data-slot="sheet-trigger"
      {...props}
    />
  );
}

function SheetClose(props) {
  return (
    <SheetPrimitive.Close
      data-slot="sheet-close"
      {...props}
    />
  );
}

function SheetPortal(props) {
  return <SheetPrimitive.Portal {...props} />;
}

// Dim and softly blur the background behind the sheet.
function SheetOverlay({ className, ...props }) {
  return (
    <SheetPrimitive.Backdrop
      {...props}
      data-slot="sheet-overlay"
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

// Define positioning and slide transitions for each direction.
const sides = {
  right: cn(
    "inset-y-0 right-0 h-dvh border-l",
    "data-[starting-style]:translate-x-full",
    "data-[ending-style]:translate-x-full"
  ),

  left: cn(
    "inset-y-0 left-0 h-dvh border-r",
    "data-[starting-style]:-translate-x-full",
    "data-[ending-style]:-translate-x-full"
  ),

  top: cn(
    "inset-x-0 top-0 max-h-[90dvh] border-b rounded-b-dialog",
    "data-[starting-style]:-translate-y-full",
    "data-[ending-style]:-translate-y-full"
  ),

  bottom: cn(
    "inset-x-0 bottom-0 max-h-[90dvh] border-t rounded-t-dialog",
    "data-[starting-style]:translate-y-full",
    "data-[ending-style]:translate-y-full"
  ),
};

// Configurable widths for horizontal sheets.
const sizes = {
  sm: "sm:max-w-sm",
  default: "sm:max-w-md",
  lg: "sm:max-w-lg",
  xl: "sm:max-w-xl",
  "2xl": "sm:max-w-2xl",
  full: "max-w-none",
};

// Render a responsive sheet with smooth directional transitions.
function SheetContent({
  className,
  children,
  side = "right",
  size = "default",
  showCloseButton = true,
  ...props
}) {
  const resolvedSide = sides[side] ? side : "right";
  const isHorizontal =
    resolvedSide === "left" || resolvedSide === "right";

  return (
    <SheetPortal>
      <SheetOverlay />

      <SheetPrimitive.Popup
        {...props}
        data-slot="sheet-content"
        data-side={resolvedSide}
        className={cn(
          // Layout and appearance
          "fixed z-50 flex flex-col",
          "border-border bg-surface text-sm text-foreground",
          "shadow-dialog outline-none",
          "overflow-hidden",

          // Smooth opening and closing transitions
          "transition-[translate,opacity]",
          "duration-300 ease-smooth",
          "data-[starting-style]:opacity-0",
          "data-[ending-style]:opacity-0",

          // Position and responsive width
          sides[resolvedSide],
          isHorizontal && "w-full",
          isHorizontal && (sizes[size] ?? sizes.default),

          className
        )}
      >
        {children}

        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-4 right-4 z-10"
                aria-label="Close sheet"
              />
            }
          >
            <X />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

// Keep the heading visible while the sheet content scrolls.
function SheetHeader({ className, ...props }) {
  return (
    <div
      {...props}
      data-slot="sheet-header"
      className={cn(
        "flex shrink-0 flex-col gap-1.5",
        "border-b border-border",
        "px-6 py-5 pr-14",
        className
      )}
    />
  );
}

// Allow long forms and lists to scroll independently.
function SheetBody({ className, ...props }) {
  return (
    <div
      {...props}
      data-slot="sheet-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain",
        "px-6 py-5",
        className
      )}
    />
  );
}

// Keep action buttons accessible at the bottom of the sheet.
function SheetFooter({ className, ...props }) {
  return (
    <div
      {...props}
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex shrink-0 flex-col gap-2",
        "border-t border-border bg-muted/40",
        "px-6 py-4",
        "sm:flex-row sm:items-center sm:justify-end",
        "[&>button]:w-full sm:[&>button]:w-auto",
        className
      )}
    />
  );
}

function SheetTitle({ className, ...props }) {
  return (
    <SheetPrimitive.Title
      {...props}
      data-slot="sheet-title"
      className={cn(
        "text-lg font-semibold leading-tight",
        "tracking-tight text-foreground",
        className
      )}
    />
  );
}

function SheetDescription({ className, ...props }) {
  return (
    <SheetPrimitive.Description
      {...props}
      data-slot="sheet-description"
      className={cn(
        "text-sm leading-relaxed text-muted-foreground",
        className
      )}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetPortal,
  SheetOverlay,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};