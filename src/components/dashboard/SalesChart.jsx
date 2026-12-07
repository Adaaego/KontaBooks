import { BarChart3 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "../ui/Card";

import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { cn } from "../../lib/util";

const currencyFormatter = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  minimumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("en-GH", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Format currency values consistently across the chart.
function formatCurrency(value) {
  return currencyFormatter.format(value);
}

// Display detailed sales information when hovering over the chart.
function SalesTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-40 space-y-3 rounded-card border border-border bg-surface p-3 shadow-dropdown">
      <p className="text-xs font-medium text-muted-foreground">
        {label}
      </p>

      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          className="flex items-center justify-between gap-5"
        >
          <div className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />

            <span className="text-xs text-muted-foreground">
              {entry.name}
            </span>
          </div>

          <span className="text-sm font-semibold tabular-nums text-foreground">
            {formatCurrency(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

// Display sales and gross profit trends for a selected period.
function SalesChart({
  data = [],
  loading = false,
  showProfit = true,
  title = "Sales Performance",
  description = "Track sales and gross profit over time.",
  className,
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>

        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : data.length === 0 ? (
          <div className="flex min-h-72 items-center justify-center">
            <EmptyState
              icon={BarChart3}
              title="No sales data"
              description="Sales performance will appear here once transactions are recorded for the selected period."
              compact
            />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Chart legend */}
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-chart-1" />

                <span className="text-xs text-muted-foreground">
                  Net sales
                </span>
              </div>

              {showProfit && (
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-chart-3" />

                  <span className="text-xs text-muted-foreground">
                    Gross profit
                  </span>
                </div>
              )}
            </div>

            {/* Responsive sales chart */}
            <div className="h-64 w-full min-w-0 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data}
                  margin={{
                    top: 10,
                    right: 12,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--color-border)"
                    strokeDasharray="4 4"
                  />

                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                    minTickGap={20}
                    tick={{
                      fontSize: 11,
                      fill: "var(--color-muted-foreground)",
                    }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    width={65}
                    tickFormatter={(value) =>
                      `GH₵${compactFormatter.format(value)}`
                    }
                    tick={{
                      fontSize: 11,
                      fill: "var(--color-muted-foreground)",
                    }}
                  />

                  <Tooltip
                    content={<SalesTooltip />}
                    cursor={{
                      stroke: "var(--color-border)",
                      strokeDasharray: "4 4",
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="Net sales"
                    stroke="var(--color-chart-1)"
                    fill="var(--color-chart-1)"
                    fillOpacity={0.1}
                    strokeWidth={2}
                    animationDuration={500}
                    activeDot={{ r: 4 }}
                  />

                  {showProfit && (
                    <Area
                      type="monotone"
                      dataKey="profit"
                      name="Gross profit"
                      stroke="var(--color-chart-3)"
                      fill="var(--color-chart-3)"
                      fillOpacity={0.06}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      animationDuration={500}
                      activeDot={{ r: 4 }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export { SalesChart };