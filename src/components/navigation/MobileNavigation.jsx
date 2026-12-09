import { useId, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";

import { Menu } from "lucide-react";

import { cn } from "../../lib/util";
import { useAuth } from "../../context/AuthContext";

import {
  sidebarIndicatorTransition,
  interactions,
} from "../../lib/motion";

import {
  getAccessibleMobileNavigationItems,
  getAccessibleNavigationItems,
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

// Shared animated background for active navigation items.
function MobileActiveIndicator() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.span
      aria-hidden="true"
      layoutId={
        prefersReducedMotion
          ? undefined
          : "mobile-active-indicator"
      }
      initial={false}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : sidebarIndicatorTransition
      }
      className="pointer-events-none absolute inset-0 rounded-control bg-primary-light"
    />
  );
}

// Provide quick access to authorized pages on mobile.
function MobileNavigation({
  className,
  businessName,
  open,
  onOpenChange,
}) {
  const [internalOpen, setInternalOpen] = useState(false);

  const { role, hasWorkspaceAccess } = useAuth();
  const { pathname } = useLocation();
  const layoutGroupId = useId();
  const prefersReducedMotion = useReducedMotion();

  const isOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  // Resolve navigation items permitted by the active business role.
  const accessibleMobileItems = hasWorkspaceAccess
    ? getAccessibleMobileNavigationItems(role)
    : [];

  const accessibleItems = hasWorkspaceAccess
    ? getAccessibleNavigationItems(role)
    : [];

  const activeItem = getNavigationItem(pathname);

  // Highlight More only when an authorized page outside
  // the bottom navigation is active.
  const isMoreActive = Boolean(
    activeItem &&
      accessibleItems.some(
        (item) => item.id === activeItem.id
      ) &&
      !accessibleMobileItems.some(
        (item) => item.id === activeItem.id
      )
  );

  // Maintain consistent styling across mobile navigation items.
  const itemStyles = cn(
    "relative isolate flex min-w-0 flex-1 flex-col",
    "items-center justify-center gap-1",
    "rounded-control px-1 py-2",
    "text-[11px] font-medium",
    "transition-colors duration-200 ease-smooth"
  );

  // Do not render workspace navigation for restricted accounts.
  if (!hasWorkspaceAccess) return null;

  return (
    <>
      {/* Fixed bottom navigation for mobile devices */}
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
        <LayoutGroup id={layoutGroupId}>
          <div className="mx-auto flex max-w-lg items-stretch gap-1">
            {accessibleMobileItems.map((item) => {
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
                        ? "text-primary"
                        : "text-muted-foreground hover:bg-muted"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <MobileActiveIndicator />}

                      <motion.span
                        className="relative z-10 flex items-center justify-center"
                        whileTap={
                          prefersReducedMotion
                            ? undefined
                            : interactions.iconButton.whileTap
                        }
                        transition={interactions.iconButton.transition}
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-5 shrink-0"
                          strokeWidth={1.8}
                        />
                      </motion.span>

                      <span className="relative z-10 truncate">
                        {mobileLabels[item.id] ?? item.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}

            {/* Access the remaining authorized application pages */}
            <motion.button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="More navigation options"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              whileTap={
                prefersReducedMotion
                  ? undefined
                  : interactions.iconButton.whileTap
              }
              transition={interactions.iconButton.transition}
              className={cn(
                itemStyles,
                isMoreActive || isOpen
                  ? "text-primary"
                  : "text-muted-foreground hover:bg-muted",
                isOpen && !isMoreActive && "bg-primary-light"
              )}
            >
              {isMoreActive && <MobileActiveIndicator />}

              <Menu
                aria-hidden="true"
                className="relative z-10 size-5"
                strokeWidth={1.8}
              />

              <span className="relative z-10">More</span>
            </motion.button>
          </div>
        </LayoutGroup>
      </nav>

      {/* Reuse the permission-aware sidebar inside the drawer */}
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