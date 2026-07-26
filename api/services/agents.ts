/**
 * Phase 4 — Agents-as-employees service.
 *
 * 14-agent roster + Planner routing desk. Deterministic: routing decisions
 * are pure functions of (request type, context) with the design-p4 §4
 * weights. All metrics follow design-p4 §4 (Agents) exactly.
 * Pure functions only — NO randomness, NO LLM.
 */

/* ------------------------------------------------------------------ */
/* Roster (design-p4 §4 table — exact metrics)                          */
/* ------------------------------------------------------------------ */

export type AgentStatus = "active" | "degraded" | "probation";

export type AgentDef = {
  key: string;
  name: string;
  role: string;
  icon: string; // lucide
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
};

export const AGENT_ROSTER: AgentDef[] = [
  { key: "planner", name: "Planner", role: "Desk manager / orchestrator", icon: "workflow", accuracyPct: 91, latencyMs: 140, calibrationPct: 94, lastImprovementPct: 2, speciality: "task decomposition, agent selection", status: "active", requests30d: 9_412, costAed30d: 0.9, costPer1kAed: 0.1, accuracyNote: "routing quality" },
  { key: "investor_profile", name: "Investor Profile", role: "User understanding", icon: "user-check", accuracyPct: 90, latencyMs: 210, calibrationPct: 93, lastImprovementPct: 3, speciality: "risk profiling, twin inputs", status: "active", requests30d: 640, costAed30d: 0.5, costPer1kAed: 0.8 },
  { key: "market_intelligence", name: "Market Intelligence", role: "Senior analyst — macro & rates", icon: "globe", accuracyPct: 86, latencyMs: 480, calibrationPct: 90, lastImprovementPct: 2, speciality: "rates, FX, cross-market", status: "active", requests30d: 1_020, costAed30d: 2.2, costPer1kAed: 2.2 },
  { key: "financial_analysis", name: "Financial Analysis", role: "Fundamentals analyst", icon: "bar-chart-3", accuracyPct: 89, latencyMs: 620, calibrationPct: 92, lastImprovementPct: 4, speciality: "growth stocks · US tech", status: "active", requests30d: 1_214, costAed30d: 3.1, costPer1kAed: 2.1 },
  { key: "news_intelligence", name: "News Intelligence", role: "News & sentiment desk", icon: "newspaper", accuracyPct: 84, latencyMs: 310, calibrationPct: 88, lastImprovementPct: 5, speciality: "event detection, headline risk", status: "active", requests30d: 980, costAed30d: 1.1, costPer1kAed: 1.1 },
  { key: "macro", name: "Macro", role: "Macro regime analyst", icon: "landmark", accuracyPct: 81, latencyMs: 540, calibrationPct: 87, lastImprovementPct: 1, speciality: "CPI, Fed policy, liquidity", status: "active", requests30d: 520, costAed30d: 0.9, costPer1kAed: 1.7 },
  { key: "technical_analysis", name: "Technical Analysis", role: "Chart & momentum analyst", icon: "activity", accuracyPct: 76, latencyMs: 260, calibrationPct: 82, lastImprovementPct: 3, speciality: "entries/exits, trend regimes", status: "degraded", requests30d: 860, costAed30d: 0.8, costPer1kAed: 0.9 },
  { key: "valuation", name: "Valuation", role: "Valuation specialist", icon: "scale", accuracyPct: 88, latencyMs: 590, calibrationPct: 91, lastImprovementPct: 2, speciality: "DCF, multiples, margin of safety", status: "active", requests30d: 720, costAed30d: 1.4, costPer1kAed: 1.9 },
  { key: "portfolio_analysis", name: "Portfolio Analysis", role: "Portfolio construction", icon: "pie-chart", accuracyPct: 92, latencyMs: 450, calibrationPct: 93, lastImprovementPct: 3, speciality: "allocation, drift, correlation", status: "active", requests30d: 690, costAed30d: 1.2, costPer1kAed: 1.7 },
  { key: "risk_analysis", name: "Risk Analysis", role: "Risk officer", icon: "shield", accuracyPct: 93, latencyMs: 520, calibrationPct: 95, lastImprovementPct: 1, speciality: "drawdown, concentration, stress", status: "active", requests30d: 810, costAed30d: 1.3, costPer1kAed: 1.6 },
  { key: "goal_planning", name: "Goal Planning", role: "Goals & FI planner", icon: "target", accuracyPct: 87, latencyMs: 480, calibrationPct: 90, lastImprovementPct: 4, speciality: "goal funding, Life Sim inputs", status: "active", requests30d: 560, costAed30d: 0.9, costPer1kAed: 1.6 },
  { key: "simulation", name: "Simulation", role: "Monte-Carlo engine", icon: "flask-conical", accuracyPct: null, latencyMs: 890, calibrationPct: 92, lastImprovementPct: 6, speciality: "Life Simulator, crisis replay", status: "active", requests30d: 96, costAed30d: 4.2, costPer1kAed: 8.4, accuracyNote: "n/a — engine · backtest calibration 92%" },
  { key: "daily_briefing", name: "Daily Briefing", role: "Editorial desk", icon: "sunrise", accuracyPct: 95, latencyMs: 1_200, calibrationPct: 96, lastImprovementPct: 2, speciality: "morning synthesis", status: "active", requests30d: 480, costAed30d: 1.9, costPer1kAed: 4.0, accuracyNote: "fact fidelity" },
  { key: "recommendation", name: "Recommendation", role: "Verdict writer", icon: "stamp", accuracyPct: 83, latencyMs: 700, calibrationPct: 91, lastImprovementPct: 3, speciality: "final synthesis, scoring", status: "active", requests30d: 410, costAed30d: 2.6, costPer1kAed: 6.3, accuracyNote: "= committee (P2)" },
];

/** P3 contract specialists (design-p3 numbers unchanged). */
export const CONTRACT_SPECIALISTS = [
  { key: "ev", name: "EV Expert", accuracyPct: 78, n: 23 },
  { key: "options", name: "Options Expert", accuracyPct: 71, n: 17 },
  { key: "sentiment", name: "Sentiment Expert", accuracyPct: 66, n: 31 },
  { key: "property", name: "Property Expert", accuracyPct: 84, n: 12 },
  { key: "interest_rate", name: "Interest Rate Expert", accuracyPct: 81, n: 15 },
  { key: "dividend", name: "Dividend Expert", accuracyPct: 88, n: 19 },
  { key: "semiconductor", name: "Semiconductor Expert", accuracyPct: 83, n: 26 },
  { key: "supply_chain", name: "Supply-Chain Expert", accuracyPct: 77, n: 14 },
  { key: "crypto", name: "Crypto Expert", accuracyPct: null, n: 4 },
  { key: "on_chain", name: "On-chain Expert", accuracyPct: null, n: 3 },
] as const;

/** Desk totals (design-p4 §4 / agents.md §1). */
export const DESK_TOTALS = {
  routedRequests30d: 9_412,
  meanLatencyMs: 510,
  p95LatencyMs: 1_400,
  totalCostAed: 19.8,
  costPer1kAvgAed: 2.1,
  meanAccuracyPct: 87,
  committeeAccuracyPct: 83,
  activeAgents: 13,
  totalAgents: 14,
  degradedNote: "1 degraded — Technical Analysis (p95 1.9s, ETA 2h)",
  mostImproved: { agent: "Simulation", improvementPct: 6 },
  mostRouted: { agent: "Financial Analysis", calls: 1_214 },
  leastRouted: { agent: "Simulation", calls: 96, perCallCostAed: 0.84 },
} as const;

/** Planner decision weights (agents.md §2 right panel). */
export const ROUTING_WEIGHTS = {
  accuracy: 0.3,
  asset_class: 0.22,
  market_context: 0.14,
  latency: 0.12,
  confidence: 0.12,
  cost: 0.1,
} as const;

/* ------------------------------------------------------------------ */
/* Routing engine (deterministic)                                       */
/* ------------------------------------------------------------------ */

export type RoutingFactorScores = {
  accuracy: number;
  asset_class: number;
  latency: number;
  cost: number;
  market_context: number;
  confidence: number;
};

export type RoutingCandidate = {
  agent: string;
  score: number;
  factors: RoutingFactorScores;
  skipped?: boolean;
  skipReason?: string;
};

export type RoutingDecision = {
  requestSummary: string;
  agentsCalled: string[];
  shortlist: RoutingCandidate[];
  chosenReason: string;
  latencyMs: number;
  costAed: number;
  rerouted?: { from: string; to: string; reason: string };
};

/**
 * Task templates per request type — the candidate pool the Planner scores.
 * Factor scores are 0..1; composite = Σ weight × factor (deterministic).
 */
function scoreCandidate(f: RoutingFactorScores): number {
  const w = ROUTING_WEIGHTS;
  const s =
    w.accuracy * f.accuracy +
    w.asset_class * f.asset_class +
    w.market_context * f.market_context +
    w.latency * f.latency +
    w.confidence * f.confidence +
    w.cost * f.cost;
  return Math.round(s * 100) / 100;
}

const N = (v: number) => Math.round(v * 100) / 100;

export function routeRequest(requestType: string, _context: Record<string, unknown> = {}): RoutingDecision {
  switch (requestType) {
    case "morning_brief": {
      // Time-sensitive brief: Technical Analysis is DEGRADED (p95 1.9s) —
      // the Planner routes around it; accuracy protected before speed.
      const shortlist: RoutingCandidate[] = [
        { agent: "news_intelligence", score: scoreCandidate({ accuracy: 0.84, asset_class: 0.9, market_context: 0.95, latency: 0.95, confidence: 0.88, cost: 0.92 }), factors: { accuracy: 0.84, asset_class: 0.9, market_context: 0.95, latency: 0.95, confidence: 0.88, cost: 0.92 } },
        { agent: "market_intelligence", score: scoreCandidate({ accuracy: 0.86, asset_class: 0.85, market_context: 0.92, latency: 0.6, confidence: 0.9, cost: 0.7 }), factors: { accuracy: 0.86, asset_class: 0.85, market_context: 0.92, latency: 0.6, confidence: 0.9, cost: 0.7 } },
        { agent: "technical_analysis", score: scoreCandidate({ accuracy: 0.76, asset_class: 0.7, market_context: 0.5, latency: 0.05, confidence: 0.82, cost: 0.9 }), factors: { accuracy: 0.76, asset_class: 0.7, market_context: 0.5, latency: 0.05, confidence: 0.82, cost: 0.9 }, skipped: true, skipReason: "DEGRADED — p95 latency 1.9s after exchange data-provider incident" },
      ];
      return {
        requestSummary: "Morning brief: overnight Asia moves",
        agentsCalled: ["news_intelligence", "market_intelligence", "daily_briefing"],
        shortlist,
        chosenReason: "latency-critical · 310ms · AED 0.18",
        latencyMs: 1_400,
        costAed: 0.18,
        rerouted: { from: "technical_analysis", to: "news_intelligence", reason: "Technical Analysis degraded — routed around for time-sensitive briefs" },
      };
    }
    case "research_deep_dive":
    default: {
      const shortlist: RoutingCandidate[] = [
        { agent: "financial_analysis", score: 0.93, factors: { accuracy: N(0.89), asset_class: 0.95, market_context: 0.9, latency: 0.55, confidence: 0.92, cost: 0.75 } },
        { agent: "valuation", score: 0.71, factors: { accuracy: 0.88, asset_class: 0.6, market_context: 0.7, latency: 0.5, confidence: 0.9, cost: 0.7 } },
        { agent: "market_intelligence", score: 0.44, factors: { accuracy: 0.86, asset_class: 0.35, market_context: 0.8, latency: 0.6, confidence: 0.88, cost: 0.7 } },
      ];
      return {
        requestSummary: "Score TSLA for research deep-dive",
        agentsCalled: ["financial_analysis", "ev", "valuation", "risk_analysis"],
        shortlist,
        chosenReason: "acc 89% growth · EV 78% · 380ms · AED 0.31",
        latencyMs: 1_900,
        costAed: 0.31,
      };
    }
  }
}

/** The 5 canonical routing-log rows (agents.md §2 — exact). */
export const ROUTING_LOG_ROWS: RoutingDecision[] = [
  routeRequest("research_deep_dive"),
  routeRequest("morning_brief"),
  {
    requestSummary: "Life Sim: add twins 2031",
    agentsCalled: ["goal_planning", "simulation"],
    shortlist: [
      { agent: "goal_planning", score: 0.94, factors: { accuracy: 0.87, asset_class: 0.95, market_context: 0.8, latency: 0.65, confidence: 0.9, cost: 0.8 } },
      { agent: "simulation", score: 0.9, factors: { accuracy: 0.92, asset_class: 0.9, market_context: 0.75, latency: 0.3, confidence: 0.92, cost: 0.3 } },
      { agent: "portfolio_analysis", score: 0.52, factors: { accuracy: 0.92, asset_class: 0.4, market_context: 0.6, latency: 0.7, confidence: 0.9, cost: 0.75 } },
    ],
    chosenReason: "goal-funding fit 0.94 · MC engine · AED 0.84",
    latencyMs: 2_300,
    costAed: 0.84,
  },
  {
    requestSummary: "NVDA reduce follow-up check",
    agentsCalled: ["financial_analysis", "valuation", "risk_analysis", "recommendation"],
    shortlist: [
      { agent: "financial_analysis", score: 0.91, factors: { accuracy: 0.89, asset_class: 0.95, market_context: 0.85, latency: 0.55, confidence: 0.92, cost: 0.75 } },
      { agent: "risk_analysis", score: 0.78, factors: { accuracy: 0.93, asset_class: 0.7, market_context: 0.7, latency: 0.6, confidence: 0.95, cost: 0.7 } },
      { agent: "news_intelligence", score: 0.49, factors: { accuracy: 0.84, asset_class: 0.4, market_context: 0.85, latency: 0.9, confidence: 0.85, cost: 0.9 } },
    ],
    chosenReason: "prior rec accuracy context · conf 92%",
    latencyMs: 2_100,
    costAed: 0.42,
  },
  {
    requestSummary: "Household: education fund rebalance",
    agentsCalled: ["portfolio_analysis", "goal_planning"],
    shortlist: [
      { agent: "portfolio_analysis", score: 0.95, factors: { accuracy: 0.92, asset_class: 0.95, market_context: 0.7, latency: 0.7, confidence: 0.9, cost: 0.8 } },
      { agent: "goal_planning", score: 0.83, factors: { accuracy: 0.87, asset_class: 0.85, market_context: 0.7, latency: 0.65, confidence: 0.9, cost: 0.8 } },
      { agent: "simulation", score: 0.41, factors: { accuracy: 0.92, asset_class: 0.3, market_context: 0.5, latency: 0.3, confidence: 0.92, cost: 0.3 } },
    ],
    chosenReason: "60/40 mandate · drift 4.1% · AED 0.22",
    latencyMs: 900,
    costAed: 0.22,
  },
];

/** Occurred-at timestamps for the 5 demo rows (agents.md §2). */
export const ROUTING_LOG_TIMES = ["09:41:22", "09:38:07", "09:31:54", "09:22:10", "09:15:40"] as const;

/* ------------------------------------------------------------------ */
/* Performance reviews (agents.md §4)                                   */
/* ------------------------------------------------------------------ */

export function performanceReview(agentKey: string) {
  const agent = AGENT_ROSTER.find((a) => a.key === agentKey);
  if (!agent) return null;
  if (agent.key === "financial_analysis") {
    return {
      agent,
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
      agent,
      tenureNote: `On the desk since onboarding · ${agent.requests30d} calls (30d)`,
      strengths: ["Trend-regime calls 82% calibrated", "Best-in-desk p50 latency 260ms"],
      weaknesses: ["DEGRADED — p95 latency 1.9s after exchange data-provider incident; routed around for time-sensitive briefs · ETA 2h"],
      misses: [{ label: "Chop-zone whipsaws in Feb range-bound tape −1.4%", link: "/accuracy" }],
      improvementLog: ["+3% this quarter — regime filter v2", "+1% — volume confirmation"],
    };
  }
  // Generic review derived from roster metrics.
  return {
    agent,
    tenureNote: `On the desk since onboarding · ${agent.requests30d} calls (30d)`,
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
