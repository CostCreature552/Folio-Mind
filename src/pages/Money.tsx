import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  ShieldCheck,
  FlaskConical,
  Check,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import PayoffCurve from "@/components/money/PayoffCurve";
import type { PayoffPoint } from "@/components/money/PayoffCurve";
import CashflowBars from "@/components/money/CashflowBars";
import type { CashflowMonth, SeriesKey } from "@/components/money/CashflowBars";
import SavingsRateGauge from "@/components/money/SavingsRateGauge";
import WhatIfSlider from "@/components/money/WhatIfSlider";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const AED = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;

/* --------------------------- design fallbacks --------------------------- */
const FALLBACK_VERDICT = {
  headline: "Pay off Loan X (AED 12,400 @ 6.9%) before next month's investment.",
  rationale:
    "A guaranteed 6.9% beats an uncertain 8% — Sharpe-adjusted (5.6%), it's not close.",
  guaranteedReturnPct: 6.9,
  expectedInvestReturnPct: 8,
  sharpeAdjustedInvestPct: 5.6,
  aheadByMonth24Aed: 1180,
  redirectNote: "Post-payoff, AED 2,500/mo redirects to VWO/EM per recommendation #60.",
  recRef: "rec #58 · score 88 · fixed-income/cash calls 91%",
};

const FALLBACK_PLAN = {
  monthsToDebtFree: 5,
  interestOnPlanAed: 187,
  interestOnMinimumsAed: 419,
  interestSavedAed: 232,
  monthsOnMinimums: 54,
  monthlyBudgetAed: 2500,
  milestones: [
    { month: 0, balanceAed: 12400 },
    { month: 2, balanceAed: 7558 },
    { month: 4, balanceAed: 2634 },
    { month: 5, balanceAed: 0 },
  ],
  methodNote: "Avalanche = snowball here — one loan. With 3+ debts the methods diverge.",
};

function fallbackComparison(): PayoffPoint[] {
  const out: PayoffPoint[] = [];
  for (let m = 0; m <= 24; m++) {
    const t = m / 24;
    const gap = Math.round(1180 * Math.pow(t, 0.9));
    const invest = Math.round(3800 * m * (1 + 0.0067 * m));
    out.push({ month: m, investPathAed: invest, payoffPathAed: invest + gap, gapAed: gap });
  }
  return out;
}

const BASE_EXPENSES: { name: string; amount: number }[] = [
  { name: "Rent", amount: 3100 },
  { name: "Food & dining", amount: 1350 },
  { name: "Discretionary", amount: 1100 },
  { name: "Family support", amount: 900 },
  { name: "Transport", amount: 620 },
  { name: "Utilities & phone", amount: 540 },
  { name: "Insurance", amount: 380 },
  { name: "Subscriptions", amount: 210 },
];

function fallbackSummary(salaryDeltaPct = 0, rentDeltaPct = 0) {
  const income = Math.round(12000 * (1 + salaryDeltaPct / 100));
  const expenses = BASE_EXPENSES.map((e) =>
    e.name === "Rent" ? { ...e, amount: Math.round(e.amount * (1 + rentDeltaPct / 100)) } : e,
  );
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const surplus = income - expenseTotal;
  const rate = Math.round((surplus / income) * 1000) / 10;
  return {
    incomeAedMonthly: income,
    expensesAedMonthly: expenseTotal,
    surplusAedMonthly: surplus,
    savingsRatePct: rate,
    targetPct: 40,
    targetHit: rate >= 40,
    projected12mSurplusAed: surplus * 12,
    gapToTargetPp: Math.round((40 - rate) * 10) / 10,
    categories: expenses
      .map((e) => ({ name: e.name, amountAed: e.amount, pct: Math.round((e.amount / expenseTotal) * 100) }))
      .sort((a, b) => b.amountAed - a.amountAed),
  };
}

function fallbackMonths(summary = fallbackSummary()): CashflowMonth[] {
  const months = [
    "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
    "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09",
  ];
  return months.map((month, i) => {
    const expenses =
      month === "2026-03" ? summary.expensesAedMonthly + 380 : summary.expensesAedMonthly;
    const income = summary.incomeAedMonthly;
    return {
      month,
      forecast: i >= 6,
      incomeAed: income,
      expensesAed: expenses,
      surplusAed: income - expenses,
      savingsRatePct: Math.round(((income - expenses) / income) * 1000) / 10,
    };
  });
}

/* ------------------------------ skeletons ------------------------------- */
function CardSkeleton({ h = "h-[240px]" }: { h?: string }) {
  return <div className={cn("fm-card animate-pulse bg-ink-800/40", h)} />;
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[1280px] space-y-6 p-8">
      <CardSkeleton h="h-[96px]" />
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-5 space-y-6">
          <CardSkeleton h="h-[280px]" />
          <CardSkeleton h="h-[260px]" />
        </div>
        <div className="col-span-7">
          <CardSkeleton h="h-[420px]" />
        </div>
      </div>
      <CardSkeleton h="h-[360px]" />
    </div>
  );
}

/* ------------------------------ count-up -------------------------------- */
function CountUp({ value, prefix = "AED ", duration = 0.9 }: { value: number; prefix?: string; duration?: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString("en-US")}
    </span>
  );
}

/* --------------------------------- page ---------------------------------- */
export default function Money() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const enabled = { enabled: isAuthenticated, retry: false };

  /* -------------------------------- data --------------------------------- */
  const debtsQuery = trpc.money.debts.useQuery(undefined, enabled);
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const payoffQuery = trpc.money.payoff.useQuery(
    { strategy, monthlyAed: 2500 },
    enabled,
  );
  const cashflowQuery = trpc.money.cashflow.useQuery(undefined, enabled);

  const verdict = debtsQuery.data?.standingAdvice ?? payoffQuery.data?.verdict ?? FALLBACK_VERDICT;
  const plan = payoffQuery.data?.plan ?? FALLBACK_PLAN;
  const comparison: PayoffPoint[] = payoffQuery.data?.comparison ?? fallbackComparison();

  const baseSummary = cashflowQuery.data?.summary ?? fallbackSummary();
  const months: CashflowMonth[] = cashflowQuery.data?.months ?? fallbackMonths();
  const allocation = cashflowQuery.data?.allocation ?? {
    investmentsAedMonthly: 3000,
    efTopUpAedMonthly: 800,
    committeeHint:
      "Committee suggests EF top-up → AED 1,200 until emergency fund reaches 6 months (currently 4.2).",
  };

  /* ------------------------------ what-if -------------------------------- */
  const [salary, setSalary] = useState(0);
  const [rent, setRent] = useState(0);
  const [committed, setCommitted] = useState({ salaryDeltaPct: 0, rentDeltaPct: 0 });
  useEffect(() => {
    const t = setTimeout(
      () => setCommitted({ salaryDeltaPct: salary, rentDeltaPct: rent }),
      300,
    );
    return () => clearTimeout(t);
  }, [salary, rent]);
  const whatIfQuery = trpc.money.whatIf.useQuery(committed, enabled);
  const whatIf = whatIfQuery.data ?? fallbackSummary(salary, rent);

  /* ------------------------------ ui state ------------------------------- */
  const [series, setSeries] = useState<SeriesKey | null>(null);
  const [efApplied, setEfApplied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const loading =
    authLoading ||
    (isAuthenticated && debtsQuery.isLoading && cashflowQuery.isLoading);

  const efMonthly = efApplied ? 1200 : allocation.efTopUpAedMonthly;
  const investMonthly = efApplied
    ? allocation.investmentsAedMonthly - 400
    : allocation.investmentsAedMonthly;
  const surplusTotal = investMonthly + efMonthly;

  const categories = baseSummary.categories;

  if (loading) return <PageSkeleton />;

  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto mt-16 max-w-md p-8 text-center">
        <p className="fm-eyebrow">Money</p>
        <p className="mt-3 text-[15px] text-ink-400">
          Sign in to load your debt strategy and cash-flow forecast.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-5 inline-block rounded-md border border-brass/40 px-4 py-2 text-[13px] font-medium text-brass transition-colors hover:bg-brass/10"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 p-8">
      {/* -------------------- Section 1 — header + banner -------------------- */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="font-serif text-[34px] leading-tight text-ink-100">Money</h1>
            <p className="mt-1 text-[13px] text-ink-500">
              Debt and cash flow — the foundation under the portfolio.
            </p>
          </div>
          <div className="flex gap-5 text-[13px] font-medium text-brass">
            <a href="#debt" className="transition-colors hover:text-brass-soft">Debt strategy</a>
            <a href="#cashflow" className="transition-colors hover:text-brass-soft">Cash flow</a>
          </div>
        </div>

        {/* standing advice banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="fm-card relative mt-5 overflow-hidden p-5 pl-6"
        >
          {/* brass rail — draws top→bottom first */}
          <motion.span
            className="absolute left-0 top-0 h-full w-[2px] bg-brass"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
            style={{ transformOrigin: "top" }}
          />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex max-w-[640px] gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brass" />
              <div>
                <p className="text-[15px] font-semibold text-ink-100">Committee standing advice</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-400">
                  <span className="text-ink-100">{verdict.headline}</span> {verdict.rationale}
                </p>
                <p className="mt-2 text-[12px] text-ink-500">
                  Origin: Phase 1 recommendation ③ → see <Link to="/accuracy" className="text-brass hover:text-brass-soft">/accuracy</Link> for its track record.
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className="rounded-full border border-brass/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-brass">
                Active since Feb
              </span>
              <span className="fm-mono text-[12px] text-ink-500">
                {verdict.recRef.replace("fixed-income/cash calls", "accuracy context: fixed-income/cash calls")}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ------------------------ Section 2 — Debt --------------------------- */}
      <section id="debt">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="fm-eyebrow">Debt strategy</h2>
          {/* avalanche / snowball toggle */}
          <div className="flex rounded-[10px] border border-hairline bg-ink-800 p-0.5">
            {(["avalanche", "snowball"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStrategy(s)}
                className={cn(
                  "rounded-[8px] px-3 py-1.5 text-[12px] font-medium capitalize transition-all duration-200",
                  strategy === s
                    ? "border border-brass/60 text-brass"
                    : "border border-transparent text-ink-500 hover:text-ink-400",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* left: loan + plan cards */}
          <div className="space-y-6 lg:col-span-5">
            {/* loan card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, ease: EASE }}
              className="fm-card relative overflow-hidden p-5 pl-6"
            >
              <span className="absolute left-0 top-0 h-full w-[2px] bg-signal-down" />
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4 text-ink-400" />
                <h3 className="text-[15px] font-semibold text-ink-100">Loan X</h3>
                <span className="rounded-full border border-signal-down/50 px-2 py-0.5 fm-mono text-[10px] text-signal-down">
                  6.9% APR
                </span>
              </div>
              <p className="mt-4 font-serif text-[40px] leading-none text-ink-100">
                <CountUp value={12400} />
              </p>
              <p className="mt-1 text-[12px] text-ink-500">remaining principal</p>
              <div className="mt-4 space-y-1.5 fm-mono text-[13px]">
                {[
                  ["Minimum payment", "AED 250/mo", "text-ink-400"],
                  ["Months left on minimums", String(plan.monthsOnMinimums), "text-ink-400"],
                  ["Interest if minimums", AED(plan.interestOnMinimumsAed), "text-signal-down"],
                  ["Interest on plan", AED(plan.interestOnPlanAed), "text-ink-400"],
                ].map(([k, v, c]) => (
                  <div key={k} className="flex justify-between">
                    <span className="font-sans text-ink-500">{k}</span>
                    <span className={c}>{v}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-hairline pt-1.5">
                  <span className="font-sans text-ink-500">Interest saved</span>
                  <span className="font-semibold text-signal-up">{AED(plan.interestSavedAed)}</span>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-[11px] text-ink-500">
                  <span>34% paid since origination</span>
                  <span className="fm-mono">34%</span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink-700">
                  <motion.div
                    className="h-full rounded-full bg-brass"
                    initial={{ width: 0 }}
                    whileInView={{ width: "34%" }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: EASE }}
                  />
                </div>
              </div>
            </motion.div>

            {/* payoff plan card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
              className="fm-card p-5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-[15px] font-semibold text-ink-100">
                  The plan — AED {plan.monthlyBudgetAed.toLocaleString("en-US")}/mo
                </h3>
                <span className="rounded-full border border-signal-up/50 px-2 py-0.5 text-[10px] font-medium text-signal-up">
                  debt-free in {plan.monthsToDebtFree} months
                </span>
              </div>
              {/* milestone rail */}
              <div className="relative mt-5 space-y-4 pl-5">
                <span className="absolute bottom-1 left-[5px] top-1 w-px bg-ink-700" />
                {[
                  { label: "Now", value: AED(plan.milestones[0]?.balanceAed ?? 12400), done: true, tip: "Starting balance" },
                  { label: "Month 2", value: AED(plan.milestones[1]?.balanceAed ?? 7558), done: false, tip: "AED 2,500 on the 1st · interest AED 71 this month" },
                  { label: "Month 4", value: AED(plan.milestones[2]?.balanceAed ?? 2634), done: false, tip: "AED 2,500 on the 1st · interest AED 22 this month" },
                  { label: "Month 5", value: `${AED(0)} — debt-free`, done: false, final: true, tip: "Final payment clears the loan" },
                ].map((m, i) => (
                  <motion.div
                    key={m.label}
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.3 + i * 0.08, ease: EASE }}
                    className="group relative flex items-baseline justify-between"
                    title={m.tip}
                  >
                    <span
                      className={cn(
                        "absolute -left-5 top-1 h-[11px] w-[11px] rounded-full border-2 border-ink-900",
                        m.final ? "bg-signal-up" : m.done ? "bg-signal-up" : "bg-brass",
                      )}
                    />
                    <span className={cn("text-[13px]", m.final ? "font-semibold text-signal-up" : "text-ink-400")}>
                      {m.label}
                    </span>
                    <span className={cn("fm-mono text-[13px]", m.final ? "font-semibold text-signal-up" : "text-ink-100")}>
                      {m.value}
                    </span>
                  </motion.div>
                ))}
                <p className="text-[12px] text-ink-500">
                  Month 6+ · AED 2,500/mo redirects to VWO/EM per rec #60.
                </p>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={strategy}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 border-t border-hairline pt-3 text-[12px] text-ink-400"
                >
                  {plan.methodNote} Identical with a single loan ({AED(plan.interestSavedAed)} either way).
                </motion.p>
              </AnimatePresence>
              <Link
                to="/life"
                className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-brass transition-colors hover:text-brass-soft"
              >
                Simulate in Life Simulator <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          </div>

          {/* right: payoff-vs-invest card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
            className="fm-card p-6 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-ink-100">Pay off first vs invest instead</h3>
              <div className="flex gap-4 text-[11px]">
                <span className="flex items-center gap-1.5 text-ink-400">
                  <span className="h-0.5 w-4 bg-signal-up" /> Pay off Loan X first
                </span>
                <span className="flex items-center gap-1.5 text-ink-400">
                  <span className="h-0 w-4 border-t-2 border-dashed border-brass-soft" /> Invest instead, pay minimums (expected ~8%)
                </span>
              </div>
            </div>
            <div className="mt-4">
              <PayoffCurve data={comparison} />
            </div>
            <div className="mt-4 border-t border-hairline pt-3">
              <p className="text-[13px] text-ink-400">
                Certainty-adjusted, the loan costs you more than the market is likely to pay you.
                Payoff is {AED(verdict.aheadByMonth24Aed)} ahead by month 24. The committee's standing
                advice stands.{" "}
                <span
                  className="cursor-help text-confidence-blue"
                  title={`${verdict.expectedInvestReturnPct}% expected · 14.2% vol · Sharpe 1.34`}
                >
                  How we compute expected return →
                </span>
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------------- Section 3 — Cash flow ------------------------ */}
      <section id="cashflow">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="fm-eyebrow">Cash-flow forecast — next 12 months</h2>
          <div className="flex gap-1.5">
            {(
              [
                ["income", "Income"],
                ["expenses", "Expenses"],
                ["surplus", "Surplus"],
                ["rate", "Savings rate"],
              ] as [SeriesKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSeries(series === key ? null : key)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-200",
                  series === key
                    ? "border-brass/60 text-brass"
                    : "border-hairline text-ink-500 hover:text-ink-400",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.6, ease: EASE }}
            className="fm-card p-6 lg:col-span-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-ink-100">Income vs expenses</h3>
              <span className="text-[11px] text-ink-500">personal view</span>
            </div>
            <div className="mt-3">
              <CashflowBars months={months} active={series} />
            </div>
            <p className="mt-3 text-[11px] text-ink-500">
              Expenses carry 5% annual inflation from Jul 2026 · income step +15% modeled only via what-if.
            </p>
          </motion.div>

          <div className="space-y-6 lg:col-span-4">
            {/* gauge */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, delay: 0.06, ease: EASE }}
              className="fm-card flex flex-col items-center p-5"
            >
              <SavingsRateGauge
                valuePct={whatIf.savingsRatePct}
                targetPct={baseSummary.targetPct}
              />
              {whatIf.gapToTargetPp > 0 ? (
                <p className="mt-3 text-[12px] text-amber">
                  −{whatIf.gapToTargetPp}pp — closing it = +AED 1,080/mo to goals
                </p>
              ) : (
                <p className="mt-3 text-[12px] text-signal-up">Target reached — 40% savings rate.</p>
              )}
            </motion.div>

            {/* surplus projection */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, delay: 0.12, ease: EASE }}
              className="fm-card p-5"
            >
              <p className="fm-mono text-[28px] text-signal-up">
                <CountUp value={baseSummary.projected12mSurplusAed} />
              </p>
              <p className="mt-1 text-[12px] text-ink-500">projected 12-month surplus</p>
              {/* allocation stacked bar */}
              <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">
                <motion.div
                  className="bg-brass"
                  animate={{ width: `${(investMonthly / surplusTotal) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
                <motion.div
                  className="bg-amber"
                  animate={{ width: `${(efMonthly / surplusTotal) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <div className="mt-3 space-y-1.5 fm-mono text-[13px]">
                <div className="flex justify-between">
                  <span className="flex items-center gap-2 font-sans text-ink-400">
                    <span className="h-2 w-2 rounded-full bg-brass" /> Investments
                  </span>
                  <span className="text-ink-100">
                    {AED(investMonthly)}/mo ({Math.round((investMonthly / surplusTotal) * 100)}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center gap-2 font-sans text-ink-400">
                    <span className="h-2 w-2 rounded-full bg-amber" /> EF top-up
                  </span>
                  <span className="text-ink-100">
                    {AED(efMonthly)}/mo ({Math.round((efMonthly / surplusTotal) * 100)}%)
                  </span>
                </div>
              </div>
              <div className="mt-4 border-l-2 border-brass/60 pl-3">
                <p className="text-[13px] text-ink-400">{allocation.committeeHint}</p>
                {efApplied ? (
                  <span className="mt-2 inline-flex items-center gap-2 text-[12px] text-signal-up">
                    applied
                    <button
                      onClick={() => setEfApplied(false)}
                      className="text-ink-500 underline hover:text-ink-400"
                    >
                      undo
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setEfApplied(true);
                      setToast("Life Simulator updated");
                    }}
                    className="mt-2 rounded-md border border-hairline px-2.5 py-1 text-[12px] font-medium text-brass transition-colors hover:border-brass/50 hover:bg-brass/10"
                  >
                    Apply
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ----------------- Section 4 — expenses + what-if -------------------- */}
      <section>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* recurring expenses */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.6, ease: EASE }}
            className="fm-card p-6 lg:col-span-6"
          >
            <SectionHeader title={`Where ${AED(baseSummary.expensesAedMonthly)} goes`} />
            <div className="space-y-3">
              {categories.map((c, i) => (
                <div key={c.name} className="group" title="6-month trend stable">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[13px] text-ink-100">{c.name}</span>
                    <span className="fm-mono text-[13px] text-ink-100">
                      {c.amountAed.toLocaleString("en-US")}
                      <span className="ml-2 text-[11px] text-ink-500">{c.pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-800">
                    <motion.div
                      className="h-full rounded-full bg-signal-down/60 transition-colors group-hover:bg-signal-down/80"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${c.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: i * 0.05, ease: EASE }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-hairline pt-3 text-[12px] text-ink-500">
              Discretionary is the lever — −AED 300/mo here closes a third of the savings-rate gap.
            </p>
          </motion.div>

          {/* what-if lab */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
            className="fm-card p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-brass" />
                <h2 className="fm-eyebrow">What-if lab</h2>
              </div>
              {(salary !== 0 || rent !== 0) && (
                <button
                  onClick={() => {
                    setSalary(0);
                    setRent(0);
                  }}
                  className="rounded-md border border-hairline px-2.5 py-1 text-[12px] text-ink-400 transition-colors hover:text-ink-100"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="mt-5 space-y-5">
              <WhatIfSlider
                label="Salary"
                value={salary}
                min={0}
                max={25}
                detent={15}
                onChange={setSalary}
              />
              <WhatIfSlider
                label="Rent"
                value={rent}
                min={0}
                max={20}
                detent={10}
                onChange={setRent}
              />
            </div>
            {/* live result panel */}
            <div className="mt-6 space-y-2 rounded-[12px] border border-hairline bg-ink-800 p-4">
              <div className="flex justify-between fm-mono text-[13px]">
                <span className="font-sans text-ink-500">New surplus</span>
                <motion.span
                  key={whatIf.surplusAedMonthly}
                  initial={{ opacity: 0.3 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="text-signal-up"
                >
                  {AED(whatIf.surplusAedMonthly)}/mo
                </motion.span>
              </div>
              <div className="flex items-center justify-between fm-mono text-[13px]">
                <span className="font-sans text-ink-500">New savings rate</span>
                <span className="flex items-center gap-2">
                  <motion.span
                    key={whatIf.savingsRatePct}
                    initial={{ opacity: 0.3 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="text-ink-100"
                  >
                    {whatIf.savingsRatePct}%
                  </motion.span>
                  <AnimatePresence>
                    {whatIf.targetHit && (
                      <motion.span
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-full border border-signal-up/50 px-2 py-0.5 text-[10px] font-medium text-signal-up"
                      >
                        target hit
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </div>
              <div className="flex justify-between fm-mono text-[13px]">
                <span className="font-sans text-ink-500">Projected 12m surplus</span>
                <span className="text-ink-100">{AED(whatIf.projected12mSurplusAed)}</span>
              </div>
            </div>
            <p className="mt-3 text-[13px] text-ink-400">
              Both together: salary +15% absorbs rent +10% and still beats the 40% target.
            </p>
          </motion.div>
        </div>
      </section>

      {/* --------------------- Section 5 — cross-links ----------------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { to: "/life", title: "Debt-free changes retirement math → Life Simulator", caption: "Add the payoff as a life event." },
          { to: "/goals", title: "EF target lives in → Goals", caption: "4.2 of 6 months funded." },
          { to: "/portfolio", title: "Surplus feeds → Portfolio recommendations", caption: "AED 3,000/mo investment budget." },
        ].map((l, i) => (
          <motion.div
            key={l.to}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
          >
            <Link
              to={l.to}
              className="group flex h-full flex-col rounded-[12px] border border-hairline p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
            >
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink-100">
                {l.title}
                <ArrowRight className="h-3.5 w-3.5 text-brass transition-transform duration-200 group-hover:translate-x-1" />
              </span>
              <span className="mt-1 text-[12px] text-ink-500">{l.caption}</span>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-[12px] border border-brass/40 bg-ink-900 px-4 py-3 shadow-card"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brass/15">
              <Check className="h-3 w-3 text-brass" />
            </span>
            <p className="text-[13px] font-medium text-ink-100">{toast}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
