import { useMemo, useState } from "react";
import {
  Plus,
  Wallet,
  Users,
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

const sourceOptions = [
  { value: "all", label: "All sources" },
  { value: "credit_sale", label: "Credit sales" },
  { value: "manual", label: "Manual entries" },
];

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest_balance", label: "Highest balance" },
  { value: "lowest_balance", label: "Lowest balance" },
  { value: "customer_name", label: "Customer name" },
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

// Calculate customer debt metrics independently of table filters.
function calculateMetrics(debts) {
  const outstandingDebts = debts.filter(
    (debt) => {
      const balance = getOutstandingBalance(debt);

      return balance != null && balance > 0;
    }
  );

  const overdueDebts = outstandingDebts.filter(
    isDebtOverdue
  );

  const customerIds = new Set(
    outstandingDebts
      .map((debt) => debt.partyId)
      .filter(Boolean)
  );

  const hasMissingCustomerIds = outstandingDebts.some(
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

    outstandingCustomers:
      hasMissingCustomerIds || hasInvalidBalances
        ? null
        : customerIds.size,

    totalCollected: sumAmounts(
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

// Sort debt records without modifying the original data.
function sortDebts(debts, sortBy) {
  return [...debts].sort((a, b) => {
    const balanceA = getOutstandingBalance(a);
    const balanceB = getOutstandingBalance(b);

    switch (sortBy) {
      case "oldest":
        return String(a.debtDate ?? "").localeCompare(
          String(b.debtDate ?? "")
        );

      case "highest_balance":
        if (balanceA == null) return balanceB == null ? 0 : 1;
        if (balanceB == null) return -1;

        return balanceB - balanceA;

      case "lowest_balance":
        if (balanceA == null) return balanceB == null ? 0 : 1;
        if (balanceB == null) return -1;

        return balanceA - balanceB;

      case "customer_name":
        return String(a.partyName ?? "").localeCompare(
          String(b.partyName ?? "")
        );

      case "due_date":
        return String(a.dueDate || "9999-12-31").localeCompare(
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

// Manage outstanding customer debts and payment collection.
function CustomerDebtsTab({
  debts,
  customers = [],
  loading = false,
  customersLoading = false,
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

  const [sourceFilter, setSourceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [debtFormOpen, setDebtFormOpen] = useState(false);
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [selectedDebtId, setSelectedDebtId] = useState(null);

  const hasData = Array.isArray(debts);

  const customerDebts = useMemo(
    () =>
      (debts ?? []).filter(
        (debt) => debt.type === "customer"
      ),
    [debts]
  );

  // Always use the latest balance for the selected debt.
  const selectedDebt = useMemo(() => {
    const debt = customerDebts.find(
      (record) => record.id === selectedDebtId
    );

    if (!debt) return null;

    return {
      ...debt,
      status: getDebtStatus(debt),
    };
  }, [customerDebts, selectedDebtId]);

  const metrics = useMemo(
    () =>
      hasData
        ? calculateMetrics(customerDebts)
        : null,
    [customerDebts, hasData]
  );

  // Apply search, payment status and source filters.
  const filteredDebts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const records = customerDebts.filter((debt) => {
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
          debt.saleNumber,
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

      const matchesSource =
        sourceFilter === "all" ||
        debt.source === sourceFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSource
      );
    });

    return sortDebts(records, sortBy);
  }, [
    customerDebts,
    search,
    statusFilter,
    sourceFilter,
    sortBy,
  ]);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== "outstanding" ||
    sourceFilter !== "all" ||
    sortBy !== "newest";

  function resetFilters() {
    setSearch("");
    setStatusFilter("outstanding");
    setSourceFilter("all");
    setSortBy("newest");
  }

  function handleOpenDebtForm() {
    if (!canCreateDebt || customersLoading) return;

    setDebtFormOpen(true);
  }

  function handleOpenPaymentForm(debt) {
    if (!canRecordPayment || !debt?.id) return;

    const latestDebt = customerDebts.find(
      (record) => record.id === debt.id
    );

    const outstanding = getOutstandingBalance(latestDebt);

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

  // Create a manual customer debt.
  async function handleCreateDebt(payload) {
    if (!canCreateDebt) {
      throw new Error(
        "You do not have permission to create customer debts."
      );
    }

    if (payload.type !== "customer") {
      throw new Error("Invalid customer debt request.");
    }

    if (!onCreateDebt) {
      throw new Error(
        "Customer debt storage is not connected yet."
      );
    }

    await onCreateDebt(payload);

    toast.success("Customer debt recorded successfully.");
  }

  // Record a payment against the latest outstanding balance.
  async function handleRecordPayment(payload) {
    if (!canRecordPayment) {
      throw new Error(
        "You do not have permission to record customer payments."
      );
    }

    const debt = customerDebts.find(
      (record) => record.id === payload.debtId
    );

    if (!debt || payload.type !== "customer") {
      throw new Error("The customer debt is unavailable.");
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
        "Customer payment storage is not connected yet."
      );
    }

    await onRecordPayment(payload);

    toast.success("Customer payment recorded successfully.");
  }

  const statCards = [
    {
      id: "outstanding",
      title: "Total Outstanding",
      value: formatCurrency(metrics?.totalOutstanding),
      description: "Total money owed to your business",
      icon: Wallet,
      variant: "primary",
    },
    {
      id: "customers",
      title: "Customers with Debt",
      value: formatNumber(metrics?.outstandingCustomers),
      description: "Customers with outstanding balances",
      icon: Users,
      variant: "info",
    },
    {
      id: "collected",
      title: "Total Collected",
      value: formatCurrency(metrics?.totalCollected),
      description: "Payments received against recorded debts",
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
      ? "Customer debt data unavailable"
      : customerDebts.length === 0
        ? "No customer debts"
        : statusFilter === "outstanding" && !hasFilters
          ? "No outstanding customer debts"
          : "No matching customer debts";

  const emptyDescription =
    !hasData
      ? "Customer debt records will appear once storage is connected."
      : customerDebts.length === 0
        ? "Record a customer debt or complete a credit sale to get started."
        : statusFilter === "outstanding" && !hasFilters
          ? "There are no outstanding balances in the available records."
          : "Try adjusting your search or filters.";

  const emptyAction =
    hasData &&
    customerDebts.length === 0 &&
    canCreateDebt ? (
      <Button
        size="sm"
        disabled={customersLoading}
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
    ) : hasData && customerDebts.length > 0 ? (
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
        title="Customer Debts"
        description="Track money owed to your business, manage outstanding balances and record customer payments."
        actions={
          canCreateDebt && (
            <Button
              disabled={loading || customersLoading}
              onClick={handleOpenDebtForm}
            >
              <Plus className="size-4" />
              Record Debt
            </Button>
          )
        }
      />

      {/* Customer debt statistics */}
      <section
        aria-label="Customer debt statistics"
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

      {/* Customer debt records */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Debt Records</CardTitle>

          <CardDescription>
            Manage outstanding credit sales, manual debts
            and customer payment history.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Search and filter controls */}
          <div className="flex flex-wrap items-center gap-3">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search customer debts..."
              ariaLabel="Search customer debts"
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
              value={sourceFilter}
              options={sourceOptions}
              containerClassName="w-full sm:w-40"
              aria-label="Filter by debt source"
              disabled={loading}
              onChange={(event) =>
                setSourceFilter(event.target.value)
              }
            />

            <Select
              value={sortBy}
              options={sortOptions}
              containerClassName="w-full sm:w-44"
              aria-label="Sort customer debts"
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
              {customerDebts.length} customer debt records
            </p>
          )}

          {/* Shared debt table */}
          <DebtTable
            key={JSON.stringify([
              search,
              statusFilter,
              sourceFilter,
              sortBy,
            ])}
            type="customer"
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

      {/* Create customer debt */}
      <DebtFormDialog
        open={debtFormOpen}
        onOpenChange={setDebtFormOpen}
        type="customer"
        parties={customers}
        loading={customersLoading}
        onSubmit={handleCreateDebt}
      />

      {/* Record customer payment */}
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

export { CustomerDebtsTab };