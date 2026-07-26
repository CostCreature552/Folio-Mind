/**
 * FolioMind committee accuracy — deterministic stats over evaluation
 * outcomes (design-p2.md §4 "Committee Accuracy" / accuracy.md).
 *
 * A checkpoint outcome row is "resolved" when `correct` is non-null.
 * Accuracy = resolved-correct / resolved, per row (3m/6m/12m checkpoints
 * each count as an independent verification of the same recommendation).
 */

export type AccuracyOutcome = {
  ticker: string | null;
  action: string;
  accepted: boolean;
  checkpoint: "3m" | "6m" | "12m";
  correct: boolean | null;
  predictedConfidence?: number | null;
};

export type CalibrationBucket = {
  band: string; // e.g. "70-80"
  predicted: number; // mean predicted confidence
  realized: number; // realized accuracy %
  n: number;
  overConfident: boolean;
};

export type AccuracyStats = {
  total: number;
  resolved: number;
  pending: number;
  overallAccuracy: number; // %
  acceptedAccuracy: number; // %
  acceptedResolved: number;
  declinedButRight: number; // %
  declinedResolved: number;
  byAssetClass: { assetClass: string; accuracy: number | null; n: number }[];
  calibration: CalibrationBucket[];
  calibrationGapPp: number; // mean predicted − mean realized
};

const TICKER_ASSET_CLASS: Record<string, string> = {
  NVDA: "US equities",
  AAPL: "US equities",
  MSFT: "US equities",
  TSLA: "US equities",
  SMCI: "US equities",
  AMZN: "US equities",
  GOOGL: "US equities",
  "ASMPT.HK": "Intl/EM",
  "RELIANCE.NS": "Intl/EM",
  "HDFCBANK.NS": "Intl/EM",
  VWO: "Intl/EM",
  INDY: "Intl/EM",
  "EMAAR.AE": "Intl/EM",
  VOO: "ETFs",
  QQQ: "ETFs",
  SPY: "ETFs",
  GLD: "ETFs",
};

export function assetClassOf(ticker: string | null, action: string): string {
  if (!ticker) return action === "debt" ? "Fixed income/cash" : "Other";
  return TICKER_ASSET_CLASS[ticker] ?? "US equities";
}

function pct(correct: number, resolved: number): number {
  return resolved > 0 ? Math.round((correct / resolved) * 100) : 0;
}

const BANDS: [number, number][] = [
  [50, 60],
  [60, 70],
  [70, 80],
  [80, 90],
  [90, 101],
];

export function accuracyStats(outcomes: AccuracyOutcome[]): AccuracyStats {
  const resolved = outcomes.filter((o) => o.correct != null);
  const correct = resolved.filter((o) => o.correct === true);
  const acc = resolved.filter((o) => o.accepted);
  const dec = resolved.filter((o) => !o.accepted);

  // By asset class
  const byClass = new Map<string, { correct: number; resolved: number }>();
  for (const o of resolved) {
    const cls = assetClassOf(o.ticker, o.action);
    const e = byClass.get(cls) ?? { correct: 0, resolved: 0 };
    e.resolved += 1;
    if (o.correct) e.correct += 1;
    byClass.set(cls, e);
  }
  const classes = [
    "US equities",
    "ETFs",
    "Intl/EM",
    "Fixed income/cash",
    "Crypto",
  ];
  const byAssetClass = classes.map((cls) => {
    const e = byClass.get(cls);
    return {
      assetClass: cls,
      accuracy: e ? pct(e.correct, e.resolved) : null, // null → "not covered"
      n: e?.resolved ?? 0,
    };
  });

  // Calibration buckets (predicted confidence vs realized accuracy)
  const calibration: CalibrationBucket[] = BANDS.map(([lo, hi]) => {
    const inBand = resolved.filter(
      (o) =>
        o.predictedConfidence != null &&
        o.predictedConfidence >= lo &&
        o.predictedConfidence < hi,
    );
    if (inBand.length === 0) {
      return {
        band: hi > 100 ? "90+" : `${lo}-${hi}`,
        predicted: 0,
        realized: 0,
        n: 0,
        overConfident: false,
      };
    }
    const predicted = Math.round(
      inBand.reduce((s, o) => s + (o.predictedConfidence ?? 0), 0) /
        inBand.length,
    );
    const realized = pct(
      inBand.filter((o) => o.correct).length,
      inBand.length,
    );
    return {
      band: hi > 100 ? "90+" : `${lo}-${hi}`,
      predicted,
      realized,
      n: inBand.length,
      overConfident: predicted > realized,
    };
  });

  const withConf = resolved.filter((o) => o.predictedConfidence != null);
  const meanPredicted =
    withConf.length > 0
      ? withConf.reduce((s, o) => s + (o.predictedConfidence ?? 0), 0) /
        withConf.length
      : 0;
  const meanRealized =
    resolved.length > 0 ? (correct.length / resolved.length) * 100 : 0;

  return {
    total: outcomes.length,
    resolved: resolved.length,
    pending: outcomes.length - resolved.length,
    overallAccuracy: pct(correct.length, resolved.length),
    acceptedAccuracy: pct(
      acc.filter((o) => o.correct).length,
      acc.length,
    ),
    acceptedResolved: acc.length,
    declinedButRight: pct(
      dec.filter((o) => o.correct).length,
      dec.length,
    ),
    declinedResolved: dec.length,
    byAssetClass,
    calibration,
    calibrationGapPp: Math.round(meanPredicted - meanRealized),
  };
}
