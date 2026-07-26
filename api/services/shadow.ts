/**
 * Phase 3 — Shadow Portfolio service.
 *
 * Deterministic comparison of the user's realized performance vs the AI
 * shadow portfolio, with full gap attribution and accountability data.
 * All numbers follow design-p3.md §4 (Shadow Portfolio) exactly.
 * Pure functions only — NO LLM, NO randomness.
 */

/* ------------------------------------------------------------------ */
/* Headline comparison (design-p3 §4)                                   */
/* ------------------------------------------------------------------ */

export const SHADOW_COMPARISON = {
  userReturnPct: 14.2,
  aiReturnPct: 18.9,
  gapPp: 4.7,
  gapAed: 17_300,
  since: "2024-01",
  sinceLabel: "Jan 2024",
  months: 15,
  portfolioAed: 368_200,
  virtualValueAed: 412_850,
  cashAed: 44_650,
  tradesExecuted: 41,
  recsIssued: 64,
  ytd: { userReturnPct: 6.1, aiReturnPct: 8.3, gapPp: 2.2 },
  caption: "Not a scoreboard — an audit.",
} as const;

export function getComparison() {
  return {
    user_return_pct: SHADOW_COMPARISON.userReturnPct,
    ai_return_pct: SHADOW_COMPARISON.aiReturnPct,
    gap_pp: SHADOW_COMPARISON.gapPp,
    gap_aed: SHADOW_COMPARISON.gapAed,
    since: SHADOW_COMPARISON.since,
    since_label: SHADOW_COMPARISON.sinceLabel,
    months: SHADOW_COMPARISON.months,
    portfolio_aed: SHADOW_COMPARISON.portfolioAed,
    virtual_value_aed: SHADOW_COMPARISON.virtualValueAed,
    cash_aed: SHADOW_COMPARISON.cashAed,
    trades_executed: SHADOW_COMPARISON.tradesExecuted,
    recs_issued: SHADOW_COMPARISON.recsIssued,
    ytd: SHADOW_COMPARISON.ytd,
  };
}

/* ------------------------------------------------------------------ */
/* Gap attribution waterfall (design-p3 §4 / shadow.md §4)              */
/* Steps sum exactly to the 4.7pp gap: 14.2 + steps = 18.9.             */
/* ------------------------------------------------------------------ */

export type AttributionStep = {
  key: string;
  label: string;
  contributionPp: number; // waterfall step (positive = toward AI total)
  direction: "widened" | "narrowed" | "neutral"; // vs the user
  sublabel: string;
  aed?: number;
  evidenceLink?: string;
};

export const ATTRIBUTION_STEPS: AttributionStep[] = [
  {
    key: "missed_nvda_reduce",
    label: "Missed NVDA reduce call",
    contributionPp: 2.1,
    direction: "widened",
    sublabel: "March · held 60 sh vs trim to 30",
    aed: 9_400,
    evidenceLink: "/accuracy — NVDA MISSED-CALL case",
  },
  {
    key: "held_cash_longer",
    label: "Held cash longer than advised",
    contributionPp: 1.4,
    direction: "widened",
    sublabel: "Apr–Jun · avg cash 21% vs advised 12%",
  },
  {
    key: "healthcare_etf",
    label: "Bought Healthcare ETF (XLV) — AI didn't rate it",
    contributionPp: 0.8,
    direction: "narrowed",
    sublabel: "Feb · your call worked",
  },
  {
    key: "timing",
    label: "Timing differences (DCA vs lump entries)",
    contributionPp: 0.4,
    direction: "narrowed",
    sublabel: "DCA entries beat lump sums, Jul + Sep",
  },
  {
    key: "fees_rounding",
    label: "Fees/rounding",
    contributionPp: -0.0,
    direction: "neutral",
    sublabel: "neutral",
  },
];

export function attribution() {
  const start = SHADOW_COMPARISON.userReturnPct;
  const end = SHADOW_COMPARISON.aiReturnPct;
  const sum = round1(ATTRIBUTION_STEPS.reduce((s, x) => s + x.contributionPp, 0));
  return {
    start_user_pct: start,
    steps: ATTRIBUTION_STEPS,
    end_ai_pct: end,
    sum_pp: sum,
    gap_pp: round1(end - start),
    caption: "Two of five factors are in your favor. The gap is mostly one decision.",
  };
}

/* ------------------------------------------------------------------ */
/* Where the AI was wrong too (shadow.md §5) — total −2.3pp             */
/* ------------------------------------------------------------------ */

export const AI_MISTAKES = [
  { key: "smallcap_rotation", label: "Feb — small-cap rotation call lost −3.1% virtual in 6 weeks", costPp: -0.9, shared: false },
  { key: "em_drawdown", label: "May — shadow held EM through the drawdown with you", costPp: -0.8, shared: true },
  { key: "gold_underweight", label: "2024 — gold underweight call lagged the metal's run", costPp: -0.6, shared: false },
] as const;

export function aiMistakes() {
  const total = round1(AI_MISTAKES.reduce((s, m) => s + m.costPp, 0));
  return {
    mistakes: AI_MISTAKES,
    total_pp: total, // −2.3
    caption:
      "AI mistakes cost the shadow 2.3pp. Without them the gap would be +7.0pp — and without your two good calls it would be +5.9pp. The honest number is +4.7pp.",
    footer: "Accountability runs both ways.",
  };
}

/* ------------------------------------------------------------------ */
/* Monthly series — Jan 2024 → Mar 2025 (15 months).                    */
/* Monthly returns sum exactly to +14.2 (user) / +18.9 (AI);            */
/* running gap matches design-p3 §4: 0.0 … +4.7pp.                      */
/* ------------------------------------------------------------------ */

export type MonthlyPoint = {
  month: string; // YYYY-MM
  userReturnPct: number; // monthly
  aiReturnPct: number; // monthly
  gapPp: number; // running gap (cumulative AI − user)
  story?: string;
};

export const MONTHLY: MonthlyPoint[] = [
  { month: "2024-01", userReturnPct: 0.9, aiReturnPct: 0.9, gapPp: 0.0 },
  { month: "2024-02", userReturnPct: 1.2, aiReturnPct: 1.4, gapPp: 0.2, story: "Feb — you bought XLV; the AI didn't rate it (your win)." },
  { month: "2024-03", userReturnPct: 0.4, aiReturnPct: 0.7, gapPp: 0.5, story: "Mar — AI said trim NVDA; you held." },
  { month: "2024-04", userReturnPct: -0.8, aiReturnPct: -0.4, gapPp: 0.9, story: "Apr — AI deployed cash to 12%; you held 21%." },
  { month: "2024-05", userReturnPct: -3.8, aiReturnPct: -3.8, gapPp: 1.1, story: "May — shared drawdown; both −3.8%." },
  { month: "2024-06", userReturnPct: 2.3, aiReturnPct: 2.4, gapPp: 1.0 },
  { month: "2024-07", userReturnPct: 1.7, aiReturnPct: 2.1, gapPp: 1.4, story: "Jul — your DCA beat the AI's lump add (your win)." },
  { month: "2024-08", userReturnPct: 1.5, aiReturnPct: 1.7, gapPp: 1.6 },
  { month: "2024-09", userReturnPct: 1.6, aiReturnPct: 2.0, gapPp: 2.0 },
  { month: "2024-10", userReturnPct: 1.1, aiReturnPct: 1.3, gapPp: 2.2 },
  { month: "2024-11", userReturnPct: 1.5, aiReturnPct: 1.9, gapPp: 2.6 },
  { month: "2024-12", userReturnPct: 1.4, aiReturnPct: 1.9, gapPp: 3.1 },
  { month: "2025-01", userReturnPct: 3.4, aiReturnPct: 4.2, gapPp: 3.9, story: "Jan — AI best month +4.2%: rotated to semis early." },
  { month: "2025-02", userReturnPct: 0.6, aiReturnPct: 1.1, gapPp: 4.4, story: "Feb — AI's small-cap rotation call lost −3.1% virtual; you ignored it (right)." },
  { month: "2025-03", userReturnPct: 1.2, aiReturnPct: 1.5, gapPp: 4.7 },
];

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/** Cumulative dual-line performance series (anchored to 14.2 / 18.9). */
export function performanceSeries() {
  let user = 0;
  let ai = 0;
  return MONTHLY.map((m) => {
    user = round1(user + m.userReturnPct);
    ai = round1(ai + m.aiReturnPct);
    return { month: m.month, userCumulativePct: user, aiCumulativePct: ai, gapPp: m.gapPp };
  });
}

/* ------------------------------------------------------------------ */
/* Divergence moments (design-p3 §4 — 5 total: 3 widened / 2 narrowed)  */
/* ------------------------------------------------------------------ */

export type Divergence = {
  key: string;
  month: string;
  title: string;
  you: string;
  ai: string;
  deltaPp: number | null; // null → agreement (greyed)
  direction: "ai_ahead" | "user_ahead" | "agreement";
  link?: string;
};

export const DIVERGENCES: Divergence[] = [
  {
    key: "nvda_reduce",
    month: "2024-03",
    title: "Mar 2024 — NVDA reduce call",
    you: "held 60 shares",
    ai: "trimmed to 30",
    deltaPp: 2.1,
    direction: "ai_ahead",
    link: "/accuracy — NVDA MISSED-CALL case (≈ AED 9,400)",
  },
  {
    key: "cash_deployment",
    month: "2024-04",
    title: "Apr 2024 — Cash deployment",
    you: "held 21% cash",
    ai: "deployed to 12%",
    deltaPp: 1.4,
    direction: "ai_ahead",
  },
  {
    key: "xlv_buy",
    month: "2024-02",
    title: "Feb 2024 — XLV Healthcare",
    you: "bought",
    ai: "no position",
    deltaPp: 0.8,
    direction: "user_ahead",
  },
  {
    key: "em_add_timing",
    month: "2024-07",
    title: "Jul 2024 — EM add timing",
    you: "DCA over 3 weeks",
    ai: "lump sum",
    deltaPp: 0.4,
    direction: "user_ahead",
  },
  {
    key: "tsla_avoid",
    month: "2024-01",
    title: "Jan 2024 — TSLA avoid",
    you: "avoided",
    ai: "avoided",
    deltaPp: null,
    direction: "agreement",
  },
];
