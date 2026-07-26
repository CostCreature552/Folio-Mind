/**
 * Agents page — design fallbacks (design-p4 §4 / agents.md — exact numbers).
 * Used when tRPC data is unavailable (unseeded DB / signed-out preview).
 * Mirrors api/services/agents.ts constants (client bundle cannot import api/).
 */

export type AgentStatus = "active" | "degraded" | "probation" | "paused";

export interface AgentDef {
  key: string;
  name: string;
  role: string;
  icon: string; // lucide name
  accuracyPct: number | null; // null = engine / n-a
  latencyMs: number;
  calibrationPct: number | null;
  lastImprovementPct: number;
  speciality: string;
  status: AgentStatus;
  requests30d: number;
  costAed30d: number;
  costPer1kAed: number;
  accuracyNote?: string;
}

export const AGENT_ROSTER: AgentDef[] = [
  { key: "planner", name: "Planner", role: "Desk manager / orchestrator", icon: "workflow", accuracyPct: 91, latencyMs: 140, calibrationPct: 94, lastImprovementPct: 2, speciality: "task decomposition, agent selection", status: "active", requests30d: 9412, costAed30d: 0.9, costPer1kAed: 0.1, accuracyNote: "routing quality" },
  { key: "investor_profile", name: "Investor Profile", role: "User understanding", icon: "user-check", accuracyPct: 90, latencyMs: 210, calibrationPct: 93, lastImprovementPct: 3, speciality: "risk profiling, twin inputs", status: "active", requests30d: 640, costAed30d: 0.5, costPer1kAed: 0.8 },
  { key: "market_intelligence", name: "Market Intelligence", role: "Senior analyst — macro & rates", icon: "globe", accuracyPct: 86, latencyMs: 480, calibrationPct: 90, lastImprovementPct: 2, speciality: "rates, FX, cross-market", status: "active", requests30d: 1020, costAed30d: 2.2, costPer1kAed: 2.2 },
  { key: "financial_analysis", name: "Financial Analysis", role: "Fundamentals analyst", icon: "bar-chart-3", accuracyPct: 89, latencyMs: 620, calibrationPct: 92, lastImprovementPct: 4, speciality: "growth stocks · US tech", status: "active", requests30d: 1214, costAed30d: 3.1, costPer1kAed: 2.1 },
  { key: "news_intelligence", name: "News Intelligence", role: "News & sentiment desk", icon: "newspaper", accuracyPct: 84, latencyMs: 310, calibrationPct: 88, lastImprovementPct: 5, speciality: "event detection, headline risk", status: "active", requests30d: 980, costAed30d: 1.1, costPer1kAed: 1.1 },
  { key: "macro", name: "Macro", role: "Macro regime analyst", icon: "landmark", accuracyPct: 81, latencyMs: 540, calibrationPct: 87, lastImprovementPct: 1, speciality: "CPI, Fed policy, liquidity", status: "active", requests30d: 520, costAed30d: 0.9, costPer1kAed: 1.7 },
  { key: "technical_analysis", name: "Technical Analysis", role: "Chart & momentum analyst", icon: "activity", accuracyPct: 76, latencyMs: 260, calibrationPct: 82, lastImprovementPct: 3, speciality: "entries/exits, trend regimes", status: "degraded", requests30d: 860, costAed30d: 0.8, costPer1kAed: 0.9 },
  { key: "valuation", name: "Valuation", role: "Valuation specialist", icon: "scale", accuracyPct: 88, latencyMs: 590, calibrationPct: 91, lastImprovementPct: 2, speciality: "DCF, multiples, margin of safety", status: "active", requests30d: 720, costAed30d: 1.4, costPer1kAed: 1.9 },
  { key: "portfolio_analysis", name: "Portfolio Analysis", role: "Portfolio construction", icon: "pie-chart", accuracyPct: 92, latencyMs: 450, calibrationPct: 93, lastImprovementPct: 3, speciality: "allocation, drift, correlation", status: "active", requests30d: 690, costAed30d: 1.2, costPer1kAed: 1.7 },
  { key: "risk_analysis", name: "Risk Analysis", role: "Risk officer", icon: "shield", accuracyPct: 93, latencyMs: 520, calibrationPct: 95, lastImprovementPct: 1, speciality: "drawdown, concentration, stress", status: "active", requests30d: 810, costAed30d: 1.3, costPer1kAed: 1.6 },
  { key: "goal_planning", name: "Goal Planning", role: "Goals & FI planner", icon: "target", accuracyPct: 87, latencyMs: 480, calibrationPct: 90, lastImprovementPct: 4, speciality: "goal funding, Life Sim inputs", status: "active", requests30d: 560, costAed30d: 0.9, costPer1kAed: 1.6 },
  { key: "simulation", name: "Simulation", role: "Monte-Carlo engine", icon: "flask-conical", accuracyPct: null, latencyMs: 890, calibrationPct: 92, lastImprovementPct: 6, speciality: "Life Simulator, crisis replay", status: "active", requests30d: 96, costAed30d: 4.2, costPer1kAed: 8.4, accuracyNote: "n/a — engine · backtest calibration 92%" },
  { key: "daily_briefing", name: "Daily Briefing", role: "Editorial desk", icon: "sunrise", accuracyPct: 95, latencyMs: 1200, calibrationPct: 96, lastImprovementPct: 2, speciality: "morning synthesis", status: "active", requests30d: 480, costAed30d: 1.9, costPer1kAed: 4.0, accuracyNote: "fact fidelity" },
  { key: "recommendation", name: "Recommendation", role: "Verdict writer", icon: "stamp", accuracyPct: 83, latencyMs: 700, calibrationPct: 91, lastImprovementPct: 3, speciality: "final synthesis, scoring", status: "active", requests30d: 410, costAed30d: 2.6, costPer1kAed: 6.3, accuracyNote: "= committee (P2)" },
];

export const CONTRACT_SPECIALISTS = [
  { key: "ev", name: "EV Expert", accuracyPct: 78 as number | null, n: 23 },
  { key: "options", name: "Options Expert", accuracyPct: 71 as number | null, n: 17 },
  { key: "sentiment", name: "Sentiment Expert", accuracyPct: 66 as number | null, n: 31 },
  { key: "property", name: "Property Expert", accuracyPct: 84 as number | null, n: 12 },
  { key: "interest_rate", name: "Interest Rate Expert", accuracyPct: 81 as number | null, n: 15 },
  { key: "dividend", name: "Dividend Expert", accuracyPct: 88 as number | null, n: 19 },
  { key: "semiconductor", name: "Semiconductor Expert", accuracyPct: 83 as number | null, n: 26 },
  { key: "supply_chain", name: "Supply-Chain Expert", accuracyPct: 77 as number | null, n: 14 },
  { key: "crypto", name: "Crypto Expert", accuracyPct: null as number | null, n: 4 },
  { key: "on_chain", name: "On-chain Expert", accuracyPct: null as number | null, n: 3 },
];

export const DESK_TOTALS = {
  routedRequests30d: 9412,
  meanLatencyMs: 510,
  p95LatencyMs: 1400,
  totalCostAed: 19.8,
  costPer1kAvgAed: 2.1,
  meanAccuracyPct: 87,
  committeeAccuracyPct: 83,
  activeAgents: 13,
  totalAgents: 14,
  degradedNote: "1 degraded — Technical Analysis (p95 1.9s, ETA 2h)",
  mostImproved: { agent: "Simulation", improvementPct: 6 },
};

export const ROUTING_WEIGHTS = [
  { key: "accuracy", label: "Historical accuracy", weight: 0.3 },
  { key: "asset_class", label: "Asset-class fit", weight: 0.22 },
  { key: "market_context", label: "Current market context", weight: 0.14 },
  { key: "latency", label: "Latency", weight: 0.12 },
  { key: "confidence", label: "Confidence", weight: 0.12 },
  { key: "cost", label: "Cost", weight: 0.1 },
] as const;

/* ---------------- routing log demo rows (agents.md §2 — exact) ---------------- */

export interface FactorScores {
  accuracy: number;
  asset_class: number;
  market_context: number;
  latency: number;
  confidence: number;
  cost: number;
}

export interface ShortlistCandidate {
  agent: string; // roster key or contract-specialist key
  score: number;
  factors: FactorScores;
  skipped?: boolean;
  skipReason?: string;
}

export interface RoutingRow {
  id: number;
  time: string;
  requestSummary: string;
  agentsCalled: string[];
  why: string;
  latencyMs: number;
  costAed: number;
  shortlist: ShortlistCandidate[];
  rerouted?: { from: string; reason: string };
}

export const ROUTING_ROWS: RoutingRow[] = [
  {
    id: 1,
    time: "09:41:22",
    requestSummary: "Score TSLA for research deep-dive",
    agentsCalled: ["financial_analysis", "ev", "valuation", "risk_analysis"],
    why: "acc 89% growth · EV 78% · 380ms · AED 0.31",
    latencyMs: 1900,
    costAed: 0.31,
    shortlist: [
      { agent: "financial_analysis", score: 0.93, factors: { accuracy: 0.89, asset_class: 0.95, market_context: 0.9, latency: 0.55, confidence: 0.92, cost: 0.75 } },
      { agent: "valuation", score: 0.71, factors: { accuracy: 0.88, asset_class: 0.6, market_context: 0.7, latency: 0.5, confidence: 0.9, cost: 0.7 } },
      { agent: "market_intelligence", score: 0.44, factors: { accuracy: 0.86, asset_class: 0.35, market_context: 0.8, latency: 0.6, confidence: 0.88, cost: 0.7 } },
    ],
  },
  {
    id: 2,
    time: "09:38:07",
    requestSummary: "Morning brief: overnight Asia moves",
    agentsCalled: ["news_intelligence", "market_intelligence", "daily_briefing"],
    why: "latency-critical · 310ms · AED 0.18",
    latencyMs: 1400,
    costAed: 0.18,
    shortlist: [
      { agent: "news_intelligence", score: 0.9, factors: { accuracy: 0.84, asset_class: 0.9, market_context: 0.95, latency: 0.95, confidence: 0.88, cost: 0.92 } },
      { agent: "market_intelligence", score: 0.82, factors: { accuracy: 0.86, asset_class: 0.85, market_context: 0.92, latency: 0.6, confidence: 0.9, cost: 0.7 } },
      { agent: "technical_analysis", score: 0.53, factors: { accuracy: 0.76, asset_class: 0.7, market_context: 0.5, latency: 0.05, confidence: 0.82, cost: 0.9 }, skipped: true, skipReason: "DEGRADED — p95 latency 1.9s after exchange data-provider incident" },
    ],
    rerouted: { from: "technical_analysis", reason: "Technical Analysis degraded — routed around for time-sensitive briefs" },
  },
  {
    id: 3,
    time: "09:31:54",
    requestSummary: "Life Sim: add twins 2031",
    agentsCalled: ["goal_planning", "simulation"],
    why: "goal-funding fit 0.94 · MC engine · AED 0.84",
    latencyMs: 2300,
    costAed: 0.84,
    shortlist: [
      { agent: "goal_planning", score: 0.94, factors: { accuracy: 0.87, asset_class: 0.95, market_context: 0.8, latency: 0.65, confidence: 0.9, cost: 0.8 } },
      { agent: "simulation", score: 0.9, factors: { accuracy: 0.92, asset_class: 0.9, market_context: 0.75, latency: 0.3, confidence: 0.92, cost: 0.3 } },
      { agent: "portfolio_analysis", score: 0.52, factors: { accuracy: 0.92, asset_class: 0.4, market_context: 0.6, latency: 0.7, confidence: 0.9, cost: 0.75 } },
    ],
  },
  {
    id: 4,
    time: "09:22:10",
    requestSummary: "NVDA reduce follow-up check",
    agentsCalled: ["financial_analysis", "valuation", "risk_analysis", "recommendation"],
    why: "prior rec accuracy context · conf 92% · AED 0.42",
    latencyMs: 2100,
    costAed: 0.42,
    shortlist: [
      { agent: "financial_analysis", score: 0.91, factors: { accuracy: 0.89, asset_class: 0.95, market_context: 0.85, latency: 0.55, confidence: 0.92, cost: 0.75 } },
      { agent: "risk_analysis", score: 0.78, factors: { accuracy: 0.93, asset_class: 0.7, market_context: 0.7, latency: 0.6, confidence: 0.95, cost: 0.7 } },
      { agent: "news_intelligence", score: 0.49, factors: { accuracy: 0.84, asset_class: 0.4, market_context: 0.85, latency: 0.9, confidence: 0.85, cost: 0.9 } },
    ],
  },
  {
    id: 5,
    time: "09:15:40",
    requestSummary: "Household: education fund rebalance",
    agentsCalled: ["portfolio_analysis", "goal_planning"],
    why: "60/40 mandate · drift 4.1% · AED 0.22",
    latencyMs: 900,
    costAed: 0.22,
    shortlist: [
      { agent: "portfolio_analysis", score: 0.95, factors: { accuracy: 0.92, asset_class: 0.95, market_context: 0.7, latency: 0.7, confidence: 0.9, cost: 0.8 } },
      { agent: "goal_planning", score: 0.83, factors: { accuracy: 0.87, asset_class: 0.85, market_context: 0.7, latency: 0.65, confidence: 0.9, cost: 0.8 } },
      { agent: "simulation", score: 0.41, factors: { accuracy: 0.92, asset_class: 0.3, market_context: 0.5, latency: 0.3, confidence: 0.92, cost: 0.3 } },
    ],
  },
];

/** Extra demo rows for the live-feed cycle (slide in from top every ~4s). */
export const LIVE_POOL: Omit<RoutingRow, "id" | "time">[] = [
  {
    requestSummary: "Watchlist alert: SMCI earnings tomorrow",
    agentsCalled: ["news_intelligence", "financial_analysis"],
    why: "earnings event · headline risk · AED 0.19",
    latencyMs: 1100,
    costAed: 0.19,
    shortlist: [
      { agent: "news_intelligence", score: 0.88, factors: { accuracy: 0.84, asset_class: 0.85, market_context: 0.95, latency: 0.9, confidence: 0.88, cost: 0.9 } },
      { agent: "financial_analysis", score: 0.79, factors: { accuracy: 0.89, asset_class: 0.8, market_context: 0.7, latency: 0.5, confidence: 0.92, cost: 0.7 } },
      { agent: "macro", score: 0.44, factors: { accuracy: 0.81, asset_class: 0.35, market_context: 0.6, latency: 0.6, confidence: 0.85, cost: 0.8 } },
    ],
  },
  {
    requestSummary: "Debt check: pay off Loan X vs invest",
    agentsCalled: ["goal_planning", "portfolio_analysis"],
    why: "payoff-vs-invest · guaranteed 6.9% · AED 0.26",
    latencyMs: 1300,
    costAed: 0.26,
    shortlist: [
      { agent: "goal_planning", score: 0.9, factors: { accuracy: 0.87, asset_class: 0.92, market_context: 0.75, latency: 0.65, confidence: 0.9, cost: 0.8 } },
      { agent: "portfolio_analysis", score: 0.72, factors: { accuracy: 0.92, asset_class: 0.6, market_context: 0.65, latency: 0.7, confidence: 0.9, cost: 0.8 } },
      { agent: "simulation", score: 0.5, factors: { accuracy: 0.92, asset_class: 0.4, market_context: 0.5, latency: 0.3, confidence: 0.92, cost: 0.3 } },
    ],
  },
  {
    requestSummary: "Weekly risk digest: concentration scan",
    agentsCalled: ["risk_analysis", "portfolio_analysis"],
    why: "drawdown watch · NVDA 22% sleeve · AED 0.24",
    latencyMs: 1600,
    costAed: 0.24,
    shortlist: [
      { agent: "risk_analysis", score: 0.94, factors: { accuracy: 0.93, asset_class: 0.9, market_context: 0.8, latency: 0.6, confidence: 0.95, cost: 0.75 } },
      { agent: "portfolio_analysis", score: 0.77, factors: { accuracy: 0.92, asset_class: 0.75, market_context: 0.65, latency: 0.7, confidence: 0.9, cost: 0.8 } },
      { agent: "market_intelligence", score: 0.46, factors: { accuracy: 0.86, asset_class: 0.45, market_context: 0.7, latency: 0.6, confidence: 0.9, cost: 0.7 } },
    ],
  },
  {
    requestSummary: "DFM close: EMAAR dividend scan",
    agentsCalled: ["market_intelligence", "dividend"],
    why: "UAE session · dividend 88% · AED 0.21",
    latencyMs: 1200,
    costAed: 0.21,
    shortlist: [
      { agent: "market_intelligence", score: 0.86, factors: { accuracy: 0.86, asset_class: 0.9, market_context: 0.9, latency: 0.6, confidence: 0.9, cost: 0.7 } },
      { agent: "dividend", score: 0.81, factors: { accuracy: 0.88, asset_class: 0.85, market_context: 0.7, latency: 0.55, confidence: 0.86, cost: 0.8 } },
      { agent: "news_intelligence", score: 0.58, factors: { accuracy: 0.84, asset_class: 0.55, market_context: 0.75, latency: 0.95, confidence: 0.88, cost: 0.92 } },
    ],
  },
];

/* ---------------- performance review fallbacks (agents.md §4) ---------------- */

export interface AgentReview {
  tenureNote: string;
  strengths: string[];
  weaknesses: string[];
  misses: { label: string; link: string; note?: string }[];
  improvementLog: string[];
}

export function fallbackReview(agentKey: string): AgentReview | null {
  const agent = AGENT_ROSTER.find((a) => a.key === agentKey);
  if (!agent) return null;
  if (agent.key === "financial_analysis") {
    return {
      tenureNote: "On the desk since onboarding · 1,214 calls (30d)",
      strengths: [
        "Earnings-quality calls 94% in growth stocks",
        "Flagged NVDA valuation risk twice pre-drawdown",
      ],
      weaknesses: [
        "Small-caps accuracy 71% (n=7) — Planner routes these to contract specialists when n<10",
      ],
      misses: [
        { label: "Feb small-cap rotation call −3.1%", link: "/accuracy", note: "Same event as P3 'AI was wrong too'" },
      ],
      improvementLog: [
        "+4% this quarter — earnings-quality model v3",
        "+2% — added guidance-tone analysis",
        "+1% — faster filings ingestion",
      ],
    };
  }
  if (agent.key === "technical_analysis") {
    return {
      tenureNote: `On the desk since onboarding · ${agent.requests30d} calls (30d)`,
      strengths: ["Trend-regime calls 82% calibrated", "Best-in-desk p50 latency 260ms"],
      weaknesses: [
        "DEGRADED — p95 latency 1.9s after exchange data-provider incident; routed around for time-sensitive briefs · ETA 2h",
      ],
      misses: [{ label: "Chop-zone whipsaws in Feb range-bound tape −1.4%", link: "/accuracy" }],
      improvementLog: ["+3% this quarter — regime filter v2", "+1% — volume confirmation"],
    };
  }
  return {
    tenureNote: `On the desk since onboarding · ${agent.requests30d.toLocaleString()} calls (30d)`,
    strengths: [
      agent.accuracyPct !== null
        ? `${agent.accuracyPct}% trailing-90d accuracy in ${agent.speciality}`
        : `Backtest calibration ${agent.calibrationPct}% — engine`,
    ],
    weaknesses: agent.status === "degraded" ? ["Currently degraded — routed around"] : [],
    misses: [],
    improvementLog: [`+${agent.lastImprovementPct}% vs prior quarter`],
  };
}
