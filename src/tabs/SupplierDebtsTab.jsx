import { useMemo, useState } from "react";
import {
  Plus,
  Wallet,
  Truck,
  Banknote,
  AlertCircle,
} from "lucide-react";

import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SearchBar } from "../components/common/SearchBar";

import { DebtFormDialog } from "../components/money/DebtFormDialog";

import {
  RecordPaymentDialog,
  getOutstandingBalance,
} from "../components/money/RecordPaymentDialog";

import {
  DebtTable,
  getDebtStatus,
  isDebtOverdue,
} from "../components/money/DebtTable";

import { Button } from "../components/ui/Button";
import { Select } from "../components/ui/Select";
import { toast } from "../components/ui/Toast";
import { StatCardSkeleton } from "../components/ui/Skeleton";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

const statusOptions = [
  { value: "outstanding", label: "Outstanding debts" },
  { value: "all", label: "All statuses" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partial", label: "Partially settled" },
  { value: "paid", label: "Settled" },
  { value: "overdue", label: "Overdue" },
];

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest_balance", label: "Highest balance" },
  { value: "lowest_balance", label: "Lowest balance" },
  { value: "supplier_name", label: "Supplier name" },
  { value: "due_date", label: "Earliest due date" },
];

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

// Calculate monetary totals using integer pesewas.
function sumAmounts(records, getAmount) {
  let total = 0;

  for (const record of records) {
    const value = getAmount(record);

    if (
      value == null ||
      value === "" ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      return null;
    }

    const pesewas = Math.round(Number(value) * 100);

    if (!Number.isSafeInteger(pesewas)) {
      return null;
    }

    total += pesewas;

    if (!Number.isSafeInteger(total)) {
      return null;
    }
  }

  return total / 100;
}

// Calculate supplier debt metrics independently of table filters.
function calculateMetrics(debts) {
  const outstandingDebts = debts.filter((debt) => {
    const balance = getOutstandingBalance(debt);

    return balance != null && balance > 0;
  });

  const overdueDebts = outstandingDebts.filter(
    isDebtOverdue
  );

  const supplierIds = new Set(
    outstandingDebts
      .map((debt) => debt.partyId)
      .filter(Boolean)
  );

  const hasMissingSupplierIds = outstandingDebts.some(
    (debt) => !debt.partyId
  );

  const hasInvalidBalances = debts.some(
    (debt) => getOutstandingBalance(debt) == null
  );

  return {
    totalOutstanding: sumAmounts(
      debts,
      getOutstandingBalance
    ),

    outstandingSuppliers:
      hasMissingSupplierIds || hasInvalidBalances
        ? null
        : supplierIds.size,

    totalPaid: sumAmounts(
      debts,
      (debt) => debt.paidAmount ?? 0
    ),

    overdueAmount: hasInvalidBalances
      ? null
      : sumAmounts(
          overdueDebts,
          getOutstandingBalance
        ),

    overdueCount: hasInvalidBalances
      ? null
      : overdueDebts.length,
  };
}

// Sort supplier debts without modifying the original records.
function sortDebts(debts, sortBy) {
  return [...debts].sort((a, b) => {
    const balanceA = getOutstandingBalance(a);
    const balanceB = getOutstandingBalance(b);

    switch (sortBy) {
      case "oldest":
        return String(a.debtDate || "9999-12-31")
          .localeCompare(
            String(b.debtDate || "9999-12-31")
          );

      case "highest_balance":
        if (balanceA == null) {
          return balanceB == null ? 0 : 1;
        }

        if (balanceB == null) return -1;

        return balanceB - balanceA;

      case "lowest_balance":
        if (balanceA == null) {
          return balanceB == null ? 0 : 1;
        }

        if (balanceB == null) return -1;

        return balanceA - balanceB;

      case "supplier_name":
        return String(a.partyName ?? "").localeCompare(
          String(b.partyName ?? "")
        );

      case "due_date":
        return String(a.dueDate || "9999-12-31")
          .localeCompare(
            String(b.dueDate || "9999-12-31")
          );

      case "newest":
      default:
        return String(b.debtDate ?? "").localeCompare(
          String(a.debtDate ?? "")
        );
    }
  });
}

// Manage supplier obligations and outgoing debt payments.
function SupplierDebtsTab({
  debts,
  suppliers = [],
  loading = false,
  suppliersLoading = false,
  canCreateDebt = false,
  canRecordPayment = false,
  onCreateDebt,
  onRecordPayment,
  onGetPayments,
}) {
  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState(
    "outstanding"
  );

  const [supplierFilter, setSupplierFilter] =
    useState("all");

  const [sortBy, setSortBy] = useState("newest");

  const [debtFormOpen, setDebtFormOpen] =
    useState(false);

  const [paymentFormOpen, setPaymentFormOpen] =
    useState(false);

  const [selectedDebtId, setSelectedDebtId] =
    useState(null);

  const hasData = Array.isArray(debts);

  const supplierDebts = useMemo(
    () =>
      (debts ?? []).filter(
        (debt) => debt.type === "supplier"
      ),
    [debts]
  );

  // Generate supplier filters from historical debt records.
  const supplierOptions = useMemo(() => {
    const contacts = new Map();

    for (const debt of supplierDebts) {
      if (!debt.partyId) continue;

      contacts.set(
        debt.partyId,
        debt.partyName || "Unnamed supplier"
      );
    }

    const options = [...contacts.entries()]
      .map(([id, name]) => ({
        value: `supplier:${id}`,
        label: name,
      }))
      .sort((a, b) =>
        a.label.localeCompare(b.label)
      );

    return [
      { value: "all", label: "All suppliers" },
      ...options,
    ];
  }, [supplierDebts]);

  // Use the latest balance for the selected debt.
  const selectedDebt = useMemo(() => {
    const debt = supplierDebts.find(
      (record) => record.id === selectedDebtId
    );

    if (!debt) return null;

    return {
      ...debt,
      status: getDebtStatus(debt),
    };
  }, [supplierDebts, selectedDebtId]);

  const metrics = useMemo(
    () =>
      hasData
        ? calculateMetrics(supplierDebts)
        : null,
    [supplierDebts, hasData]
  );

  // Apply search, payment status and supplier filters.
  const filteredDebts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const records = supplierDebts.filter((debt) => {
      const status = getDebtStatus(debt);
      const outstanding = getOutstandingBalance(debt);

      const matchesSearch =
        !query ||
        [
          debt.id,
          debt.debtNumber,
          debt.partyName,
          debt.partyPhone,
          debt.description,
          debt.reference,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(query)
        );

      let matchesStatus = true;

      if (statusFilter === "outstanding") {
        matchesStatus =
          outstanding == null || outstanding > 0;
      } else if (statusFilter === "overdue") {
        matchesStatus = isDebtOverdue(debt);
      } else if (statusFilter !== "all") {
        matchesStatus = status === statusFilter;
      }

      const matchesSupplier =
        supplierFilter === "all" ||
        `supplier:${debt.partyId}` === supplierFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSupplier
      );
    });

    return sortDebts(records, sortBy);
  }, [
    supplierDebts,
    search,
    statusFilter,
    supplierFilter,
    sortBy,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== "outstanding" ||
    supplierFilter !== "all" ||
    sortBy !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("outstanding");
    setSupplierFilter("all");
    setSortBy("newest");
  }

  function handleOpenDebtForm() {
    if (!canCreateDebt || suppliersLoading) return;

    setDebtFormOpen(true);
  }

  function handleOpenPaymentForm(debt) {
    if (!canRecordPayment || !debt?.id) return;

    const latestDebt = supplierDebts.find(
      (record) => record.id === debt.id
    );

    const outstanding =
      getOutstandingBalance(latestDebt);

    if (outstanding == null || outstanding <= 0) {
      toast.error(
        "This debt no longer has an available outstanding balance."
      );

      return;
    }

    setSelectedDebtId(debt.id);
    setPaymentFormOpen(true);
  }

  function handlePaymentOpenChange(open) {
    setPaymentFormOpen(open);

    if (!open) {
      setSelectedDebtId(null);
    }
  }

  // Record a new supplier obligation.
  async function handleCreateDebt(payload) {
    if (!canCreateDebt) {
      throw new Error(
        "You do not have permission to create supplier debts."
      );
    }

    if (payload.type !== "supplier") {
      throw new Error("Invalid supplier debt request.");
    }

    if (!onCreateDebt) {
      throw new Error(
        "Supplier debt storage is not connected yet."
      );
    }

    await onCreateDebt(payload);

    toast.success("Supplier debt recorded successfully.");
  }

  // Record a payment against the latest supplier balance.
  async function handleRecordPayment(payload) {
    if (!canRecordPayment) {
      throw new Error(
        "You do not have permission to record supplier payments."
      );
    }

    const debt = supplierDebts.find(
      (record) => record.id === payload.debtId
    );

    if (!debt || payload.type !== "supplier") {
      throw new Error("The supplier debt is unavailable.");
    }

    const outstanding = getOutstandingBalance(debt);
    const amount = Number(payload.amount);

    if (
      outstanding == null ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      Math.round(amount * 100) >
        Math.round(outstanding * 100)
    ) {
      throw new Error(
        "The payment exceeds the current outstanding balance."
      );
    }

    if (!onRecordPayment) {
      throw new Error(
        "Supplier payment storage is not connected yet."
      );
    }

    await onRecordPayment(payload);

    toast.success("Supplier payment recorded successfully.");
  }

  const statCards = [
    {
      id: "outstanding",
      title: "Total Outstanding",
      value: formatCurrency(metrics?.totalOutstanding),
      description: "Total money owed to suppliers",
      icon: Wallet,
      variant: "warning",
    },
    {
      id: "suppliers",
      title: "Suppliers Owed",
      value: formatNumber(metrics?.outstandingSuppliers),
      description: "Suppliers with outstanding balances",
      icon: Truck,
      variant: "info",
    },
    {
      id: "paid",
      title: "Total Paid",
      value: formatCurrency(metrics?.totalPaid),
      description: "Payments made against recorded debts",
      icon: Banknote,
      variant: "success",
    },
    {
      id: "overdue",
      title: "Overdue Amount",
      value: formatCurrency(metrics?.overdueAmount),
      description:
        metrics?.overdueCount != null
          ? `${formatNumber(metrics.overdueCount)} overdue debt ${
              metrics.overdueCount === 1
                ? "record"
                : "records"
            }`
          : "Outstanding debts past their due date",
      icon: AlertCircle,
      variant: "destructive",
    },
  ];

  const emptyTitle =
    !hasData
      ? "Supplier debt data unavailable"
      : supplierDebts.length === 0
        ? "No supplier debts"
        : statusFilter === "outstanding" && !hasFilters
          ? "No outstanding supplier debts"
          : "No matching supplier debts";

  const emptyDescription =
    !hasData
      ? "Supplier debt records will appear once storage is connected."
      : supplierDebts.length === 0
        ? "Record money your business owes to a supplier to get started."
        : statusFilter === "outstanding" && !hasFilters
          ? "There are no outstanding balances in the available records."
          : "Try adjusting your search or filters.";

  const emptyAction =
    hasData &&
    supplierDebts.length === 0 &&
    canCreateDebt ? (
      <Button
        size="sm"
        disabled={suppliersLoading}
        onClick={handleOpenDebtForm}
      >
        <Plus className="size-4" />
        Record Debt
      </Button>
    ) : hasFilters ? (
      <Button
        variant="outline"
        size="sm"
        onClick={resetFilters}
      >
        Clear Filters
      </Button>
    ) : hasData && supplierDebts.length > 0 ? (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setStatusFilter("all")}
      >
        View All Debts
      </Button>
    ) : undefined;

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <PageHeader
        title="Supplier Debts"
        description="Track money your business owes to suppliers, manage outstanding balances and record payments."
        actions={
          canCreateDebt && (
            <Button
              disabled={loading || suppliersLoading}
              onClick={handleOpenDebtForm}
            >
              <Plus className="size-4" />
              Record Debt
            </Button>
          )
        }
      />

      {/* Supplier debt statistics */}
      <section
        aria-label="Supplier debt statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map(({ id, ...stat }) =>
          loading ? (
            <StatCardSkeleton key={id} />
          ) : (
            <StatCard
              key={id}
              {...stat}
            />
          )
        )}
      </section>

      {/* Supplier debt records */}
      <Card>
        <CardHeader>
          <CardTitle>Supplier Debt Records</CardTitle>

          <CardDescription>
            Manage supplier obligations, outstanding balances
            and payment history.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Search and filter controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search supplier debts..."
              ariaLabel="Search supplier debts"
              disabled={loading}
            />

            <Select
              value={statusFilter}
              options={statusOptions}
              containerClassName="w-full sm:w-48"
              aria-label="Filter by debt status"
              disabled={loading}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            />

            <Select
              value={supplierFilter}
              options={supplierOptions}
              containerClassName="w-full sm:w-44"
              aria-label="Filter by supplier"
              disabled={loading}
              onChange={(event) =>
                setSupplierFilter(event.target.value)
              }
            />

            <Select
              value={sortBy}
              options={sortOptions}
              containerClassName="w-full sm:w-44"
              aria-label="Sort supplier debts"
              disabled={loading}
              onChange={(event) =>
                setSortBy(event.target.value)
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
              Showing {filteredDebts.length} of{" "}
              {supplierDebts.length} supplier debt records
            </p>
          )}

          {/* Shared debt table */}
          <DebtTable
            key={JSON.stringify([
              search,
              statusFilter,
              supplierFilter,
              sortBy,
            ])}
            type="supplier"
            debts={filteredDebts}
            loading={loading}
            canRecordPayment={canRecordPayment}
            onRecordPayment={handleOpenPaymentForm}
            onGetPayments={onGetPayments}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            emptyAction={emptyAction}
          />
        </CardContent>
      </Card>

      {/* Create supplier debt */}
      <DebtFormDialog
        open={debtFormOpen}
        onOpenChange={setDebtFormOpen}
        type="supplier"
        parties={suppliers}
        loading={suppliersLoading}
        onSubmit={handleCreateDebt}
      />

      {/* Record supplier payment */}
      {selectedDebt && (
        <RecordPaymentDialog
          open={paymentFormOpen}
          onOpenChange={handlePaymentOpenChange}
          debt={selectedDebt}
          onSubmit={handleRecordPayment}
        />
      )}
    </div>
  );
}

export { SupplierDebtsTab };