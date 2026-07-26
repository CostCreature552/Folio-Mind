/**
 * FolioMind "Why Not?" engine — deterministic, machine-verifiable reasons
 * for why the committee did NOT recommend a ticker.
 *
 * Design source: research-whynot.md §3 (TSLA demo) + design-p2.md §4.
 * Reason codes: CONCENTRATION, HIGHER_SCORING_ALTERNATIVE, VALUATION,
 * MACRO_REGIME, RISK_ADJUSTED. Contribution weights 32/24/18/14/12.
 */

import { POLICY } from "./flags";

export type WhyNotReasonCode =
  | "CONCENTRATION"
  | "HIGHER_SCORING_ALTERNATIVE"
  | "VALUATION"
  | "MACRO_REGIME"
  | "RISK_ADJUSTED";

export type WhyNotReason = {
  reason_code: WhyNotReasonCode;
  text: string;
  weightPct: number;
  deltaChip: string;
  evidence: Record<string, unknown>;
};

export type WhyNotContext = {
  ticker: string;
  tickerScore: number;
  sector: string;
  sectorExposurePct: number; // current portfolio exposure to that sector
  forwardPe?: number | null;
  pePercentile?: number | null; // historical percentile of current P/E
  projectedSharpe?: number | null;
  portfolioSharpe: number;
  macroRegime: string;
  favoredSectors: string[];
  heldPct?: number | null; // if already held, % of portfolio
  alternative?: {
    ticker: string;
    name: string;
    score: number;
    thesis: string;
  } | null;
};

const WEIGHTS: Record<WhyNotReasonCode, number> = {
  CONCENTRATION: 32,
  HIGHER_SCORING_ALTERNATIVE: 24,
  VALUATION: 18,
  MACRO_REGIME: 14,
  RISK_ADJUSTED: 12,
};

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Returns the ordered reason list (strongest first). Each reason carries a
 * machine-verifiable evidence payload mirroring the live metrics behind it.
 */
export function whyNotRecommended(ctx: WhyNotContext): {
  ticker: string;
  score: number;
  verdict: "avoid";
  heldPct: number | null;
  reasons: WhyNotReason[];
  recommendedInstead: WhyNotContext["alternative"];
} {
  const reasons: WhyNotReason[] = [];

  // 1. CONCENTRATION — sector exposure vs policy limit (flags.ts logic)
  const overLimit = ctx.sectorExposurePct > POLICY.sectorLimitPct;
  if (overLimit) {
    reasons.push({
      reason_code: "CONCENTRATION",
      text: `${ctx.sector} exposure is already ${round1(ctx.sectorExposurePct)}% of your portfolio (limit ${POLICY.sectorLimitPct}%). ${ctx.ticker} adds more of the same risk.`,
      weightPct: WEIGHTS.CONCENTRATION,
      deltaChip: `+${round1(ctx.sectorExposurePct - POLICY.sectorLimitPct)}pp over limit`,
      evidence: {
        sector: ctx.sector,
        exposure_pct: round1(ctx.sectorExposurePct),
        limit_pct: POLICY.sectorLimitPct,
        flag_type: "over_concentration",
      },
    });
  }

  // 2. HIGHER_SCORING_ALTERNATIVE — a better-scoring vehicle on the same theme
  if (ctx.alternative && ctx.alternative.score > ctx.tickerScore) {
    reasons.push({
      reason_code: "HIGHER_SCORING_ALTERNATIVE",
      text: `${ctx.alternative.name} scores higher on the same theme: ${ctx.alternative.ticker} ${ctx.alternative.score} vs ${ctx.ticker} ${ctx.tickerScore}. The committee picks the stronger vehicle.`,
      weightPct: WEIGHTS.HIGHER_SCORING_ALTERNATIVE,
      deltaChip: `−${ctx.alternative.score - ctx.tickerScore} pts`,
      evidence: {
        ticker: ctx.ticker,
        ticker_score: ctx.tickerScore,
        alternative_ticker: ctx.alternative.ticker,
        alternative_score: ctx.alternative.score,
        score_gap: ctx.alternative.score - ctx.tickerScore,
      },
    });
  }

  // 3. VALUATION — P/E percentile of history
  if (ctx.pePercentile != null && ctx.pePercentile >= 80) {
    reasons.push({
      reason_code: "VALUATION",
      text: `Better valuation elsewhere: ${ctx.ticker} trades at ${ctx.forwardPe ?? "?"}× forward earnings (${ordinal(ctx.pePercentile)} percentile of its history).`,
      weightPct: WEIGHTS.VALUATION,
      deltaChip: `${ctx.pePercentile}th pct`,
      evidence: {
        forward_pe: ctx.forwardPe ?? null,
        pe_percentile: ctx.pePercentile,
        threshold_percentile: 80,
      },
    });
  }

  // 4. MACRO_REGIME — regime favours other sectors
  if (!ctx.favoredSectors.includes(ctx.sector)) {
    reasons.push({
      reason_code: "MACRO_REGIME",
      text: `Current macro regime favours ${ctx.favoredSectors.join(" & ")} over high-beta ${ctx.sector} (rate path + credit spreads).`,
      weightPct: WEIGHTS.MACRO_REGIME,
      deltaChip: `regime: ${ctx.macroRegime}`,
      evidence: {
        regime: ctx.macroRegime,
        favored_sectors: ctx.favoredSectors,
        ticker_sector: ctx.sector,
      },
    });
  }

  // 5. RISK_ADJUSTED — projected Sharpe vs portfolio
  if (
    ctx.projectedSharpe != null &&
    ctx.projectedSharpe < ctx.portfolioSharpe
  ) {
    const gap = round1(ctx.portfolioSharpe - ctx.projectedSharpe);
    reasons.push({
      reason_code: "RISK_ADJUSTED",
      text: `Lower risk-adjusted return: ${ctx.ticker} projected Sharpe ${ctx.projectedSharpe} vs portfolio average ${ctx.portfolioSharpe} — it dilutes the whole portfolio's efficiency.`,
      weightPct: WEIGHTS.RISK_ADJUSTED,
      deltaChip: `−${gap.toFixed(2)} Sharpe`,
      evidence: {
        ticker_sharpe: ctx.projectedSharpe,
        portfolio_sharpe: ctx.portfolioSharpe,
        sharpe_gap: round1(gap),
      },
    });
  }

  // Keep design weight order (strongest first).
  reasons.sort((a, b) => b.weightPct - a.weightPct);

  return {
    ticker: ctx.ticker,
    score: ctx.tickerScore,
    verdict: "avoid",
    heldPct: ctx.heldPct ?? null,
    reasons,
    recommendedInstead: ctx.alternative ?? null,
  };
}

function ordinal(n: number): string {
  if (n % 10 === 1 && n % 100 !== 11) return `${n}st`;
  if (n % 10 === 2 && n % 100 !== 12) return `${n}nd`;
  if (n % 10 === 3 && n % 100 !== 13) return `${n}rd`;
  return `${n}th`;
}
