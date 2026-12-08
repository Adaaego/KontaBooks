import { useState, useRef } from "react";
import {
  Wallet,
  UserRound,
  Truck,
  Info,
} from "lucide-react";

import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Label } from "../ui/Label";
import { Select } from "../ui/Select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

const debtTypes = {
  customer: {
    title: "Record Customer Debt",
    description: "Record money a customer owes your business.",
    partyLabel: "Customer",
    icon: UserRound,
    amountLabel: "Amount owed by customer",
    explanation:
      "This amount will be recorded as money owed to your business.",
  },

  supplier: {
    title: "Record Supplier Debt",
    description: "Record money your business owes a supplier.",
    partyLabel: "Supplier",
    icon: Truck,
    amountLabel: "Amount owed to supplier",
    explanation:
      "This amount will be recorded as money your business owes.",
  },
};

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value));
}

// Generate a local calendar date without UTC conversion.
function getToday() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function initializeForm() {
  return {
    partyMode: "existing",
    partyId: "",
    partyName: "",
    phone: "",
    amount: "",
    debtDate: getToday(),
    dueDate: "",
    reference: "",
    description: "",
    notes: "",
  };
}

// Manage customer and supplier debt creation.
function DebtForm({
  type,
  parties,
  onSubmit,
  onClose,
  loading,
  onSubmittingChange,
}) {
  const config = debtTypes[type];
  const PartyIcon = config.icon;

  const [form, setForm] = useState(() => {
    const initial = initializeForm();

    return {
      ...initial,
      partyMode: parties.some(
        (party) => party.status !== "archived"
      )
        ? "existing"
        : "new",
    };
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submitLock = useRef(false);

  const isBusy = loading || submitting;
  const isNewParty = form.partyMode === "new";

  const activeParties = parties
    .filter((party) => party.status !== "archived")
    .sort((a, b) =>
      String(a.name ?? "").localeCompare(
        String(b.name ?? "")
      )
    );

  const partyOptions = activeParties.map((party) => ({
    value: party.id,
    label: party.phone
      ? `${party.name} — ${party.phone}`
      : party.name,
  }));

  const selectedParty = activeParties.find(
    (party) => party.id === form.partyId
  );

  const amount = Number(form.amount);
  const amountInPesewas = Math.round(amount * 100);

  const validAmount =
    form.amount.trim() !== "" &&
    Number.isFinite(amount) &&
    Number.isSafeInteger(amountInPesewas) &&
    amountInPesewas > 0 &&
    /^\d+(\.\d{1,2})?$/.test(form.amount.trim());

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handlePartyModeChange(mode) {
    setError("");

    setForm((previous) => ({
      ...previous,
      partyMode: mode,
      partyId: "",
      partyName: "",
      phone: "",
    }));
  }

  // Validate the debt before submitting it to storage.
  function validateForm() {
    if (isNewParty && !form.partyName.trim()) {
      return `Enter the ${config.partyLabel.toLowerCase()} name.`;
    }

    if (!isNewParty && !selectedParty) {
      return `Select a ${config.partyLabel.toLowerCase()}.`;
    }

    if (!validAmount) {
      return "Enter a valid amount greater than zero, with no more than two decimal places.";
    }

    if (!form.debtDate) {
      return "Select the date the debt was incurred.";
    }

    if (form.debtDate > getToday()) {
      return "The debt date cannot be in the future.";
    }

    if (
      form.dueDate &&
      form.dueDate < form.debtDate
    ) {
      return "The due date cannot be earlier than the debt date.";
    }

    if (!form.description.trim()) {
      return "Provide a description of the debt.";
    }

    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy || submitLock.current) return;

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!onSubmit) {
      setError("Debt storage is not connected yet.");
      return;
    }

    const payload = {
      type,

      partyId: isNewParty
        ? null
        : selectedParty.id,

      partyName: isNewParty
        ? form.partyName.trim()
        : selectedParty.name,

      newParty: isNewParty
        ? {
            name: form.partyName.trim(),
            phone: form.phone.trim(),
          }
        : null,

      amount: amountInPesewas / 100,
      paidAmount: 0,
      debtDate: form.debtDate,
      dueDate: form.dueDate || null,
      reference: form.reference.trim(),
      description: form.description.trim(),
      notes: form.notes.trim(),
      source: "manual",
      status: "unpaid",
    };

    submitLock.current = true;
    setSubmitting(true);
    onSubmittingChange?.(true);

    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(
        err?.message ||
          "Unable to record this debt. Please try again."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
      onSubmittingChange?.(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* Select or register the customer or supplier */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <PartyIcon className="size-4 text-primary" />

          <h3 className="text-sm font-semibold">
            {config.partyLabel} Information
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-control bg-muted p-1">
          {[
            {
              value: "existing",
              label: `Existing ${config.partyLabel}`,
            },
            {
              value: "new",
              label: `New ${config.partyLabel}`,
            },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={isBusy}
              aria-pressed={form.partyMode === option.value}
              onClick={() =>
                handlePartyModeChange(option.value)
              }
              className={`rounded-control px-3 py-2 text-xs font-medium transition-all duration-200 ${
                form.partyMode === option.value
                  ? "bg-surface text-primary shadow-card"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {isNewParty ? (
          <div className="animate-fade-in space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="debt-party-name"
                required
              >
                {config.partyLabel} name
              </Label>

              <Input
                id="debt-party-name"
                value={form.partyName}
                maxLength={150}
                required
                disabled={isBusy}
                placeholder={`Enter ${config.partyLabel.toLowerCase()} name`}
                onChange={(event) =>
                  updateField(
                    "partyName",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="debt-party-phone">
                Phone number
              </Label>

              <Input
                id="debt-party-phone"
                type="tel"
                value={form.phone}
                maxLength={30}
                disabled={isBusy}
                placeholder="Enter phone number"
                onChange={(event) =>
                  updateField("phone", event.target.value)
                }
              />
            </div>
          </div>
        ) : (
          <div className="animate-fade-in space-y-1.5">
            <Label
              htmlFor="debt-party"
              required
            >
              Select {config.partyLabel.toLowerCase()}
            </Label>

            <Select
              id="debt-party"
              value={form.partyId}
              options={partyOptions}
              placeholder={`Select ${config.partyLabel.toLowerCase()}`}
              disabled={isBusy}
              required
              onChange={(event) =>
                updateField(
                  "partyId",
                  event.target.value
                )
              }
            />

            {activeParties.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No existing {config.partyLabel.toLowerCase()}s.
                Select the new option to register one.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Debt information */}
      <div className="space-y-4 border-t border-border pt-5">
        <div className="flex items-center gap-2">
          <Wallet className="size-4 text-primary" />

          <h3 className="text-sm font-semibold">
            Debt Information
          </h3>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="debt-amount"
            required
          >
            {config.amountLabel}
          </Label>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted-foreground">
              GH₵
            </span>

            <Input
              id="debt-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={form.amount}
              required
              disabled={isBusy}
              placeholder="0.00"
              className="pl-12"
              onChange={(event) =>
                updateField("amount", event.target.value)
              }
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="debt-date"
              required
            >
              Debt date
            </Label>

            <Input
              id="debt-date"
              type="date"
              value={form.debtDate}
              max={getToday()}
              required
              disabled={isBusy}
              onChange={(event) =>
                updateField(
                  "debtDate",
                  event.target.value
                )
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="debt-due-date">
              Due date
            </Label>

            <Input
              id="debt-due-date"
              type="date"
              value={form.dueDate}
              min={form.debtDate || undefined}
              disabled={isBusy}
              onChange={(event) =>
                updateField(
                  "dueDate",
                  event.target.value
                )
              }
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="debt-reference">
            Reference number
          </Label>

          <Input
            id="debt-reference"
            value={form.reference}
            maxLength={100}
            disabled={isBusy}
            placeholder="Invoice or transaction reference"
            onChange={(event) =>
              updateField(
                "reference",
                event.target.value
              )
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="debt-description"
            required
          >
            Description
          </Label>

          <Input
            id="debt-description"
            value={form.description}
            maxLength={250}
            required
            disabled={isBusy}
            placeholder={
              type === "customer"
                ? "What does the customer owe for?"
                : "What does the business owe for?"
            }
            onChange={(event) =>
              updateField(
                "description",
                event.target.value
              )
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="debt-notes">
            Additional notes
          </Label>

          <textarea
            id="debt-notes"
            value={form.notes}
            rows={3}
            maxLength={1000}
            disabled={isBusy}
            placeholder="Payment arrangements or other relevant information..."
            onChange={(event) =>
              updateField("notes", event.target.value)
            }
            className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
          />
        </div>
      </div>

      {/* Preview the outstanding balance */}
      <div className="space-y-3 rounded-card border border-border bg-muted/40 p-4">
        <h3 className="text-sm font-semibold">
          Debt Summary
        </h3>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            Original amount
          </span>

          <span className="font-medium tabular-nums">
            {formatCurrency(
              validAmount ? amountInPesewas / 100 : 0
            )}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            Amount paid
          </span>

          <span className="font-medium tabular-nums">
            {formatCurrency(0)}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm font-semibold">
            Outstanding Balance
          </span>

          <span
            className={`text-xl font-semibold tabular-nums ${
              type === "customer"
                ? "text-primary"
                : "text-warning"
            }`}
          >
            {formatCurrency(
              validAmount ? amountInPesewas / 100 : 0
            )}
          </span>
        </div>
      </div>

      {/* Explain the financial impact of manual debt creation */}
      <div className="flex items-start gap-2 rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
        <Info className="mt-0.5 size-4 shrink-0" />

        <div className="space-y-1">
          <p>{config.explanation}</p>

          <p>
            Recording a debt does not create a sale,
            change inventory or record a payment.
          </p>

          {type === "customer" && (
            <p>
              Credit sales recorded through Record Sale
              will generate their own debt records.
              Do not record those debts again here.
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <DialogFooter>
        <Button
          variant="outline"
          disabled={isBusy}
          onClick={onClose}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          loading={isBusy}
          loadingText="Recording..."
          disabled={isBusy || !validAmount}
        >
          <Wallet className="size-4" />
          Record Debt
        </Button>
      </DialogFooter>
    </form>
  );
}

// Reusable dialog for both customer and supplier debts.
function DebtFormDialog({
  open,
  onOpenChange,
  type = "customer",
  parties = [],
  loading = false,
  onSubmit,
}) {
  const [submitting, setSubmitting] = useState(false);

  const config = debtTypes[type];

  if (!config) return null;

  const isBusy = loading || submitting;

  function handleOpenChange(nextOpen) {
    if (!nextOpen && isBusy) return;

    onOpenChange?.(nextOpen);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        size="lg"
        showCloseButton={!isBusy}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="size-5 text-primary" />
            {config.title}
          </DialogTitle>

          <DialogDescription>
            {config.description}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <DebtForm
            key={type}
            type={type}
            parties={parties}
            loading={loading}
            onSubmit={onSubmit}
            onSubmittingChange={setSubmitting}
            onClose={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export { DebtFormDialog };