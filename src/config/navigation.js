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
      },
      {
        id: "sell",
        label: "Record Sale",
        path: "/dashboard/sell",
        icon: ShoppingCart,
      },
      {
        id: "sales",
        label: "Sales & Receipts",
        path: "/dashboard/sales",
        icon: ReceiptText,
      },
      {
        id: "products",
        label: "Products & Inventory",
        path: "/dashboard/products",
        icon: Package,
      },
      {
        id: "returns",
        label: "Returns",
        path: "/dashboard/returns",
        icon: RotateCcw,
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
      },
      {
        id: "supplier-debts",
        label: "Supplier Debts",
        path: "/dashboard/supplier-debts",
        icon: Truck,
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

// Resolve the page title for the top navigation bar.
export function getPageTitle(pathname) {
  return getNavigationItem(pathname)?.label ?? "KontaBooks";
}