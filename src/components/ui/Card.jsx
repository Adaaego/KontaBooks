import { cn } from "../../lib/util";

// Base container for grouped content.
function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn(
        "rounded-card border border-border",
        "bg-card text-card-foreground shadow-card",
        className
      )}
      {...props}
    />
  );
}

// Container for card headings and actions.
function CardHeader({ className, ...props }) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "flex flex-col gap-1.5 p-5 sm:p-6",
        className
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }) {
  return (
    <h2
      data-slot="card-title"
      className={cn(
        "text-base font-semibold leading-tight tracking-tight",
        className
      )}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return (
    <p
      data-slot="card-description"
      className={cn(
        "text-sm leading-relaxed text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

function CardAction({ className, ...props }) {
  return (
    <div
      data-slot="card-action"
      className={cn("flex shrink-0 items-center gap-2", className)}
      {...props}
    />
  );
}

// Main content area with consistent spacing.
function CardContent({ className, ...props }) {
  return (
    <div
      data-slot="card-content"
      className={cn(
        "p-5 sm:p-6",
        "[[data-slot=card-header]+&]:pt-0",
        className
      )}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex flex-wrap items-center gap-3",
        "border-t border-border p-5 sm:p-6",
        className
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
};