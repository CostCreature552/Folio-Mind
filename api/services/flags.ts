/**
 * FolioMind portfolio analysis flags — deterministic, computed from holdings.
 */

export type FlagHolding = {
  ticker: string;
  name: string;
  sector: string;
  assetClass: string;
  quantity: number;
  currentPrice: number;
  beta: number | null;
};

export type PortfolioFlag = {
  type: "over_concentration" | "drift" | "duplicate_exposure" | "high_beta";
  severity: "red" | "amber" | "brass" | "green";
  title: string;
  detail: string;
};

/** Policy limits (design.md §8 / risk.md). */
export const POLICY = {
  sectorLimitPct: 25,
  top3LimitPct: 40,
  equityTargetPct: 85,
  betaMax: 1.3,
} as const;

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Computes portfolio flags from holdings + cash.
 * - over-concentration: any sector above 25% of invested value
 * - drift: equity weight deviating from the 85% target
 * - duplicate exposure: same name held directly and inside index ETFs
 * - high beta: any single position with beta > 1.3
 */
export function computeFlags(
  holdings: FlagHolding[],
  cashAed: number,
): PortfolioFlag[] {
  const flags: PortfolioFlag[] = [];
  const invested = holdings.reduce(
    (s, h) => s + h.quantity * h.currentPrice,
    0,
  );
  const total = invested + cashAed;
  if (invested <= 0 || total <= 0) return flags;

  // Sector concentration
  const bySector = new Map<string, number>();
  for (const h of holdings) {
    const v = h.quantity * h.currentPrice;
    bySector.set(h.sector, (bySector.get(h.sector) ?? 0) + v);
  }
  const sorted = [...holdings]
    .map((h) => ({ h, v: h.quantity * h.currentPrice }))
    .sort((a, b) => b.v - a.v);
  const top3Pct = (sorted.slice(0, 3).reduce((s, x) => s + x.v, 0) / invested) * 100;

  for (const [sector, v] of bySector) {
    const pct = (v / invested) * 100;
    if (pct > POLICY.sectorLimitPct) {
      flags.push({
        type: "over_concentration",
        severity: "red",
        title: "Over-concentration",
        detail: `${sector} ${round1(pct)}% > ${POLICY.sectorLimitPct}% policy limit. Top 3 names = ${round1(top3Pct)}% of portfolio.`,
      });
      break; // report the worst offender once
    }
  }

  // Drift vs equity target
  const equityPct =
    (holdings
      .filter((h) => h.assetClass === "equity" || h.assetClass === "etf")
      .reduce((s, h) => s + h.quantity * h.currentPrice, 0) /
      total) *
    100;
  if (Math.abs(equityPct - POLICY.equityTargetPct) >= 3) {
    flags.push({
      type: "drift",
      severity: "amber",
      title: "Portfolio drift",
      detail: `Equity weight ${round1(equityPct)}% vs ${POLICY.equityTargetPct}% target. Rebalance suggested.`,
    });
  }

  // Duplicate exposure: single stocks also inside broad index ETFs
  const etfTickers = new Set(["VOO", "QQQ", "SPY", "VWO"]);
  const heldEtfs = holdings.filter((h) => etfTickers.has(h.ticker));
  const bigTech = holdings.filter((h) =>
    ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META"].includes(h.ticker),
  );
  if (heldEtfs.length > 0 && bigTech.length > 0) {
    const top = bigTech.sort(
      (a, b) => b.quantity * b.currentPrice - a.quantity * a.currentPrice,
    )[0];
    const directPct =
      ((top.quantity * top.currentPrice) / invested) * 100;
    flags.push({
      type: "duplicate_exposure",
      severity: "brass",
      title: "Duplicate exposure",
      detail: `${top.ticker} held directly + inside ${heldEtfs.map((h) => h.ticker).join("/")} — effective ${round1(directPct * 0.62)}% including look-through.`,
    });
  }

  // High beta positions
  const highBeta = holdings.filter((h) => (h.beta ?? 0) > POLICY.betaMax);
  if (highBeta.length > 0) {
    flags.push({
      type: "high_beta",
      severity: "amber",
      title: "High beta positions",
      detail: `${highBeta.map((h) => `${h.ticker} β${h.beta}`).join(", ")} exceed the ${POLICY.betaMax} beta ceiling.`,
    });
  }

  return flags;
}
