import { Link, Outlet } from "react-router-dom";
import {
  Store,
  ArrowLeft,
  Check,
} from "lucide-react";

const benefits = [
  "Record every sale, no matter how small.",
  "Keep track of your products and stock.",
  "Understand your sales, profits and debts.",
  "Manage your business and staff in one place.",
];

// Shared layout for authentication pages.
function PublicLayout() {
  return (
    <div className="min-h-dvh bg-white lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      {/* Brand and product information */}
      <aside className="relative hidden overflow-hidden bg-emerald-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 size-[500px] rounded-full bg-emerald-700/30 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-40 size-[500px] rounded-full bg-emerald-800/40 blur-3xl"
        />

        {/* Brand */}
        <Link
          to="/"
          className="relative inline-flex w-fit items-center gap-3"
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-white/10">
            <Store className="size-6" />
          </div>

          <span className="text-2xl font-bold tracking-tight">
            KontaBooks
          </span>
        </Link>

        {/* Product messaging */}
        <div className="relative my-16 max-w-lg animate-slide-up">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.15em] text-emerald-300">
            Built for everyday businesses
          </p>

          <h1 className="text-4xl font-bold leading-[1.15] tracking-tight xl:text-5xl">
            Run your shop.
            <span className="mt-2 block text-emerald-300">
              Know your numbers.
            </span>
          </h1>

          <p className="mt-6 text-base leading-relaxed text-emerald-100/70">
            Everything you need to manage your business,
            without complicated spreadsheets or paperwork.
          </p>

          <div className="mt-10 space-y-5">
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-center gap-3"
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <Check className="size-4 text-emerald-300" />
                </div>

                <p className="text-sm text-emerald-50">
                  {benefit}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-emerald-100/50">
          Built for businesses in Ghana.
        </p>
      </aside>

      {/* Authentication workspace */}
      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-6 sm:px-10 lg:px-12">
          {/* Mobile branding */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 lg:hidden"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
              <Store className="size-5" />
            </div>

            <span className="text-xl font-bold tracking-tight">
              KontaBooks
            </span>
          </Link>

          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" />

            <span>Back to home</span>
          </Link>
        </header>

        {/* Login or registration content */}
        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:py-16">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>

        <footer className="px-5 py-6 text-center sm:px-10">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} KontaBooks.
            All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}

export { PublicLayout };