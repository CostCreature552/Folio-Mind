/* Demo answer (research-whynot.md §3, TSLA) — used when unauthenticated. */

export type WhyNotReasonCode =
  | "CONCENTRATION"
  | "HIGHER_SCORING_ALTERNATIVE"
  | "VALUATION"
  | "MACRO_REGIME"
  | "RISK_ADJUSTED";

export interface WhyNotReasonLike {
  reason_code: WhyNotReasonCode;
  text: string;
  weightPct: number;
  deltaChip: string;
  evidence: Record<string, unknown>;
}

export interface WhyNotAnswer {
  ticker: string;
  score: number;
  verdict: "avoid";
  heldPct: number | null;
  reasons: WhyNotReasonLike[];
  recommendedInstead: { ticker: string; name: string; score: number; thesis: string } | null;
  alreadyHeld: boolean;
  pipeline: { stage: string; verdict: string }[];
}

export const FALLBACK_TSLA: WhyNotAnswer = {
  ticker: "TSLA",
  score: 41,
  verdict: "avoid",
  heldPct: null,
  reasons: [
    {
      reason_code: "CONCENTRATION",
      text: "Tech exposure is already 34% of your portfolio (limit 25%). TSLA adds more of the same risk.",
      weightPct: 32,
      deltaChip: "+9pp over limit",
      evidence: { sector: "US Tech", exposure_pct: 34, limit_pct: 25 },
    },
    {
      reason_code: "HIGHER_SCORING_ALTERNATIVE",
      text: "Microsoft scores higher on the same theme: MSFT 78 vs TSLA 41. The committee picks the stronger vehicle.",
      weightPct: 24,
      deltaChip: "−37 pts",
      evidence: { ticker: "TSLA", ticker_score: 41, alternative_ticker: "MSFT", alternative_score: 78, score_gap: 37 },
    },
    {
      reason_code: "VALUATION",
      text: "Better valuation elsewhere: TSLA trades at 58× forward earnings (96th percentile of its history); the ASMPT opportunity sits at the 22nd percentile.",
      weightPct: 18,
      deltaChip: "96th pct",
      evidence: { forward_pe: 58, pe_percentile: 96, threshold_percentile: 80 },
    },
    {
      reason_code: "MACRO_REGIME",
      text: "Current macro regime favours Healthcare & EM value over high-beta US Tech (rate path + credit spreads).",
      weightPct: 14,
      deltaChip: "regime: risk-selective",
      evidence: { regime: "risk-selective", favored_sectors: ["Healthcare", "EM value"], ticker_sector: "US Tech" },
    },
    {
      reason_code: "RISK_ADJUSTED",
      text: "Lower risk-adjusted return: TSLA projected Sharpe 0.31 vs portfolio average 1.34 — it dilutes the whole portfolio's efficiency.",
      weightPct: 12,
      deltaChip: "−1.03 Sharpe",
      evidence: { ticker_sharpe: 0.31, portfolio_sharpe: 1.34, sharpe_gap: 1.03 },
    },
  ],
  recommendedInstead: {
    ticker: "MSFT",
    name: "Microsoft",
    score: 78,
    thesis:
      "Same AI-platform exposure, 22nd-percentile valuation vs peers, fits your semiconductor/SaaS preference without breaching the tech limit.",
  },
  alreadyHeld: false,
  pipeline: [
    { stage: "CIO Brief", verdict: "pass" },
    { stage: "Fundamental Analysis", verdict: "pass" },
    { stage: "Technical Analysis", verdict: "pass" },
    { stage: "Macro Outlook", verdict: "pass" },
    { stage: "Risk Manager", verdict: "pass" },
    { stage: "Devil's Advocate", verdict: "flag" },
    { stage: "Compliance Rule Engine", verdict: "pass" },
    { stage: "Final Verdict", verdict: "pass" },
  ],
};
