import { useState } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "../../lib/util";
import { Button } from "../ui/Button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";

const variants = {
  default: {
    icon: Info,
    iconStyle: "bg-primary-light text-primary",
    buttonVariant: "default",
  },
  warning: {
    icon: AlertTriangle,
    iconStyle: "bg-warning-light text-warning",
    buttonVariant: "default",
  },
  destructive: {
    icon: AlertTriangle,
    iconStyle: "bg-destructive-light text-destructive",
    buttonVariant: "destructive",
  },
};

// Provide a consistent confirmation flow for sensitive actions.
function ConfirmDialog({
  open,
  onOpenChange,
  title = "Confirm action",
  description = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  onConfirm,
  loading = false,
  loadingText = "Processing...",
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isBusy = loading || submitting;
  const config = variants[variant] ?? variants.default;
  const Icon = config.icon;

  function handleOpenChange(nextOpen) {
    if (isBusy) return;

    setError("");
    onOpenChange?.(nextOpen);
  }

  // Prevent duplicate submissions and retain the dialog if an action fails.
  async function handleConfirm() {
    if (isBusy || !onConfirm) return;

    setSubmitting(true);
    setError("");

    try {
      await onConfirm();
      onOpenChange?.(false);
    } catch (err) {
      setError(
        err?.message || "Unable to complete this action. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      disablePointerDismissal={isBusy}
    >
      <DialogContent
        size="sm"
        showCloseButton={false}
      >
        {/* Confirmation indicator */}
        <div
          className={cn(
            "mb-4 flex size-12 items-center justify-center rounded-full",
            config.iconStyle
          )}
        >
          <Icon
            aria-hidden="true"
            className="size-6"
            strokeWidth={1.8}
          />
        </div>

        <DialogHeader className="mb-0 pr-0">
          <DialogTitle>{title}</DialogTitle>

          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        {/* Display errors without dismissing the confirmation dialog */}
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-control bg-destructive-light p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => handleOpenChange(false)}
          >
            {cancelLabel}
          </Button>

          <Button
            variant={config.buttonVariant}
            loading={isBusy}
            loadingText={loadingText}
            disabled={isBusy || !onConfirm}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { ConfirmDialog };