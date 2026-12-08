import { Link, useNavigate } from "react-router-dom";
import {
  Store,
  ArrowLeft,
  ArrowRight,
  Compass,
} from "lucide-react";

import { Button } from "../components/ui/Button";

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background">
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 size-[500px] rounded-full bg-emerald-100/50 blur-3xl"
      />

      {/* Brand */}
      <header className="relative mx-auto flex w-full max-w-7xl items-center px-5 py-6 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5"
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
            <Store className="size-5" />
          </div>

          <span className="text-xl font-bold tracking-tight">
            KontaBooks
          </span>
        </Link>
      </header>

      {/* Page not found content */}
      <main className="relative flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-lg animate-slide-up text-center">
          <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl border border-emerald-200 bg-primary-light text-primary">
            <Compass className="size-10" strokeWidth={1.5} />
          </div>

          <p className="text-7xl font-bold tracking-tighter text-primary sm:text-8xl">
            404
          </p>

          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
            Page not found
          </h1>

          <p className="mx-auto mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
            The page you are looking for may have been moved,
            removed or does not exist.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                if (window.history.state?.idx > 0) {
                  navigate(-1);
                } else {
                  navigate("/");
                }
              }}
            >
              <ArrowLeft className="size-4" />
              Go Back
            </Button>

            <Button
              size="lg"
              onClick={() => navigate("/")}
            >
              Back to Home
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative px-5 py-6 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} KontaBooks.
          All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export { NotFoundPage };
export default NotFoundPage;