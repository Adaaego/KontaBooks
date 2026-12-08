import { useEffect, useState } from "react";
import {
  Wallet,
  Banknote,
  Eye,
  History,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/EmptyState";
import { TableSkeleton } from "../ui/Skeleton";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableEmpty,
} from "../ui/Table";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

import { getOutstandingBalance } from "./RecordPaymentDialog";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

const paymentLabels = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  bank_transfer: "Bank Transfer",
};

const statusConfig = {
  unpaid: {
    label: "Unpaid",
    variant: "warning",
  },
  partial: {
    label: "Partially settled",
    variant: "info",
  },
  paid: {
    label: "Settled",
    variant: "success",
  },
  unknown: {
    label: "Unknown",
    variant: "neutral",
  },
};

function formatCurrency(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : currencyFormatter.format(Number(value));
}

function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// Format calendar dates without introducing timezone shifts.
function formatDate(value) {
  if (!value) return "—";

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : typeof value === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GH", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

// Derive payment status from the outstanding balance.
function getDebtStatus(debt) {
  const outstanding = getOutstandingBalance(debt);

  if (outstanding == null) return "unknown";

  if (outstanding === 0) return "paid";

  if (
    Number(debt.paidAmount ?? 0) > 0 ||
    Number(debt.adjustedAmount ?? 0) > 0
  ) {
    return "partial";
  }

  return "unpaid";
}

// A debt is overdue when its due date has passed
// and an outstanding balance remains.
function isDebtOverdue(debt) {
  const outstanding = getOutstandingBalance(debt);

  return (
    outstanding != null &&
    outstanding > 0 &&
    typeof debt.dueDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(debt.dueDate) &&
    debt.dueDate < getToday()
  );
}

// Display payment status independently of overdue status.
function DebtStatus({ debt }) {
  const status = getDebtStatus(debt);
  const config = statusConfig[status];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge
        variant={config.variant}
        size="sm"
      >
        {config.label}
      </Badge>

      {isDebtOverdue(debt) && (
        <Badge
          variant="destructive"
          size="sm"
        >
          <Clock className="size-3" />
          Overdue
        </Badge>
      )}
    </div>
  );
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <div className="mt-1 break-words text-sm font-medium">
        {children ?? "—"}
      </div>
    </div>
  );
}

// Display the debt balance and recorded payment history.
function DebtDetailsDialog({
  open,
  onOpenChange,
  debt,
  payments,
  paymentsLoading = false,
  paymentsError = "",
  canRecordPayment = false,
  onRecordPayment,
}) {
  if (!debt) return null;

  const outstanding = getOutstandingBalance(debt);
  const isCustomer = debt.type === "customer";

  const paymentList = [...(payments ?? [])].sort(
    (a, b) =>
      String(b.paymentDate ?? "").localeCompare(
        String(a.paymentDate ?? "")
      )
  );

  const paymentAllowed =
    canRecordPayment &&
    Boolean(onRecordPayment) &&
    outstanding != null &&
    outstanding > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="size-5 text-primary" />
            Debt Details
          </DialogTitle>

          <DialogDescription>
            Review the outstanding balance and payment history.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Contact and debt information */}
          <div className="space-y-4 rounded-card border border-border bg-muted/40 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {isCustomer ? "Customer" : "Supplier"}
                </p>

                <p className="mt-1 text-lg font-semibold">
                  {debt.partyName || "—"}
                </p>

                {debt.partyPhone && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {debt.partyPhone}
                  </p>
                )}
              </div>

              <DebtStatus debt={debt} />
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3">
              <DetailField label="Debt reference">
                {debt.debtNumber || debt.id}
              </DetailField>

              <DetailField label="Debt date">
                {formatDate(debt.debtDate)}
              </DetailField>

              <DetailField label="Due date">
                {formatDate(debt.dueDate)}
              </DetailField>

              <DetailField label="Source">
                {debt.source === "credit_sale"
                  ? "Credit sale"
                  : debt.source === "manual"
                    ? "Manual entry"
                    : debt.source || "—"}
              </DetailField>

              <DetailField label="Reference">
                {debt.reference || "—"}
              </DetailField>

              <DetailField label="Recorded by">
                {debt.createdByName}
              </DetailField>
            </div>

            {debt.description && (
              <DetailField label="Description">
                {debt.description}
              </DetailField>
            )}

            {debt.notes && (
              <DetailField label="Additional notes">
                <p className="whitespace-pre-wrap font-normal">
                  {debt.notes}
                </p>
              </DetailField>
            )}
          </div>

          {/* Financial summary */}
          <div className="space-y-3 rounded-card border border-border p-4">
            <h3 className="text-sm font-semibold">
              Balance Summary
            </h3>

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Original debt
              </span>

              <span className="font-medium tabular-nums">
                {formatCurrency(debt.amount)}
              </span>
            </div>

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                {isCustomer
                  ? "Payments received"
                  : "Payments made"}
              </span>

              <span className="font-medium tabular-nums text-success">
                {formatCurrency(debt.paidAmount ?? 0)}
              </span>
            </div>

            {Number(debt.adjustedAmount ?? 0) > 0 && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-muted-foreground">
                  Debt reductions
                </span>

                <span className="font-medium tabular-nums">
                  {formatCurrency(debt.adjustedAmount)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className="font-semibold">
                Outstanding Balance
              </span>

              <span
                className={`text-xl font-semibold tabular-nums ${
                  outstanding === 0
                    ? "text-success"
                    : "text-warning"
                }`}
              >
                {formatCurrency(outstanding)}
              </span>
            </div>
          </div>

          {/* Payment history */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-semibold">
                  Payment History
                </h3>
              </div>

              {!paymentsLoading &&
                Array.isArray(payments) &&
                !paymentsError && (
                  <span className="text-xs text-muted-foreground">
                    {paymentList.length}{" "}
                    {paymentList.length === 1
                      ? "payment"
                      : "payments"}
                  </span>
                )}
            </div>

            {paymentsLoading ? (
              <TableSkeleton
                rows={3}
                columns={4}
              />
            ) : paymentsError ? (
              <div
                role="alert"
                className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
              >
                {paymentsError}
              </div>
            ) : !Array.isArray(payments) ? (
              <EmptyState
                icon={History}
                title="Payment history unavailable"
                description="Payment records have not been retrieved."
                compact
              />
            ) : paymentList.length === 0 ? (
              <EmptyState
                icon={History}
                title="No payments recorded"
                description="Recorded payments against this debt will appear here."
                compact
              />
            ) : (
              <div className="space-y-2">
                {paymentList.map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-card border border-border p-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-success-light text-success">
                        <Banknote className="size-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                          {paymentLabels[
                            payment.paymentMethod
                          ] || "Payment"}
                        </p>

                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(payment.paymentDate)}
                        </p>

                        {payment.reference && (
                          <p className="mt-1 break-words text-xs text-muted-foreground">
                            Ref: {payment.reference}
                          </p>
                        )}

                        {payment.recordedByName && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Recorded by{" "}
                            {payment.recordedByName}
                          </p>
                        )}

                        {payment.notes && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                            {payment.notes}
                          </p>
                        )}
                      </div>

                      <span className="shrink-0 text-sm font-semibold tabular-nums text-success">
                        {formatCurrency(payment.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>

          {paymentAllowed && (
            <Button
              onClick={() => {
                onOpenChange(false);

                onRecordPayment({
                  ...debt,
                  status: getDebtStatus(debt),
                });
              }}
            >
              <Banknote className="size-4" />
              Record Payment
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Retrieve payment history automatically when details are opened.
function DebtDetailsSession({
  debt,
  onOpenChange,
  onGetPayments,
  canRecordPayment,
  onRecordPayment,
}) {
  const [payments, setPayments] = useState(
    () => debt.payments ?? null
  );

  const [loading, setLoading] = useState(
    Boolean(onGetPayments)
  );

  const [error, setError] = useState("");

  useEffect(() => {
    if (!onGetPayments) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadPayments() {
      setLoading(true);
      setError("");

      try {
        const records = await onGetPayments(debt.id);

        if (!Array.isArray(records)) {
          throw new Error(
            "Payment history could not be retrieved."
          );
        }

        if (!cancelled) {
          setPayments(records);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Unable to retrieve payment history."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPayments();

    return () => {
      cancelled = true;
    };
  }, [debt.id, onGetPayments]);

  return (
    <DebtDetailsDialog
      open
      onOpenChange={onOpenChange}
      debt={debt}
      payments={payments}
      paymentsLoading={loading}
      paymentsError={error}
      canRecordPayment={canRecordPayment}
      onRecordPayment={onRecordPayment}
    />
  );
}

// Shared table for customer and supplier debt records.
function DebtTable({
  debts = [],
  type = "customer",
  loading = false,
  canRecordPayment = false,
  onRecordPayment,
  onGetPayments,
  emptyAction,
  emptyTitle = "No debt records",
  emptyDescription,
  pageSize = 20,
  className,
}) {
  const [page, setPage] = useState(1);
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isCustomer = type === "customer";

  const safePageSize =
    Number.isSafeInteger(pageSize) && pageSize > 0
      ? pageSize
      : 20;

  const totalPages = Math.max(
    1,
    Math.ceil(debts.length / safePageSize)
  );

  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * safePageSize;

  const visibleDebts = debts.slice(
    startIndex,
    startIndex + safePageSize
  );

  // Keep the page number within the available range.
  useEffect(() => {
    setPage((previous) =>
      Math.min(previous, totalPages)
    );
  }, [totalPages]);

  // Use the latest debt balance when parent data changes.
  const activeDebt = selectedDebt
    ? debts.find(
        (debt) => debt.id === selectedDebt.id
      ) ?? null
    : null;

  function handleViewDebt(debt) {
    setSelectedDebt(debt);
    setDetailsOpen(true);
  }

  function handleCloseDetails(open) {
    setDetailsOpen(open);

    if (!open) {
      setSelectedDebt(null);
    }
  }

  function handleRecordPayment(debt) {
    if (!canRecordPayment || !onRecordPayment) return;

    const outstanding = getOutstandingBalance(debt);

    if (outstanding == null || outstanding <= 0) return;

    onRecordPayment({
      ...debt,
      status: getDebtStatus(debt),
    });
  }

  if (loading) {
    return (
      <TableSkeleton
        rows={5}
        columns={9}
        className={className}
      />
    );
  }

  return (
    <div className={className}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              {isCustomer ? "Customer" : "Supplier"}
            </TableHead>

            <TableHead>Description</TableHead>
            <TableHead>Debt Date</TableHead>
            <TableHead>Due Date</TableHead>

            <TableHead className="text-right">
              Original Amount
            </TableHead>

            <TableHead className="text-right">
              Paid
            </TableHead>

            <TableHead className="text-right">
              Outstanding
            </TableHead>

            <TableHead>Status</TableHead>

            <TableHead className="text-right">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {visibleDebts.length === 0 ? (
            <TableEmpty colSpan={9}>
              <EmptyState
                icon={Wallet}
                title={emptyTitle}
                description={
                  emptyDescription ??
                  (isCustomer
                    ? "Customer debts and outstanding credit sales will appear here."
                    : "Outstanding amounts owed to suppliers will appear here.")
                }
                action={emptyAction}
                compact
              />
            </TableEmpty>
          ) : (
            visibleDebts.map((debt) => {
              const outstanding =
                getOutstandingBalance(debt);

              const overdue = isDebtOverdue(debt);

              const paymentAllowed =
                canRecordPayment &&
                Boolean(onRecordPayment) &&
                outstanding != null &&
                outstanding > 0;

              return (
                <TableRow key={debt.id}>
                  {/* Customer or supplier */}
                  <TableCell>
                    <div className="min-w-32">
                      <button
                        type="button"
                        className="text-left font-medium text-primary hover:underline"
                        onClick={() =>
                          handleViewDebt(debt)
                        }
                      >
                        {debt.partyName || "—"}
                      </button>

                      {debt.partyPhone && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {debt.partyPhone}
                        </p>
                      )}
                    </div>
                  </TableCell>

                  {/* Debt description and reference */}
                  <TableCell>
                    <div className="min-w-36 max-w-56">
                      <p
                        className="truncate text-sm"
                        title={debt.description}
                      >
                        {debt.description || "—"}
                      </p>

                      {debt.reference && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          Ref: {debt.reference}
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(debt.debtDate)}
                  </TableCell>

                  <TableCell>
                    <span
                      className={`flex items-center gap-1.5 whitespace-nowrap ${
                        overdue
                          ? "font-medium text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {overdue && (
                        <AlertCircle className="size-3.5 shrink-0" />
                      )}

                      {formatDate(debt.dueDate)}
                    </span>
                  </TableCell>

                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {formatCurrency(debt.amount)}
                  </TableCell>

                  <TableCell className="whitespace-nowrap text-right tabular-nums text-success">
                    {formatCurrency(debt.paidAmount ?? 0)}
                  </TableCell>

                  <TableCell
                    className={`whitespace-nowrap text-right font-semibold tabular-nums ${
                      outstanding === 0
                        ? "text-success"
                        : overdue
                          ? "text-destructive"
                          : "text-foreground"
                    }`}
                  >
                    {formatCurrency(outstanding)}
                  </TableCell>

                  <TableCell>
                    <DebtStatus debt={debt} />
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`View debt for ${
                          debt.partyName || "contact"
                        }`}
                        title="View debt details"
                        onClick={() =>
                          handleViewDebt(debt)
                        }
                      >
                        <Eye className="size-4" />
                      </Button>

                      {paymentAllowed && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="whitespace-nowrap"
                          onClick={() =>
                            handleRecordPayment(debt)
                          }
                        >
                          <Banknote className="size-4" />
                          Pay
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Client-side pagination */}
      {debts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-1 pt-4">
          <p className="text-xs text-muted-foreground">
            Showing {startIndex + 1}–
            {Math.min(
              startIndex + safePageSize,
              debts.length
            )}{" "}
            of {debts.length} records
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
              >
                <ChevronLeft className="size-4" />
              </Button>

              <span className="text-xs tabular-nums text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>

              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Next page"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setPage(currentPage + 1)
                }
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Open a fresh payment history session */}
      {detailsOpen && activeDebt && (
        <DebtDetailsSession
          key={activeDebt.id}
          debt={activeDebt}
          onOpenChange={handleCloseDetails}
          onGetPayments={onGetPayments}
          canRecordPayment={canRecordPayment}
          onRecordPayment={
            onRecordPayment
              ? handleRecordPayment
              : undefined
          }
        />
      )}
    </div>
  );
}

export {
  DebtTable,
  DebtStatus,
  DebtDetailsDialog,
  getDebtStatus,
  isDebtOverdue,
};