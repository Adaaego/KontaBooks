import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  staggerContainer,
  staggerItem,
  previewVariants,
  revealViewport,
  reducedMotionRevealVariants,
} from "../lib/motion";
import {
  Store,
  ArrowRight,
  Package,
  LayoutDashboard,
  ReceiptText,
  RotateCcw,
  Users,
  Truck,
  Settings,
  ShoppingCart,
  Check,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

// Sample data used exclusively for the public dashboard preview.
const salesData = [
  { day: "Mon", sales: 2100, profit: 620 },
  { day: "Tue", sales: 3200, profit: 850 },
  { day: "Wed", sales: 2800, profit: 720 },
  { day: "Thu", sales: 4100, profit: 1120 },
  { day: "Fri", sales: 3600, profit: 950 },
  { day: "Sat", sales: 5200, profit: 1450 },
  { day: "Sun", sales: 4500, profit: 1180 },
];

const recentSales = [
  {
    id: "SAL-0108",
    time: "10:42 AM",
    summary: "Blue Band, Evaporated milk ×2, Sugar",
    payment: "Cash",
    amount: 125,
  },
  {
    id: "SAL-0107",
    time: "10:35 AM",
    summary: "Washing powder, Bar soap",
    payment: "Mobile Money",
    amount: 85,
  },
  {
    id: "SAL-0106",
    time: "10:21 AM",
    summary: "Rice 5kg, Vegetable oil 1L, Tomato paste ×4",
    payment: "Cash",
    amount: 240,
  },
  {
    id: "SAL-0105",
    time: "10:08 AM",
    summary: "Toilet roll 4-pack ×2, Deodorant",
    payment: "Credit",
    amount: 150,
  },
  {
    id: "SAL-0104",
    time: "9:54 AM",
    summary: "Sachet water ×6, Milo sachet ×3",
    payment: "Cash",
    amount: 65,
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Record Sale", icon: ShoppingCart },
  { label: "Sales", icon: ReceiptText },
  { label: "Products", icon: Package },
  { label: "Returns", icon: RotateCcw },
  { label: "Customer Debts", icon: Users },
  { label: "Supplier Debts", icon: Truck },
  { label: "Settings", icon: Settings },
];

const metrics = [
  {
    label: "Total sales",
    value: "GH₵ 25,500.00",
    description: "This week",
  },
  {
    label: "Gross profit",
    value: "GH₵ 6,890.00",
    description: "27% profit margin",
  },
  {
    label: "Products",
    value: "248",
    description: "8 running low",
  },
  {
    label: "Transactions",
    value: "386",
    description: "Recorded this week",
  },
];

function Brand() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-white">
        <Store className="size-4" />
      </div>

      <span className="text-lg font-semibold tracking-tight">
        KontaBooks
      </span>
    </Link>
  );
}

// Public navigation.
function LandingHeader() {
  return (
    <header className="border-b border-border bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Brand />

        <div className="flex items-center gap-5">
          <Link
            to="/login"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>

          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Get Started
            <ArrowRight className="hidden size-4 sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}

// Static dashboard preview for prospective customers.
function DashboardPreview() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06),0_24px_60px_-20px_rgba(15,23,42,0.22)]">
        <div className="flex min-h-[600px]">
          {/* Sidebar */}
          <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-white px-3 py-5 lg:flex">
            <div className="mb-6 flex items-center gap-2.5 px-3">
              <div className="flex size-7 items-center justify-center rounded-md bg-primary text-white">
                <Store className="size-3.5" />
              </div>

              <span className="text-sm font-semibold tracking-tight">
                Demo Shop
              </span>
            </div>

            <nav className="space-y-0.5">
              {navigation.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-[13px] ${
                      index === 0
                        ? "border-primary bg-primary-light/60 font-semibold text-foreground"
                        : "border-transparent font-medium text-muted-foreground"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </div>
                );
              })}
            </nav>

            <div className="mt-auto flex items-center gap-3 border-t border-border px-3 pt-4">
              <div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                DS
              </div>

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">Demo Shop</p>

                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  Owner
                </p>
              </div>
            </div>
          </aside>

          {/* Content */}
          <div className="min-w-0 flex-1 bg-background p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  Overview
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  Your business at a glance
                </p>
              </div>

              <div className="rounded-control border border-border bg-white px-3 py-1.5 text-xs font-medium">
                Last 7 days
              </div>
            </div>

            {/* Metrics, one ruled strip */}
            <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-card border border-border bg-white xl:grid-cols-4">
              {metrics.map((metric, index) => (
                <div
                  key={metric.label}
                  className={`min-w-0 p-4 ${
                    index % 2 === 1 ? "border-l border-border" : ""
                  } ${index > 1 ? "border-t border-border" : ""} ${
                    index > 0 ? "xl:border-l" : ""
                  } xl:border-t-0`}
                >
                  <p className="text-xs text-muted-foreground">
                    {metric.label}
                  </p>

                  <p className="mt-1.5 text-base font-semibold tracking-tight tabular-nums sm:text-xl">
                    {metric.value}
                  </p>

                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {metric.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_240px]">
              {/* Chart */}
              <div className="min-w-0 rounded-card border border-border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">
                      Sales performance
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Sales and gross profit over time
                    </p>
                  </div>

                  <div className="flex gap-4 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="h-0.5 w-3 rounded bg-primary" />
                      Sales
                    </span>

                    <span className="flex items-center gap-1.5">
                      <span className="h-0.5 w-3 rounded bg-slate-400" />
                      Profit
                    </span>
                  </div>
                </div>

                <div className="mt-5 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={salesData}
                      margin={{ top: 5, right: 8, bottom: 0, left: -15 }}
                    >
                      <defs>
                        <linearGradient
                          id="previewSalesGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#047857"
                            stopOpacity={0.14}
                          />

                          <stop
                            offset="100%"
                            stopColor="#047857"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        vertical={false}
                        stroke="#e5e7eb"
                        strokeDasharray="2 4"
                      />

                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                      />

                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: "#64748b" }}
                        tickFormatter={(value) =>
                          value >= 1000 ? `${value / 1000}k` : value
                        }
                      />

                      <Tooltip
                        formatter={(value, name) => [
                          `GH₵ ${Number(value).toLocaleString()}`,
                          name === "sales" ? "Sales" : "Profit",
                        ]}
                        contentStyle={{
                          borderRadius: 8,
                          borderColor: "#e5e7eb",
                          fontSize: 12,
                        }}
                      />

                      <Area
                        type="monotone"
                        dataKey="sales"
                        stroke="#047857"
                        strokeWidth={2}
                        fill="url(#previewSalesGradient)"
                        isAnimationActive={false}
                      />

                      <Area
                        type="monotone"
                        dataKey="profit"
                        stroke="#94a3b8"
                        strokeWidth={1.5}
                        fill="none"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Balances */}
              <div className="rounded-card border border-border bg-white p-4 sm:p-5">
                <h3 className="text-sm font-semibold">Debt summary</h3>

                <div className="mt-5">
                  <p className="text-xs text-muted-foreground">
                    Customers owe you
                  </p>

                  <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
                    GH₵ 2,450.00
                  </p>

                  <p className="mt-1 text-[11px] text-muted-foreground">
                    3 customers
                  </p>
                </div>

                <div className="mt-5 border-t border-border pt-5">
                  <p className="text-xs text-muted-foreground">
                    You owe suppliers
                  </p>

                  <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
                    GH₵ 1,800.00
                  </p>

                  <p className="mt-1 text-[11px] text-muted-foreground">
                    2 suppliers
                  </p>
                </div>
              </div>
            </div>

            {/* Recent sales */}
            <div className="mt-4 rounded-card border border-border bg-white">
              <div className="px-4 py-4 sm:px-5">
                <h3 className="text-sm font-semibold">Recent sales</h3>

                <p className="mt-1 text-xs text-muted-foreground">
                  Latest recorded transactions
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="border-y border-border bg-muted/50 text-muted-foreground">
                    <tr>
                      {["Sale", "Time", "Items", "Payment", "Amount"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className={`whitespace-nowrap px-4 py-2.5 font-medium ${
                              heading === "Amount" ? "text-right" : ""
                            }`}
                          >
                            {heading}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {recentSales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">
                          {sale.id}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">
                          {sale.time}
                        </td>

                        <td className="px-4 py-3">{sale.summary}</td>

                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {sale.payment}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                          GH₵ {sale.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LandingPage() {
  const prefersReducedMotion = useReducedMotion();
  const container = prefersReducedMotion
    ? reducedMotionRevealVariants
    : staggerContainer;
  const item = prefersReducedMotion
    ? reducedMotionRevealVariants
    : staggerItem;
  const preview = prefersReducedMotion
    ? reducedMotionRevealVariants
    : previewVariants;

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <LandingHeader />

      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-linear-to-b from-white via-slate-50/70 to-white">
          <div className="mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
            {/* Hero content */}
            <motion.div
              className="mx-auto max-w-3xl text-center"
              variants={container}
              initial="hidden"
              animate="visible"
            >
              <motion.h1 variants={item} className="text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-6xl lg:text-7xl">
                Run your shop.
                <span className="mt-1 block text-primary">
                  Know your numbers.
                </span>
              </motion.h1>

              <motion.p variants={item} className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Manage your sales, stock, profits and debts without
                complicated spreadsheets or piles of notebooks. Everything
                your shop needs, in one simple place.
              </motion.p>

              <motion.div variants={item} className="mt-8">
                <Link
                  to="/register"
                  className="inline-flex min-h-13 items-center justify-center gap-3 rounded-control bg-primary px-8 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-primary-hover active:scale-[0.98]"
                >
                  Get Started
                  <ArrowRight className="size-4" />
                </Link>
              </motion.div>

              <motion.div variants={item} className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3">
                {[
                  "No email required",
                  "Easy to use",
                  "Works on your phone",
                ].map((item) => (
                  <span
                    key={item}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  >
                    <Check className="size-4 text-primary" />
                    {item}
                  </span>
                ))}
              </motion.div>
            </motion.div>

            {/* Dashboard showcase */}
            <motion.div
              className="mt-14 sm:mt-16"
              variants={preview}
              initial="hidden"
              whileInView="visible"
              viewport={revealViewport}
            >
              <p className="mb-3 text-center text-xs font-medium text-muted-foreground">
                Dashboard preview · Illustrative data
              </p>
              <DashboardPreview />
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} KontaBooks. All rights reserved.
          </p>

          <p className="text-xs text-muted-foreground">
            Built for businesses in Ghana.
          </p>
        </div>
      </footer>
    </div>
  );
}

export { LandingPage };
export default LandingPage;