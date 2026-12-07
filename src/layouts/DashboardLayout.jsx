import { useState } from "react";
import {
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/util";
import { Sidebar } from "../components/navigation/Sidebar";
import { Topbar } from "../components/navigation/Topbar";
import { MobileNavigation } from "../components/navigation/MobileNavigation";

// Provide a persistent and responsive application shell.
function DashboardLayout({ user, businessName }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="min-h-dvh bg-background">
      {/* Collapsible desktop sidebar */}
      <Sidebar
        id="desktop-sidebar"
        businessName={businessName}
        inert={!sidebarOpen}
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden lg:flex",
          "transition-transform duration-300 ease-smooth",
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        )}
      />

      {/* Sidebar toggle follows the sidebar edge */}
      <button
        type="button"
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
          "transition-[left,background-color] duration-300 ease-smooth",
          "hover:bg-primary-hover",
          sidebarOpen
            ? "left-64 -translate-x-1/2"
            : "left-3 -translate-x-1/2"
        )}
      >
        {sidebarOpen ? (
          <ChevronLeft className="size-3.5" strokeWidth={2} />
        ) : (
          <ChevronRight className="size-3.5" strokeWidth={2} />
        )}
      </button>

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
            {/* Animate page content independently of navigation */}
            <div
              key={pathname}
              className="animate-page-enter"
            >
              <Outlet />
            </div>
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