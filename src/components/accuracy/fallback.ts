import type { Checkpoint } from "./CheckpointPills";
import type { VerdictKind } from "./VerdictBadge";

/* Design numbers (accuracy.md / design-p2.md §4) — used when unauthenticated
   or when the evaluation API has no rows yet. */

export interface CalibrationBucketLike {
  band: string;
  predicted: number;
  realized: number;
  n: number;
  overConfident: boolean;
}

export interface AccuracyStatsLike {
  total: number;
  resolved: number;
  pending: number;
  overallAccuracy: number;
  acceptedAccuracy: number;
  acceptedResolved: number;
  declinedButRight: number;
  declinedResolved: number;
  byAssetClass: { assetClass: string; accuracy: number | null; n: number }[];
  calibration: CalibrationBucketLike[];
  calibrationGapPp: number;
}

export const FALLBACK_STATS: AccuracyStatsLike = {
  total: 64,
  resolved: 52,
  pending: 12,
  overallAccuracy: 83,
  acceptedAccuracy: 88,
  acceptedResolved: 41,
  declinedButRight: 70,
  declinedResolved: 23,
  byAssetClass: [
    { assetClass: "US equities", accuracy: 85, n: 22 },
    { assetClass: "ETFs", accuracy: 82, n: 14 },
    { assetClass: "Intl/EM", accuracy: 79, n: 11 },
    { assetClass: "Fixed income/cash", accuracy: 91, n: 5 },
    { assetClass: "Crypto", accuracy: null, n: 0 },
  ],
  calibration: [
    { band: "50-60", predicted: 55, realized: 63, n: 8, overConfident: false },
    { band: "60-70", predicted: 66, realized: 70, n: 11, overConfident: false },
    { band: "70-80", predicted: 78, realized: 74, n: 19, overConfident: true },
    { band: "80-90", predicted: 85, realized: 84, n: 11, overConfident: true },
    { band: "90+", predicted: 93, realized: 100, n: 3, overConfident: false },
  ],
  calibrationGapPp: 2,
};

export interface TrackRow {
  id: string;
  ticker: string;
  actionLabel: string;
  assetClass: string;
  issued: string;
  score: number;
  scoreNote?: string;
  confidence: number;
  decision: "accepted" | "declined";
  checks: [Checkpoint, Checkpoint, Checkpoint];
  verdict: VerdictKind;
  why: string;
  twinLink?: boolean;
}

const C = (note?: string): Checkpoint => ({ state: "correct", note });
const X = (note?: string): Checkpoint => ({ state: "incorrect", note });
const P = { state: "pending" } as Checkpoint;

export const FALLBACK_ROWS: TrackRow[] = [
  {
    id: "vwo",
    ticker: "VWO",
    actionLabel: "Increase EM +4%",
    assetClass: "Intl/EM",
    issued: "3 days ago",
    score: 84,
    confidence: 78,
    decision: "accepted",
    checks: [P, P, P],
    verdict: "PENDING",
    why: "Checks pending — thesis: EM valuations at 22nd percentile vs US; INR/AED stability.",
  },
  {
    id: "tsla",
    ticker: "TSLA",
    actionLabel: "Delay purchase",
    assetClass: "US equities",
    issued: "3 days ago",
    score: 41,
    confidence: 71,
    decision: "accepted",
    checks: [P, P, P],
    verdict: "PENDING",
    why: "Checks pending — thesis: valuation at 96th percentile; wait for the compression entry window.",
  },
  {
    id: "loanx",
    ticker: "Loan X",
    actionLabel: "Pay off AED 12,400",
    assetClass: "Fixed income/cash",
    issued: "3 days ago",
    score: 88,
    confidence: 95,
    decision: "accepted",
    checks: [C("3M: guaranteed 6.9% return — thesis confirmed"), P, P],
    verdict: "CORRECT",
    why: "CORRECT at 3M — paying off the 6.9% loan is a guaranteed after-tax return no market asset matched.",
  },
  {
    id: "asmpt",
    ticker: "ASMPT",
    actionLabel: "New position",
    assetClass: "Intl/EM",
    issued: "1 wk ago",
    score: 81,
    confidence: 78,
    decision: "accepted",
    checks: [P, P, P],
    verdict: "PENDING",
    why: "Checks pending — thesis: 22nd-percentile valuation, advanced-packaging order cycle turning up.",
  },
  {
    id: "nvda",
    ticker: "NVDA",
    actionLabel: "Reduce 30%",
    assetClass: "US equities",
    issued: "Mar 2025",
    score: 34,
    confidence: 82,
    decision: "declined",
    checks: [
      C("3M: NVDA −9.8% vs SOX −2.1% — thesis confirmed"),
      C("6M: NVDA −18% — reduce thesis fully confirmed"),
      C("12M: recovered partially; 6M window stands"),
    ],
    verdict: "MISSED-CALL",
    why: "MISSED-CALL — recommendation declined; NVDA fell 18% over 6 months. Cost ≈ AED 9,400. Now a twin memory ('ignored reduce-rec, March').",
    twinLink: true,
  },
  {
    id: "smci",
    ticker: "SMCI",
    actionLabel: "Avoid momentum buy",
    assetClass: "US equities",
    issued: "Jun 2025",
    score: 64,
    scoreNote: "Reflects the twin's −8pt hype penalty",
    confidence: 74,
    decision: "accepted",
    checks: [
      C("3M: SMCI −12.4% post run-up — avoid confirmed"),
      C("6M: SMCI −21% — avoid confirmed"),
      C("12M: thesis holds"),
    ],
    verdict: "AVOIDED-LOSS",
    why: "AVOIDED-LOSS — SMCI mean-reverted after a >40% run-up, matching the twin's 'overbuying hype stocks' pattern.",
    twinLink: true,
  },
  {
    id: "qqq",
    ticker: "QQQ",
    actionLabel: "Add on −9% dip",
    assetClass: "ETFs",
    issued: "Apr 2025",
    score: 77,
    confidence: 73,
    decision: "accepted",
    checks: [
      C("3M: QQQ +8.1% vs SPX +2.9% — thesis confirmed"),
      C("6M: QQQ +11.3% — confirmed"),
      C("12M: confirmed"),
    ],
    verdict: "CORRECT",
    why: "CORRECT — dip-buy thesis played out; correction stayed within the historical −12% band the committee sized for.",
  },
  {
    id: "inda",
    ticker: "INDA",
    actionLabel: "Rebalance trim",
    assetClass: "Intl/EM",
    issued: "Feb 2025",
    score: 69,
    confidence: 70,
    decision: "accepted",
    checks: [
      C("3M: INDA flat vs EM +3.1% — trim confirmed"),
      C("6M: confirmed"),
      C("12M: confirmed"),
    ],
    verdict: "CORRECT",
    why: "CORRECT — India valuation premium compressed; the trimmed proceeds outperformed in EM value.",
  },
  {
    id: "gld",
    ticker: "GLD",
    actionLabel: "Increase hedge +3%",
    assetClass: "ETFs",
    issued: "Jan 2025",
    score: 72,
    confidence: 75,
    decision: "accepted",
    checks: [
      C("3M: GLD +4.2% — hedge working"),
      X("6M: GLD −2.4% vs SPX +6.1% — dragged"),
      C("12M: hedge paid off in the March drawdown"),
    ],
    verdict: "CORRECT",
    why: "CORRECT at 12M — the 6M check failed on carry, but the hedge absorbed the March drawdown as designed.",
  },
  {
    id: "aapl",
    ticker: "AAPL",
    actionLabel: "Trim after run-up",
    assetClass: "US equities",
    issued: "Dec 2024",
    score: 58,
    confidence: 68,
    decision: "accepted",
    checks: [
      X("3M: AAPL +6.8% post-trim — early"),
      X("6M: AAPL +11.9% — trim wrong"),
      C("12M: AAPL gave back gains; net wash"),
    ],
    verdict: "INCORRECT",
    why: "INCORRECT — AAPL continued +14% post-trim. Cause: committee underweighted services-margin expansion; scoring model patched in v7 (see Twin/Memory).",
    twinLink: true,
  },
];
