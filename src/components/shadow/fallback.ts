/**
 * Shadow Portfolio — shared types + design-number fallbacks.
 * Numbers follow design-p3.md §4 / shadow.md exactly; used whenever the
 * tRPC data is unavailable so visuals never render empty.
 */

/* ------------------------------- types ------------------------------- */

export interface ComparisonData {
  user_return_pct: number;
  ai_return_pct: number;
  gap_pp: number;
  gap_aed: number;
  since: string;
  since_label: string;
  months: number;
  portfolio_aed: number;
  virtual_value_aed: number;
  cash_aed: number;
  trades_executed: number;
  recs_issued: number;
  ytd: { userReturnPct: number; aiReturnPct: number; gapPp: number };
}

export interface AttributionStepLike {
  key: string;
  label: string;
  contributionPp: number;
  direction: "widened" | "narrowed" | "neutral";
  sublabel: string;
  aed?: number;
  evidenceLink?: string;
}

export interface AttributionData {
  start_user_pct: number;
  steps: AttributionStepLike[];
  end_ai_pct: number;
  gap_pp: number;
  caption: string;
  ai_mistakes: AiMistakes;
}

export interface AiMistake {
  key: string;
  label: string;
  costPp: number;
  shared: boolean;
}

export interface AiMistakes {
  mistakes: readonly AiMistake[];
  total_pp: number;
  caption: string;
  footer: string;
}

export interface HoldingRow {
  id: number;
  ticker: string;
  name: string;
  weightPct: number;
  entryPrice: number | null;
  currentPrice: number | null;
  returnPct: number | null;
  recCount: number;
  /** weight delta vs the user's real portfolio, in pp (null = n/a) */
  diffPp: number | null;
}

export interface TradeRow {
  id: number;
  ticker: string;
  name?: string;
  action: string; // BUY | SELL | TRIM
  date: string; // YYYY-MM-DD
  amountAed: number;
  shares?: number | null;
  recLabel: string | null;
  recommendationId: number | null;
  outcomePct: number | null;
  userEcho: string | null; // acted | declined | different | ignored_right
  note?: string | null;
}

export interface SnapshotRow {
  month: string;
  userReturnPct: number;
  aiReturnPct: number;
  gapPp: number;
  story: string | null;
}

export interface SeriesPoint {
  month: string;
  userCumulativePct: number;
  aiCumulativePct: number;
  gapPp: number;
}

export interface DivergenceLike {
  key: string;
  month: string;
  title: string;
  you: string;
  ai: string;
  deltaPp: number | null;
  direction: "ai_ahead" | "user_ahead" | "agreement";
  link?: string;
}

/* ---------------------------- fallbacks ------------------------------ */

export const FALLBACK_COMPARISON: ComparisonData = {
  user_return_pct: 14.2,
  ai_return_pct: 18.9,
  gap_pp: 4.7,
  gap_aed: 17_300,
  since: "2024-01",
  since_label: "Jan 2024",
  months: 15,
  portfolio_aed: 368_200,
  virtual_value_aed: 412_850,
  cash_aed: 44_650,
  trades_executed: 41,
  recs_issued: 64,
  ytd: { userReturnPct: 6.1, aiReturnPct: 8.3, gapPp: 2.2 },
};

export const FALLBACK_ATTRIBUTION: AttributionData = {
  start_user_pct: 14.2,
  end_ai_pct: 18.9,
  gap_pp: 4.7,
  caption: "Two of five factors are in your favor. The gap is mostly one decision.",
  steps: [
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
      contributionPp: 0,
      direction: "neutral",
      sublabel: "neutral",
    },
  ],
  ai_mistakes: {
    mistakes: [
      { key: "smallcap_rotation", label: "Feb — small-cap rotation call lost −3.1% virtual in 6 weeks", costPp: -0.9, shared: false },
      { key: "em_drawdown", label: "May — shadow held EM through the drawdown with you", costPp: -0.8, shared: true },
      { key: "gold_underweight", label: "2024 — gold underweight call lagged the metal's run", costPp: -0.6, shared: false },
    ],
    total_pp: -2.3,
    caption:
      "AI mistakes cost the shadow 2.3pp. Without them the gap would be +7.0pp — and without your two good calls it would be +5.9pp. The honest number is +4.7pp.",
    footer: "Accountability runs both ways.",
  },
};

/** design-p3 §4 shadow holdings, incl. rightmost weight-delta-vs-you column. */
export const FALLBACK_HOLDINGS: HoldingRow[] = [
  { id: 1, ticker: "VWO", name: "Emerging Mkts ETF", weightPct: 18, entryPrice: 41.2, currentPrice: 46.85, returnPct: 13.7, recCount: 4, diffPp: 5.1 },
  { id: 2, ticker: "NVDA", name: "Nvidia · post-trim", weightPct: 12, entryPrice: 118.4, currentPrice: 131.2, returnPct: 10.8, recCount: 3, diffPp: -6.2 },
  { id: 3, ticker: "MSFT", name: "Microsoft", weightPct: 11, entryPrice: 402.1, currentPrice: 441.6, returnPct: 9.8, recCount: 2, diffPp: -1.4 },
  { id: 4, ticker: "ASMPT", name: "Asian Semi", weightPct: 9, entryPrice: 96.0, currentPrice: 108.3, returnPct: 12.8, recCount: 2, diffPp: 2.6 },
  { id: 5, ticker: "INDA", name: "India ETF", weightPct: 8, entryPrice: 51.3, currentPrice: 55.9, returnPct: 9.0, recCount: 3, diffPp: 1.8 },
  { id: 6, ticker: "GLD", name: "Gold", weightPct: 7, entryPrice: 198.2, currentPrice: 232.4, returnPct: 17.3, recCount: 1, diffPp: 3.9 },
  { id: 7, ticker: "SMH", name: "Semis ETF", weightPct: 6, entryPrice: 221.0, currentPrice: 248.7, returnPct: 12.5, recCount: 2, diffPp: -0.7 },
  { id: 8, ticker: "CASH", name: "Cash (AED)", weightPct: 12, entryPrice: null, currentPrice: null, returnPct: null, recCount: 0, diffPp: -9.0 },
  { id: 9, ticker: "OTHER", name: "Other (6 positions)", weightPct: 17, entryPrice: null, currentPrice: null, returnPct: 8.9, recCount: 24, diffPp: 3.9 },
];

export const FALLBACK_HOLDINGS_TOTALS = {
  virtualValueAed: 412_850,
  cashAed: 44_650,
  totalReturnPct: 18.9,
};

export const FALLBACK_SNAPSHOTS: SnapshotRow[] = [
  { month: "2024-01", userReturnPct: 0.9, aiReturnPct: 0.9, gapPp: 0.0, story: null },
  { month: "2024-02", userReturnPct: 1.2, aiReturnPct: 1.4, gapPp: 0.2, story: "Feb — you bought XLV; the AI didn't rate it (your win)." },
  { month: "2024-03", userReturnPct: 0.4, aiReturnPct: 0.7, gapPp: 0.5, story: "Mar — AI said trim NVDA; you held." },
  { month: "2024-04", userReturnPct: -0.8, aiReturnPct: -0.4, gapPp: 0.9, story: "Apr — AI deployed cash to 12%; you held 21%." },
  { month: "2024-05", userReturnPct: -3.8, aiReturnPct: -3.8, gapPp: 1.1, story: "May — shared drawdown; both −3.8%." },
  { month: "2024-06", userReturnPct: 2.3, aiReturnPct: 2.4, gapPp: 1.0, story: null },
  { month: "2024-07", userReturnPct: 1.7, aiReturnPct: 2.1, gapPp: 1.4, story: "Jul — your DCA beat the AI's lump add (your win)." },
  { month: "2024-08", userReturnPct: 1.5, aiReturnPct: 1.7, gapPp: 1.6, story: null },
  { month: "2024-09", userReturnPct: 1.6, aiReturnPct: 2.0, gapPp: 2.0, story: null },
  { month: "2024-10", userReturnPct: 1.1, aiReturnPct: 1.3, gapPp: 2.2, story: null },
  { month: "2024-11", userReturnPct: 1.5, aiReturnPct: 1.9, gapPp: 2.6, story: null },
  { month: "2024-12", userReturnPct: 1.4, aiReturnPct: 1.9, gapPp: 3.1, story: null },
  { month: "2025-01", userReturnPct: 3.4, aiReturnPct: 4.2, gapPp: 3.9, story: "Jan — AI best month +4.2%: rotated to semis early." },
  { month: "2025-02", userReturnPct: 0.6, aiReturnPct: 1.1, gapPp: 4.4, story: "Feb — AI's small-cap rotation call lost −3.1% virtual; you ignored it (right)." },
  { month: "2025-03", userReturnPct: 1.2, aiReturnPct: 1.5, gapPp: 4.7, story: null },
];

export const FALLBACK_SERIES: SeriesPoint[] = (() => {
  let user = 0;
  let ai = 0;
  return FALLBACK_SNAPSHOTS.map((m) => {
    user = Math.round((user + m.userReturnPct) * 10) / 10;
    ai = Math.round((ai + m.aiReturnPct) * 10) / 10;
    return { month: m.month, userCumulativePct: user, aiCumulativePct: ai, gapPp: m.gapPp };
  });
})();

export const FALLBACK_DIVERGENCES: DivergenceLike[] = [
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

/* ---------------------- fallback trade feed (41) ---------------------- */

const CORE_TRADES: TradeRow[] = [
  { id: 1001, ticker: "VWO", name: "Emerging Mkts ETF", action: "BUY", date: "2025-03-12", amountAed: 12_000, shares: 256, recLabel: "Rec #63 · score 84", recommendationId: 63, outcomePct: 4.1, userEcho: "acted" },
  { id: 1002, ticker: "NVDA", name: "Nvidia", action: "TRIM", date: "2025-02-28", amountAed: 5_400, shares: -12, recLabel: "Rec #58 · score 76", recommendationId: 58, outcomePct: 2.2, userEcho: "declined" },
  { id: 1003, ticker: "ASMPT", name: "Asian Semi", action: "BUY", date: "2025-02-14", amountAed: 8_400, shares: 78, recLabel: "Rec #55 · score 81", recommendationId: 55, outcomePct: 6.7, userEcho: "acted" },
  { id: 1004, ticker: "GLD", name: "Gold", action: "BUY", date: "2025-02-03", amountAed: 6_000, shares: 26, recLabel: "Rec #54 · score 72", recommendationId: 54, outcomePct: 3.9, userEcho: "different" },
  { id: 1005, ticker: "SCRT", name: "Small-cap rotation", action: "SELL", date: "2025-01-20", amountAed: 9_100, shares: null, recLabel: "Rec #51 · score 69", recommendationId: 51, outcomePct: -3.1, userEcho: "ignored_right", note: "AI's losing call — you wisely ignored it" },
];

/** Deterministically generate the remaining 36 older trades (all rec-linked). */
function generateOlderTrades(): TradeRow[] {
  const tickers: Array<[string, string]> = [
    ["VWO", "Emerging Mkts ETF"], ["MSFT", "Microsoft"], ["NVDA", "Nvidia"],
    ["SMH", "Semis ETF"], ["INDA", "India ETF"], ["GLD", "Gold"],
    ["ASMPT", "Asian Semi"], ["QQQ", "Nasdaq 100 ETF"],
  ];
  const echoes = ["acted", "acted", "acted", "different", "declined"];
  const out: TradeRow[] = [];
  let rec = 49;
  let id = 1006;
  for (let m = 12; m >= 0; m--) {
    const year = m >= 12 ? 2025 : 2024;
    const month = ((m % 12) + 1).toString().padStart(2, "0");
    const count = m % 3 === 0 ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const [ticker, name] = tickers[(m + k * 3) % tickers.length];
      const action = (m + k) % 5 === 3 ? "TRIM" : (m + k) % 7 === 6 ? "SELL" : "BUY";
      const amount = 3_200 + ((m * 977 + k * 613) % 9_800);
      const day = (3 + ((m * 5 + k * 9) % 24)).toString().padStart(2, "0");
      const outcome = Math.round((((m * 37 + k * 53) % 150) - 35) / 10) / 10;
      out.push({
        id: id++,
        ticker,
        name,
        action,
        date: `${year}-${month}-${day}`,
        amountAed: amount,
        shares: action === "SELL" ? null : Math.round(amount / (80 + ((m * 13) % 160))),
        recLabel: `Rec #${rec} · score ${66 + ((m * 7 + k * 11) % 20)}`,
        recommendationId: rec,
        outcomePct: outcome,
        userEcho: echoes[(m + k) % echoes.length],
      });
      rec -= 1;
    }
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Full 41-trade fallback feed, latest first (5 curated + 36 generated). */
export const FALLBACK_TRADES: TradeRow[] = [...CORE_TRADES, ...generateOlderTrades()];
