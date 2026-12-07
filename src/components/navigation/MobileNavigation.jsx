import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { cn } from "../../lib/util";
import {
  mobileNavigationItems,
  getNavigationItem,
} from "../../config/navigation";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "../ui/Sheet";
import { Sidebar } from "./Sidebar";

// Shorter labels for compact mobile navigation.
const mobileLabels = {
  overview: "Home",
  sell: "Sell",
  sales: "Sales",
  products: "Products",
};

// Provide quick access to frequently used pages on mobile.
function MobileNavigation({
  className,
  businessName,
  open,
  onOpenChange,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const { pathname } = useLocation();

  const isOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const activeItem = getNavigationItem(pathname);

  const isMoreActive =
    activeItem &&
    !mobileNavigationItems.some(
      (item) => item.id === activeItem.id
    );

  // Maintain consistent styling across mobile navigation items.
  const itemStyles = cn(
    "relative flex min-w-0 flex-1 flex-col",
    "items-center justify-center gap-1",
    "rounded-control px-1 py-2",
    "text-[11px] font-medium",
    "transition-colors duration-200 ease-smooth"
  );

  return (
    <>
      {/* Fixed bottom navigation for mobile devices. */}
      <nav
        aria-label="Mobile navigation"
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 lg:hidden",
          "border-t border-border bg-surface/95",
          "px-2 pt-1 backdrop-blur-md",
          "pb-[max(0.5rem,env(safe-area-inset-bottom))]",
          className
        )}
      >
        <div className="mx-auto flex max-w-lg items-stretch gap-1">
          {mobileNavigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    itemStyles,
                    isActive
                      ? "bg-primary-light text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  )
                }
              >
                <Icon
                  aria-hidden="true"
                  className="size-5 shrink-0"
                  strokeWidth={1.8}
                />

                <span className="truncate">
                  {mobileLabels[item.id] ?? item.label}
                </span>
              </NavLink>
            );
          })}

          {/* Access the remaining application pages. */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="More navigation options"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            className={cn(
              itemStyles,
              isMoreActive || isOpen
                ? "bg-primary-light text-primary"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Menu
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />

            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Reuse the desktop sidebar inside a mobile navigation drawer. */}
      <Sheet open={isOpen} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[85vw] max-w-xs"
        >
          <SheetTitle className="sr-only">
            Application navigation
          </SheetTitle>

          <Sidebar
            businessName={businessName}
            className="w-full border-r-0"
            onNavigate={() => setOpen(false)}
            onClose={() => setOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}

export { MobileNavigation };