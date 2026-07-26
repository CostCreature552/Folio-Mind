import { describe, expect, it } from "vitest";
import {
  compositeScore,
  finalConfidence,
  scoreQuote,
  committeeVerdict,
} from "./scoring";
import { computeFlags } from "./flags";

describe("compositeScore", () => {
  it("computes the weighted 9-component composite", () => {
    // 88*.25 + 91*.2 + 74*.15 + 86*.1 + 68*.1 + 79*.1 + 62*.05 + 71*.05 + 83*.05 = 85.4 → 85
    expect(
      compositeScore({
        financialHealth: 88, valuation: 91, growth: 74, portfolioFit: 86,
        risk: 68, macroOutlook: 79, technicalMomentum: 62, newsSentiment: 71,
        industryOutlook: 83,
      }),
    ).toBe(85);
  });

  it("is clamped to 0–100", () => {
    const zeros = {
      financialHealth: 0, valuation: 0, growth: 0, portfolioFit: 0, risk: 0,
      macroOutlook: 0, technicalMomentum: 0, newsSentiment: 0, industryOutlook: 0,
    };
    expect(compositeScore(zeros)).toBe(0);
  });
});

describe("finalConfidence", () => {
  it("matches the design reference 98/92/65/80/83 → 78", () => {
    expect(
      finalConfidence({ data: 98, model: 92, macro: 65, valuation: 80, historical: 83 }),
    ).toBe(78);
  });
});

describe("scoreQuote", () => {
  it("is deterministic and metric-driven", () => {
    const q = { pe: 13.4, dayChangePct: -0.2, dividendYield: 3.12, week52High: 46.05, week52Low: 39.88, price: 43.1 };
    expect(scoreQuote(q)).toBe(scoreQuote({ ...q }));
    expect(scoreQuote(q)).toBeGreaterThan(50);
  });
});

describe("committeeVerdict", () => {
  const profile = { riskTolerance: "moderate-aggressive", horizonYears: 25, style: "growth" };

  it("produces all 8 stages with a BUY final verdict for strong assets", () => {
    const stages = committeeVerdict(
      { ticker: "VWO", name: "Vanguard EM ETF", score: 84, action: "buy", pe: 13.4, dividendYield: 3.12, dayChangePct: -0.2 },
      profile,
    );
    expect(stages).toHaveLength(8);
    expect(stages[0].stage).toBe("CIO Brief");
    expect(stages.at(-1)?.note).toContain("BUY");
    expect(stages.some((s) => s.stage === "Devil's Advocate" && s.verdict === "flag")).toBe(true);
  });

  it("vetoes buying sub-50 score assets", () => {
    const stages = committeeVerdict(
      { ticker: "TSLA", name: "Tesla", score: 41, action: "buy", pe: 68.4, dayChangePct: -1.8 },
      profile,
    );
    expect(stages.find((s) => s.stage === "Compliance Rule Engine")?.verdict).toBe("veto");
    expect(stages.at(-1)?.note).toContain("AVOID");
  });

  it("same input → same output (no randomness)", () => {
    const asset = { ticker: "AAPL", name: "Apple", score: 66, action: "hold", pe: 29.5 };
    expect(committeeVerdict(asset, profile)).toEqual(committeeVerdict(asset, profile));
  });
});

describe("computeFlags", () => {
  it("flags over-concentration, duplicate exposure and high beta", () => {
    const flags = computeFlags(
      [
        { ticker: "NVDA", name: "NVIDIA", sector: "US Tech", assetClass: "equity", quantity: 10, currentPrice: 10_000, beta: 1.72 },
        { ticker: "AAPL", name: "Apple", sector: "US Tech", assetClass: "equity", quantity: 10, currentPrice: 3_000, beta: 1.24 },
        { ticker: "VOO", name: "Vanguard S&P", sector: "Broad Market", assetClass: "etf", quantity: 10, currentPrice: 9_000, beta: 1.0 },
      ],
      10_000,
    );
    const types = flags.map((f) => f.type);
    expect(types).toContain("over_concentration");
    expect(types).toContain("duplicate_exposure");
    expect(types).toContain("high_beta");
    expect(flags.find((f) => f.type === "over_concentration")?.severity).toBe("red");
  });

  it("returns no flags for an empty portfolio", () => {
    expect(computeFlags([], 0)).toEqual([]);
  });
});
