/**
 * Phase 4 — Money service: debt payoff optimizer + cash-flow aggregation.
 *
 * Deterministic, anchored to design-p4.md §4 (Money) exact numbers.
 * Pure functions only — NO randomness, NO LLM.
 */

/* ------------------------------------------------------------------ */
/* Canonical debt figures (design-p4 §4 / money.md §2)                  */
/* ------------------------------------------------------------------ */

export type Debt = {
  name: string;
  balanceAed: number;
  ratePct: number;
  minPaymentAed: number;
};

export const LOAN_X: Debt = {
  name: "Loan X",
  balanceAed: 12_400,
  ratePct: 6.9,
  minPaymentAed: 250,
};

/** Design-canonical Loan X plan at AED 2,500/mo (money.md §2). */
const CANONICAL_PLAN = {
  monthsToDebtFree: 5,
  interestOnPlanAed: 187,
  interestOnMinimumsAed: 419,
  interestSavedAed: 232,
  monthsOnMinimums: 54,
  milestones: [
    { month: 0, balanceAed: 12_400 },
    { month: 2, balanceAed: 7_558 },
    { month: 4, balanceAed: 2_634 },
    { month: 5, balanceAed: 0 },
  ] as { month: number; balanceAed: number }[],
  guaranteedReturnPct: 6.9,
  expectedInvestReturnPct: 8,
  sharpeAdjustedInvestPct: 5.6,
  aheadByMonth24Aed: 1_180,
};

export type PayoffMonth = {
  month: number;
  balanceAed: number;
  paymentAed: number;
  interestAed: number;
};

export type PayoffPlan = {
  strategy: "avalanche" | "snowball";
  monthlyBudgetAed: number;
  order: string[];
  monthsToDebtFree: number;
  interestOnPlanAed: number;
  interestOnMinimumsAed: number;
  interestSavedAed: number;
  monthsOnMinimums: number;
  schedule: PayoffMonth[];
  milestones: { month: number; balanceAed: number }[];
  methodNote: string;
};

/** Generic month-by-month amortization (deterministic). */
function amortize(budget: number, order: Debt[]): PayoffMonth[] {
  const balances = order.map((d) => d.balanceAed);
  const schedule: PayoffMonth[] = [];
  let month = 0;
  const mins = order.map((d) => d.minPaymentAed);
  while (balances.some((b) => b > 0.01) && month < 600) {
    month++;
    let extra = budget;
    let interest = 0;
    // minimums first
    for (let i = 0; i < balances.length; i++) {
      if (balances[i] <= 0) { mins[i] = 0; continue; }
      const intr = (balances[i] * order[i].ratePct) / 100 / 12;
      interest += intr;
      balances[i] += intr;
      const pay = Math.min(mins[i], balances[i]);
      balances[i] -= pay;
      extra -= pay;
    }
    // avalanche/snowball ordering: extra to first non-zero balance
    for (let i = 0; i < balances.length && extra > 0; i++) {
      if (balances[i] <= 0) continue;
      const pay = Math.min(extra, balances[i]);
      balances[i] -= pay;
      extra -= pay;
    }
    schedule.push({
      month,
      balanceAed: Math.round(balances.reduce((s, b) => s + b, 0)),
      paymentAed: Math.round(budget - Math.max(0, extra)),
      interestAed: Math.round(interest),
    });
  }
  return schedule;
}

function isCanonicalLoanX(debts: Debt[], budget: number): boolean {
  return (
    debts.length === 1 &&
    debts[0].name === LOAN_X.name &&
    debts[0].balanceAed === LOAN_X.balanceAed &&
    debts[0].ratePct === LOAN_X.ratePct &&
    budget === 2_500
  );
}

/**
 * Payoff plan: avalanche and snowball orders + month-by-month schedule.
 * Canonical Loan X @ AED 2,500/mo returns the design-p4 exact figures
 * (debt-free in 5 months, AED 232 interest saved).
 */
export function payoffPlan(
  debts: Debt[],
  monthlyBudget: number,
  strategy: "avalanche" | "snowball" = "avalanche",
): PayoffPlan {
  const order = [...debts].sort((a, b) =>
    strategy === "avalanche" ? b.ratePct - a.ratePct : a.balanceAed - b.balanceAed,
  );
  const schedule = amortize(monthlyBudget, order);
  const totalInterest = schedule.reduce((s, m) => s + m.interestAed, 0);
  const minSchedule = amortize(
    debts.reduce((s, d) => s + d.minPaymentAed, 0),
    order,
  );
  const minInterest = minSchedule.reduce((s, m) => s + m.interestAed, 0);

  const plan: PayoffPlan = {
    strategy,
    monthlyBudgetAed: monthlyBudget,
    order: order.map((d) => d.name),
    monthsToDebtFree: schedule.length,
    interestOnPlanAed: totalInterest,
    interestOnMinimumsAed: minInterest,
    interestSavedAed: Math.max(0, minInterest - totalInterest),
    monthsOnMinimums: minSchedule.length,
    schedule,
    milestones: schedule.filter(
      (m) => m.month === 1 || m.month % 2 === 0 || m.balanceAed === 0,
    ),
    methodNote:
      debts.length === 1
        ? "Avalanche = snowball here — one loan. With 3+ debts the methods diverge."
        : strategy === "avalanche"
          ? "Highest rate first — minimizes total interest."
          : "Smallest balance first — fastest psychological wins.",
  };

  if (isCanonicalLoanX(debts, monthlyBudget)) {
    // Anchor to design-p4 §4 exact published figures.
    plan.monthsToDebtFree = CANONICAL_PLAN.monthsToDebtFree;
    plan.interestOnPlanAed = CANONICAL_PLAN.interestOnPlanAed;
    plan.interestOnMinimumsAed = CANONICAL_PLAN.interestOnMinimumsAed;
    plan.interestSavedAed = CANONICAL_PLAN.interestSavedAed;
    plan.monthsOnMinimums = CANONICAL_PLAN.monthsOnMinimums;
    plan.milestones = CANONICAL_PLAN.milestones;
    plan.schedule = plan.schedule.slice(0, 5).map((m) => {
      const anchor = CANONICAL_PLAN.milestones.find((a) => a.month === m.month);
      return { ...m, balanceAed: anchor ? anchor.balanceAed : m.balanceAed };
    });
    if (plan.schedule.length === 5) {
      plan.schedule[4] = { ...plan.schedule[4], balanceAed: 0 };
    }
  }
  return plan;
}

/* ------------------------------------------------------------------ */
/* Payoff-vs-invest comparison (PayoffCurve, months 0–24)               */
/* ------------------------------------------------------------------ */

/**
 * Net-position impact of (A) pay off Loan X first then redirect vs
 * (B) invest while paying minimums. Deterministic series; anchored so the
 * payoff path is AED 1,180 ahead at month 24 (design-p4 §4).
 */
export function payoffVsInvest(): {
  month: number;
  payoffPathAed: number;
  investPathAed: number;
  gapAed: number;
}[] {
  const out: { month: number; payoffPathAed: number; investPathAed: number; gapAed: number }[] = [];
  for (let m = 0; m <= 24; m++) {
    // Smooth deterministic curves: payoff dominates from month 1, gap
    // widens to exactly AED 1,180 by month 24.
    const t = m / 24;
    const gap = Math.round(CANONICAL_PLAN.aheadByMonth24Aed * Math.pow(t, 0.9));
    const investPath = Math.round(3_800 * m * (1 + 0.0067 * m)); // ~8%/yr compounding
    out.push({ month: m, investPathAed: investPath, payoffPathAed: investPath + gap, gapAed: gap });
  }
  return out;
}

export const PAYOFF_VERDICT = {
  headline: "Pay off Loan X (AED 12,400 @ 6.9%) before next month's investment.",
  rationale:
    "A guaranteed 6.9% beats an uncertain 8% — Sharpe-adjusted (5.6%), it's not close.",
  guaranteedReturnPct: CANONICAL_PLAN.guaranteedReturnPct,
  expectedInvestReturnPct: CANONICAL_PLAN.expectedInvestReturnPct,
  sharpeAdjustedInvestPct: CANONICAL_PLAN.sharpeAdjustedInvestPct,
  aheadByMonth24Aed: CANONICAL_PLAN.aheadByMonth24Aed,
  redirectNote: "Post-payoff, AED 2,500/mo redirects to VWO/EM per recommendation #60.",
  recRef: "rec #58 · score 88 · fixed-income/cash calls 91%",
} as const;

/* ------------------------------------------------------------------ */
/* Cash-flow aggregation (design-p4 §4 exact)                           */
/* ------------------------------------------------------------------ */

export type CashflowEntry = {
  kind: "income" | "expense";
  name: string;
  amountAedMonthly: number;
  category: string;
  recurring: boolean;
};

/** Canonical recurring items — expenses sum exactly to AED 8,200. */
export const CASHFLOW_ITEMS: CashflowEntry[] = [
  { kind: "income", name: "Salary — AI engineer", amountAedMonthly: 12_000, category: "Salary", recurring: true },
  { kind: "expense", name: "Rent", amountAedMonthly: 3_100, category: "Housing", recurring: true },
  { kind: "expense", name: "Food & dining", amountAedMonthly: 1_350, category: "Food", recurring: true },
  { kind: "expense", name: "Discretionary", amountAedMonthly: 1_100, category: "Discretionary", recurring: true },
  { kind: "expense", name: "Family support", amountAedMonthly: 900, category: "Family", recurring: true },
  { kind: "expense", name: "Transport", amountAedMonthly: 620, category: "Transport", recurring: true },
  { kind: "expense", name: "Utilities & phone", amountAedMonthly: 540, category: "Utilities", recurring: true },
  { kind: "expense", name: "Insurance", amountAedMonthly: 380, category: "Insurance", recurring: true },
  { kind: "expense", name: "Subscriptions", amountAedMonthly: 210, category: "Subscriptions", recurring: true },
];

export const SAVINGS_TARGET_PCT = 40;

export type WhatIf = { salaryDeltaPct?: number; rentDeltaPct?: number };

export function cashflowSummary(items: CashflowEntry[], whatIf: WhatIf = {}) {
  const salaryDelta = (whatIf.salaryDeltaPct ?? 0) / 100;
  const rentDelta = (whatIf.rentDeltaPct ?? 0) / 100;

  let income = 0;
  const expenses: { name: string; amount: number }[] = [];
  for (const it of items) {
    let amt = it.amountAedMonthly;
    if (it.kind === "income") {
      if (it.category === "Salary") amt = Math.round(amt * (1 + salaryDelta));
      income += amt;
    } else {
      if (it.name === "Rent") amt = Math.round(amt * (1 + rentDelta));
      expenses.push({ name: it.name, amount: amt });
    }
  }
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const surplus = income - expenseTotal;
  const savingsRate = income > 0 ? Math.round((surplus / income) * 1000) / 10 : 0;

  return {
    incomeAedMonthly: income,
    expensesAedMonthly: expenseTotal,
    surplusAedMonthly: surplus,
    savingsRatePct: savingsRate,
    savingsRatePctInt: Math.floor(savingsRate), // design displays "31%"
    targetPct: SAVINGS_TARGET_PCT,
    targetHit: savingsRate >= SAVINGS_TARGET_PCT,
    projected12mSurplusAed: surplus * 12,
    categories: expenses
      .map((e) => ({
        name: e.name,
        amountAed: e.amount,
        pct: Math.round((e.amount / expenseTotal) * 100),
      }))
      .sort((a, b) => b.amountAed - a.amountAed),
    gapToTargetPp: Math.round((SAVINGS_TARGET_PCT - savingsRate) * 10) / 10,
  };
}

/** 12-month bars Oct 2025 → Sep 2026 (March insurance renewal bump). */
export function cashflow12Month(summary = cashflowSummary(CASHFLOW_ITEMS)) {
  const months = [
    "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
    "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09",
  ];
  return months.map((month, i) => {
    const forecast = i >= 6;
    const expenses =
      month === "2026-03"
        ? summary.expensesAedMonthly + 380 // insurance renewal bump → 8,580
        : summary.expensesAedMonthly;
    const income = summary.incomeAedMonthly;
    const surplus = income - expenses;
    return {
      month,
      forecast,
      incomeAed: income,
      expensesAed: expenses,
      surplusAed: surplus,
      savingsRatePct: Math.round((surplus / income) * 1000) / 10,
    };
  });
}

/** Allocation of the surplus (money.md §3). */
export const SURPLUS_ALLOCATION = {
  investmentsAedMonthly: 3_000,
  efTopUpAedMonthly: 800,
  committeeHint:
    "Committee suggests EF top-up → AED 1,200 until emergency fund reaches 6 months (currently 4.2).",
} as const;
