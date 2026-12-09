import { Users, Truck, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "../../lib/util";
import { useAuth } from "../../context/AuthContext";
import { PERMISSIONS } from "../../config/permissions";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../ui/Card";

import { Skeleton } from "../ui/Skeleton";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});

// Display an outstanding balance and its corresponding debt module.
function DebtSummaryItem({
  title,
  description,
  amount,
  count,
  countLabel,
  icon: Icon,
  variant,
  path,
  loading,
}) {
  return (
    <Link
      to={path}
      className={cn(
        "group block rounded-card border border-border p-4",
        "transition-colors duration-200 ease-smooth",
        "hover:border-primary/30 hover:bg-muted/40"
      )}
    >
      {/* Debt category and navigation indicator */}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-control",
            variant === "receivable"
              ? "bg-success-light text-success"
              : "bg-warning-light text-warning"
          )}
        >
          <Icon
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.8}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {title}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {description}
          </p>
        </div>

        <ArrowUpRight
          aria-hidden="true"
          className="
            size-4 shrink-0 text-subtle
            transition-all duration-200 ease-smooth
            group-hover:-translate-y-0.5
            group-hover:translate-x-0.5
            group-hover:text-primary
          "
        />
      </div>

      {/* Outstanding balance */}
      <div className="mt-5 space-y-1.5">
        {loading ? (
          <>
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-24" />
          </>
        ) : (
          <>
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {amount == null
                ? "—"
                : currencyFormatter.format(amount)}
            </p>

            {count != null && (
              <p className="text-xs text-muted-foreground">
                {count} {countLabel}
              </p>
            )}
          </>
        )}
      </div>
    </Link>
  );
}

// Summarize outstanding balances permitted by the user's role.
function DebtSummary({
  customerDebt,
  supplierDebt,
  customerCount,
  supplierCount,
  showCustomerDebts = true,
  showSupplierDebts = true,
  loading = false,
  className,
}) {
  const { hasPermission } = useAuth();

  // Visibility props can restrict access but cannot grant permissions.
  const canViewCustomerDebts =
    showCustomerDebts &&
    hasPermission(PERMISSIONS.VIEW_CUSTOMER_DEBTS);

  const canViewSupplierDebts =
    showSupplierDebts &&
    hasPermission(PERMISSIONS.VIEW_SUPPLIER_DEBTS);

  // Hide the entire summary when neither category is accessible.
  if (!canViewCustomerDebts && !canViewSupplierDebts) {
    return null;
  }

  const description =
    canViewCustomerDebts && canViewSupplierDebts
      ? "Monitor money owed to and by your business."
      : canViewCustomerDebts
        ? "Monitor money owed to your business."
        : "Monitor money your business owes.";

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>Outstanding Debts</CardTitle>

        <CardDescription>
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {canViewCustomerDebts && (
          <DebtSummaryItem
            title="Customer Debts"
            description="Money owed to your business"
            amount={customerDebt}
            count={customerCount}
            countLabel={
              customerCount === 1
                ? "customer with outstanding debt"
                : "customers with outstanding debt"
            }
            icon={Users}
            variant="receivable"
            path="/dashboard/customer-debts"
            loading={loading}
          />
        )}

        {canViewSupplierDebts && (
          <DebtSummaryItem
            title="Supplier Debts"
            description="Money your business owes"
            amount={supplierDebt}
            count={supplierCount}
            countLabel={
              supplierCount === 1
                ? "supplier with outstanding debt"
                : "suppliers with outstanding debt"
            }
            icon={Truck}
            variant="payable"
            path="/dashboard/supplier-debts"
            loading={loading}
          />
        )}
      </CardContent>
    </Card>
  );
}

export { DebtSummary };