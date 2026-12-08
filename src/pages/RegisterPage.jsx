import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Store,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Check,
} from "lucide-react";

import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Label } from "../components/ui/Label";

import {
  normalizePhoneNumber,
  validatePassword,
} from "../lib/auth";

import {
  getAuthErrorMessage,
} from "../services/authService";

const initialForm = {
  fullName: "",
  businessName: "",
  phoneNumber: "",
  registrationCode: "",
  password: "",
  confirmPassword: "",
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  disabled,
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
          autoComplete="new-password"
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
          onClick={() => setVisible((previous) => !previous)}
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

function RegisterPage({ onRegister }) {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submissionLock = useRef(false);

  const passwordRequirements = [
    {
      label: "At least 8 characters",
      met: form.password.length >= 8,
    },
    {
      label: "At least one letter",
      met: /[a-zA-Z]/.test(form.password),
    },
    {
      label: "At least one number",
      met: /\d/.test(form.password),
    },
  ];

  const validPassword = validatePassword(form.password);

  const passwordsMatch =
    form.confirmPassword.length > 0 &&
    form.password === form.confirmPassword;

  function updateField(field, value) {
    setError("");

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // Validate registration details before creating the account.
  async function handleSubmit(event) {
    event.preventDefault();

    if (submissionLock.current) return;

    setError("");

    const fullName = form.fullName.trim();
    const businessName = form.businessName.trim();

    const phoneNumber = normalizePhoneNumber(
      form.phoneNumber
    );

    const registrationCode =
      form.registrationCode.trim();

    if (!fullName || fullName.length > 120) {
      setError("Enter a valid full name.");
      return;
    }

    if (!businessName || businessName.length > 150) {
      setError("Enter a valid business name.");
      return;
    }

    if (!phoneNumber) {
      setError("Enter a valid Ghanaian mobile number.");
      return;
    }

    if (!registrationCode || registrationCode.length > 256) {
      setError("Enter a valid registration code.");
      return;
    }

    if (!validPassword) {
      setError("Your password does not meet the requirements.");
      return;
    }

    if (!passwordsMatch) {
      setError("Your passwords do not match.");
      return;
    }

    if (typeof onRegister !== "function") {
      setError("Account registration is not connected yet.");
      return;
    }

    submissionLock.current = true;
    setLoading(true);

    try {
      await onRegister({
        fullName,
        businessName,
        phoneNumber,
        registrationCode,
        password: form.password,
      });

      setForm(initialForm);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err?.code === "functions/permission-denied") {
        setError(
          "Invalid registration code. Please check your code and try again."
        );
      } else if (
        err?.code === "functions/failed-precondition"
      ) {
        setError(
          "Please sign out of your existing account before registering a new business."
        );
      } else {
        setError(getAuthErrorMessage(err));
      }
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
          <Store className="size-6" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Create your account
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Set up your business and start managing your
          shop with KontaBooks.
        </p>
      </div>

      {/* Business owner registration form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        <div className="space-y-2">
          <Label htmlFor="register-name" required>
            Full name
          </Label>

          <Input
            id="register-name"
            name="name"
            autoComplete="name"
            size="lg"
            placeholder="Enter your full name"
            value={form.fullName}
            maxLength={120}
            required
            disabled={loading}
            onChange={(event) =>
              updateField("fullName", event.target.value)
            }
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-business" required>
            Business name
          </Label>

          <Input
            id="register-business"
            name="organization"
            autoComplete="organization"
            size="lg"
            placeholder="Enter your shop or business name"
            value={form.businessName}
            maxLength={150}
            required
            disabled={loading}
            onChange={(event) =>
              updateField("businessName", event.target.value)
            }
          />
        </div>

        {/* Mobile number serves as the login identifier */}
        <div className="space-y-2">
          <Label htmlFor="register-phone" required>
            Mobile number
          </Label>

          <div className="flex gap-2">
            <div className="flex shrink-0 items-center rounded-control border border-input bg-muted/40 px-3 text-sm font-medium">
              +233
            </div>

            <Input
              id="register-phone"
              name="username"
              type="tel"
              inputMode="tel"
              autoComplete="username"
              size="lg"
              placeholder="24 123 4567"
              value={form.phoneNumber}
              maxLength={20}
              required
              disabled={loading}
              className="min-w-0 flex-1"
              onChange={(event) =>
                updateField("phoneNumber", event.target.value)
              }
            />
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            You will use this number to sign in to your
            account. No email address is required.
          </p>
        </div>

        {/* Registration code restricts access during the pilot */}
        <div className="space-y-2">
          <Label htmlFor="register-code" required>
            Registration code
          </Label>

          <Input
            id="register-code"
            name="registrationCode"
            type="password"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            size="lg"
            placeholder="Enter your registration code"
            value={form.registrationCode}
            maxLength={256}
            required
            disabled={loading}
            onChange={(event) =>
              updateField(
                "registrationCode",
                event.target.value
              )
            }
          />

          <p className="text-xs leading-relaxed text-muted-foreground">
            KontaBooks is currently available by invitation.
            Enter the registration code provided to you.
          </p>
        </div>

        <PasswordField
          id="register-password"
          label="Password"
          placeholder="Create a password"
          value={form.password}
          disabled={loading}
          onChange={(event) =>
            updateField("password", event.target.value)
          }
        />

        {/* Live password requirements */}
        <div className="space-y-2 rounded-control bg-background p-3">
          {passwordRequirements.map((requirement) => (
            <div
              key={requirement.label}
              className="flex items-center gap-2"
            >
              <div
                className={`flex size-4 shrink-0 items-center justify-center rounded-full transition-colors ${
                  requirement.met
                    ? "bg-primary text-white"
                    : "border border-input text-transparent"
                }`}
              >
                <Check className="size-3" />
              </div>

              <span
                className={`text-xs transition-colors ${
                  requirement.met
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {requirement.label}
              </span>
            </div>
          ))}
        </div>

        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          placeholder="Enter your password again"
          value={form.confirmPassword}
          disabled={loading}
          onChange={(event) =>
            updateField(
              "confirmPassword",
              event.target.value
            )
          }
        />

        {form.confirmPassword && (
          <p
            aria-live="polite"
            className={`flex items-center gap-1.5 text-xs ${
              passwordsMatch
                ? "text-success"
                : "text-destructive"
            }`}
          >
            {passwordsMatch ? (
              <Check className="size-3.5" />
            ) : (
              <Info className="size-3.5" />
            )}

            {passwordsMatch
              ? "Passwords match"
              : "Passwords do not match"}
          </p>
        )}

        {/* Registration error */}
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
          loadingText="Creating account..."
          disabled={loading}
          className="min-h-12"
        >
          Create Account
          <ArrowRight className="size-4" />
        </Button>
      </form>

      {/* Existing account link */}
      <div className="mt-8 border-t border-border pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>

      {/* Staff account guidance */}
      <div className="mt-6 rounded-card border border-border bg-background p-4">
        <p className="text-sm font-semibold">
          Are you an employee?
        </p>

        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          You do not need to create a business account.
          Ask your business owner to set up your staff
          account, then sign in using your mobile number
          and password.
        </p>
      </div>
    </div>
  );
}

export { RegisterPage };
export default RegisterPage;