import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  pageVariants,
  reducedMotionVariants,
} from "./lib/motion";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { getNavigationItem } from "./config/navigation";
import { PERMISSIONS } from "./config/permissions";

import {
  subscribeToBusinessSettings,
  updateBusinessProfile,
  updateReceiptSettings,
} from "./services/businessService";

import {
  subscribeToStaff,
  createStaffAccount,
  resetStaffPassword,
  updateMemberStatus,
} from "./services/staffService";

import { DashboardLayout } from "./layouts/DashboardLayout";
import { PublicLayout } from "./layouts/PublicLayout";

import { TooltipProvider } from "./components/ui/Tooltip";
import { Toaster } from "./components/ui/Toast";
import { Button } from "./components/ui/Button";
import { LoadingScreen } from "./components/common/LoadingScreen";

import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ChangePasswordPage } from "./pages/ChangePasswordPage";
import { NotFoundPage } from "./pages/NotFoundPage";

import { OverviewTab } from "./tabs/OverviewTab";
import { ProductsTab } from "./tabs/ProductsTab";
import { SellTab } from "./tabs/SellTab";
import { SalesTab } from "./tabs/SalesTab";
import { ReturnsTab } from "./tabs/ReturnsTab";
import { CustomerDebtsTab } from "./tabs/CustomerDebtsTab";
import { SupplierDebtsTab } from "./tabs/SupplierDebtsTab";
import { SettingsTab } from "./tabs/SettingsTab";

// Display an error when the authenticated user cannot
// access their business workspace.
function WorkspaceAccessError({ message }) {
  const { logout } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setLoading(true);
    setError("");

    try {
      await logout();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6">
      <div className="w-full max-w-md rounded-card border border-border bg-card p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold">
          Unable to access workspace
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>

        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          fullWidth
          loading={loading}
          loadingText="Signing out..."
          onClick={handleLogout}
          className="mt-6"
        >
          Sign out
        </Button>
      </div>
    </div>
  );
}

// Prevent authenticated users from accessing login
// and registration pages.
function GuestRoute({ passwordSetupRequired }) {
  const {
    loading,
    isAuthenticated,
    hasWorkspaceAccess,
    mustChangePassword,
    error,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Outlet />;
  }

  if (passwordSetupRequired || mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  if (hasWorkspaceAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <WorkspaceAccessError
      message={
        error ||
        "Your account does not have access to a business workspace."
      }
    />
  );
}

// Protect the business workspace from unauthenticated
// users and accounts without valid business membership.
function ProtectedRoute({ passwordSetupRequired }) {
  const {
    loading,
    isAuthenticated,
    hasWorkspaceAccess,
    mustChangePassword,
    error,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (passwordSetupRequired || mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  if (!hasWorkspaceAccess) {
    return (
      <WorkspaceAccessError
        message={
          error ||
          "Your account does not have access to this workspace."
        }
      />
    );
  }

  return <Outlet />;
}

// Enforce page permissions after the workspace session has been validated.
function PermissionRoute() {
  const { pathname } = useLocation();
  const { hasWorkspaceAccess, hasAnyPermission, hasPermission } = useAuth();

  // React Router matches these routes case-insensitively.
  const item = getNavigationItem(pathname.toLowerCase());

  if (
    hasWorkspaceAccess &&
    item?.permissions?.length > 0 &&
    hasAnyPermission(item.permissions)
  ) {
    return <Outlet />;
  }

  // Avoid a redirect loop if dashboard access is ever removed.
  if (hasPermission(PERMISSIONS.VIEW_DASHBOARD) && item?.id !== "overview") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <WorkspaceAccessError message="You do not have permission to access this page." />
  );
}

// Restrict password setup to authenticated accounts that require it.
function PasswordSetupRoute({ passwordSetupRequired }) {
  const { loading, isAuthenticated, hasWorkspaceAccess,
    mustChangePassword, error } = useAuth();

  if (!isAuthenticated && !loading) {
    return <Navigate to="/login" replace />;
  }

  // Keep the form mounted while the password update and sign-out finish.
  if (isAuthenticated && passwordSetupRequired) {
    return <Outlet />;
  }

  if (loading) return <LoadingScreen />;

  if (mustChangePassword) return <Outlet />;

  if (hasWorkspaceAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return <WorkspaceAccessError message={error || "Your account does not have access to this workspace."} />;
}

// Connect the shared dashboard layout to the
// authenticated user and business.
function BusinessWorkspace() {
  const {
    user,
    profile,
    membership,
    business,
    role,
    roleLabel,
  } = useAuth();

  const workspaceUser = {
    id: user.uid,
    uid: user.uid,
    name:
      profile?.fullName ||
      membership?.name ||
      user.displayName ||
      "",
    fullName:
      profile?.fullName ||
      membership?.name ||
      "",
    phoneNumber: profile?.phoneNumber || "",
    role,
    roleLabel,
  };

  return (
    <DashboardLayout
      user={workspaceUser}
      businessName={business?.name || ""}
    />
  );
}

// Connect the settings page to the authenticated business.
function BusinessSettings() {
  const { businessId, userId } = useAuth();

  // Reset local settings state when the workspace changes.
  return (
    <BusinessSettingsContent
      key={`${userId}:${businessId}`}
    />
  );
}

// Subscribe to business settings and manage settings updates.
function BusinessSettingsContent() {
  const {
    business,
    businessId,
    userId,
    isOwner,
    loading,
    hasWorkspaceAccess,
  } = useAuth();

  const [settings, setSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [members, setMembers] = useState(null);
  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState("");
  const [staffRetryCount, setStaffRetryCount] = useState(0);

  // Subscribe to staff records only for active business owners.
  useEffect(() => {
    if (!businessId || !hasWorkspaceAccess || !isOwner) {
      setMembers(null);
      setMembersLoading(false);
      setMembersError("");
      return;
    }

    let active = true;
    let unsubscribe;
    setMembers(null);
    setMembersLoading(true);
    setMembersError("");

    function handleMembers(records) {
      if (!active) return;
      setMembers(records);
      setMembersError("");
      setMembersLoading(false);
    }

    function handleError(error) {
      if (!active) return;
      setMembers(null);
      setMembersError(error?.message || "Unable to load staff accounts.");
      setMembersLoading(false);
    }

    try {
      unsubscribe = subscribeToStaff(businessId, handleMembers, handleError);
    } catch (error) {
      handleError(error);
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [businessId, hasWorkspaceAccess, isOwner, staffRetryCount]);

  function requireStaffAccess() {
    if (!isOwner || !hasWorkspaceAccess) {
      throw new Error("You do not have permission to manage staff accounts.");
    }
    if (membersLoading || membersError || !Array.isArray(members)) {
      throw new Error("Staff records are unavailable. Please try again.");
    }
  }

  async function handleCreateStaff(payload) {
    requireStaffAccess();
    return createStaffAccount(payload);
  }

  async function handleResetStaffPassword(memberId) {
    requireStaffAccess();
    return resetStaffPassword(memberId);
  }

  async function handleUpdateMemberStatus(memberId, status) {
    requireStaffAccess();
    return updateMemberStatus(memberId, status);
  }

  function handleRetryStaff() {
    setMembers(null);
    setMembersError("");
    setMembersLoading(true);
    setStaffRetryCount((previous) => previous + 1);
  }

  // Keep general business settings synchronized with Firestore.
  useEffect(() => {
    if (!businessId || !hasWorkspaceAccess) {
      return;
    }

    let active = true;
    let unsubscribe;

    function handleSettings(snapshot) {
      if (!active) return;

      setSettings(snapshot);
      setSettingsError("");
      setSettingsLoading(false);
    }

    function handleError(error) {
      if (!active) return;

      setSettings(null);
      setSettingsError(
        error?.message || "Unable to load business settings."
      );
      setSettingsLoading(false);
    }

    try {
      unsubscribe = subscribeToBusinessSettings(
        businessId,
        handleSettings,
        handleError
      );
    } catch (error) {
      handleError(error);
    }

    // Remove the listener when leaving Settings or
    // changing the authenticated workspace.
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [businessId, hasWorkspaceAccess, retryCount]);

  // Only business owners can update business information.
  // The Cloud Function independently verifies authorization.
  async function handleSaveBusiness(payload) {
    if (!isOwner || !hasWorkspaceAccess) {
      throw new Error(
        "You do not have permission to update this business."
      );
    }

    return updateBusinessProfile(payload);
  }

  // Save receipt preferences through the secure backend.
  async function handleSaveReceiptSettings(payload) {
    if (!isOwner || !hasWorkspaceAccess) {
      throw new Error(
        "You do not have permission to update receipt settings."
      );
    }

    if (!settings || settingsLoading || settingsError) {
      throw new Error(
        "Receipt settings are unavailable. Please try again."
      );
    }

    return updateReceiptSettings(payload);
  }

  function handleRetrySettings() {
    setSettings(null);
    setSettingsError("");
    setSettingsLoading(true);
    setRetryCount((previous) => previous + 1);
  }

  return (
    <div className="space-y-4">
      {settingsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-destructive/20 bg-destructive-light p-4"
        >
          <p className="text-sm text-destructive">
            {settingsError}
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRetrySettings}
          >
            Try again
          </Button>
        </div>
      )}

      {isOwner && membersError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-destructive/20 bg-destructive-light p-4"
        >
          <p className="text-sm text-destructive">{membersError}</p>
          <Button variant="outline" size="sm" onClick={handleRetryStaff}>
            Retry staff records
          </Button>
        </div>
      )}

      <SettingsTab
        business={business}
        settings={settings}
        currentUserId={userId}
        members={isOwner ? members : null}
        membersLoading={membersLoading}
        loading={loading}
        receiptSettingsLoading={
          loading ||
          settingsLoading ||
          Boolean(settingsError) ||
          !settings
        }
        canManage={isOwner}
        onSaveBusiness={handleSaveBusiness}
        onSaveReceiptSettings={handleSaveReceiptSettings}
        onCreateStaff={handleCreateStaff}
        onResetStaffPassword={handleResetStaffPassword}
        onUpdateMemberStatus={handleUpdateMemberStatus}
      />
    </div>
  );
}

// Animate public pages using opacity only.
function PublicPageTransition({ children }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className="min-h-dvh"
      variants={
        prefersReducedMotion
          ? reducedMotionVariants
          : pageVariants
      }
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}

// Handle public navigation independently of the dashboard.
function PublicRoutes({ passwordSetupRequired }) {
  const location = useLocation();
  const { login, registerOwner } = useAuth();

  const pathname = location.pathname
    .replace(/\/+$/, "")
    .toLowerCase();

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/change-password";

  // Preserve the shared authentication layout when
  // switching between login and registration.
  const transitionKey = isAuthPage
    ? "authentication"
    : location.pathname;

  return (
    <div className="min-h-dvh bg-white">
      <AnimatePresence mode="wait" initial={false}>
        <PublicPageTransition key={transitionKey}>
          <Routes location={location}>
            {/* Public landing page */}
            <Route path="/" element={<LandingPage />} />

            {/* Authentication pages */}
            <Route element={<GuestRoute passwordSetupRequired={passwordSetupRequired} />}>
              <Route element={<PublicLayout />}>
                <Route
                  path="/login"
                  element={<LoginPage onLogin={login} />}
                />

                <Route
                  path="/register"
                  element={
                    <RegisterPage onRegister={registerOwner} />
                  }
                />
              </Route>
            </Route>

            <Route element={<PasswordSetupRoute passwordSetupRequired={passwordSetupRequired} />}>
              <Route element={<PublicLayout />}>
                <Route path="/change-password" element={<ChangePasswordPage />} />
              </Route>
            </Route>

            {/* Handle unknown public routes */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PublicPageTransition>
      </AnimatePresence>
    </div>
  );
}

// Keep public page transitions separate from the
// protected business workspace.
function AppRoutes() {
  const { userId, loading, mustChangePassword } = useAuth();
  const [setupUserId, setSetupUserId] = useState(null);

  // Retain the password setup restriction for this session until sign-out.
  // Firestore may clear the password flags before the callable returns.
  if (setupUserId !== null && setupUserId !== userId) {
    setSetupUserId(null);
  } else if (!loading && userId && mustChangePassword && setupUserId !== userId) {
    setSetupUserId(userId);
  }

  const passwordSetupRequired = Boolean(
    userId && (setupUserId === userId || (!loading && mustChangePassword))
  );

  return (
    <Routes>
      {/* Protected business workspace */}
      <Route element={<ProtectedRoute passwordSetupRequired={passwordSetupRequired} />}>
        <Route
          path="/dashboard"
          element={<BusinessWorkspace />}
        >
          <Route element={<PermissionRoute />}>
            <Route index element={<OverviewTab />} />

            <Route path="sell" element={<SellTab />} />

            <Route path="sales" element={<SalesTab />} />

            <Route path="products" element={<ProductsTab />} />

            <Route path="returns" element={<ReturnsTab />} />

            <Route
              path="customer-debts"
              element={<CustomerDebtsTab />}
            />

            <Route
              path="supplier-debts"
              element={<SupplierDebtsTab />}
            />

            <Route
              path="settings"
              element={<BusinessSettings />}
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      {/* Public pages and authentication */}
      <Route path="*" element={<PublicRoutes passwordSetupRequired={passwordSetupRequired} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}