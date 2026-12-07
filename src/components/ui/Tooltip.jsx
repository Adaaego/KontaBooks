import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { cn } from "../../lib/util";

// Configure shared tooltip timing across the application.
function TooltipProvider({
  delay = 300,
  closeDelay = 100,
  ...props
}) {
  return (
    <TooltipPrimitive.Provider
      delay={delay}
      closeDelay={closeDelay}
      {...props}
    />
  );
}

function Tooltip(props) {
  return <TooltipPrimitive.Root {...props} />;
}

// Support hover and keyboard focus interactions.
function TooltipTrigger(props) {
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      {...props}
    />
  );
}

// Render tooltip content above the application with smooth transitions.
function TooltipContent({
  className,
  side = "top",
  sideOffset = 8,
  align = "center",
  alignOffset = 0,
  children,
  showArrow = true,
  ...props
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className="isolate z-[60]"
      >
        <TooltipPrimitive.Popup
          {...props}
          data-slot="tooltip-content"
          className={cn(
            // Layout and appearance
            "relative flex w-fit max-w-xs items-center gap-1.5",
            "rounded-control bg-foreground px-3 py-2",
            "text-xs font-medium leading-relaxed text-background",
            "shadow-dropdown",

            // Smooth entrance and exit transitions
            "origin-(--transform-origin)",
            "transition-[opacity,scale] duration-150 ease-smooth",
            "data-[starting-style]:opacity-0",
            "data-[starting-style]:scale-95",
            "data-[ending-style]:opacity-0",
            "data-[ending-style]:scale-95",

            // Support keyboard shortcut indicators.
            "[&_[data-slot=kbd]]:rounded-sm",
            "[&_[data-slot=kbd]]:bg-white/10",
            "[&_[data-slot=kbd]]:px-1.5",

            className
          )}
        >
          {children}

          {/* Position the arrow according to the resolved tooltip side. */}
          {showArrow && (
            <TooltipPrimitive.Arrow
              className={cn(
                "flex items-center justify-center text-foreground",
                "data-[side=top]:-bottom-1.5",
                "data-[side=bottom]:-top-1.5",
                "data-[side=left]:-right-1.5",
                "data-[side=right]:-left-1.5",
                "data-[side=inline-start]:-end-1.5",
                "data-[side=inline-end]:-start-1.5"
              )}
            >
              <div className="size-2 rotate-45 rounded-[1px] bg-foreground" />
            </TooltipPrimitive.Arrow>
          )}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
};