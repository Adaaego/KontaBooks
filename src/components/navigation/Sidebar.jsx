import { NavLink } from "react-router-dom";
import { Store, X } from "lucide-react";

import { cn } from "../../lib/util";
import { useAuth } from "../../context/AuthContext";
import { getAccessibleNavigationGroups } from "../../config/navigation";
import { Button } from "../ui/Button";

// Display a navigation link with active and hover states.
function SidebarLink({ item, onNavigate }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center gap-3",
          "min-h-10 rounded-control px-3 py-2.5",
          "text-sm font-medium",
          "transition-colors duration-200 ease-smooth",
          isActive
            ? "bg-primary-light text-primary"
            : "text-secondary-foreground hover:bg-muted hover:text-foreground"
        )
      }
    >
      <Icon
        aria-hidden="true"
        className="size-[18px] shrink-0"
        strokeWidth={1.8}
      />

      <span className="flex-1">{item.label}</span>
    </NavLink>
  );
}

// Render the shared desktop and mobile sidebar.
function Sidebar({
  className,
  businessName,
  onNavigate,
  onClose,
  ...props
}) {
  const { role, hasWorkspaceAccess } = useAuth();

  // Only display navigation permitted by the active business role.
  const accessibleGroups = hasWorkspaceAccess
    ? getAccessibleNavigationGroups(role)
    : [];

  return (
    <aside
      {...props}
      className={cn(
        "flex h-full w-64 shrink-0 flex-col",
        "border-r border-border bg-surface",
        className
      )}
    >
      {/* Application branding */}
      <div className="flex h-18 shrink-0 items-center gap-3 border-b border-border px-5">
        <NavLink
          to="/dashboard"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <img
            src="/logo-icon-colored.png"
            alt=""
            className="h-9 w-auto shrink-0 object-contain"
          />

          <div className="min-w-0">
            <span className="block text-lg font-bold tracking-tight text-foreground">
              KontaBooks
            </span>

            <span className="block text-xs text-muted-foreground">
              Retail management
            </span>
          </div>
        </NavLink>

        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X />
          </Button>
        )}
      </div>

      {/* Permission-based navigation groups */}
      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-6"
      >
        <div className="flex flex-col gap-7">
          {accessibleGroups.map((group) => (
            <div key={group.id}>
              <h2 className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </h2>

              <div className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <SidebarLink
                    key={item.id}
                    item={item}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* Current business workspace */}
      <div className="shrink-0 border-t border-border p-4">
        <div className="flex items-center gap-3 rounded-control bg-muted/60 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-primary">
            <Store className="size-4" strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {businessName || "Your business"}
            </p>

            <p className="text-xs text-muted-foreground">
              Business workspace
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export { Sidebar };