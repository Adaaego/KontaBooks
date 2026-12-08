// Application roles.
export const ROLES = Object.freeze({
  SUPER_ADMIN: "super_admin",
  OWNER: "owner",
  MANAGER: "manager",
  ATTENDANT: "attendant",
});

// Human-readable role labels.
export const ROLE_LABELS = Object.freeze({
  [ROLES.SUPER_ADMIN]: "Super Admin",
  [ROLES.OWNER]: "Owner",
  [ROLES.MANAGER]: "Manager",
  [ROLES.ATTENDANT]: "Attendant",
});

// Roles that belong to a business workspace.
export const BUSINESS_ROLES = Object.freeze([
  ROLES.OWNER,
  ROLES.MANAGER,
  ROLES.ATTENDANT,
]);

// Roles that business owners can assign to employees.
export const STAFF_ROLES = Object.freeze([
  ROLES.MANAGER,
  ROLES.ATTENDANT,
]);

// Central permission identifiers.
export const PERMISSIONS = Object.freeze({
  // Dashboard
  VIEW_DASHBOARD: "viewDashboard",
  VIEW_PROFIT: "viewProfit",

  // Sales
  RECORD_SALES: "recordSales",
  VIEW_OWN_SALES: "viewOwnSales",
  VIEW_ALL_SALES: "viewAllSales",
  RECORD_CREDIT_SALES: "recordCreditSales",

  // Products and inventory
  VIEW_PRODUCTS: "viewProducts",
  VIEW_COSTS: "viewCosts",
  MANAGE_PRODUCTS: "manageProducts",
  ADJUST_STOCK: "adjustStock",

  // Returns
  VIEW_OWN_RETURNS: "viewOwnReturns",
  VIEW_ALL_RETURNS: "viewAllReturns",
  REQUEST_RETURNS: "requestReturns",
  APPROVE_RETURNS: "approveReturns",

  // Customer debts
  VIEW_CUSTOMER_DEBTS: "viewCustomerDebts",
  MANAGE_CUSTOMER_DEBTS: "manageCustomerDebts",
  RECORD_CUSTOMER_PAYMENTS: "recordCustomerPayments",

  // Supplier debts
  VIEW_SUPPLIER_DEBTS: "viewSupplierDebts",
  MANAGE_SUPPLIER_DEBTS: "manageSupplierDebts",
  RECORD_SUPPLIER_PAYMENTS: "recordSupplierPayments",

  // Staff management
  VIEW_STAFF: "viewStaff",
  MANAGE_STAFF: "manageStaff",

  // Business settings
  VIEW_SETTINGS: "viewSettings",
  MANAGE_SETTINGS: "manageSettings",
});

const P = PERMISSIONS;

// Attendants can access the dashboard and perform daily sales activities.
const attendantPermissions = [
  P.VIEW_DASHBOARD,
  P.RECORD_SALES,
  P.VIEW_OWN_SALES,
  P.RECORD_CREDIT_SALES,
  P.VIEW_PRODUCTS,
  P.VIEW_OWN_RETURNS,
  P.REQUEST_RETURNS,
];

// Managers inherit attendant permissions and manage daily operations.
const managerPermissions = [
  ...attendantPermissions,
  P.VIEW_ALL_SALES,
  P.MANAGE_PRODUCTS,
  P.ADJUST_STOCK,
  P.VIEW_ALL_RETURNS,
  P.VIEW_CUSTOMER_DEBTS,
  P.RECORD_CUSTOMER_PAYMENTS,
];

// Owners have full control over their business.
const ownerPermissions = [
  ...managerPermissions,
  P.VIEW_PROFIT,
  P.VIEW_COSTS,
  P.APPROVE_RETURNS,
  P.MANAGE_CUSTOMER_DEBTS,
  P.VIEW_SUPPLIER_DEBTS,
  P.MANAGE_SUPPLIER_DEBTS,
  P.RECORD_SUPPLIER_PAYMENTS,
  P.VIEW_STAFF,
  P.MANAGE_STAFF,
  P.VIEW_SETTINGS,
  P.MANAGE_SETTINGS,
];

// Map business roles to their allowed permissions.
// Super admin permissions will be implemented separately.
export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.OWNER]: Object.freeze(ownerPermissions),
  [ROLES.MANAGER]: Object.freeze(managerPermissions),
  [ROLES.ATTENDANT]: Object.freeze(attendantPermissions),
});

// Check whether a role is recognized.
export function isValidRole(role) {
  return Object.values(ROLES).includes(role);
}

// Check whether a role belongs to a business workspace.
export function isBusinessRole(role) {
  return BUSINESS_ROLES.includes(role);
}

// Check whether a role can be assigned to an employee.
export function isStaffRole(role) {
  return STAFF_ROLES.includes(role);
}

// Return the display label for a role.
export function getRoleLabel(role) {
  return isValidRole(role)
    ? ROLE_LABELS[role]
    : "Unknown Role";
}

// Return all permissions assigned to a business role.
export function getRolePermissions(role) {
  if (!isBusinessRole(role)) return [];

  return [...ROLE_PERMISSIONS[role]];
}

// Check whether a role has a specific permission.
export function hasPermission(role, permission) {
  return getRolePermissions(role).includes(permission);
}

// Check whether a role has every required permission.
export function hasAllPermissions(role, permissions = []) {
  if (!isBusinessRole(role)) return false;

  return permissions.every((permission) =>
    hasPermission(role, permission)
  );
}

// Check whether a role has at least one required permission.
export function hasAnyPermission(role, permissions = []) {
  if (!isBusinessRole(role)) return false;

  return permissions.some((permission) =>
    hasPermission(role, permission)
  );
}

// All business users enter the same dashboard after authentication.
export function getDefaultRoute(role) {
  return isBusinessRole(role)
    ? "/dashboard"
    : "/login";
}