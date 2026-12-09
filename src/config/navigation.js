import {
  LayoutDashboard,
  ShoppingCart,
  ReceiptText,
  Package,
  RotateCcw,
  Users,
  Truck,
  Settings,
} from "lucide-react";

import {
  PERMISSIONS,
  hasAnyPermission,
} from "./permissions";

const P = PERMISSIONS;

// Central navigation configuration for the application.
export const navigationGroups = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        id: "overview",
        label: "Overview",
        path: "/dashboard",
        icon: LayoutDashboard,
        end: true,
        permissions: [P.VIEW_DASHBOARD],
      },
      {
        id: "sell",
        label: "Record Sale",
        path: "/dashboard/sell",
        icon: ShoppingCart,
        permissions: [P.RECORD_SALES],
      },
      {
        id: "sales",
        label: "Sales & Receipts",
        path: "/dashboard/sales",
        icon: ReceiptText,
        permissions: [
          P.VIEW_OWN_SALES,
          P.VIEW_ALL_SALES,
        ],
      },
      {
        id: "products",
        label: "Products & Inventory",
        path: "/dashboard/products",
        icon: Package,
        permissions: [P.VIEW_PRODUCTS],
      },
      {
        id: "returns",
        label: "Returns",
        path: "/dashboard/returns",
        icon: RotateCcw,
        permissions: [
          P.VIEW_OWN_RETURNS,
          P.VIEW_ALL_RETURNS,
        ],
      },
    ],
  },
  {
    id: "credit",
    label: "Credit Management",
    items: [
      {
        id: "customer-debts",
        label: "Customer Debts",
        path: "/dashboard/customer-debts",
        icon: Users,
        permissions: [P.VIEW_CUSTOMER_DEBTS],
      },
      {
        id: "supplier-debts",
        label: "Supplier Debts",
        path: "/dashboard/supplier-debts",
        icon: Truck,
        permissions: [P.VIEW_SUPPLIER_DEBTS],
      },
    ],
  },
  {
    id: "settings",
    label: "Preferences",
    items: [
      {
        id: "settings",
        label: "Settings",
        path: "/dashboard/settings",
        icon: Settings,
        permissions: [P.VIEW_SETTINGS],
      },
    ],
  },
];

// Flatten navigation groups for route lookups.
export const navigationItems = navigationGroups.flatMap(
  (group) => group.items
);

// Prioritize frequently used actions in mobile navigation.
const mobileNavigationIds = [
  "overview",
  "sell",
  "sales",
  "products",
];

export const mobileNavigationItems = mobileNavigationIds
  .map((id) => navigationItems.find((item) => item.id === id))
  .filter(Boolean);

// Check whether a role can access a navigation item.
// Access requires at least one of the item's permissions.
export function canAccessNavigationItem(role, item) {
  if (
    !item ||
    !Array.isArray(item.permissions) ||
    item.permissions.length === 0
  ) {
    return false;
  }

  return hasAnyPermission(role, item.permissions);
}

// Return navigation groups containing only permitted items.
// Remove groups that have no accessible items.
export function getAccessibleNavigationGroups(role) {
  return navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        canAccessNavigationItem(role, item)
      ),
    }))
    .filter((group) => group.items.length > 0);
}

// Return all navigation items accessible to the role.
export function getAccessibleNavigationItems(role) {
  return navigationItems.filter((item) =>
    canAccessNavigationItem(role, item)
  );
}

// Return permitted items for the mobile navigation bar.
export function getAccessibleMobileNavigationItems(role) {
  return mobileNavigationItems.filter((item) =>
    canAccessNavigationItem(role, item)
  );
}

// Resolve the active navigation item from the current route.
export function getNavigationItem(pathname) {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";

  return navigationItems.find((item) => {
    if (item.end) {
      return normalizedPath === item.path;
    }

    return (
      normalizedPath === item.path ||
      normalizedPath.startsWith(`${item.path}/`)
    );
  });
}

// Check whether a role can access a configured dashboard route.
export function canAccessRoute(role, pathname) {
  const item = getNavigationItem(pathname);

  return canAccessNavigationItem(role, item);
}

// Resolve the page title for the top navigation bar.
export function getPageTitle(pathname) {
  return getNavigationItem(pathname)?.label ?? "KontaBooks";
}