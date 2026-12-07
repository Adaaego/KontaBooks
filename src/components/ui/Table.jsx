import { cn } from "../../lib/util";

// Provide a responsive container for tables on smaller screens.
function Table({ className, containerClassName, ...props }) {
  return (
    <div
      data-slot="table-container"
      className={cn(
        "relative w-full overflow-x-auto",
        containerClassName
      )}
    >
      <table
        {...props}
        data-slot="table"
        className={cn(
          "w-full caption-bottom text-sm",
          className
        )}
      />
    </div>
  );
}

// Maintain consistent table headings across the application.
function TableHeader({ className, ...props }) {
  return (
    <thead
      {...props}
      data-slot="table-header"
      className={cn(
        "border-b border-border bg-muted/50",
        className
      )}
    />
  );
}

function TableBody({ className, ...props }) {
  return (
    <tbody
      {...props}
      data-slot="table-body"
      className={cn(
        "[&_tr:last-child]:border-0",
        className
      )}
    />
  );
}

// Support totals and summary rows.
function TableFooter({ className, ...props }) {
  return (
    <tfoot
      {...props}
      data-slot="table-footer"
      className={cn(
        "border-t border-border bg-muted/50 font-medium",
        className
      )}
    />
  );
}

// Only apply interactive styling to rows that support interaction.
function TableRow({
  className,
  interactive = false,
  ...props
}) {
  return (
    <tr
      {...props}
      data-slot="table-row"
      className={cn(
        "border-b border-border",
        "transition-colors duration-200 ease-smooth",
        "data-[state=selected]:bg-primary-light",
        interactive && "cursor-pointer hover:bg-muted/60",
        className
      )}
    />
  );
}

function TableHead({ className, scope = "col", ...props }) {
  return (
    <th
      {...props}
      scope={scope}
      data-slot="table-head"
      className={cn(
        "h-11 px-4 text-left align-middle",
        "whitespace-nowrap text-xs font-medium",
        "text-muted-foreground",
        className
      )}
    />
  );
}

function TableCell({ className, ...props }) {
  return (
    <td
      {...props}
      data-slot="table-cell"
      className={cn(
        "px-4 py-3.5 align-middle",
        "text-sm text-foreground",
        className
      )}
    />
  );
}

function TableCaption({ className, ...props }) {
  return (
    <caption
      {...props}
      data-slot="table-caption"
      className={cn(
        "mt-4 text-sm text-muted-foreground",
        className
      )}
    />
  );
}

// Display a consistent message when a table has no records.
function TableEmpty({
  colSpan = 1,
  children = "No records found.",
  className,
  ...props
}) {
  return (
    <TableRow>
      <TableCell
        {...props}
        colSpan={colSpan}
        className={cn(
          "h-40 text-center text-muted-foreground",
          className
        )}
      >
        {children}
      </TableCell>
    </TableRow>
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableEmpty,
};