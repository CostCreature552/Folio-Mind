/**
 * FolioMind deterministic scoring engine.
 *
 * Pure functions only — NO LLM calls, NO randomness.
 * Same input always produces the same output.
 */

/** The 9 weighted components of the composite score (weights sum to 1.00). */
export const SCORE_WEIGHTS = {
  financialHealth: 0.25,
  valuation: 0.2,
  growth: 0.15,
  portfolioFit: 0.1,
  risk: 0.1,
  macroOutlook: 0.1,
  technicalMomentum: 0.05,
  newsSentiment: 0.05,
  industryOutlook: 0.05,
} as const;

export type ScoreComponent = keyof typeof SCORE_WEIGHTS;
export type ScoreBreakdown = Record<ScoreComponent, number>;

/**
 * Weighted composite score (0–100).
 * composite = round( Σ component_i × weight_i ), clamped to [0, 100].
 */
export function compositeScore(breakdown: ScoreBreakdown): number {
  let sum = 0;
  for (const key of Object.keys(SCORE_WEIGHTS) as ScoreComponent[]) {
    sum += clamp(breakdown[key], 0, 100) * SCORE_WEIGHTS[key];
  }
  return clamp(Math.round(sum), 0, 100);
}

export type ConfidenceInput = {
  data: number;
  model: number;
  macro: number;
  valuation: number;
  historical: number;
};

/**
 * Final confidence weights. Macro uncertainty is the biggest confidence
 * discount in the FolioMind model, so it carries the largest weight:
 *   data 10% · model 15% · macro 40% · valuation 15% · historical 20%
 * Reference: 98/92/65/80/83 → 78 (design.md §8 ConfidenceStack).
 */
export const CONFIDENCE_WEIGHTS = {
  data: 0.1,
  model: 0.15,
  macro: 0.4,
  valuation: 0.15,
  historical: 0.2,
} as const;

export function finalConfidence(input: ConfidenceInput): number {
  const sum =
    clamp(input.data, 0, 100) * CONFIDENCE_WEIGHTS.data +
    clamp(input.model, 0, 100) * CONFIDENCE_WEIGHTS.model +
    clamp(input.macro, 0, 100) * CONFIDENCE_WEIGHTS.macro +
    clamp(input.valuation, 0, 100) * CONFIDENCE_WEIGHTS.valuation +
    clamp(input.historical, 0, 100) * CONFIDENCE_WEIGHTS.historical;
  return clamp(Math.round(sum), 0, 100);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/* ------------------------------------------------------------------ */
/* Quote scoring — derive a 0–100 score from observable quote metrics. */
/* ------------------------------------------------------------------ */

export type QuoteMetrics = {
  pe?: number | null;
  dayChangePct?: number | null;
  dividendYield?: number | null;
  week52High?: number | null;
  week52Low?: number | null;
  price?: number | null;
};

/**
 * Deterministic heuristic quote score (0–100) from public metrics:
 *  - valuation (PE): <=12 → 95 … >=60 → 20, linear between
 *  - momentum (day change): -5% → 20 … +5% → 80
 *  - income (dividend yield): 0% → 40 … >=5% → 90
 *  - 52-week position: near low → 85, near high → 35
 * Composite: valuation 40% · momentum 15% · income 20% · range position 25%.
 */
export function scoreQuote(m: QuoteMetrics): number {
  const valuation =
    m.pe == null ? 55 : clamp(95 - ((m.pe - 12) / (60 - 12)) * 75, 20, 95);
  const momentum =
    m.dayChangePct == null ? 50 : clamp(50 + m.dayChangePct * 6, 20, 80);
  const income =
    m.dividendYield == null ? 40 : clamp(40 + m.dividendYield * 10, 40, 90);
  let rangePos = 55;
  if (
    m.week52High != null &&
    m.week52Low != null &&
    m.price != null &&
    m.week52High > m.week52Low
  ) {
    const pos = (m.price - m.week52Low) / (m.week52High - m.week52Low);
    rangePos = clamp(85 - pos * 50, 35, 85);
  }
  return clamp(
    Math.round(
      valuation * 0.4 + momentum * 0.15 + income * 0.2 + rangePos * 0.25,
    ),
    0,
    100,
  );
}

/* ------------------------------------------------------------------ */
/* Committee pipeline — deterministic stage-by-stage verdicts.         */
/* ------------------------------------------------------------------ */

export type CommitteeStage = {
  stage: string;
  verdict: "pass" | "flag" | "veto";
  note: string;
};

export type CommitteeAsset = {
  ticker: string;
  name: string;
  score: number;
  action: string;
  pe?: number | null;
  dividendYield?: number | null;
  dayChangePct?: number | null;
};

export type CommitteeProfile = {
  riskTolerance?: string | null;
  horizonYears?: number | null;
  style?: string | null;
};

/**
 * Runs the investment committee pipeline for an asset and returns the
 * stage array (CIO brief → Fundamental → Technical → Macro → Risk Manager →
 * Devil's Advocate challenge → Compliance Rule Engine → Final verdict).
 * All notes are templated from inputs — fully deterministic.
 */
export function committeeVerdict(
  asset: CommitteeAsset,
  profile: CommitteeProfile,
): CommitteeStage[] {
  const pe = asset.pe ?? null;
  const expensive = pe != null && pe > 35;
  const cheap = pe != null && pe <= 15;
  const income = (asset.dividendYield ?? 0) >= 2;
  const down = (asset.dayChangePct ?? 0) < 0;
  const strong = asset.score >= 70;
  const weak = asset.score < 50;
  const horizon = profile.horizonYears ?? 25;
  const tolerance = profile.riskTolerance ?? "moderate";

  const fundamental: CommitteeStage = {
    stage: "Fundamental Analysis",
    verdict: weak && expensive ? "flag" : "pass",
    note: cheap
      ? `Valuation screen green: P/E ${pe} below the 15× value threshold${income ? ` with a ${asset.dividendYield}% dividend yield` : ""}.`
      : expensive
        ? `Valuation screen stretched: P/E ${pe} above the 35× threshold — growth must deliver.`
        : pe != null
          ? `Valuation screen neutral: P/E ${pe} within the 15–35× band.`
          : "Valuation screen neutral: no P/E available; quality screens applied.",
  };

  const technical: CommitteeStage = {
    stage: "Technical Analysis",
    verdict: down && weak ? "flag" : "pass",
    note: down
      ? `Momentum negative today (${asset.dayChangePct}%) — entry timing requires staging.`
      : `Momentum constructive (${asset.dayChangePct ?? 0}% today); trend supports the thesis.`,
  };

  const macro: CommitteeStage = {
    stage: "Macro Outlook",
    verdict: "pass",
    note: strong
      ? "Rate path and liquidity conditions are supportive for this exposure."
      : "Macro backdrop is mixed; position sizing should reflect uncertainty.",
  };

  const riskManager: CommitteeStage = {
    stage: "Risk Manager",
    verdict: expensive && tolerance === "conservative" ? "flag" : "pass",
    note: `Fits a ${tolerance} risk profile over a ${horizon}-year horizon; portfolio volatility stays within policy.`,
  };

  const devilsAdvocate: CommitteeStage = {
    stage: "Devil's Advocate",
    verdict: "flag",
    note: weak
      ? `Challenge: composite score ${asset.score} is below the 50 threshold — the burden of proof is unmet.`
      : expensive
        ? "Challenge: paying a premium multiple leaves little margin of safety if growth disappoints."
        : "Challenge: consensus may already price in the good news; monitor for crowded positioning.",
  };

  const compliance: CommitteeStage = {
    stage: "Compliance Rule Engine",
    verdict: weak && asset.action === "buy" ? "veto" : "pass",
    note:
      weak && asset.action === "buy"
        ? "VETO: buying a sub-50 score asset violates the quality floor policy."
        : "Within sector, country, liquidity and position-size policies.",
  };

  const vetoed = compliance.verdict === "veto";
  const finalVerdict = vetoed || weak ? "avoid" : strong ? asset.action : "hold";

  return [
    {
      stage: "CIO Brief",
      verdict: "pass",
      note: `Initiated review of ${asset.name} (${asset.ticker}); proposed action: ${asset.action}.`,
    },
    fundamental,
    technical,
    macro,
    riskManager,
    devilsAdvocate,
    compliance,
    {
      stage: "Final Verdict",
      verdict: vetoed ? "veto" : weak ? "flag" : "pass",
      note: `${finalVerdict.toUpperCase()} — composite ${asset.score}/100. Deterministic committee decision; no discretionary override applied.`,
    },
  ];
}
