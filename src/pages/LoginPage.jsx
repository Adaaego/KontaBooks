import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Info,
} from "lucide-react";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/Dialog";

// Normalize Ghanaian phone numbers to international format.
function normalizePhoneNumber(value) {
  let phone = String(value ?? "")
    .trim()
    .replace(/[\s()-]/g, "");

  if (phone.startsWith("+233")) {
    phone = phone.slice(4);
  } else if (phone.startsWith("233")) {
    phone = phone.slice(3);
  } else if (phone.startsWith("0")) {
    phone = phone.slice(1);
  }

  if (!/^[235]\d{8}$/.test(phone)) {
    return null;
  }

  return `+233${phone}`;
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);

  const submissionLock = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submissionLock.current) return;

    setError("");

    const normalizedPhone = normalizePhoneNumber(phoneNumber);

    if (!normalizedPhone) {
      setError("Enter a valid Ghanaian phone number.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }

    if (!onLogin) {
      setError("Authentication is not connected yet.");
      return;
    }

    submissionLock.current = true;
    setLoading(true);

    try {
      await onLogin({
        phoneNumber: normalizedPhone,
        password,
        rememberMe,
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      const messages = {
        "auth/invalid-credential":
          "Incorrect phone number or password.",
        "auth/user-not-found":
          "Incorrect phone number or password.",
        "auth/wrong-password":
          "Incorrect phone number or password.",
        "auth/too-many-requests":
          "Too many login attempts. Please try again later.",
        "auth/network-request-failed":
          "Unable to connect. Check your internet connection.",
        "auth/user-disabled":
          "This account has been disabled. Contact your business owner or support.",
      };

      setError(
        messages[err?.code] ||
          "Unable to sign in. Please try again."
      );
    } finally {
      submissionLock.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="animate-page-enter">
      {/* Page heading */}
      <div className="mb-8">
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary-light text-primary">
          <LockKeyhole className="size-6" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome back
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Sign in to manage your business on KontaBooks.
        </p>
      </div>

      {/* Login form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div className="space-y-2">
          <Label htmlFor="login-phone" required>
            Mobile number
          </Label>

          <div className="flex gap-2">
            <div className="flex shrink-0 items-center gap-2 rounded-control border border-input bg-muted/40 px-3 text-sm font-medium">
              <span aria-hidden="true">🇬🇭</span>
              <span>+233</span>
            </div>

            <Input
              id="login-phone"
              name="username"
              type="tel"
              inputMode="tel"
              autoComplete="username"
              size="lg"
              placeholder="24 123 4567"
              value={phoneNumber}
              disabled={loading}
              required
              maxLength={20}
              className="min-w-0 flex-1"
              onChange={(event) => {
                setPhoneNumber(event.target.value);
                setError("");
              }}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Use the mobile number registered to your account.
          </p>
        </div>

        {/* Password field */}
        <div className="space-y-2">
          <Label htmlFor="login-password" required>
            Password
          </Label>

          <div className="relative">
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              size="lg"
              placeholder="Enter your password"
              value={password}
              disabled={loading}
              required
              className="pr-12"
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              aria-pressed={showPassword}
              disabled={loading}
              onClick={() =>
                setShowPassword((previous) => !previous)
              }
              className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-control text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Session preference and account recovery */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={rememberMe}
              disabled={loading}
              onChange={(event) =>
                setRememberMe(event.target.checked)
              }
              className="size-4 rounded accent-primary"
            />

            Keep me signed in
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRecoveryOpen(true)}
            className="text-sm font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Forgot password?
          </button>
        </div>

        {rememberMe && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Only use this option on a device you trust.
          </p>
        )}

        {/* Authentication error */}
        {error && (
          <div
            role="alert"
            className="flex animate-fade-in items-start gap-2 rounded-control border border-destructive/15 bg-destructive-light p-3 text-sm text-destructive"
          >
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          loadingText="Signing in..."
          disabled={loading}
          className="min-h-12"
        >
          Sign In
          <ArrowRight className="size-4" />
        </Button>
      </form>

      {/* Registration link */}
      <div className="mt-8 border-t border-border pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          New to KontaBooks?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      {/* Staff onboarding information */}
      <div className="mt-6 rounded-card border border-border bg-background p-4">
        <p className="text-sm font-semibold">
          Joining an existing business?
        </p>

        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Ask your business owner to create a staff account
          for you. You do not need to register a new business.
        </p>
      </div>

      {/* Account recovery information */}
      <Dialog
        open={recoveryOpen}
        onOpenChange={setRecoveryOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recover your account</DialogTitle>

            <DialogDescription>
              Get help accessing your KontaBooks account.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-card border border-border p-4">
              <p className="text-sm font-semibold">
                Staff members
              </p>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Contact your business owner to request a
                password reset for your staff account.
              </p>
            </div>

            <div className="rounded-card border border-border p-4">
              <p className="text-sm font-semibold">
                Business owners
              </p>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Self-service account recovery is not yet
                available. Contact your KontaBooks
                onboarding representative for assistance.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => setRecoveryOpen(false)}
              fullWidth
            >
              Back to Sign In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { LoginPage };
export default LoginPage;