import { useRef, useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  Circle,
  ArrowRight,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { validatePassword } from "../lib/auth";
import { getAuthErrorMessage } from "../services/authService";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";
import { toast } from "../components/ui/Toast";

const initialForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

// Password input with a visibility toggle.
function PasswordField({
  id,
  label,
  value,
  onChange,
  disabled,
  autoComplete = "new-password",
  placeholder,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-2">
      <Label htmlFor={id} required>
        {label}
      </Label>

      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          size="lg"
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          required
          maxLength={128}
          className="pr-12"
        />

        <button
          type="button"
          aria-label={
            visible ? "Hide password" : "Show password"
          }
          aria-pressed={visible}
          disabled={disabled}
          onClick={() =>
            setVisible((previous) => !previous)
          }
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-control text-muted-foreground transition-colors hover:text-foreground"
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}

// Display password requirements as the user types.
function PasswordRequirements({ password }) {
  const requirements = [
    {
      label: "At least 8 characters",
      met: password.length >= 8,
    },
    {
      label: "At least one letter",
      met: /[a-zA-Z]/.test(password),
    },
    {
      label: "At least one number",
      met: /\d/.test(password),
    },
  ];

  return (
    <div className="space-y-2 rounded-control bg-muted/50 p-3">
      {requirements.map((requirement) => (
        <div
          key={requirement.label}
          className={`flex items-center gap-2 text-xs transition-colors ${
            requirement.met
              ? "text-success"
              : "text-muted-foreground"
          }`}
        >
          {requirement.met ? (
            <Check className="size-3.5 shrink-0" />
          ) : (
            <Circle className="size-3.5 shrink-0" />
          )}

          {requirement.label}
        </div>
      ))}
    </div>
  );
}

// Provide specific feedback for password setup errors.
function getPasswordChangeError(error) {
  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Your temporary password is incorrect.";

    case "auth/user-token-expired":
    case "auth/invalid-user-token":
      return "Your session has expired. Sign out and sign in again.";

    case "functions/invalid-argument":
    case "functions/failed-precondition":
      return error.message;

    case "functions/internal":
    case "functions/deadline-exceeded":
      return "The password change could not be confirmed. Contact your business owner before trying again.";

    default:
      return getAuthErrorMessage(error);
  }
}

// Mandatory password setup for newly created or reset staff accounts.
function ChangePasswordPage() {
  const {
    user,
    profile,
    membership,
    roleLabel,
    isAuthenticated,
    mustChangePassword,
    changePassword,
    logout,
  } = useAuth();

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const submissionLock = useRef(false);

  const busy = saving || signingOut;

  const fullName =
    profile?.fullName ||
    membership?.name ||
    user?.displayName ||
    "";

  const firstName = fullName.trim().split(/\s+/)[0];

  const validPassword = validatePassword(
    form.newPassword
  );

  const passwordsMatch =
    form.confirmPassword.length > 0 &&
    form.newPassword === form.confirmPassword;

  const passwordReused =
    form.newPassword.length > 0 &&
    form.currentPassword === form.newPassword;

  const canSubmit =
    isAuthenticated &&
    mustChangePassword &&
    Boolean(form.currentPassword) &&
    validPassword &&
    passwordsMatch &&
    !passwordReused &&
    !busy;

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Validate the form before requesting a password change.
  async function handleSubmit(event) {
    event.preventDefault();

    if (submissionLock.current) return;

    setError("");

    if (!isAuthenticated || !mustChangePassword) {
      setError(
        "Your account is not eligible for password setup."
      );
      return;
    }

    if (!form.currentPassword) {
      setError("Enter your temporary password.");
      return;
    }

    if (!validPassword) {
      setError(
        "Your new password does not meet the security requirements."
      );
      return;
    }

    if (passwordReused) {
      setError(
        "Your new password must be different from your temporary password."
      );
      return;
    }

    if (!passwordsMatch) {
      setError("Your passwords do not match.");
      return;
    }

    submissionLock.current = true;
    setSaving(true);

    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      setForm(initialForm);

      toast.success("Password updated successfully.", {
        description: "Sign in using your new password.",
      });

      // The authentication service signs the user out.
      // Route guards will return them to the login page.
    } catch (err) {
      setError(getPasswordChangeError(err));
    } finally {
      submissionLock.current = false;
      setSaving(false);
    }
  }

  // Allow the user to leave password setup safely.
  async function handleSignOut() {
    if (submissionLock.current) return;

    submissionLock.current = true;
    setSigningOut(true);
    setError("");

    try {
      await logout();
      setForm(initialForm);
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      submissionLock.current = false;
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-8">
        <div className="mb-5 flex size-14 items-center justify-center rounded-xl bg-primary-light text-primary">
          <ShieldCheck className="size-7" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Set your password
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {firstName ? `Welcome, ${firstName}. ` : "Welcome. "}
          Before accessing your workspace, create a secure
          password to replace your temporary password.
        </p>
      </div>

      {fullName && (
        <div className="mb-6 flex items-center gap-3 rounded-card border border-border bg-muted/30 p-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
            {fullName.slice(0, 1).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {fullName}
            </p>

            <p className="mt-0.5 text-xs text-muted-foreground">
              {profile?.phoneNumber || ""}
              {profile?.phoneNumber && roleLabel
                ? " · "
                : ""}
              {roleLabel || ""}
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <PasswordField
          id="current-password"
          label="Temporary password"
          value={form.currentPassword}
          autoComplete="current-password"
          placeholder="Enter your temporary password"
          disabled={busy}
          onChange={(event) =>
            updateField(
              "currentPassword",
              event.target.value
            )
          }
        />

        <div className="space-y-3">
          <PasswordField
            id="new-password"
            label="New password"
            value={form.newPassword}
            placeholder="Create a secure password"
            disabled={busy}
            onChange={(event) =>
              updateField(
                "newPassword",
                event.target.value
              )
            }
          />

          <PasswordRequirements
            password={form.newPassword}
          />

          {passwordReused && (
            <p className="text-xs text-destructive">
              Choose a password different from your
              temporary password.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            value={form.confirmPassword}
            placeholder="Re-enter your new password"
            disabled={busy}
            onChange={(event) =>
              updateField(
                "confirmPassword",
                event.target.value
              )
            }
          />

          {form.confirmPassword && (
            <p
              className={`flex items-center gap-1.5 text-xs ${
                passwordsMatch
                  ? "text-success"
                  : "text-destructive"
              }`}
            >
              {passwordsMatch && (
                <Check className="size-3.5" />
              )}

              {passwordsMatch
                ? "Passwords match"
                : "Passwords do not match"}
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-control border border-destructive/20 bg-destructive-light p-3 text-sm leading-relaxed text-destructive"
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={!canSubmit}
          loading={saving}
          loadingText="Updating password..."
        >
          Set Password
          <ArrowRight className="size-4" />
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          You will be asked to sign in again using your
          new password.
        </p>
      </form>

      <div className="mt-6 border-t border-border pt-5">
        <Button
          variant="ghost"
          fullWidth
          disabled={busy}
          loading={signingOut}
          loadingText="Signing out..."
          onClick={handleSignOut}
        >
          <LogOut className="size-4" />
          Sign out
        </Button>
      </div>

      <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
        Having trouble with your temporary password?
        Contact your business owner.
      </p>
    </div>
  );
}

export { ChangePasswordPage };
export default ChangePasswordPage;