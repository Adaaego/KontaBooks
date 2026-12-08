import { useMemo, useState } from "react";
import {
  RotateCcw,
  Clock,
  Banknote,
  PackageCheck,
  Plus,
  Eye,
  Check,
  X,
} from "lucide-react";

import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SearchBar } from "../components/common/SearchBar";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

import {
  DateFilter,
  getDateRange,
} from "../components/common/DateFilter";

import { ReturnFormDialog } from "../components/returns/ReturnFormDialog";

import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Select } from "../components/ui/Select";
import { toast } from "../components/ui/Toast";

import {
  StatCardSkeleton,
  TableSkeleton,
} from "../components/ui/Skeleton";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableEmpty,
} from "../components/ui/Table";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/Dialog";

const statusFilters = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const statusConfig = {
  pending: {
    label: "Pending approval",
    variant: "warning",
  },
  approved: {
    label: "Approved",
    variant: "success",
  },
  rejected: {
    label: "Rejected",
    variant: "destructive",
  },
};

const reasonLabels = {
  defective: "Defective product",
  damaged: "Damaged product",
  expired: "Expired product",
  wrong_item: "Wrong item purchased",
  customer_changed_mind: "Customer changed mind",
  other: "Other",
};

const paymentLabels = {
  cash: "Cash",
  momo: "Mobile Money",
  card: "Card",
  credit: "Credit",
  mixed: "Mixed payment",
};

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

const numberFormatter = new Intl.NumberFormat("en-GH");

function formatCurrency(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : currencyFormatter.format(Number(value));
}

function formatNumber(value) {
  return value == null || !Number.isFinite(Number(value))
    ? "—"
    : numberFormatter.format(Number(value));
}

// Support JavaScript dates and Firestore timestamps.
function getDate(value) {
  if (value == null) return null;

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = getDate(value);

  return date
    ? date.toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
}

function getLocalDate(value) {
  const date = getDate(value);

  if (!date) return null;

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// Calculate totals without introducing currency rounding errors.
function sumAmounts(records, field) {
  let total = 0;

  for (const record of records) {
    const value = Number(record[field]);

    if (
      record[field] == null ||
      record[field] === "" ||
      !Number.isFinite(value) ||
      value < 0
    ) {
      return null;
    }

    total += Math.round(value * 100);
  }

  return total / 100;
}

function sumQuantities(records, field) {
  let total = 0;

  for (const record of records) {
    const value = Number(record[field]);

    if (
      record[field] == null ||
      record[field] === "" ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return null;
    }

    total += value;
  }

  return total;
}

// Generate filter options from historical return items.
function getItemOptions(records, field, defaultLabel) {
  const values = [
    ...new Set(
      records.flatMap((record) =>
        (record.items ?? [])
          .map((item) => String(item[field] ?? "").trim())
          .filter(Boolean)
      )
    ),
  ].sort((a, b) => a.localeCompare(b));

  return [
    { value: "all", label: defaultLabel },
    ...values.map((value) => ({
      value: `item:${value}`,
      label: value,
    })),
  ];
}

// Display the current return approval status.
function ReturnStatus({ status }) {
  const config = statusConfig[status];

  return (
    <Badge
      variant={config?.variant ?? "neutral"}
      size="sm"
    >
      {config?.label ?? "Unknown"}
    </Badge>
  );
}

// Display a labelled detail inside the return summary.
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

// Display the complete return request and its approval controls.
function ReturnDetailsDialog({
  open,
  onOpenChange,
  record,
  canApprove,
  onApprove,
  onReject,
  loading = false,
}) {
  if (!record) return null;

  const isPending = record.status === "pending";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        size="2xl"
        showCloseButton={!loading}
      >
        <DialogHeader>
          <DialogTitle>Return Details</DialogTitle>

          <DialogDescription>
            Review returned products, inventory impact and
            approval information.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Return request information */}
          <div className="rounded-card border border-border bg-muted/40 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                {record.returnNumber || record.id}
              </p>

              <ReturnStatus status={record.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <DetailField label="Original sale">
                {record.saleNumber || record.saleId}
              </DetailField>

              <DetailField label="Requested on">
                {formatDate(record.createdAt)}
              </DetailField>

              <DetailField label="Requested by">
                {record.requestedByName}
              </DetailField>

              <DetailField label="Customer">
                {record.customerName || "—"}
              </DetailField>

              <DetailField label="Original payment">
                {paymentLabels[record.paymentMethod]}
              </DetailField>

              <DetailField label="Return value">
                {formatCurrency(record.totalAmount)}
              </DetailField>
            </div>
          </div>

          {/* Returned products */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">
              Returned Products
            </h3>

            {(record.items ?? []).length === 0 && (
              <p className="rounded-control bg-warning-light p-3 text-sm text-warning">
                Return item details are unavailable.
              </p>
            )}

            {(record.items ?? []).map((item, index) => (
              <div
                key={`${item.saleItemId ?? item.productId}-${index}`}
                className="space-y-3 rounded-card border border-border p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {item.name || "Product"}
                    </p>

                    {(item.brand || item.manufacturer) && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[item.brand, item.manufacturer]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatCurrency(item.returnAmount)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <DetailField label="Quantity">
                    {formatNumber(item.quantity)}
                  </DetailField>

                  <DetailField label="Original unit price">
                    {formatCurrency(item.sellingPrice)}
                  </DetailField>

                  <DetailField label="Return reason">
                    {reasonLabels[item.reason] || item.reason}
                  </DetailField>
                </div>

                <Badge
                  variant={
                    item.condition === "sellable"
                      ? "success"
                      : item.condition === "unsellable"
                        ? "warning"
                        : "neutral"
                  }
                  size="sm"
                >
                  {item.condition === "sellable"
                    ? "Sellable"
                    : item.condition === "unsellable"
                      ? "Unsellable"
                      : "Condition unavailable"}
                </Badge>

                {item.notes && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.notes}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Inventory and financial impact */}
          <div className="space-y-3 rounded-card border border-border bg-muted/40 p-4">
            <h3 className="text-sm font-semibold">
              Return Summary
            </h3>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Total returned items
              </span>

              <span className="font-medium tabular-nums">
                {formatNumber(record.totalQuantity)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                {record.status === "approved"
                  ? "Restocked items"
                  : "Items proposed for restocking"}
              </span>

              <span className="font-medium tabular-nums text-success">
                {formatNumber(record.restockQuantity)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Unsellable items
              </span>

              <span className="font-medium tabular-nums text-warning">
                {formatNumber(record.unsellableQuantity)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-semibold">
                Total Return Value
              </span>

              <span className="text-xl font-semibold tabular-nums text-primary">
                {formatCurrency(record.totalAmount)}
              </span>
            </div>

            {record.status === "approved" && (
              <div className="space-y-2 border-t border-border pt-3 text-sm">
                {record.debtReductionAmount != null && (
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">
                      Customer debt reduction
                    </span>

                    <span className="font-medium">
                      {formatCurrency(record.debtReductionAmount)}
                    </span>
                  </div>
                )}

                {record.refundAmount != null && (
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">
                      Refund amount
                    </span>

                    <span className="font-medium">
                      {formatCurrency(record.refundAmount)}
                    </span>
                  </div>
                )}

                {record.refundStatus && (
                  <DetailField label="Refund status">
                    {record.refundStatus.replaceAll("_", " ")}
                  </DetailField>
                )}
              </div>
            )}
          </div>

          {record.notes && (
            <DetailField label="Return notes">
              <p className="whitespace-pre-wrap font-normal">
                {record.notes}
              </p>
            </DetailField>
          )}

          {/* Approval audit information */}
          {!isPending && (
            <div className="space-y-4 rounded-card border border-border p-4">
              <h3 className="text-sm font-semibold">
                Review Information
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <DetailField label="Reviewed by">
                  {record.reviewedByName}
                </DetailField>

                <DetailField label="Reviewed on">
                  {formatDate(record.reviewedAt)}
                </DetailField>
              </div>

              {record.rejectionReason && (
                <DetailField label="Rejection reason">
                  {record.rejectionReason}
                </DetailField>
              )}
            </div>
          )}

          {isPending && (
            <p className="rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
              This request is awaiting approval. Inventory and
              financial records have not yet been updated.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>

          {isPending && canApprove && (
            <>
              <Button
                variant="destructive"
                disabled={loading}
                onClick={() => onReject(record)}
              >
                <X className="size-4" />
                Reject
              </Button>

              <Button
                disabled={
                  loading ||
                  !record.items?.length ||
                  !Number.isFinite(Number(record.totalAmount)) ||
                  Number(record.totalAmount) <= 0
                }
                onClick={() => onApprove(record)}
              >
                <Check className="size-4" />
                Approve Return
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Collect a mandatory reason when rejecting a return request.
function RejectReturnDialog({
  open,
  onOpenChange,
  record,
  onSubmit,
}) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || !reason.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      await onSubmit(record.id, reason.trim());
      onOpenChange(false);
    } catch (err) {
      setError(
        err?.message || "Unable to reject this return."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!submitting) onOpenChange(nextOpen);
      }}
    >
      <DialogContent showCloseButton={!submitting}>
        <DialogHeader>
          <DialogTitle>Reject Return</DialogTitle>

          <DialogDescription>
            Reject return {record?.returnNumber || record?.id}.
            No inventory or financial changes will be applied.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="rejection-reason"
            className="mb-2 block text-sm font-medium"
          >
            Rejection reason
          </label>

          <textarea
            id="rejection-reason"
            value={reason}
            required
            rows={4}
            maxLength={500}
            disabled={submitting}
            placeholder="Explain why this return is being rejected..."
            onChange={(event) => {
              setReason(event.target.value);
              setError("");
            }}
            className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/15"
          />

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-control bg-destructive-light p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="destructive"
              loading={submitting}
              loadingText="Rejecting..."
              disabled={submitting || !reason.trim()}
            >
              Reject Return
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Manage return requests, reporting and owner approvals.
function ReturnsTab({
  returns,
  sales = [],
  loading = false,
  salesLoading = false,
  canRequest = true,
  canApprove = false,
  pendingApprovalCount,
  onDateRangeChange,
  onSearchSales,
  onGetSaleDetails,
  onCreateReturn,
  onApproveReturn,
  onRejectReturn,
}) {
  const [dateRange, setDateRange] = useState(
    () => getDateRange("thisMonth")
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [manufacturerFilter, setManufacturerFilter] =
    useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [selectedReturn, setSelectedReturn] = useState(null);
  const [approvalTarget, setApprovalTarget] = useState(null);
  const [rejectionTarget, setRejectionTarget] = useState(null);

  const returnList = useMemo(
    () => returns ?? [],
    [returns]
  );

  const hasData = Array.isArray(returns);

  // Use the latest record when the return list is refreshed.
  const activeReturn = selectedReturn
    ? returnList.find(
        (record) => record.id === selectedReturn.id
      ) ?? selectedReturn
    : null;

  // Filter returns by their request date.
  const datedReturns = useMemo(
    () =>
      returnList.filter((record) => {
        const date = getLocalDate(record.createdAt);

        return (
          date &&
          date >= dateRange.startDate &&
          date <= dateRange.endDate
        );
      }),
    [returnList, dateRange]
  );

  // Calculate statistics for the selected reporting period.
  const metrics = useMemo(() => {
    if (!hasData) return null;

    const approved = datedReturns.filter(
      (record) => record.status === "approved"
    );

    return {
      totalReturns: datedReturns.length,

      pendingReturns:
        pendingApprovalCount ??
        datedReturns.filter(
          (record) => record.status === "pending"
        ).length,

      approvedValue: sumAmounts(
        approved,
        "totalAmount"
      ),

      restockedItems: sumQuantities(
        approved,
        "restockQuantity"
      ),
    };
  }, [datedReturns, hasData, pendingApprovalCount]);

  const brandOptions = useMemo(
    () => getItemOptions(datedReturns, "brand", "All brands"),
    [datedReturns]
  );

  const manufacturerOptions = useMemo(
    () =>
      getItemOptions(
        datedReturns,
        "manufacturer",
        "All manufacturers"
      ),
    [datedReturns]
  );

  // Apply transaction, status and product filters.
  const filteredReturns = useMemo(() => {
    const query = search.trim().toLowerCase();

    return datedReturns
      .filter((record) => {
        const items = record.items ?? [];

        const matchesSearch =
          !query ||
          [
            record.id,
            record.returnNumber,
            record.saleNumber,
            record.customerName,
            record.requestedByName,
            ...items.flatMap((item) => [
              item.name,
              item.brand,
              item.manufacturer,
            ]),
          ].some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(query)
          );

        const matchesStatus =
          statusFilter === "all" ||
          record.status === statusFilter;

        const matchesProduct =
          (
            brandFilter === "all" &&
            manufacturerFilter === "all"
          ) ||
          items.some((item) => {
            const matchesBrand =
              brandFilter === "all" ||
              `item:${String(item.brand ?? "").trim()}` ===
                brandFilter;

            const matchesManufacturer =
              manufacturerFilter === "all" ||
              `item:${String(item.manufacturer ?? "").trim()}` ===
                manufacturerFilter;

            return matchesBrand && matchesManufacturer;
          });

        return (
          matchesSearch &&
          matchesStatus &&
          matchesProduct
        );
      })
      .sort(
        (a, b) =>
          (getDate(b.createdAt)?.getTime() ?? 0) -
          (getDate(a.createdAt)?.getTime() ?? 0)
      );
  }, [
    datedReturns,
    search,
    statusFilter,
    brandFilter,
    manufacturerFilter,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== "all" ||
    brandFilter !== "all" ||
    manufacturerFilter !== "all";

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setBrandFilter("all");
    setManufacturerFilter("all");
  }

  function handleDateChange(nextRange) {
    setDateRange(nextRange);
    setBrandFilter("all");
    setManufacturerFilter("all");

    onDateRangeChange?.(nextRange);
  }

  function handleViewReturn(record) {
    setSelectedReturn(record);
    setDetailsOpen(true);
  }

  function handleReview(record, action) {
    if (!canApprove || record.status !== "pending") return;

    setDetailsOpen(false);

    if (action === "approve") {
      setApprovalTarget(record);
    } else {
      setRejectionTarget(record);
    }
  }

  // Submit a new request without changing stock or balances.
  async function handleCreateReturn(payload) {
    if (!canRequest) {
      throw new Error(
        "You do not have permission to request returns."
      );
    }

    if (!onCreateReturn) {
      throw new Error("Returns storage is not connected yet.");
    }

    await onCreateReturn(payload);

    toast.success("Return request submitted for approval.");
  }

  // Apply the return through the authorized backend service.
  async function handleApproveReturn() {
    if (!canApprove || !approvalTarget?.id) {
      throw new Error("You cannot approve this return.");
    }

    if (!onApproveReturn) {
      throw new Error("Return approval is not connected yet.");
    }

    await onApproveReturn(approvalTarget.id);

    toast.success("Return approved successfully.");
  }

  async function handleRejectReturn(returnId, reason) {
    if (!canApprove) {
      throw new Error("You cannot reject this return.");
    }

    if (!onRejectReturn) {
      throw new Error("Return rejection is not connected yet.");
    }

    await onRejectReturn(returnId, reason);

    toast.success("Return request rejected.");
  }

  const statCards = [
    {
      id: "total-returns",
      title: "Return Requests",
      value: formatNumber(metrics?.totalReturns),
      description: "Requests recorded in this period",
      icon: RotateCcw,
      variant: "primary",
    },
    {
      id: "pending-returns",
      title: "Pending Approval",
      value: formatNumber(metrics?.pendingReturns),
      description:
        pendingApprovalCount != null
          ? "All outstanding return requests"
          : "Awaiting review in this period",
      icon: Clock,
      variant: "warning",
    },
    {
      id: "approved-value",
      title: "Approved Return Value",
      value: formatCurrency(metrics?.approvedValue),
      description: "Value of approved return requests",
      icon: Banknote,
      variant: "info",
    },
    {
      id: "restocked-items",
      title: "Restocked Items",
      value: formatNumber(metrics?.restockedItems),
      description: "Sellable items returned to inventory",
      icon: PackageCheck,
      variant: "success",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <PageHeader
        title="Returns"
        description="Manage customer returns, product conditions and approval requests."
        actions={
          <>
            <DateFilter
              value={dateRange}
              onChange={handleDateChange}
              disabled={loading}
            />

            {canRequest && (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="size-4" />
                Record Return
              </Button>
            )}
          </>
        }
      />

      {/* Return statistics */}
      <section
        aria-label="Return statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map(({ id, ...stat }) =>
          loading ? (
            <StatCardSkeleton key={id} />
          ) : (
            <StatCard key={id} {...stat} />
          )
        )}
      </section>

      {/* Return history */}
      <Card>
        <CardHeader>
          <CardTitle>Return History</CardTitle>

          <CardDescription>
            Track return requests and review their inventory
            and financial impact.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Search and filter controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search returns..."
              ariaLabel="Search return requests"
              disabled={loading}
            />

            <Select
              value={statusFilter}
              options={statusFilters}
              containerClassName="w-full sm:w-44"
              aria-label="Filter by return status"
              disabled={loading}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            />

            <Select
              value={brandFilter}
              options={brandOptions}
              containerClassName="w-full sm:w-40"
              aria-label="Filter by brand"
              disabled={loading}
              onChange={(event) =>
                setBrandFilter(event.target.value)
              }
            />

            <Select
              value={manufacturerFilter}
              options={manufacturerOptions}
              containerClassName="w-full sm:w-44"
              aria-label="Filter by manufacturer"
              disabled={loading}
              onChange={(event) =>
                setManufacturerFilter(event.target.value)
              }
            />

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
              >
                Clear Filters
              </Button>
            )}
          </div>

          {!loading && hasData && (
            <p className="text-xs text-muted-foreground">
              Showing {filteredReturns.length} of{" "}
              {datedReturns.length} return requests
            </p>
          )}

          {/* Return requests table */}
          {loading ? (
            <TableSkeleton
              rows={5}
              columns={8}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Return No.</TableHead>
                  <TableHead>Original Sale</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Products</TableHead>

                  <TableHead className="text-right">
                    Quantity
                  </TableHead>

                  <TableHead className="text-right">
                    Return Value
                  </TableHead>

                  <TableHead>Status</TableHead>

                  <TableHead className="text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredReturns.length === 0 ? (
                  <TableEmpty colSpan={8}>
                    <div className="space-y-3 py-6 text-center">
                      <RotateCcw className="mx-auto size-8 text-muted-foreground" />

                      <p className="font-medium">
                        {hasFilters
                          ? "No matching returns"
                          : "No return requests"}
                      </p>

                      <p className="text-sm text-muted-foreground">
                        {hasFilters
                          ? "Try adjusting your search or filters."
                          : "Customer return requests will appear here."}
                      </p>

                      {hasFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={resetFilters}
                        >
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </TableEmpty>
                ) : (
                  filteredReturns.map((record) => {
                    const items = record.items ?? [];
                    const firstItem = items[0];

                    return (
                      <TableRow key={record.id}>
                        <TableCell>
                          <button
                            type="button"
                            className="whitespace-nowrap font-medium text-primary hover:underline"
                            onClick={() =>
                              handleViewReturn(record)
                            }
                          >
                            {record.returnNumber || record.id}
                          </button>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {record.saleNumber || record.saleId || "—"}
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {formatDate(record.createdAt)}
                        </TableCell>

                        <TableCell>
                          <div className="min-w-32">
                            <p className="font-medium">
                              {firstItem?.name || "—"}
                            </p>

                            {firstItem?.brand && (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {firstItem.brand}
                              </p>
                            )}

                            {items.length > 1 && (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                +{items.length - 1} more
                              </p>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-right tabular-nums">
                          {formatNumber(record.totalQuantity)}
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                          {formatCurrency(record.totalAmount)}
                        </TableCell>

                        <TableCell>
                          <ReturnStatus status={record.status} />
                        </TableCell>

                        <TableCell>
                          <div className="flex justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleViewReturn(record)
                              }
                            >
                              <Eye className="size-4" />

                              {canApprove &&
                              record.status === "pending"
                                ? "Review"
                                : "View"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* New return request */}
      <ReturnFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        sales={sales}
        salesLoading={salesLoading}
        onSearchSales={onSearchSales}
        onGetSaleDetails={onGetSaleDetails}
        onSubmit={handleCreateReturn}
      />

      {/* Return details and review */}
      <ReturnDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        record={activeReturn}
        canApprove={canApprove}
        onApprove={(record) =>
          handleReview(record, "approve")
        }
        onReject={(record) =>
          handleReview(record, "reject")
        }
      />

      {/* Approval confirmation */}
      <ConfirmDialog
        open={Boolean(approvalTarget)}
        onOpenChange={(open) => {
          if (!open) setApprovalTarget(null);
        }}
        title="Approve Return"
        description={`Approve return ${
          approvalTarget?.returnNumber ||
          approvalTarget?.id ||
          ""
        } with a total value of ${formatCurrency(
          approvalTarget?.totalAmount
        )}? Sellable items will be restocked and the applicable financial adjustments will be recorded. Approval does not automatically transfer money to the customer.`}
        confirmLabel="Approve Return"
        loadingText="Approving..."
        onConfirm={handleApproveReturn}
      />

      {/* Rejection confirmation */}
      {rejectionTarget && (
        <RejectReturnDialog
          key={rejectionTarget.id}
          open={Boolean(rejectionTarget)}
          record={rejectionTarget}
          onOpenChange={(open) => {
            if (!open) setRejectionTarget(null);
          }}
          onSubmit={handleRejectReturn}
        />
      )}
    </div>
  );
}

export { ReturnsTab };