import { useEffect, useRef, useState } from "react";
import {
  Store,
  ReceiptText,
  Users,
  ShieldCheck,
  Save,
  Info,
  UserPlus,
  KeyRound,
  Copy,
  Check,
} from "lucide-react";

import { normalizePhoneNumber } from "../lib/auth";
import { getRoleLabel } from "../config/permissions";

import { PageHeader } from "../components/common/PageHeader";
import { ConfirmDialog } from "../components/common/ConfirmDialog";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { TableSkeleton } from "../components/ui/Skeleton";
import { toast } from "../components/ui/Toast";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../components/ui/Card";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/Dialog";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "../components/ui/Table";

const settingsSections = [
  {
    id: "business",
    label: "Business Profile",
    icon: Store,
  },
  {
    id: "receipts",
    label: "Receipt Settings",
    icon: ReceiptText,
  },
  {
    id: "staff",
    label: "Staff & Permissions",
    icon: Users,
  },
];

const STAFF_ROLES = ["manager", "attendant"];

const rolePermissions = [
  { label: "Record sales", manager: true, attendant: true },
  { label: "View own sales and receipts", manager: true, attendant: true },
  { label: "View all business sales", manager: true, attendant: false },
  { label: "View product selling prices", manager: true, attendant: true },
  { label: "View cost prices and profit", manager: false, attendant: false },
  { label: "Manage products and inventory", manager: true, attendant: false },
  { label: "Record customer credit sales", manager: true, attendant: true },
  { label: "Request customer returns", manager: true, attendant: true },
  { label: "View all returns", manager: true, attendant: false },
  { label: "Approve or reject returns", manager: false, attendant: false },
  { label: "View customer debts", manager: true, attendant: false },
  { label: "Manage customer debts", manager: false, attendant: false },
  { label: "Record customer debt payments", manager: true, attendant: false },
  { label: "Manage supplier debts and payments", manager: false, attendant: false },
  { label: "Manage staff and permissions", manager: false, attendant: false },
  { label: "Manage business settings", manager: false, attendant: false },
];

const textareaClassName =
  "w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function FormField({
  label,
  id,
  required,
  description,
  children,
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>

      {children}

      {description && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}

function FormError({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-control bg-destructive-light p-3 text-sm text-destructive"
    >
      {message}
    </div>
  );
}

// Handle asynchronous settings updates.
function useSettingsSave(onSave, successMessage) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  async function save(payload) {
    if (lock.current) return false;

    setError("");

    if (!onSave) {
      setError("Settings storage is not connected yet.");
      return false;
    }

    lock.current = true;
    setSaving(true);

    try {
      await onSave(payload);
      toast.success(successMessage);
      return true;
    } catch (err) {
      setError(
        err?.message || "Unable to save your changes."
      );

      return false;
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return { save, saving, error, setError };
}

function SaveActions({
  saving,
  disabled,
  onDiscard,
  label = "Save Changes",
}) {
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
      <Button
        variant="outline"
        disabled={disabled}
        onClick={onDiscard}
      >
        Discard Changes
      </Button>

      <Button
        type="submit"
        loading={saving}
        loadingText="Saving..."
        disabled={disabled}
      >
        <Save className="size-4" />
        {label}
      </Button>
    </div>
  );
}

// Manage business identity and contact information.
function getBusinessFields(business) {
  return {
    name: business?.name ?? "",
    phone: business?.phone ?? "",
    email: business?.email ?? "",
    address: business?.address ?? "",
  };
}

function BusinessProfile({
  business,
  loading,
  canManage,
  onSave,
}) {
  const [form, setForm] = useState(
    () => getBusinessFields(business)
  );

  const [baseline, setBaseline] = useState(
    () => getBusinessFields(business)
  );

  const { save, saving, error, setError } =
    useSettingsSave(
      onSave,
      "Business profile updated successfully."
    );

  const businessName = business?.name ?? "";
  const businessPhone = business?.phone ?? "";
  const businessEmail = business?.email ?? "";
  const businessAddress = business?.address ?? "";

  useEffect(() => {
    const fields = {
      name: businessName,
      phone: businessPhone,
      email: businessEmail,
      address: businessAddress,
    };

    setForm(fields);
    setBaseline(fields);
  }, [
    businessName,
    businessPhone,
    businessEmail,
    businessAddress,
  ]);

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(baseline);

  const disabled = loading || saving || !canManage;

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (disabled || !isDirty) return;

    if (!form.name.trim()) {
      setError("Enter your business name.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
    };

    if (await save(payload)) {
      setForm(payload);
      setBaseline(payload);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business Information</CardTitle>

        <CardDescription>
          Manage the business details displayed throughout
          KontaBooks and on customer receipts.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <div className="flex items-center gap-4 rounded-card border border-border bg-muted/40 p-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-card bg-primary-light text-primary">
              <Store className="size-7" />
            </div>

            <div className="min-w-0">
              <p className="truncate font-semibold">
                {business?.name || "Your Business"}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Business workspace
              </p>
            </div>
          </div>

          <FormField
            label="Business name"
            id="business-name"
            required
          >
            <Input
              id="business-name"
              value={form.name}
              required
              maxLength={150}
              disabled={disabled}
              placeholder="Enter business name"
              onChange={(event) =>
                updateField("name", event.target.value)
              }
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Business phone number"
              id="business-phone"
              description="Contact number displayed on receipts. This does not change your login number."
            >
              <Input
                id="business-phone"
                type="tel"
                value={form.phone}
                maxLength={30}
                disabled={disabled}
                placeholder="Business phone number"
                onChange={(event) =>
                  updateField("phone", event.target.value)
                }
              />
            </FormField>

            <FormField
              label="Email address (optional)"
              id="business-email"
            >
              <Input
                id="business-email"
                type="email"
                value={form.email}
                maxLength={254}
                disabled={disabled}
                placeholder="Business email address"
                onChange={(event) =>
                  updateField("email", event.target.value)
                }
              />
            </FormField>
          </div>

          <FormField
            label="Business address"
            id="business-address"
          >
            <textarea
              id="business-address"
              rows={3}
              value={form.address}
              maxLength={500}
              disabled={disabled}
              placeholder="Enter your business location"
              onChange={(event) =>
                updateField("address", event.target.value)
              }
              className={textareaClassName}
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Currency" id="business-currency">
              <Input
                id="business-currency"
                value="Ghana Cedi (GHS)"
                disabled
              />
            </FormField>

            <FormField label="Timezone" id="business-timezone">
              <Input
                id="business-timezone"
                value="Africa/Accra (GMT)"
                disabled
              />
            </FormField>
          </div>

          <FormError message={error} />

          {canManage && (
            <SaveActions
              saving={saving}
              disabled={disabled || !isDirty}
              onDiscard={() => {
                setForm(baseline);
                setError("");
              }}
            />
          )}
        </form>
      </CardContent>
    </Card>
  );
}

// Configure receipt printing and receipt branding.
function ReceiptSettings({
  business,
  settings,
  loading,
  canManage,
  onSave,
}) {
  const persistedMinimum = String(
    settings?.minimumReceiptValue ?? 0
  );

  const persistedFooter = business?.receiptFooter ?? "";

  const [minimumValue, setMinimumValue] =
    useState(persistedMinimum);

  const [receiptFooter, setReceiptFooter] =
    useState(persistedFooter);

  const [baseline, setBaseline] = useState({
    minimumValue: persistedMinimum,
    receiptFooter: persistedFooter,
  });

  const { save, saving, error, setError } =
    useSettingsSave(
      onSave,
      "Receipt settings updated successfully."
    );

  useEffect(() => {
    setMinimumValue(persistedMinimum);
    setReceiptFooter(persistedFooter);

    setBaseline({
      minimumValue: persistedMinimum,
      receiptFooter: persistedFooter,
    });
  }, [persistedMinimum, persistedFooter]);

  const minimumAmount = Number(minimumValue);
  const minimumPesewas = Math.round(minimumAmount * 100);

  const validMinimum =
    /^\d+(\.\d{1,2})?$/.test(minimumValue.trim()) &&
    Number.isFinite(minimumAmount) &&
    Number.isSafeInteger(minimumPesewas) &&
    minimumPesewas >= 0;

  const isDirty =
    minimumValue !== baseline.minimumValue ||
    receiptFooter !== baseline.receiptFooter;

  const disabled = loading || saving || !canManage;

  async function handleSubmit(event) {
    event.preventDefault();

    if (disabled || !isDirty) return;

    if (!validMinimum) {
      setError("Enter a valid minimum receipt amount.");
      return;
    }

    const payload = {
      minimumReceiptValue: minimumPesewas / 100,
      receiptFooter: receiptFooter.trim(),
    };

    if (await save(payload)) {
      const nextMinimum = String(payload.minimumReceiptValue);

      setMinimumValue(nextMinimum);
      setReceiptFooter(payload.receiptFooter);

      setBaseline({
        minimumValue: nextMinimum,
        receiptFooter: payload.receiptFooter,
      });
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <CardHeader>
          <CardTitle>Receipt Configuration</CardTitle>

          <CardDescription>
            Control when receipts can be printed and
            customize the message displayed to customers.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <FormField
              label="Minimum receipt printing amount"
              id="minimum-receipt-value"
              required
              description="Only sales that meet or exceed this amount will be eligible for receipt printing. Set to zero to allow printing for every positive-value sale."
            >
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-muted-foreground">
                  GH₵
                </span>

                <Input
                  id="minimum-receipt-value"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  required
                  value={minimumValue}
                  disabled={disabled}
                  className="pl-12"
                  onChange={(event) => {
                    setMinimumValue(event.target.value);
                    setError("");
                  }}
                />
              </div>
            </FormField>

            <div className="flex items-start gap-3 rounded-control bg-info-light p-4 text-sm text-info">
              <Info className="mt-0.5 size-4 shrink-0" />

              <div className="space-y-1">
                <p className="font-medium">
                  All sales are still recorded
                </p>

                <p className="text-xs leading-relaxed">
                  Sales below the printing threshold will
                  still be included in sales records,
                  inventory updates and financial calculations.
                </p>
              </div>
            </div>

            <FormField
              label="Receipt footer"
              id="receipt-footer"
              description="An optional message displayed at the bottom of printed receipts."
            >
              <textarea
                id="receipt-footer"
                rows={4}
                maxLength={250}
                value={receiptFooter}
                disabled={disabled}
                placeholder="Thank you for shopping with us!"
                onChange={(event) => {
                  setReceiptFooter(event.target.value);
                  setError("");
                }}
                className={textareaClassName}
              />

              <p className="text-right text-xs text-muted-foreground">
                {receiptFooter.length}/250
              </p>
            </FormField>

            <FormField
              label="Receipt paper width"
              id="receipt-paper-width"
              description="Optimized for 80mm thermal printers."
            >
              <Input
                id="receipt-paper-width"
                value="80mm"
                disabled
              />
            </FormField>

            <FormError message={error} />

            {canManage && (
              <SaveActions
                saving={saving}
                disabled={disabled || !isDirty || !validMinimum}
                label="Save Settings"
                onDiscard={() => {
                  setMinimumValue(baseline.minimumValue);
                  setReceiptFooter(baseline.receiptFooter);
                  setError("");
                }}
              />
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Receipt Preview</CardTitle>

          <CardDescription>
            Preview your receipt branding and printing rules.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-card bg-muted p-4">
            <div className="mx-auto max-w-64 border border-border bg-white px-5 py-7 text-center text-slate-900 shadow-card">
              <ReceiptText className="mx-auto mb-3 size-7 text-slate-400" />

              <p className="break-words text-base font-bold">
                {business?.name || "Business Name"}
              </p>

              {business?.address && (
                <p className="mt-1 whitespace-pre-wrap break-words text-xs">
                  {business.address}
                </p>
              )}

              {business?.phone && (
                <p className="mt-1 break-words text-xs">
                  {business.phone}
                </p>
              )}

              <div className="my-5 border-y border-dashed border-slate-300 py-5">
                <p className="text-xs text-slate-500">
                  Transaction details and purchased items
                  will appear here.
                </p>
              </div>

              <p className="whitespace-pre-wrap break-words text-xs leading-relaxed">
                {receiptFooter || "Receipt footer"}
              </p>

              <p className="mt-4 text-[10px] text-slate-400">
                Powered by KontaBooks
              </p>
            </div>
          </div>

          <div className="rounded-control border border-border p-3">
            <p className="text-xs text-muted-foreground">
              Minimum printable sale
            </p>

            <p className="mt-1 text-lg font-semibold tabular-nums text-primary">
              {validMinimum
                ? currencyFormatter.format(minimumAmount)
                : "—"}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Display temporary credentials returned by the backend.
function StaffCredentialsDialog({
  credentials,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  if (!credentials) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        [
          "KontaBooks staff account",
          `Name: ${credentials.name}`,
          `Mobile number: ${credentials.phoneNumber}`,
          `Temporary password: ${credentials.temporaryPassword}`,
          "Change your password when you first sign in.",
        ].join("\n")
      );

      setCopied(true);
      toast.success("Login details copied.");
    } catch {
      toast.error(
        "Unable to copy. Please copy the details manually."
      );
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary-light text-primary">
            <KeyRound className="size-6" />
          </div>

          <DialogTitle>Staff Login Details</DialogTitle>

          <DialogDescription>
            Share these details privately with the staff
            member so they can access their account.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <FormField label="Staff member" id="credential-name">
            <Input
              id="credential-name"
              value={credentials.name}
              readOnly
            />
          </FormField>

          <FormField
            label="Mobile number"
            id="credential-phone"
          >
            <Input
              id="credential-phone"
              value={credentials.phoneNumber}
              readOnly
            />
          </FormField>

          <FormField
            label="Temporary password"
            id="credential-password"
          >
            <Input
              id="credential-password"
              value={credentials.temporaryPassword}
              readOnly
              className="font-mono"
            />
          </FormField>

          <div className="flex items-start gap-2 rounded-control bg-warning-light p-3 text-xs leading-relaxed text-warning">
            <Info className="mt-0.5 size-4 shrink-0" />

            These credentials will not be displayed again
            after closing this window. The staff member
            must change their temporary password when
            signing in for the first time.
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>

          <Button onClick={handleCopy}>
            {copied ? (
              <Check className="size-4" />
            ) : (
              <Copy className="size-4" />
            )}

            {copied ? "Copied" : "Copy Login Details"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Create a staff account without requiring an email address.
function AddStaffDialog({
  open,
  onOpenChange,
  onCreate,
  onCreated,
}) {
  const [form, setForm] = useState({
    name: "",
    phoneNumber: "",
    role: "attendant",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (lock.current) return;

    const name = form.name.trim();

    const phoneNumber = normalizePhoneNumber(
      form.phoneNumber
    );

    if (!name || name.length > 120) {
      setError("Enter the staff member's full name.");
      return;
    }

    if (!phoneNumber) {
      setError("Enter a valid Ghanaian mobile number.");
      return;
    }

    if (!STAFF_ROLES.includes(form.role)) {
      setError("Select a valid staff role.");
      return;
    }

    if (!onCreate) {
      setError("Staff account creation is not connected yet.");
      return;
    }

    lock.current = true;
    setSaving(true);
    setError("");

    try {
      const result = await onCreate({
        name,
        phoneNumber,
        role: form.role,
      });

      if (
        typeof result?.temporaryPassword !== "string" ||
        !result.temporaryPassword
      ) {
        throw new Error(
          "Login details were not returned. Check the staff list before trying again."
        );
      }

      toast.success("Staff account created successfully.");

      onOpenChange(false);

      onCreated({
        name,
        phoneNumber,
        temporaryPassword: result.temporaryPassword,
      });
    } catch (err) {
      setError(
        err?.message || "Unable to create the staff account."
      );
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen);
      }}
    >
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>Add Staff Member</DialogTitle>

          <DialogDescription>
            Create an individual login account for someone
            who works in your business.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <FormField
            label="Full name"
            id="staff-name"
            required
          >
            <Input
              id="staff-name"
              value={form.name}
              required
              maxLength={120}
              disabled={saving}
              placeholder="Enter full name"
              onChange={(event) =>
                updateField("name", event.target.value)
              }
            />
          </FormField>

          <FormField
            label="Mobile number"
            id="staff-phone"
            required
            description="The staff member will use this number to sign in."
          >
            <div className="flex gap-2">
              <div className="flex shrink-0 items-center rounded-control border border-input bg-muted/40 px-3 text-sm font-medium">
                +233
              </div>

              <Input
                id="staff-phone"
                type="tel"
                inputMode="tel"
                value={form.phoneNumber}
                required
                maxLength={20}
                disabled={saving}
                placeholder="24 123 4567"
                className="min-w-0 flex-1"
                onChange={(event) =>
                  updateField(
                    "phoneNumber",
                    event.target.value
                  )
                }
              />
            </div>
          </FormField>

          <FormField label="Role" id="staff-role" required>
            <select
              id="staff-role"
              value={form.role}
              disabled={saving}
              required
              className="w-full rounded-control border border-input bg-surface px-3 py-2 text-sm focus:ring-2 focus:ring-ring/15"
              onChange={(event) => updateField("role", event.target.value)}
            >
              <option value="attendant">Attendant</option>
              <option value="manager">Manager</option>
            </select>
            <p className="text-xs text-muted-foreground">
              {form.role === "manager"
                ? "Manage inventory, view business sales and record customer debt payments."
                : "Record sales and request returns, with access to own transactions."}
            </p>
          </FormField>

          <div className="flex items-start gap-2 rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />

            A temporary password will be generated securely.
            The staff member will be required to create
            their own password when they first sign in.
          </div>

          <FormError message={error} />

          <DialogFooter>
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              loadingText="Creating account..."
              disabled={saving}
            >
              <UserPlus className="size-4" />
              Create Account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MemberStatus({ member }) {
  if (member.pendingAccountOperation) {
    return (
      <Badge variant="warning" size="sm">
        Account update pending
      </Badge>
    );
  }

  if (
    member.status === "active" &&
    member.mustChangePassword
  ) {
    return (
      <Badge variant="warning" size="sm">
        Password setup required
      </Badge>
    );
  }

  const config = {
    active: {
      label: "Active",
      variant: "success",
    },
    inactive: {
      label: "Inactive",
      variant: "secondary",
    },
    pending: {
      label: "Pending",
      variant: "warning",
    },
    revoked: {
      label: "Revoked",
      variant: "secondary",
    },
  }[member.status] ?? {
    label: "Unknown",
    variant: "neutral",
  };

  return (
    <Badge variant={config.variant} size="sm">
      {config.label}
    </Badge>
  );
}

function PermissionIndicator({ allowed }) {
  return (
    <span
      className={`text-xs font-medium ${
        allowed
          ? "text-success"
          : "text-muted-foreground"
      }`}
    >
      {allowed ? "Allowed" : "Restricted"}
    </span>
  );
}

// Display the standard role-based permission matrix.
function RolePermissions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-primary" />
          Role Permissions
        </CardTitle>

        <CardDescription>
          Access levels assigned to business owners
          and staff members.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permission</TableHead>

              <TableHead className="text-center">
                Owner
              </TableHead>

              <TableHead className="text-center">
                Manager
              </TableHead>
              <TableHead className="text-center">
                Attendant
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rolePermissions.map((permission) => (
              <TableRow key={permission.label}>
                <TableCell>{permission.label}</TableCell>

                <TableCell className="text-center">
                  <PermissionIndicator allowed />
                </TableCell>

                <TableCell className="text-center">
                  <PermissionIndicator
                    allowed={permission.manager}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <PermissionIndicator allowed={permission.attendant} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// Manage staff accounts, password resets and workspace access.
function StaffSettings({
  members,
  currentUserId,
  loading,
  canManage,
  onCreateStaff,
  onResetStaffPassword,
  onUpdateMemberStatus,
}) {
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [credentials, setCredentials] = useState(null);
  const [actionTarget, setActionTarget] = useState(null);

  const memberList = Array.isArray(members)
    ? members
    : [];

  function isCurrentUser(member) {
    return (
      Boolean(currentUserId) &&
      (
        member.id === currentUserId ||
        member.userId === currentUserId
      )
    );
  }

  function canManageMember(member) {
    return (
      canManage &&
      Boolean(member?.id) &&
      STAFF_ROLES.includes(member.role) &&
      !member.pendingAccountOperation &&
      !loading &&
      !isCurrentUser(member)
    );
  }

  async function handleCreateStaff(payload) {
    if (!canManage) {
      throw new Error(
        "You do not have permission to create staff accounts."
      );
    }

    const phoneNumber = normalizePhoneNumber(
      payload.phoneNumber
    );

    if (!phoneNumber) {
      throw new Error("Invalid mobile number.");
    }

    const existingMember = memberList.find(
      (member) =>
        normalizePhoneNumber(member.phoneNumber) ===
        phoneNumber
    );

    if (existingMember) {
      throw new Error(
        "A team member already uses this mobile number."
      );
    }

    if (!STAFF_ROLES.includes(payload.role)) {
      throw new Error("Select a valid staff role.");
    }

    if (!onCreateStaff) {
      throw new Error(
        "Staff account creation is not connected yet."
      );
    }

    return onCreateStaff({
      name: payload.name,
      phoneNumber,
      role: payload.role,
    });
  }

  function handleStatusAction(member) {
    if (!canManageMember(member)) return;

    if (!["active", "inactive"].includes(member.status)) {
      return;
    }

    const deactivate = member.status === "active";

    setActionTarget({
      member,
      type: "status",
      nextStatus: deactivate ? "inactive" : "active",
      title: deactivate
        ? "Deactivate Staff Member"
        : "Reactivate Staff Member",
      label: deactivate ? "Deactivate" : "Reactivate",
      description: deactivate
        ? `Remove workspace access for ${member.name || "this staff member"}? Their historical sales and activity records will be retained.`
        : `Restore workspace access for ${member.name || "this staff member"}?`,
      variant: deactivate ? "destructive" : "default",
    });
  }

  function handlePasswordReset(member) {
    if (
      !canManageMember(member) ||
      member.status !== "active"
    ) {
      return;
    }

    setActionTarget({
      member,
      type: "password",
      title: "Reset Staff Password",
      label: "Reset Password",
      description:
        `Reset the password for ${member.name || "this staff member"}? ` +
        "Their existing password will no longer work. " +
        "A new temporary password will be generated.",
      variant: "warning",
    });
  }

  async function handleConfirmAction() {
    if (!actionTarget || !canManage) {
      throw new Error("This action is not permitted.");
    }

    const member = memberList.find(
      (record) => record.id === actionTarget.member.id
    );

    if (
      !member ||
      !canManageMember(member) ||
      member.status !== actionTarget.member.status
    ) {
      throw new Error(
        "This staff record has changed or cannot be updated."
      );
    }

    if (actionTarget.type === "password") {
      if (
        member.status !== "active" ||
        !onResetStaffPassword
      ) {
        throw new Error(
          "Password reset is unavailable."
        );
      }

      const result = await onResetStaffPassword(member.id);

      if (
        typeof result?.temporaryPassword !== "string" ||
        !result.temporaryPassword
      ) {
        throw new Error(
          "The reset did not return login details. Contact support."
        );
      }

      setCredentials({
        name: member.name || "Staff member",
        phoneNumber: member.phoneNumber || "",
        temporaryPassword: result.temporaryPassword,
      });

      toast.success("Staff password reset successfully.");
      return;
    }

    if (!onUpdateMemberStatus) {
      throw new Error(
        "Staff management is not connected yet."
      );
    }

    await onUpdateMemberStatus(
      member.id,
      actionTarget.nextStatus
    );

    toast.success("Staff access updated successfully.");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <CardTitle>Team Members</CardTitle>

              <CardDescription>
                Manage staff accounts and control who
                can access your business.
              </CardDescription>
            </div>

            {canManage && (
              <Button
                disabled={loading || !Array.isArray(members) || !onCreateStaff}
                onClick={() => setAddStaffOpen(true)}
              >
                <UserPlus className="size-4" />
                Add Staff Member
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <TableSkeleton rows={3} columns={4} />
          ) : memberList.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                Array.isArray(members)
                  ? "No team members"
                  : "Team information unavailable"
              }
              description={
                Array.isArray(members)
                  ? "Create staff accounts to help manage your daily sales."
                  : "Team information could not be loaded."
              }
              compact
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Team Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>

                  <TableHead className="text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {memberList.map((member) => {
                  const manageable = canManageMember(member);

                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex min-w-48 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
                            {(member.name || "?")
                              .trim()
                              .slice(0, 1)
                              .toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium">
                              {member.name || "Team member"}

                              {isCurrentUser(member) && (
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                  (You)
                                </span>
                              )}
                            </p>

                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {member.phoneNumber || "—"}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={
                            member.role === "owner"
                              ? "default"
                              : "secondary"
                          }
                          size="sm"
                        >
                          {["owner", ...STAFF_ROLES].includes(member.role)
                            ? getRoleLabel(member.role)
                            : "Unknown"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <MemberStatus member={member} />
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-2">
                          {manageable &&
                            member.status === "active" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handlePasswordReset(member)
                                }
                              >
                                <KeyRound className="size-3.5" />
                                Reset Password
                              </Button>
                            )}

                          {manageable &&
                          ["active", "inactive"].includes(
                            member.status
                          ) ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleStatusAction(member)
                              }
                            >
                              {member.status === "active"
                                ? "Deactivate"
                                : "Reactivate"}
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <RolePermissions />

      {addStaffOpen && (
        <AddStaffDialog
          open={addStaffOpen}
          onOpenChange={setAddStaffOpen}
          onCreate={handleCreateStaff}
          onCreated={setCredentials}
        />
      )}

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => {
          if (!open) setActionTarget(null);
        }}
        title={actionTarget?.title}
        description={actionTarget?.description}
        confirmLabel={actionTarget?.label}
        variant={actionTarget?.variant}
        loadingText="Updating..."
        onConfirm={handleConfirmAction}
      />

      {!actionTarget && credentials && (
        <StaffCredentialsDialog
          credentials={credentials}
          onClose={() => setCredentials(null)}
        />
      )}
    </div>
  );
}

// Main business settings workspace.
function SettingsTab({
  business,
  settings,
  members,
  currentUserId,
  loading = false,
  receiptSettingsLoading = loading,
  membersLoading = false,
  canManage = false,
  onSaveBusiness,
  onSaveReceiptSettings,
  onCreateStaff,
  onResetStaffPassword,
  onUpdateMemberStatus,
}) {
  const [activeSection, setActiveSection] =
    useState("business");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your business information, receipt preferences and team access."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          aria-label="Settings sections"
          className="flex gap-1 overflow-x-auto rounded-card border border-border bg-surface p-2 lg:flex-col"
        >
          {settingsSections.filter((section) => canManage || section.id !== "staff").map((section) => {
            const Icon = section.icon;

            const isActive =
              activeSection === section.id;

            return (
              <button
                key={section.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() =>
                  setActiveSection(section.id)
                }
                className={`flex shrink-0 items-center gap-3 rounded-control px-3 py-3 text-left text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? "bg-primary-light text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4 shrink-0" />

                <span className="whitespace-nowrap">
                  {section.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div
          key={activeSection}
          className="min-w-0 space-y-6"
        >
          {activeSection === "business" && (
            <BusinessProfile
              business={business}
              loading={loading}
              canManage={canManage}
              onSave={onSaveBusiness}
            />
          )}

          {activeSection === "receipts" && (
            <ReceiptSettings
              business={business}
              settings={settings}
              loading={receiptSettingsLoading}
              canManage={canManage}
              onSave={onSaveReceiptSettings}
            />
          )}

          {activeSection === "staff" && canManage && (
            <StaffSettings
              members={members}
              currentUserId={currentUserId}
              loading={membersLoading}
              canManage={canManage}
              onCreateStaff={onCreateStaff}
              onResetStaffPassword={onResetStaffPassword}
              onUpdateMemberStatus={onUpdateMemberStatus}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export { SettingsTab };