import { useEffect, useRef, useState } from "react";
import {
  Store,
  ReceiptText,
  Users,
  ShieldCheck,
  Save,
  Info,
  UserPlus,
  Mail,
  MoreHorizontal,
} from "lucide-react";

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

const rolePermissions = [
  {
    label: "Record sales",
    owner: true,
    staff: true,
  },
  {
    label: "View own sales and receipts",
    owner: true,
    staff: true,
  },
  {
    label: "View all business sales",
    owner: true,
    staff: false,
  },
  {
    label: "View product selling prices",
    owner: true,
    staff: true,
  },
  {
    label: "View cost prices and profit",
    owner: true,
    staff: false,
  },
  {
    label: "Manage products and inventory",
    owner: true,
    staff: false,
  },
  {
    label: "Record customer credit sales",
    owner: true,
    staff: true,
  },
  {
    label: "Request customer returns",
    owner: true,
    staff: true,
  },
  {
    label: "Approve or reject returns",
    owner: true,
    staff: false,
  },
  {
    label: "Manage customer and supplier debts",
    owner: true,
    staff: false,
  },
  {
    label: "Record debt payments",
    owner: true,
    staff: false,
  },
  {
    label: "Manage staff and permissions",
    owner: true,
    staff: false,
  },
  {
    label: "Manage business settings",
    owner: true,
    staff: false,
  },
];

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value));
}

function FormField({ label, id, required, description, children }) {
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

// Manage asynchronous settings submissions.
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

  return {
    save,
    saving,
    error,
    setError,
  };
}

// Business identity and contact information.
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

  const {
    save,
    saving,
    error,
    setError,
  } = useSettingsSave(
    onSave,
    "Business profile updated successfully."
  );

  const businessName = business?.name ?? "";
  const businessPhone = business?.phone ?? "";
  const businessEmail = business?.email ?? "";
  const businessAddress = business?.address ?? "";

  // Refresh the form when persisted business details change.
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

    const saved = await save(payload);

    if (saved) {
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
              label="Phone number"
              id="business-phone"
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
              label="Email address"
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
            description="This address may appear on customer receipts."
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
              className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Currency"
              id="business-currency"
            >
              <Input
                id="business-currency"
                value="Ghana Cedi (GHS)"
                disabled
              />
            </FormField>

            <FormField
              label="Timezone"
              id="business-timezone"
            >
              <Input
                id="business-timezone"
                value="Africa/Accra (GMT)"
                disabled
              />
            </FormField>
          </div>

          <FormError message={error} />

          {canManage && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={disabled || !isDirty}
                onClick={() => {
                  setForm(baseline);
                  setError("");
                }}
              >
                Discard Changes
              </Button>

              <Button
                type="submit"
                loading={saving}
                loadingText="Saving..."
                disabled={disabled || !isDirty}
              >
                <Save className="size-4" />
                Save Changes
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

// Configure receipt printing and receipt content.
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

  const persistedFooter =
    business?.receiptFooter ?? "";

  const [minimumValue, setMinimumValue] =
    useState(persistedMinimum);

  const [receiptFooter, setReceiptFooter] =
    useState(persistedFooter);

  const [baseline, setBaseline] = useState({
    minimumValue: persistedMinimum,
    receiptFooter: persistedFooter,
  });

  const {
    save,
    saving,
    error,
    setError,
  } = useSettingsSave(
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
      setError(
        "Enter a valid minimum receipt amount."
      );

      return;
    }

    const payload = {
      minimumReceiptValue: minimumPesewas / 100,
      receiptFooter: receiptFooter.trim(),
    };

    const saved = await save(payload);

    if (saved) {
      const nextMinimum = String(
        payload.minimumReceiptValue
      );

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
              description="Only sales that meet or exceed this amount will be eligible for receipt printing. Set the amount to zero to allow printing for every positive-value sale."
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
                  The minimum amount only controls receipt
                  printing. Sales below this threshold will
                  still be saved and included in sales
                  reports, inventory updates and financial
                  calculations.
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
                className="w-full resize-y rounded-control border border-input bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/15 disabled:opacity-50"
              />

              <p className="text-right text-xs text-muted-foreground">
                {receiptFooter.length}/250
              </p>
            </FormField>

            <FormField
              label="Receipt paper width"
              id="receipt-paper-width"
              description="The current receipt layout is optimized for 80mm thermal printers."
            >
              <Input
                id="receipt-paper-width"
                value="80mm"
                disabled
              />
            </FormField>

            <FormError message={error} />

            {canManage && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button
                  variant="outline"
                  disabled={disabled || !isDirty}
                  onClick={() => {
                    setMinimumValue(baseline.minimumValue);
                    setReceiptFooter(baseline.receiptFooter);
                    setError("");
                  }}
                >
                  Discard Changes
                </Button>

                <Button
                  type="submit"
                  loading={saving}
                  loadingText="Saving..."
                  disabled={
                    disabled ||
                    !isDirty ||
                    !validMinimum
                  }
                >
                  <Save className="size-4" />
                  Save Settings
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Preview receipt branding without creating sample sales */}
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
                ? formatCurrency(minimumAmount)
                : "—"}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Invite a new staff member to the business workspace.
function InviteStaffDialog({
  open,
  onOpenChange,
  onInvite,
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
  });

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (lock.current) return;

    if (!form.name.trim() || !form.email.trim()) {
      setError("Enter the staff member's name and email.");
      return;
    }

    if (!onInvite) {
      setError("Staff invitations are not connected yet.");
      return;
    }

    lock.current = true;
    setSending(true);
    setError("");

    try {
      await onInvite({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: "staff",
      });

      toast.success("Staff invitation created successfully.");
      onOpenChange(false);
    } catch (err) {
      setError(
        err?.message || "Unable to invite this staff member."
      );
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!sending) onOpenChange(nextOpen);
      }}
    >
      <DialogContent showCloseButton={!sending}>
        <DialogHeader>
          <DialogTitle>Invite Staff Member</DialogTitle>

          <DialogDescription>
            Give a staff member access to your business
            workspace.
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
              maxLength={150}
              disabled={sending}
              placeholder="Enter full name"
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  name: event.target.value,
                }))
              }
            />
          </FormField>

          <FormField
            label="Email address"
            id="staff-email"
            required
          >
            <Input
              id="staff-email"
              type="email"
              value={form.email}
              required
              maxLength={254}
              disabled={sending}
              placeholder="Enter email address"
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  email: event.target.value,
                }))
              }
            />
          </FormField>

          <FormField label="Role" id="staff-role">
            <Input
              id="staff-role"
              value="Staff"
              disabled
            />
          </FormField>

          <div className="flex items-start gap-2 rounded-control bg-info-light p-3 text-xs leading-relaxed text-info">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />

            Staff members can record sales and request
            returns but cannot access business profits,
            approve returns or manage business settings.
          </div>

          <FormError message={error} />

          <DialogFooter>
            <Button
              variant="outline"
              disabled={sending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={sending}
              loadingText="Inviting..."
              disabled={sending}
            >
              <Mail className="size-4" />
              Invite Staff
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MemberStatus({ status }) {
  const config = {
    active: {
      label: "Active",
      variant: "success",
    },
    pending: {
      label: "Invitation pending",
      variant: "warning",
    },
    inactive: {
      label: "Inactive",
      variant: "secondary",
    },
    revoked: {
      label: "Invitation revoked",
      variant: "secondary",
    },
  }[status] ?? {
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

// Display the standard owner and staff permission matrix.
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
                Staff
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rolePermissions.map((permission) => (
              <TableRow key={permission.label}>
                <TableCell className="text-sm">
                  {permission.label}
                </TableCell>

                <TableCell className="text-center">
                  <PermissionIndicator
                    allowed={permission.owner}
                  />
                </TableCell>

                <TableCell className="text-center">
                  <PermissionIndicator
                    allowed={permission.staff}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// Manage staff membership and workspace access.
function StaffSettings({
  members,
  currentUserId,
  loading,
  canManage,
  onInviteStaff,
  onUpdateMemberStatus,
}) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState(null);

  const memberList = Array.isArray(members)
    ? members
    : [];

  function handleMemberAction(member) {
    if (
      !canManage ||
      !member.id ||
      member.role !== "staff" ||
      member.id === currentUserId ||
      member.userId === currentUserId
    ) {
      return;
    }

    const actions = {
      active: {
        status: "inactive",
        title: "Deactivate Staff Member",
        label: "Deactivate",
      },
      inactive: {
        status: "active",
        title: "Reactivate Staff Member",
        label: "Reactivate",
      },
      pending: {
        status: "revoked",
        title: "Revoke Invitation",
        label: "Revoke Invitation",
      },
    };

    const action = actions[member.status];

    if (!action) return;

    setActionTarget({
      member,
      ...action,
    });
  }

  async function handleConfirmAction() {
    if (!canManage || !actionTarget) {
      throw new Error("You cannot manage this staff member.");
    }

    const member = memberList.find(
      (record) => record.id === actionTarget.member.id
    );

    if (
      !member ||
      member.role !== "staff" ||
      member.status !== actionTarget.member.status ||
      member.id === currentUserId ||
      member.userId === currentUserId
    ) {
      throw new Error(
        "This staff record has changed or cannot be updated."
      );
    }

    if (!onUpdateMemberStatus) {
      throw new Error(
        "Staff management is not connected yet."
      );
    }

    await onUpdateMemberStatus(
      member.id,
      actionTarget.status
    );

    toast.success("Staff access updated successfully.");
  }

  async function handleInviteStaff(payload) {
    if (!canManage) {
      throw new Error(
        "You do not have permission to invite staff."
      );
    }

    const existingMember = memberList.find(
      (member) =>
        String(member.email ?? "").toLowerCase() ===
          payload.email &&
        member.status !== "revoked"
    );

    if (existingMember) {
      throw new Error(
        "A staff member or invitation already exists for this email."
      );
    }

    if (!onInviteStaff) {
      throw new Error(
        "Staff invitations are not connected yet."
      );
    }

    await onInviteStaff(payload);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <CardTitle>Team Members</CardTitle>

              <CardDescription>
                Manage the people who have access to
                your business workspace.
              </CardDescription>
            </div>

            {canManage && (
              <Button
                disabled={loading}
                onClick={() => setInviteOpen(true)}
              >
                <UserPlus className="size-4" />
                Invite Staff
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
                  ? "Invite staff members to help manage your daily sales."
                  : "Team members will appear when authentication and staff management are connected."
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
                  const isCurrentUser =
                    Boolean(currentUserId) &&
                    (
                      member.id === currentUserId ||
                      member.userId === currentUserId
                    );

                  const canManageMember =
                    canManage &&
                    member.role === "staff" &&
                    !isCurrentUser &&
                    [
                      "active",
                      "inactive",
                      "pending",
                    ].includes(member.status);

                  const actionLabel =
                    member.status === "active"
                      ? "Deactivate"
                      : member.status === "inactive"
                        ? "Reactivate"
                        : "Revoke Invitation";

                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex min-w-48 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
                            {(
                              member.name ||
                              member.email ||
                              "?"
                            )
                              .trim()
                              .slice(0, 1)
                              .toUpperCase()}
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium">
                              {member.name || "Team member"}

                              {isCurrentUser && (
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                  (You)
                                </span>
                              )}
                            </p>

                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {member.email || "—"}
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
                          {member.role === "owner"
                            ? "Owner"
                            : member.role === "staff"
                              ? "Staff"
                              : "Unknown"}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <MemberStatus status={member.status} />
                      </TableCell>

                      <TableCell>
                        <div className="flex justify-end">
                          {canManageMember ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleMemberAction(member)
                              }
                            >
                              <MoreHorizontal className="size-4" />
                              {actionLabel}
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

      {inviteOpen && (
        <InviteStaffDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          onInvite={handleInviteStaff}
        />
      )}

      <ConfirmDialog
        open={Boolean(actionTarget)}
        onOpenChange={(open) => {
          if (!open) setActionTarget(null);
        }}
        title={actionTarget?.title}
        description={
          actionTarget?.status === "active"
            ? `Restore workspace access for ${
                actionTarget?.member.name ||
                "this staff member"
              }?`
            : actionTarget?.status === "revoked"
              ? "This invitation will no longer be valid."
              : `Remove workspace access for ${
                  actionTarget?.member.name ||
                  "this staff member"
                }? Their historical sales and activity records will be retained.`
        }
        confirmLabel={actionTarget?.label}
        variant={
          actionTarget?.status === "active"
            ? "default"
            : "destructive"
        }
        loadingText="Updating..."
        onConfirm={handleConfirmAction}
      />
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
  membersLoading = false,
  canManage = false,
  onSaveBusiness,
  onSaveReceiptSettings,
  onInviteStaff,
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
        {/* Settings navigation */}
        <nav
          aria-label="Settings sections"
          className="flex gap-1 overflow-x-auto rounded-card border border-border bg-surface p-2 lg:flex-col"
        >
          {settingsSections.map((section) => {
            const Icon = section.icon;
            const isActive =
              activeSection === section.id;

            return (
              <button
                key={section.id}
                type="button"
                aria-current={
                  isActive ? "page" : undefined
                }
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

        {/* Active settings section */}
        <div
          key={activeSection}
          className="min-w-0 animate-page-enter space-y-6"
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
              loading={loading}
              canManage={canManage}
              onSave={onSaveReceiptSettings}
            />
          )}

          {activeSection === "staff" && (
            <StaffSettings
              members={members}
              currentUserId={currentUserId}
              loading={membersLoading}
              canManage={canManage}
              onInviteStaff={onInviteStaff}
              onUpdateMemberStatus={onUpdateMemberStatus}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export { SettingsTab };