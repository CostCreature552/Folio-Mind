/**
 * FolioMind crisis stress testing — deterministic historical replay.
 *
 * Curves are generated with a seeded PRNG (mulberry32) anchored to the
 * scenario's exact drawdown/recovery numbers from design-p2.md §4, so the
 * same scenario + portfolio always produces the same replay.
 */

import type {
  CrisisScenario,
  CrisisSectorImpact,
  CrisisCommitteeAction,
} from "@db/schema";

export type ReplayPoint = { month: number; pct: number };

export type CrisisReplay = {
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
  sectorImpacts: CrisisSectorImpact[];
  committeeActions: CrisisCommitteeAction[];
  goldSleevePct: number | null; // dampener highlight (e.g. +9.8% in GFC)
};

/** Deterministic PRNG (mulberry32). */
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

/**
 * Builds a monthly cumulative-return curve anchored so that:
 *  - the trough equals `drawdownPct` (at ~40% of the horizon),
 *  - the curve crosses back above 0% at `recoveryMonths`,
 *  - intermediate points wiggle deterministically around a smooth path.
 */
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
      // descent: convex path to the trough
      const t = m / troughMonth;
      base = drawdownPct * (1 - Math.pow(1 - t, 1.6));
    } else if (m <= recoveryMonths) {
      // recovery: concave path back to ~0
      const t = (m - troughMonth) / Math.max(1, recoveryMonths - troughMonth);
      base = drawdownPct * (1 - Math.pow(t, 0.8));
    } else {
      // post-recovery drift upward
      base = (m - recoveryMonths) * 1.2;
    }
    const wiggle = m === troughMonth ? 0 : (rand() - 0.5) * 2.4;
    let pct = Math.round((base + wiggle) * 10) / 10;
    // Never pierce the anchored trough (drawdown is negative).
    if (drawdownPct < 0) pct = Math.max(pct, drawdownPct);
    if (m === troughMonth) pct = drawdownPct; // exact anchor
    if (m === recoveryMonths) pct = Math.max(pct, 0.2); // crossed back
    points.push({ month: m, pct });
  }
  return points;
}

export type StressHolding = {
  ticker: string;
  sector: string;
  quantity: number;
  currentPrice: number;
};

/**
 * Full replay payload for a scenario against the user's current holdings.
 * `scenario` rows are precomputed per current portfolio (seed), so the
 * anchors come straight from the scenario record.
 */
export function replayCrisis(
  scenario: Pick<
    CrisisScenario,
    | "key"
    | "name"
    | "period"
    | "description"
    | "portfolioDrawdownPct"
    | "benchmarkDrawdownPct"
    | "committeeDrawdownPct"
    | "recoveryMonths"
    | "sectorImpacts"
    | "committeeActions"
  >,
  holdings: StressHolding[],
  cashAed = 0,
): CrisisReplay {
  const invested = holdings.reduce(
    (s, h) => s + h.quantity * h.currentPrice,
    0,
  );
  const total = invested + cashAed;
  const horizon = Math.max(scenario.recoveryMonths + 4, 16);

  const portfolioCurve = buildCurve(
    `${scenario.key}:portfolio`,
    scenario.portfolioDrawdownPct,
    scenario.recoveryMonths,
    horizon,
  );
  // Benchmark recovers slower (design: SPX 37mo vs 14mo in GFC).
  const benchRecovery = Math.round(scenario.recoveryMonths * 2.6);
  const benchmarkCurve = buildCurve(
    `${scenario.key}:benchmark`,
    scenario.benchmarkDrawdownPct,
    Math.max(benchRecovery, scenario.recoveryMonths + 2),
    Math.max(horizon, benchRecovery + 2),
  );
  const committeeRecovery = Math.max(
    2,
    scenario.recoveryMonths - 3, // GFC: 14 → 11 months
  );
  const committeeCurve = buildCurve(
    `${scenario.key}:committee`,
    scenario.committeeDrawdownPct,
    committeeRecovery,
    horizon,
  );

  const gold = scenario.sectorImpacts.find((s) => /gold/i.test(s.sector));

  return {
    scenarioKey: scenario.key,
    name: scenario.name,
    period: scenario.period,
    description: scenario.description,
    portfolioCurve,
    benchmarkCurve,
    committeeCurve,
    peakDrawdownPct: scenario.portfolioDrawdownPct,
    benchmarkDrawdownPct: scenario.benchmarkDrawdownPct,
    committeeDrawdownPct: scenario.committeeDrawdownPct,
    peakLossAed:
      total > 0
        ? Math.round(total * (scenario.portfolioDrawdownPct / 100))
        : 0,
    recoveryMonths: scenario.recoveryMonths,
    committeeRecoveryMonths: committeeRecovery,
    sectorImpacts: scenario.sectorImpacts,
    committeeActions: scenario.committeeActions,
    goldSleevePct: gold && gold.pct > 0 ? gold.pct : null,
  };
}
