import { describe, expect, it } from "vitest";
import { deriveTwin, behavioralFitScore } from "./twin";
import { whyNotRecommended } from "./whynot";
import { accuracyStats, type AccuracyOutcome } from "./accuracy";
import { buildCurve, replayCrisis } from "./stress";

/* ------------------------------ whynot ------------------------------- */

describe("whyNotRecommended (TSLA design example)", () => {
  const result = whyNotRecommended({
    ticker: "TSLA",
    tickerScore: 41,
    sector: "US Tech",
    sectorExposurePct: 34,
    forwardPe: 58,
    pePercentile: 96,
    projectedSharpe: 0.31,
    portfolioSharpe: 1.34,
    macroRegime: "risk-selective",
    favoredSectors: ["Healthcare", "EM value"],
    alternative: { ticker: "MSFT", name: "Microsoft", score: 78, thesis: "Same AI-platform exposure." },
  });

  it("returns all 5 design reasons with verifiable evidence", () => {
    const codes = result.reasons.map((r) => r.reason_code);
    expect(codes).toEqual([
      "CONCENTRATION",
      "HIGHER_SCORING_ALTERNATIVE",
      "VALUATION",
      "MACRO_REGIME",
      "RISK_ADJUSTED",
    ]);
    expect(result.reasons[0].evidence).toMatchObject({ exposure_pct: 34, limit_pct: 25 });
    expect(result.reasons[1].evidence).toMatchObject({ alternative_ticker: "MSFT", alternative_score: 78, ticker_score: 41 });
    expect(result.reasons[2].evidence).toMatchObject({ pe_percentile: 96 });
    expect(result.reasons[4].evidence).toMatchObject({ ticker_sharpe: 0.31, portfolio_sharpe: 1.34 });
    expect(result.reasons.map((r) => r.weightPct)).toEqual([32, 24, 18, 14, 12]);
    expect(result.recommendedInstead?.ticker).toBe("MSFT");
  });
});

/* ------------------------------ accuracy ----------------------------- */

function rows(
  n: number,
  correct: number,
  accepted: boolean,
  conf: number,
  ticker = "NVDA",
): AccuracyOutcome[] {
  const out: AccuracyOutcome[] = [];
  const cps: AccuracyOutcome["checkpoint"][] = ["3m", "6m", "12m"];
  for (let i = 0; i < n; i++) {
    out.push({
      ticker,
      action: "buy",
      accepted,
      checkpoint: cps[i % 3],
      correct: i < correct,
      predictedConfidence: conf,
    });
  }
  return out;
}

describe("accuracyStats (design-p2 §4 numbers)", () => {
  // Budget: 36 resolved rows, 30 correct → 83%; accepted 26 rows/23 correct
  // → 88%; declined 10 rows/7 correct → 70% declined-but-right.
  const outcomes: AccuracyOutcome[] = [
    ...rows(3, 3, true, 76, "SMCI"),
    ...rows(3, 3, true, 81, "QQQ"),
    ...rows(3, 3, true, 82, "INDY"),
    ...rows(3, 2, true, 74, "GLD"),
    ...rows(3, 1, true, 74, "AAPL"),
    ...rows(3, 3, true, 84, "MSFT"),
    ...rows(3, 3, true, 85, "VOO"),
    ...rows(3, 3, true, 80, "EMAAR.AE"),
    ...rows(2, 2, true, 80, "HDFCBANK.NS"),
    ...rows(3, 3, false, 82, "NVDA"),
    ...rows(3, 2, false, 71, "TSLA"),
    ...rows(2, 2, false, 69, "META"),
    ...rows(2, 0, false, 66, "AMD"),
    { ticker: "VWO", action: "buy", accepted: true, checkpoint: "3m", correct: null, predictedConfidence: 78 },
  ];
  const stats = accuracyStats(outcomes);

  it("computes 83% overall, 88% accepted, 70% declined-but-right", () => {
    expect(stats.resolved).toBe(36);
    expect(stats.overallAccuracy).toBe(83);
    expect(stats.acceptedAccuracy).toBe(88);
    expect(stats.declinedButRight).toBe(70);
    expect(stats.pending).toBe(1);
  });

  it("marks the 70–80 calibration band over-confident", () => {
    const band = stats.calibration.find((b) => b.band === "70-80");
    expect(band).toBeDefined();
    expect(band!.n).toBeGreaterThan(0);
    expect(band!.overConfident).toBe(true);
    expect(band!.predicted).toBeGreaterThan(band!.realized);
  });

  it("breaks down by asset class", () => {
    const classes = stats.byAssetClass.map((c) => c.assetClass);
    expect(classes).toContain("US equities");
    expect(classes).toContain("ETFs");
    expect(stats.byAssetClass.find((c) => c.assetClass === "Crypto")?.accuracy).toBeNull();
  });
});

/* -------------------------------- twin ------------------------------- */

describe("deriveTwin", () => {
  const memories = [
    { kind: "decision", title: "Sold INDA at −14% Apr 2022 — it recovered in 6 weeks", verdict: "incorrect" },
    { kind: "decision", title: "Sold QQQ at −9% Oct 2023, panic", verdict: "incorrect" },
    { kind: "decision", title: "Bought SMCI after +58% run-up (hype)", verdict: "incorrect" },
    { kind: "decision", title: "Chased momentum buy after 90-day run-up", verdict: "incorrect" },
    { kind: "habit", title: "Drawdowns don't scare you — held through −12% Oct 2024" },
    { kind: "decision", title: "Held NVDA through 18% drop without selling", verdict: "correct" },
  ];
  const profile = { riskTolerance: "moderate-aggressive", horizonYears: 25, preferredIndustries: ["Technology", "Semiconductors", "Financials"] };
  const holdings = [
    { ticker: "NVDA", sector: "US Tech", assetClass: "equity", quantity: 10, currentPrice: 130, beta: 1.72 },
    { ticker: "VOO", sector: "Broad Market", assetClass: "etf", quantity: 10, currentPrice: 486, beta: 1.0 },
    { ticker: "GLD", sector: "Gold", assetClass: "commodity", quantity: 10, currentPrice: 221, beta: 0.12 },
  ];

  it("detects panic-selling behavior and hype-chase mistake deterministically", () => {
    const twin = deriveTwin(memories, profile, holdings, 500);
    expect(twin.behaviorTag).toBe("Panics during corrections");
    expect(twin.behaviorConfidence).toBeGreaterThanOrEqual(80);
    expect(twin.commonMistake).toBe("Overbuying hype stocks");
    expect(twin.preferredIndustries[0]).toBe("Technology");
    expect(twin.fieldsProvenance.behavior.derived_from_count).toBe(2);
    expect(deriveTwin(memories, profile, holdings, 500)).toEqual(twin);
  });

  it("behavioralFitScore penalizes hype-chase buys and panic-prone sells", () => {
    const twin = deriveTwin(memories, profile, holdings, 500);
    const hype = behavioralFitScore({ ticker: "SMCI", action: "buy", momentumPct: 58 }, twin);
    const calm = behavioralFitScore({ ticker: "VOO", action: "buy", momentumPct: 4 }, twin);
    expect(hype).toBeLessThan(calm);
    expect(calm - hype).toBeGreaterThanOrEqual(8);
    const sell = behavioralFitScore({ ticker: "NVDA", action: "sell" }, twin);
    expect(sell).toBeLessThan(calm);
    expect(behavioralFitScore({ action: "buy" }, null)).toBe(70);
  });
});

/* ------------------------------- stress ------------------------------ */

const GFC = {
  key: "gfc_2008",
  name: "Global Financial Crisis",
  period: "SEP 2008–MAR 2009",
  description: "test",
  portfolioDrawdownPct: -31.2,
  benchmarkDrawdownPct: -50.9,
  committeeDrawdownPct: -24.9,
  recoveryMonths: 14,
  sectorImpacts: [
    { sector: "US Tech", pct: -46, weightPct: 34 },
    { sector: "Gold", pct: 9.8, weightPct: 12 },
  ],
  committeeActions: [{ date: "T−1mo", action: "Trim tech", effectPp: -4.1 }],
};

describe("replayCrisis (GFC anchors)", () => {
  const holdings = [
    { ticker: "NVDA", sector: "US Tech", quantity: 100, currentPrice: 131.2 },
    { ticker: "GLD", sector: "Gold", quantity: 36, currentPrice: 221.3 },
  ];
  const replay = replayCrisis(GFC, holdings, 44_650);

  it("anchors all three curves to the design drawdowns", () => {
    const min = (pts: { pct: number }[]) => Math.min(...pts.map((p) => p.pct));
    expect(min(replay.portfolioCurve)).toBe(-31.2);
    expect(min(replay.benchmarkCurve)).toBe(-50.9);
    expect(min(replay.committeeCurve)).toBe(-24.9);
    expect(replay.recoveryMonths).toBe(14);
    expect(replay.committeeRecoveryMonths).toBe(11);
    expect(replay.goldSleevePct).toBe(9.8);
    expect(replay.portfolioCurve[0]).toEqual({ month: 0, pct: 0 });
    // deterministic: same seed → same curve
    expect(buildCurve("gfc_2008:portfolio", -31.2, 14, 18)).toEqual(
      replay.portfolioCurve,
    );
  });
});
