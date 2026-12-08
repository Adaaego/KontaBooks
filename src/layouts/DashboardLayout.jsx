import { useState } from "react";

import {
  useOutlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "../lib/util";

import {
  tabVariants,
  reducedMotionVariants,
  interactions,
} from "../lib/motion";

import { Sidebar } from "../components/navigation/Sidebar";
import { Topbar } from "../components/navigation/Topbar";
import { MobileNavigation } from "../components/navigation/MobileNavigation";

// Provide a persistent and responsive application shell.
function DashboardLayout({ user, businessName }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const outlet = useOutlet();

  const prefersReducedMotion = useReducedMotion();

  const contentVariants = prefersReducedMotion
    ? reducedMotionVariants
    : tabVariants;

  return (
    <div className="min-h-dvh bg-background">
      {/* Collapsible desktop sidebar */}
      <motion.div
        initial={false}
        animate={{
          x: sidebarOpen ? "0%" : "-100%",
        }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.3,
          ease: [0.22, 1, 0.36, 1],
        }}
        inert={!sidebarOpen}
        className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:flex"
      >
        <Sidebar
          id="desktop-sidebar"
          businessName={businessName}
          className="h-full w-full"
        />
      </motion.div>

      {/* Sidebar toggle follows the sidebar edge */}
      <motion.button
        type="button"
        initial={false}
        animate={{
          left: sidebarOpen
            ? "calc(16rem - 12px)"
            : "0px",
        }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.3,
          ease: [0.22, 1, 0.36, 1],
        }}
        whileTap={
          prefersReducedMotion
            ? undefined
            : interactions.iconButton.whileTap
        }
        onClick={() => setSidebarOpen((previous) => !previous)}
        aria-controls="desktop-sidebar"
        aria-expanded={sidebarOpen}
        aria-label={
          sidebarOpen ? "Collapse sidebar" : "Expand sidebar"
        }
        title={
          sidebarOpen ? "Collapse sidebar" : "Expand sidebar"
        }
        className={cn(
          "fixed top-6 z-50 hidden lg:flex",
          "size-6 items-center justify-center rounded-full",
          "border border-surface bg-primary",
          "text-primary-foreground shadow-sm",
          "transition-colors duration-200",
          "hover:bg-primary-hover"
        )}
      >
        <motion.span
          initial={false}
          animate={{
            rotate: sidebarOpen ? 0 : 180,
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.25,
          }}
          className="flex items-center justify-center"
        >
          <ChevronLeft
            className="size-3.5"
            strokeWidth={2}
          />
        </motion.span>
      </motion.button>

      {/* Main workspace expands when the sidebar closes */}
      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-col",
          "transition-[padding] duration-300 ease-smooth",
          sidebarOpen ? "lg:pl-64" : "lg:pl-0"
        )}
      >
        <Topbar
          user={user}
          className={cn(
            "transition-[padding] duration-300 ease-smooth",
            !sidebarOpen && "lg:pl-10"
          )}
          onMenuClick={() => setMobileMenuOpen(true)}
          onProfileClick={() => navigate("/dashboard/settings")}
        />

        <main
          id="main-content"
          className="
            min-w-0 flex-1
            px-4 pt-5
            pb-[calc(6rem+env(safe-area-inset-bottom))]
            sm:px-6 sm:pt-6
            lg:px-8 lg:pb-8
          "
        >
          <div className="mx-auto w-full max-w-[1600px]">
            {/* Animate tab content without remounting navigation */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                variants={contentVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="min-w-0"
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile navigation retains its independent drawer state */}
      <MobileNavigation
        businessName={businessName}
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
      />
    </div>
  );
}

export { DashboardLayout };