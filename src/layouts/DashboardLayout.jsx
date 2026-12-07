import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Sidebar } from "../components/navigation/Sidebar";
import { Topbar } from "../components/navigation/Topbar";
import { MobileNavigation } from "../components/navigation/MobileNavigation";

// Provide a consistent application shell for all dashboard pages.
function DashboardLayout({ user, businessName }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh bg-background">
      {/* Fixed desktop sidebar */}
      <Sidebar
        businessName={businessName}
        className="fixed inset-y-0 left-0 z-40 hidden lg:flex"
      />

      {/* Main application workspace */}
      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-64">
        <Topbar
          user={user}
          onMenuClick={() => setMobileMenuOpen(true)}
          onProfileClick={() => navigate("/dashboard/settings")}
        />

        {/* Render the active dashboard page */}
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
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile navigation and shared drawer state */}
      <MobileNavigation
        businessName={businessName}
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
      />
    </div>
  );
}

export { DashboardLayout };