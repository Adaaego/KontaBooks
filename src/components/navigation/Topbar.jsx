import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu as AccountMenu } from "@base-ui/react/menu";

import {
  Menu,
  UserRound,
  ChevronDown,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import { getPageTitle } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/util";
import { Button } from "../ui/Button";
import { toast } from "../ui/Toast";

// Render the current page title and account information.
function Topbar({
  className,
  user,
  onMenuClick,
}) {
  const { pathname } = useLocation();
  const { logout } = useAuth();

  const [signingOut, setSigningOut] = useState(false);

  const pageTitle = getPageTitle(pathname);

  const displayName =
    user?.fullName ||
    user?.name ||
    user?.displayName ||
    "My account";

  const roleLabel = user?.roleLabel || user?.role;

  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join("");

  // End the authenticated session.
  // Protected routes handle redirection to the login page.
  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await logout();
    } catch {
      toast.error("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header
      data-slot="topbar"
      className={cn(
        "sticky top-0 z-30 flex h-18 shrink-0 items-center",
        "justify-between gap-4 border-b border-border",
        "bg-surface/95 px-4 backdrop-blur-md sm:px-6",
        className
      )}
    >
      {/* Current page and mobile navigation trigger */}
      <div className="flex min-w-0 items-center gap-3">
        {onMenuClick && (
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </Button>
        )}

        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:block">
            Workspace
          </span>

          <span
            aria-hidden="true"
            className="hidden text-subtle sm:block"
          >
            /
          </span>

          <span className="truncate text-sm font-semibold text-foreground">
            {pageTitle}
          </span>
        </div>
      </div>

      {/* Account dropdown */}
      <AccountMenu.Root>
        <AccountMenu.Trigger
          disabled={signingOut}
          aria-label="Open account menu"
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-control",
            "px-2 py-1.5 outline-none",
            "transition-colors hover:bg-muted",
            "focus-visible:ring-2 focus-visible:ring-ring",
            "disabled:cursor-wait"
          )}
        >
          <div className="hidden text-right sm:block">
            <p className="max-w-40 truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>

            {roleLabel && (
              <p className="text-xs capitalize text-muted-foreground">
                {roleLabel}
              </p>
            )}
          </div>

          {/* User avatar */}
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center",
              "overflow-hidden rounded-full",
              "border border-primary/10",
              "bg-primary-light text-primary"
            )}
          >
            {signingOut ? (
              <LoaderCircle className="size-5 animate-spin" />
            ) : user?.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                className="size-full rounded-full object-cover"
              />
            ) : user && initials ? (
              <span className="text-sm font-semibold">
                {initials}
              </span>
            ) : (
              <UserRound className="size-5" />
            )}
          </div>

          <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
        </AccountMenu.Trigger>

        <AccountMenu.Portal>
          <AccountMenu.Positioner
            side="bottom"
            align="end"
            sideOffset={8}
            collisionPadding={12}
            className="z-50"
          >
            <AccountMenu.Popup
              className={cn(
                "w-64 overflow-hidden rounded-card",
                "border border-border bg-card",
                "shadow-dropdown outline-none",
                "transition-opacity duration-200 ease-out",
                "data-starting-style:opacity-0",
                "data-ending-style:opacity-0",
                "motion-reduce:transition-none"
              )}
            >
              {/* Account information */}
              <div className="px-4 py-3">
                <p className="truncate text-sm font-semibold text-foreground">
                  {displayName}
                </p>

                {roleLabel && (
                  <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                    {roleLabel}
                  </p>
                )}

                {user?.phoneNumber && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {user.phoneNumber}
                  </p>
                )}
              </div>

              <AccountMenu.Separator className="h-px bg-border" />

              {/* Account actions */}
              <div className="p-1.5">
                <AccountMenu.Item
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className={cn(
                    "flex cursor-pointer items-center gap-3",
                    "rounded-control px-3 py-2.5",
                    "text-sm font-medium text-destructive",
                    "outline-none transition-colors",
                    "data-highlighted:bg-destructive-light",
                    "data-disabled:cursor-not-allowed",
                    "data-disabled:opacity-50"
                  )}
                >
                  {signingOut ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <LogOut className="size-4" />
                  )}

                  {signingOut ? "Signing out..." : "Sign out"}
                </AccountMenu.Item>
              </div>
            </AccountMenu.Popup>
          </AccountMenu.Positioner>
        </AccountMenu.Portal>
      </AccountMenu.Root>
    </header>
  );
}

export { Topbar };