/**
 * Crisis stress-testing data + deterministic fallback.
 *
 * Fallback mirrors db/seed.ts CRISIS_SCENARIOS and the curve generator in
 * api/services/stress.ts so unauthenticated/offline renders show exactly the
 * design-p2.md §4 numbers.
 */

export type ReplayPoint = { month: number; pct: number };

export type SectorImpact = { sector: string; pct: number; weightPct?: number };
export type CommitteeAction = { date: string; action: string; effectPp?: number };

export interface CrisisReplay {
  scenarioKey: string;
  name: string;
  period: string;
  description: string;
  portfolioCurve: ReplayPoint[];
  benchmarkCurve: ReplayPoint[];
  committeeCurve: ReplayPoint[];
  peakDrawdownPct: number;
  benchmarkDrawdownPct: number;
  committeeDrawdownPct: number;
  peakLossAed: number;
  recoveryMonths: number;
  committeeRecoveryMonths: number;
  sectorImpacts: SectorImpact[];
  committeeActions: CommitteeAction[];
  goldSleevePct: number | null;
}

export interface ScenarioMeta {
  key: string;
  name: string;
  period: string;
  description: string;
  portfolioDrawdownPct: number;
  benchmarkDrawdownPct: number;
  committeeDrawdownPct: number;
  recoveryMonths: number;
  worstSector: SectorImpact | null;
  worstForYou: boolean;
}

/** Canonical portfolio size for fallback peak-loss math (design.md). */
export const PORTFOLIO_AED = 368_200;

/* ------------------------------------------------------------------ */
/* Fallback scenario records (mirror of db/seed.ts CRISIS_SCENARIOS)   */
/* ------------------------------------------------------------------ */

export const FALLBACK_SCENARIOS = [
  {
    key: "gfc_2008",
    name: "Global Financial Crisis",
    period: "SEP 2008–MAR 2009",
    description:
      "Credit-spread divergence and the Lehman collapse; your gold sleeve and 12.1% cash buffer are why your curve bends less than the index.",
    portfolioDrawdownPct: -31.2,
    benchmarkDrawdownPct: -50.9,
    committeeDrawdownPct: -24.9,
    recoveryMonths: 14,
    sectorImpacts: [
      { sector: "US Tech", pct: -46, weightPct: 34 },
      { sector: "Financials/other", pct: -41, weightPct: 12 },
      { sector: "Broad US (S&P)", pct: -38, weightPct: 22 },
      { sector: "India equities", pct: -34, weightPct: 8 },
      { sector: "Emerging Markets", pct: -29, weightPct: 12 },
      { sector: "Gold", pct: 9.8, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−3mo", action: "Early warning: credit-spread divergence + yield-curve inversion triggers a macro caution flag; committee raises cash target 12%→18%.", effectPp: 0 },
      { date: "T−1mo", action: "Concentration trim: US Tech at 34% exceeds limit; trim to 27% via staged sells.", effectPp: -4.1 },
      { date: "T+1mo", action: "De-risk: after first −10% leg, rotate 6% into gold + short-duration; no panic-selling of core ETFs.", effectPp: -2.2 },
      { date: "T+6mo", action: "Re-entry plan: at market bottom, pre-committed ladder redeploys cash over 4 months (counters 'panics during corrections' — the twin enforces the plan).", effectPp: 0 },
      { date: "T+14mo", action: "Outcome: recovery at month 14 vs 37 buy-and-hold index path; total drawdown −31.2% (−24.9% with actions).", effectPp: 6.3 },
    ],
  },
  {
    key: "covid_2020",
    name: "COVID Crash",
    period: "FEB–MAR 2020",
    description:
      "Fastest bear market on record; the diversified sleeve and cash buffer cut the drawdown vs SPX −33.9%.",
    portfolioDrawdownPct: -24.8,
    benchmarkDrawdownPct: -33.9,
    committeeDrawdownPct: -19.8,
    recoveryMonths: 4,
    sectorImpacts: [
      { sector: "US Tech", pct: -28, weightPct: 34 },
      { sector: "Emerging Markets", pct: -31, weightPct: 12 },
      { sector: "India equities", pct: -30, weightPct: 8 },
      { sector: "Broad US (S&P)", pct: -30, weightPct: 22 },
      { sector: "Financials/other", pct: -33, weightPct: 12 },
      { sector: "Gold", pct: 3.4, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−2wk", action: "Liquidity flag: raise cash target to 15% ahead of known tail risk.", effectPp: -1.8 },
      { date: "T+2wk", action: "No panic-selling; pre-committed re-entry ladder into broad ETFs.", effectPp: -3.2 },
      { date: "T+4mo", action: "Outcome: recovery at month 4 vs ~6 buy-and-hold index path.", effectPp: 5.0 },
    ],
  },
  {
    key: "dotcom_2000",
    name: "Dot-com Bust",
    period: "MAR 2000–OCT 2002",
    description:
      "Most damaging to this portfolio — driven by the 34% US Tech concentration; the committee would cap it at 27%.",
    portfolioDrawdownPct: -44.6,
    benchmarkDrawdownPct: -49.1,
    committeeDrawdownPct: -36.4,
    recoveryMonths: 38,
    sectorImpacts: [
      { sector: "US Tech", pct: -71, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -42, weightPct: 22 },
      { sector: "Emerging Markets", pct: -38, weightPct: 12 },
      { sector: "India equities", pct: -35, weightPct: 8 },
      { sector: "Financials/other", pct: -30, weightPct: 12 },
      { sector: "Gold", pct: 12.4, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−6mo", action: "Valuation regime flag: tech multiples at historic extremes; cap US Tech at 27%.", effectPp: -5.6 },
      { date: "T+3mo", action: "Rotate 5% into value/financials and gold as breadth collapses.", effectPp: -2.6 },
      { date: "T+38mo", action: "Outcome: multi-year grind; staged re-entry preserves the 25-year plan.", effectPp: 8.2 },
    ],
  },
  {
    key: "inflation_1970s",
    name: "High Inflation (1970s-style)",
    period: "24-MO SYNTHETIC",
    description:
      "Synthetic 1970s-style regime — real (inflation-adjusted) returns; nominal line available in tooltip.",
    portfolioDrawdownPct: -18.9,
    benchmarkDrawdownPct: -27.4,
    committeeDrawdownPct: -14.6,
    recoveryMonths: 21,
    sectorImpacts: [
      { sector: "US Tech (growth)", pct: -33, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -25, weightPct: 22 },
      { sector: "Emerging Markets", pct: -19, weightPct: 12 },
      { sector: "India equities", pct: -17, weightPct: 8 },
      { sector: "Financials/other", pct: -12, weightPct: 12 },
      { sector: "Gold", pct: 34.0, weightPct: 12 },
      { sector: "Cash", pct: -8.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−3mo", action: "Inflation regime flag: shorten duration, add real assets; gold target 12%→15%.", effectPp: -2.8 },
      { date: "T+6mo", action: "Rotate toward pricing-power financials and EM value.", effectPp: -1.5 },
      { date: "T+21mo", action: "Outcome: real recovery at month 21; gold sleeve is the hero.", effectPp: 4.3 },
    ],
  },
  {
    key: "rate_shock_2022",
    name: "Rate Shock 2022",
    period: "JAN–OCT 2022",
    description:
      "Simultaneous stock/bond drawdown as the Fed hiked; growth sleeves bore the brunt.",
    portfolioDrawdownPct: -26.3,
    benchmarkDrawdownPct: -25.4,
    committeeDrawdownPct: -20.9,
    recoveryMonths: 13,
    sectorImpacts: [
      { sector: "US Tech", pct: -35, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -24, weightPct: 22 },
      { sector: "Emerging Markets", pct: -27, weightPct: 12 },
      { sector: "India equities", pct: -16, weightPct: 8 },
      { sector: "Financials/other", pct: -14, weightPct: 12 },
      { sector: "Gold", pct: -0.7, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−1mo", action: "Rate-path flag: trim highest-multiple names; raise cash to 16%.", effectPp: -2.9 },
      { date: "T+4mo", action: "Tax-loss harvest and rebalance into broad ETFs.", effectPp: -2.5 },
      { date: "T+13mo", action: "Outcome: recovery at month 13; drawdown held near the index despite tech tilt.", effectPp: 5.4 },
    ],
  },
  {
    key: "regional_banking_2023",
    name: "Regional Banking 2023",
    period: "MAR–MAY 2023",
    description:
      "SVB contagion in regional banks; shallow for this portfolio with no direct regional-bank exposure.",
    portfolioDrawdownPct: -6.1,
    benchmarkDrawdownPct: -8.2,
    committeeDrawdownPct: -4.7,
    recoveryMonths: 3,
    sectorImpacts: [
      { sector: "Financials/other", pct: -14, weightPct: 12 },
      { sector: "Broad US (S&P)", pct: -7, weightPct: 22 },
      { sector: "US Tech", pct: -3, weightPct: 34 },
      { sector: "Emerging Markets", pct: -5, weightPct: 12 },
      { sector: "India equities", pct: -4, weightPct: 8 },
      { sector: "Gold", pct: 4.1, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T+1wk", action: "Contagion screen: confirm no direct regional-bank exposure; hold course.", effectPp: 0 },
      { date: "T+3mo", action: "Outcome: shallow −6.1% dip, recovered in 3 months.", effectPp: 1.4 },
    ],
  },
] as const;

/** Benchmark recovery by scenario (design: SPX 37mo vs 14mo in GFC). */
const BENCH_RECOVERY: Record<string, number> = {
  gfc_2008: 37,
  covid_2020: 6,
  dotcom_2000: 58,
  inflation_1970s: 46,
  rate_shock_2022: 24,
  regional_banking_2023: 6,
};

/** Chart annotations per scenario (x = month). */
export const ANNOTATIONS: Record<string, { month: number; label: string }[]> = {
  gfc_2008: [
    { month: 1, label: "Lehman" },
    { month: 2, label: "TARP passed" },
    { month: 6, label: "Market bottom" },
  ],
  covid_2020: [{ month: 2, label: "Jobless claims peak" }],
  dotcom_2000: [{ month: 15, label: "Market bottom" }],
  rate_shock_2022: [{ month: 6, label: "Fed +75bp" }],
  regional_banking_2023: [{ month: 1, label: "SVB fails" }],
  inflation_1970s: [{ month: 9, label: "Market bottom" }],
};

/* ------------------------------------------------------------------ */
/* Deterministic curve builder (port of api/services/stress.ts)        */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildCurve(
  key: string,
  drawdownPct: number,
  recoveryMonths: number,
  totalMonths: number,
): ReplayPoint[] {
  const rand = mulberry32(seedFromKey(key));
  const troughMonth = Math.max(1, Math.round(recoveryMonths * 0.4));
  const points: ReplayPoint[] = [{ month: 0, pct: 0 }];
  for (let m = 1; m <= totalMonths; m++) {
    let base: number;
    if (m <= troughMonth) {
      const t = m / troughMonth;
      base = drawdownPct * (1 - Math.pow(1 - t, 1.6));
    } else if (m <= recoveryMonths) {
      const t = (m - troughMonth) / Math.max(1, recoveryMonths - troughMonth);
      base = drawdownPct * (1 - Math.pow(t, 0.8));
    } else {
      base = (m - recoveryMonths) * 1.2;
    }
    const wiggle = m === troughMonth ? 0 : (rand() - 0.5) * 2.4;
    let pct = Math.round((base + wiggle) * 10) / 10;
    if (drawdownPct < 0) pct = Math.max(pct, drawdownPct);
    if (m === troughMonth) pct = drawdownPct;
    if (m === recoveryMonths) pct = Math.max(pct, 0.2);
    points.push({ month: m, pct });
  }
  return points;
}

/** Build the full fallback replay for one scenario record. */
export function fallbackReplay(scenario: (typeof FALLBACK_SCENARIOS)[number]): CrisisReplay {
  const horizon = Math.max(scenario.recoveryMonths + 4, 16);
  const benchRecovery =
    BENCH_RECOVERY[scenario.key] ??
    Math.max(scenario.recoveryMonths + 2, Math.round(scenario.recoveryMonths * 2.6));
  const committeeRecovery = Math.max(2, scenario.recoveryMonths - 3);
  const gold = scenario.sectorImpacts.find((s) => /gold/i.test(s.sector));
  return {
    scenarioKey: scenario.key,
    name: scenario.name,
    period: scenario.period,
    description: scenario.description,
    portfolioCurve: buildCurve(
      `${scenario.key}:portfolio`,
      scenario.portfolioDrawdownPct,
      scenario.recoveryMonths,
      horizon,
    ),
    benchmarkCurve: buildCurve(
      `${scenario.key}:benchmark`,
      scenario.benchmarkDrawdownPct,
      benchRecovery,
      Math.max(horizon, benchRecovery + 2),
    ),
    committeeCurve: buildCurve(
      `${scenario.key}:committee`,
      scenario.committeeDrawdownPct,
      committeeRecovery,
      horizon,
    ),
    peakDrawdownPct: scenario.portfolioDrawdownPct,
    benchmarkDrawdownPct: scenario.benchmarkDrawdownPct,
    committeeDrawdownPct: scenario.committeeDrawdownPct,
    peakLossAed: Math.round((PORTFOLIO_AED * scenario.portfolioDrawdownPct) / 100),
    recoveryMonths: scenario.recoveryMonths,
    committeeRecoveryMonths: committeeRecovery,
    sectorImpacts: [...scenario.sectorImpacts],
    committeeActions: [...scenario.committeeActions],
    goldSleevePct: gold && gold.pct > 0 ? gold.pct : null,
  };
}

export const FALLBACK_REPLAYS: CrisisReplay[] = FALLBACK_SCENARIOS.map(fallbackReplay);

export const FALLBACK_SCENARIO_META: ScenarioMeta[] = FALLBACK_SCENARIOS.map((s) => ({
  key: s.key,
  name: s.name,
  period: s.period,
  description: s.description,
  portfolioDrawdownPct: s.portfolioDrawdownPct,
  benchmarkDrawdownPct: s.benchmarkDrawdownPct,
  committeeDrawdownPct: s.committeeDrawdownPct,
  recoveryMonths: s.recoveryMonths,
  worstSector: [...s.sectorImpacts].sort((a, b) => a.pct - b.pct)[0] ?? null,
  worstForYou: s.key === "dotcom_2000",
}));

/** Parse "T−3mo" / "T+1wk" style labels into a replay month for playhead sync. */
export function actionMonth(date: string): number {
  const m = date.match(/T([−+-])(\d+)(mo|wk)/);
  if (!m) return 0;
  const sign = m[1] === "−" || m[1] === "-" ? -1 : 1;
  const n = Number(m[2]);
  const months = m[3] === "wk" ? Math.round(n / 4.3) : n;
  return Math.max(0, sign * months);
}

/** Sparkline series for a scenario card (drawdown-shaped, 12 points). */
export function sparkFor(key: string, dd: number): number[] {
  return buildCurve(`${key}:portfolio`, dd, 8, 11).map((p) => p.pct);
}
