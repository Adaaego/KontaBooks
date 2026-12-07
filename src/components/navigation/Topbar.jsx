import { useLocation } from "react-router-dom";
import { Menu, UserRound } from "lucide-react";
import { getPageTitle } from "../../config/navigation";
import { cn } from "../../lib/util";
import { Button } from "../ui/Button";

// Render the current page title and account information.
function Topbar({
  className,
  user,
  onMenuClick,
  onProfileClick,
}) {
  const { pathname } = useLocation();
  const pageTitle = getPageTitle(pathname);

  const initials = user?.displayName
    ?.trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0].toUpperCase())
    .join("");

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

      {/* Current user profile */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-foreground">
            {user?.displayName || "My account"}
          </p>

          {user?.role && (
            <p className="text-xs capitalize text-muted-foreground">
              {user.role}
            </p>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onProfileClick}
          disabled={!onProfileClick}
          aria-label="Account settings"
          className={cn(
            "size-10 overflow-hidden rounded-full",
            "border border-primary/10",
            "bg-primary-light text-primary",
            "hover:bg-primary/15 hover:text-primary",
            "disabled:opacity-100"
          )}
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              className="size-full rounded-full object-cover"
            />
          ) : initials ? (
            <span className="text-sm font-semibold">
              {initials}
            </span>
          ) : (
            <UserRound className="size-5" />
          )}
        </Button>
      </div>
    </header>
  );
}

export { Topbar };