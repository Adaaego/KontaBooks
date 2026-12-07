import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { DashboardLayout } from "./layouts/DashboardLayout";
import { TooltipProvider } from "./components/ui/Tooltip";
import { Toaster } from "./components/ui/Toast";
import { navigationItems } from "./config/navigation";

// Temporary page content until individual modules are implemented.
function PagePlaceholder({ title }) {
  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {title}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          This module is under development.
        </p>
      </div>

      <div className="flex min-h-64 items-center justify-center rounded-card border border-dashed border-border bg-surface p-8">
        <p className="text-sm text-muted-foreground">
          Content coming soon.
        </p>
      </div>
    </div>
  );
}

// Configure application routes and global UI providers.
export default function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          {/* Temporary entry point during development */}
          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* Dashboard routes share a persistent application layout */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route
              index
              element={<PagePlaceholder title="Overview" />}
            />

            {navigationItems
              .filter((item) => item.id !== "overview")
              .map((item) => (
                <Route
                  key={item.id}
                  path={item.path.replace("/dashboard/", "")}
                  element={
                    <PagePlaceholder title={item.label} />
                  }
                />
              ))}
          </Route>

          {/* Temporary fallback for unknown routes */}
          <Route
            path="*"
            element={<Navigate to="/dashboard" replace />}
          />
        </Routes>

        <Toaster />
      </BrowserRouter>
    </TooltipProvider>
  );
}