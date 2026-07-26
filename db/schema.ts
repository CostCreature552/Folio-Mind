import {
  mysqlTable,
  mysqlEnum,
  serial,
  bigint,
  boolean,
  int,
  double,
  json,
  varchar,
  text,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/* ------------------------------------------------------------------ */
/* FolioMind — app-specific tables                                     */
/* FK columns referencing a serial() PK use bigint unsigned numbers.   */
/* ------------------------------------------------------------------ */

export const investorProfiles = mysqlTable(
  "investor_profiles",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    age: int("age"),
    country: varchar("country", { length: 100 }),
    taxResidency: varchar("tax_residency", { length: 100 }),
    annualIncome: double("annual_income"),
    monthlyExpenses: double("monthly_expenses"),
    savings: double("savings"),
    emergencyFundMonths: double("emergency_fund_months"),
    debtTotal: double("debt_total"),
    monthlyBudget: double("monthly_budget"),
    experience: varchar("experience", { length: 50 }),
    riskTolerance: varchar("risk_tolerance", { length: 50 }),
    style: varchar("style", { length: 50 }),
    horizonYears: int("horizon_years"),
    preferredMarkets: json("preferred_markets").$type<string[]>(),
    preferredIndustries: json("preferred_industries").$type<string[]>(),
    liquidityNeeds: varchar("liquidity_needs", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({ userIdx: index("investor_profiles_user_idx").on(t.userId) }),
);

export type InvestorProfile = typeof investorProfiles.$inferSelect;
export type InsertInvestorProfile = typeof investorProfiles.$inferInsert;

export const portfolios = mysqlTable(
  "portfolios",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    cashAed: double("cash_aed").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("portfolios_user_idx").on(t.userId) }),
);

export type Portfolio = typeof portfolios.$inferSelect;

export const holdings = mysqlTable(
  "holdings",
  {
    id: serial("id").primaryKey(),
    portfolioId: bigint("portfolioId", { mode: "number", unsigned: true })
      .notNull(),
    ticker: varchar("ticker", { length: 20 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    exchange: varchar("exchange", { length: 40 }).notNull(),
    assetClass: varchar("asset_class", { length: 40 }).notNull(),
    sector: varchar("sector", { length: 60 }).notNull(),
    country: varchar("country", { length: 60 }).notNull(),
    currency: varchar("currency", { length: 8 }).notNull(),
    quantity: double("quantity").notNull(),
    avgCost: double("avg_cost").notNull(),
    currentPrice: double("current_price").notNull(),
    dayChangePct: double("day_change_pct").notNull().default(0),
    pe: double("pe"),
    marketCap: double("market_cap"),
    dividendYield: double("dividend_yield"),
    beta: double("beta"),
  },
  (t) => ({ portfolioIdx: index("holdings_portfolio_idx").on(t.portfolioId) }),
);

export type Holding = typeof holdings.$inferSelect;

export const goals = mysqlTable(
  "goals",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    type: varchar("type", { length: 40 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    targetAed: double("target_aed").notNull(),
    currentAed: double("current_aed").notNull().default(0),
    targetDate: varchar("target_date", { length: 10 }),
    monthlyContribution: double("monthly_contribution").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("goals_user_idx").on(t.userId) }),
);

export type Goal = typeof goals.$inferSelect;

export const marketQuotes = mysqlTable("market_quotes", {
  id: serial("id").primaryKey(),
  ticker: varchar("ticker", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  exchange: varchar("exchange", { length: 40 }).notNull(),
  market: varchar("market", { length: 40 }).notNull(),
  price: double("price").notNull(),
  dayChangePct: double("day_change_pct").notNull().default(0),
  pe: double("pe"),
  marketCap: double("market_cap"),
  dividendYield: double("dividend_yield"),
  week52High: double("week52_high"),
  week52Low: double("week52_low"),
  score: int("score"),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type MarketQuote = typeof marketQuotes.$inferSelect;

export const watchlistItems = mysqlTable(
  "watchlist_items",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    ticker: varchar("ticker", { length: 20 }).notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
    alertType: varchar("alert_type", { length: 20 }),
    alertThreshold: double("alert_threshold"),
    notes: text("notes"),
  },
  (t) => ({ userIdx: index("watchlist_user_idx").on(t.userId) }),
);

export type WatchlistItem = typeof watchlistItems.$inferSelect;

export const recommendations = mysqlTable(
  "recommendations",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    ticker: varchar("ticker", { length: 20 }),
    action: varchar("action", { length: 20 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    summary: text("summary").notNull(),
    compositeScore: int("composite_score").notNull(),
    scoreBreakdown: json("score_breakdown").notNull(),
    confidenceBreakdown: json("confidence_breakdown").notNull(),
    why: text("why").notNull(),
    supportingMetrics: json("supporting_metrics").notNull(),
    risks: json("risks").notNull(),
    alternatives: json("alternatives").notNull(),
    bullCase: text("bull_case"),
    bearCase: text("bear_case"),
    horizon: varchar("horizon", { length: 120 }),
    portfolioImpact: text("portfolio_impact"),
    committeeStages: json("committee_stages").notNull(),
    status: mysqlEnum("status", ["pending", "accepted", "declined"])
      .default("pending")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("recommendations_user_idx").on(t.userId) }),
);

export type Recommendation = typeof recommendations.$inferSelect;

export const timelineEvents = mysqlTable(
  "timeline_events",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    type: varchar("type", { length: 40 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    body: text("body"),
    amountAed: double("amount_aed"),
    ticker: varchar("ticker", { length: 20 }),
    occurredAt: timestamp("occurred_at").notNull(),
  },
  (t) => ({ userIdx: index("timeline_user_idx").on(t.userId) }),
);

export type TimelineEvent = typeof timelineEvents.$inferSelect;

export const memoryEvents = mysqlTable(
  "memory_events",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    kind: varchar("kind", { length: 20 }).notNull(), // decision | reflection | habit
    title: varchar("title", { length: 255 }).notNull(),
    body: text("body"),
    ticker: varchar("ticker", { length: 20 }),
    verdict: varchar("verdict", { length: 20 }), // correct | incorrect | pending
    occurredAt: timestamp("occurred_at").notNull(),
  },
  (t) => ({ userIdx: index("memory_user_idx").on(t.userId) }),
);

export type MemoryEvent = typeof memoryEvents.$inferSelect;

export const dailyBriefs = mysqlTable(
  "daily_briefs",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    briefDate: varchar("brief_date", { length: 10 }).notNull(), // YYYY-MM-DD
    marketSummary: text("market_summary").notNull(),
    portfolioSummary: text("portfolio_summary").notNull(),
    watchlistUpdates: json("watchlist_updates").notNull(),
    economicCalendar: json("economic_calendar").notNull(),
    earningsCalendar: json("earnings_calendar").notNull(),
    risks: json("risks").notNull(),
    opportunities: json("opportunities").notNull(),
    actionItems: json("action_items").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("briefs_user_idx").on(t.userId) }),
);

export type DailyBrief = typeof dailyBriefs.$inferSelect;

/* ------------------------------------------------------------------ */
/* Phase 2 — Digital Twin, evaluation loop, crisis stress testing      */
/* ------------------------------------------------------------------ */

/** Per-field provenance record for the digital twin. */
export type TwinFieldProvenance = {
  value: unknown;
  confidence: number;
  derived_from_count: number;
  note: string;
};

export const digitalTwin = mysqlTable(
  "digital_twin",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true })
      .notNull()
      .unique(),
    version: int("version").notNull().default(1),
    riskAppetite: int("risk_appetite").notNull(),
    behaviorTag: varchar("behavior_tag", { length: 160 }).notNull(),
    behaviorConfidence: int("behavior_confidence").notNull(),
    preferredIndustries: json("preferred_industries").$type<string[]>(),
    avgHoldingYears: double("avg_holding_years").notNull(),
    cashComfortPct: int("cash_comfort_pct").notNull(),
    emotionalBias: varchar("emotional_bias", { length: 160 }).notNull(),
    emotionalBiasConfidence: int("emotional_bias_confidence").notNull(),
    commonMistake: varchar("common_mistake", { length: 160 }).notNull(),
    commonMistakeConfidence: int("common_mistake_confidence").notNull(),
    fieldsProvenance: json("fields_provenance")
      .$type<Record<string, TwinFieldProvenance>>()
      .notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({ userIdx: index("digital_twin_user_idx").on(t.userId) }),
);

export type DigitalTwin = typeof digitalTwin.$inferSelect;

export const twinHistory = mysqlTable(
  "twin_history",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    version: int("version").notNull(),
    snapshot: json("snapshot").$type<Record<string, unknown>>().notNull(),
    changeReason: varchar("change_reason", { length: 500 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("twin_history_user_idx").on(t.userId) }),
);

export type TwinHistory = typeof twinHistory.$inferSelect;

export const evaluationOutcomes = mysqlTable(
  "evaluation_outcomes",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    recommendationId: bigint("recommendationId", {
      mode: "number",
      unsigned: true,
    }).notNull(),
    ticker: varchar("ticker", { length: 20 }),
    action: varchar("action", { length: 20 }).notNull(),
    accepted: boolean("accepted").notNull(),
    userAction: varchar("user_action", { length: 40 }).notNull(),
    checkpoint: mysqlEnum("checkpoint", ["3m", "6m", "12m"]).notNull(),
    outcomePct: double("outcome_pct"),
    correct: boolean("correct"),
    why: text("why"),
    evaluatedAt: timestamp("evaluated_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("evaluation_outcomes_user_idx").on(t.userId),
    recIdx: index("evaluation_outcomes_rec_idx").on(t.recommendationId),
  }),
);

export type EvaluationOutcome = typeof evaluationOutcomes.$inferSelect;

export type CrisisSectorImpact = { sector: string; pct: number; weightPct?: number };
export type CrisisCommitteeAction = { date: string; action: string; effectPp?: number };

export const crisisScenarios = mysqlTable("crisis_scenarios", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  period: varchar("period", { length: 60 }).notNull(),
  description: text("description").notNull(),
  portfolioDrawdownPct: double("portfolio_drawdown_pct").notNull(),
  benchmarkDrawdownPct: double("benchmark_drawdown_pct").notNull(),
  committeeDrawdownPct: double("committee_drawdown_pct").notNull(),
  recoveryMonths: int("recovery_months").notNull(),
  sectorImpacts: json("sector_impacts")
    .$type<CrisisSectorImpact[]>()
    .notNull(),
  committeeActions: json("committee_actions")
    .$type<CrisisCommitteeAction[]>()
    .notNull(),
});

export type CrisisScenario = typeof crisisScenarios.$inferSelect;

/* ------------------------------------------------------------------ */
/* Phase 3 — knowledge graph, dynamic expert panels, shadow portfolio  */
/* ------------------------------------------------------------------ */

export const graphEntities = mysqlTable(
  "graph_entities",
  {
    id: serial("id").primaryKey(),
    key: varchar("key", { length: 60 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    type: mysqlEnum("type", ["macro", "sector", "asset", "portfolio", "goal"]).notNull(),
    subtype: varchar("subtype", { length: 60 }),
    metadata: json("metadata").$type<Record<string, unknown>>(),
  },
  (t) => ({ keyIdx: index("graph_entities_key_idx").on(t.key) }),
);

export type GraphEntity = typeof graphEntities.$inferSelect;

export const graphEdges = mysqlTable(
  "graph_edges",
  {
    id: serial("id").primaryKey(),
    fromEntityId: bigint("from_entity_id", { mode: "number", unsigned: true }).notNull(),
    toEntityId: bigint("to_entity_id", { mode: "number", unsigned: true }).notNull(),
    relationship: varchar("relationship", { length: 160 }).notNull(),
    strength: double("strength").notNull(), // signed −1..1
    evidence: text("evidence"),
  },
  (t) => ({
    fromIdx: index("graph_edges_from_idx").on(t.fromEntityId),
    toIdx: index("graph_edges_to_idx").on(t.toEntityId),
  }),
);

export type GraphEdge = typeof graphEdges.$inferSelect;

export const shadowPortfolios = mysqlTable(
  "shadow_portfolios",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull().unique(),
    inceptionDate: varchar("inception_date", { length: 10 }).notNull(),
    totalReturnPct: double("total_return_pct").notNull(),
    virtualCash: double("virtual_cash").notNull(),
  },
  (t) => ({ userIdx: index("shadow_portfolios_user_idx").on(t.userId) }),
);

export type ShadowPortfolio = typeof shadowPortfolios.$inferSelect;

export const shadowHoldings = mysqlTable(
  "shadow_holdings",
  {
    id: serial("id").primaryKey(),
    shadowPortfolioId: bigint("shadow_portfolio_id", { mode: "number", unsigned: true }).notNull(),
    ticker: varchar("ticker", { length: 20 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    weightPct: double("weight_pct").notNull(),
    entryDate: varchar("entry_date", { length: 10 }),
    entryPrice: double("entry_price"),
    currentPrice: double("current_price"),
    returnPct: double("return_pct"),
    recommendationId: bigint("recommendation_id", { mode: "number", unsigned: true }),
    recCount: int("rec_count").notNull().default(1),
  },
  (t) => ({ spIdx: index("shadow_holdings_sp_idx").on(t.shadowPortfolioId) }),
);

export type ShadowHolding = typeof shadowHoldings.$inferSelect;

export const shadowTrades = mysqlTable(
  "shadow_trades",
  {
    id: serial("id").primaryKey(),
    shadowPortfolioId: bigint("shadow_portfolio_id", { mode: "number", unsigned: true }).notNull(),
    ticker: varchar("ticker", { length: 20 }).notNull(),
    action: varchar("action", { length: 10 }).notNull(), // BUY | SELL | TRIM
    date: varchar("date", { length: 10 }).notNull(),
    price: double("price"),
    amountAed: double("amount_aed").notNull(),
    recommendationId: bigint("recommendation_id", { mode: "number", unsigned: true }),
    recLabel: varchar("rec_label", { length: 60 }),
    outcomePct: double("outcome_pct"),
    userEcho: varchar("user_echo", { length: 40 }), // acted | declined | different | ignored_right
    note: text("note"),
  },
  (t) => ({ spIdx: index("shadow_trades_sp_idx").on(t.shadowPortfolioId) }),
);

export type ShadowTrade = typeof shadowTrades.$inferSelect;

export const shadowSnapshots = mysqlTable(
  "shadow_snapshots",
  {
    id: serial("id").primaryKey(),
    shadowPortfolioId: bigint("shadow_portfolio_id", { mode: "number", unsigned: true }).notNull(),
    month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
    userReturnPct: double("user_return_pct").notNull(), // monthly
    aiReturnPct: double("ai_return_pct").notNull(), // monthly
    gapPp: double("gap_pp").notNull(), // running gap
    story: varchar("story", { length: 255 }),
  },
  (t) => ({ spIdx: index("shadow_snapshots_sp_idx").on(t.shadowPortfolioId) }),
);

export type ShadowSnapshot = typeof shadowSnapshots.$inferSelect;

export type ExpertRosterEntry = {
  key: string;
  name: string;
  speciality: string;
  accuracy_pct: number | null; // null → "new"
  memo_template: string;
};

export const expertPanels = mysqlTable("expert_panels", {
  id: serial("id").primaryKey(),
  assetClassKey: varchar("asset_class_key", { length: 40 }).notNull().unique(),
  experts: json("experts").$type<ExpertRosterEntry[]>().notNull(),
});

export type ExpertPanel = typeof expertPanels.$inferSelect;

/* ------------------------------------------------------------------ */
/* Phase 4 — Household, Life Simulator, Agent registry, Money          */
/* ------------------------------------------------------------------ */

export type HouseholdPermissions = {
  view: boolean;
  manage: boolean;
  readonly: boolean;
  scopes?: {
    viewBalances?: boolean;
    viewGoals?: boolean;
    proposeTrades?: boolean;
    executeTrades?: boolean;
    manageMembers?: boolean;
  };
  memoryTwinShared?: false; // privacy boundary — never shared
};

export const householdGroups = mysqlTable(
  "household_groups",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    createdBy: bigint("created_by", { mode: "number", unsigned: true }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({ createdByIdx: index("household_groups_creator_idx").on(t.createdBy) }),
);

export type HouseholdGroup = typeof householdGroups.$inferSelect;

export const householdMembers = mysqlTable(
  "household_members",
  {
    id: serial("id").primaryKey(),
    householdId: bigint("household_id", { mode: "number", unsigned: true }).notNull(),
    userId: bigint("user_id", { mode: "number", unsigned: true }), // null = pending invite
    name: varchar("name", { length: 160 }).notNull(),
    role: mysqlEnum("role", ["owner", "parent", "member", "child", "advisor"]).notNull(),
    relationship: varchar("relationship", { length: 120 }),
    avatarInitial: varchar("avatar_initial", { length: 4 }),
    netWorthAed: double("net_worth_aed").notNull().default(0),
    permissions: json("permissions").$type<HouseholdPermissions>().notNull(),
    status: mysqlEnum("status", ["active", "invited"]).notNull().default("active"),
  },
  (t) => ({ householdIdx: index("household_members_household_idx").on(t.householdId) }),
);

export type HouseholdMember = typeof householdMembers.$inferSelect;

export const householdGoals = mysqlTable(
  "household_goals",
  {
    id: serial("id").primaryKey(),
    householdId: bigint("household_id", { mode: "number", unsigned: true }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    targetAed: double("target_aed").notNull(),
    currentAed: double("current_aed").notNull().default(0),
    ownerMemberId: bigint("owner_member_id", { mode: "number", unsigned: true }),
  },
  (t) => ({ householdIdx: index("household_goals_household_idx").on(t.householdId) }),
);

export type HouseholdGoal = typeof householdGoals.$inferSelect;

export const householdActivity = mysqlTable(
  "household_activity",
  {
    id: serial("id").primaryKey(),
    householdId: bigint("household_id", { mode: "number", unsigned: true }).notNull(),
    memberId: bigint("member_id", { mode: "number", unsigned: true }).notNull(),
    action: varchar("action", { length: 60 }).notNull(),
    detail: text("detail").notNull(),
    occurredAt: timestamp("occurred_at").notNull(),
  },
  (t) => ({ householdIdx: index("household_activity_household_idx").on(t.householdId) }),
);

export type HouseholdActivity = typeof householdActivity.$inferSelect;

export type LifeAnswer = {
  verdict: string;
  age_alt: number;
  contribution_alt: number;
};

export const lifeScenarios = mysqlTable(
  "life_scenarios",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    preset: mysqlEnum("preset", ["conservative", "base", "optimistic"]).notNull().default("base"),
    inflationPct: double("inflation_pct").notNull(),
    returnPct: double("return_pct").notNull(),
    salaryGrowthPct: double("salary_growth_pct").notNull(),
    retirementAge: int("retirement_age").notNull(),
    probabilityPct: int("probability_pct").notNull(),
    answer: json("answer").$type<LifeAnswer>().notNull(),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => ({ userIdx: index("life_scenarios_user_idx").on(t.userId) }),
);

export type LifeScenario = typeof lifeScenarios.$inferSelect;

export type LifeEventImpact = {
  investable_delta_aed: number;
  expense_delta_monthly: number;
  note: string;
};

export const lifeEvents = mysqlTable(
  "life_events",
  {
    id: serial("id").primaryKey(),
    scenarioId: bigint("scenario_id", { mode: "number", unsigned: true }).notNull(),
    type: mysqlEnum("type", ["house", "children", "crash", "sabbatical", "retirement", "custom"]).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    year: int("year").notNull(),
    impact: json("impact").$type<LifeEventImpact>().notNull(),
    sortOrder: int("sort_order").notNull().default(0),
  },
  (t) => ({ scenarioIdx: index("life_events_scenario_idx").on(t.scenarioId) }),
);

export type LifeEvent = typeof lifeEvents.$inferSelect;

export const agentPerformance = mysqlTable(
  "agent_performance",
  {
    id: serial("id").primaryKey(),
    agentKey: varchar("agent_key", { length: 60 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    role: varchar("role", { length: 160 }).notNull(),
    accuracyPct: int("accuracy_pct"), // null = engine (Simulation) or "new" (contract)
    avgLatencyMs: int("avg_latency_ms").notNull(),
    calibrationPct: int("calibration_pct"),
    lastImprovementPct: double("last_improvement_pct").notNull().default(0),
    speciality: varchar("speciality", { length: 255 }),
    requestsTotal: int("requests_total").notNull().default(0),
    costAedTotal: double("cost_aed_total").notNull().default(0),
    status: mysqlEnum("status", ["active", "degraded", "probation"]).notNull().default("active"),
    period: varchar("period", { length: 20 }).notNull().default("30d"),
  },
  (t) => ({ agentIdx: index("agent_performance_agent_idx").on(t.agentKey) }),
);

export type AgentPerformance = typeof agentPerformance.$inferSelect;

export type RoutingShortlistEntry = {
  agent: string;
  score: number;
  factors: { accuracy: number; latency: number; cost: number; asset_class: number };
};

export const routingLog = mysqlTable(
  "routing_log",
  {
    id: serial("id").primaryKey(),
    requestSummary: varchar("request_summary", { length: 255 }).notNull(),
    agentsCalled: json("agents_called").$type<string[]>().notNull(),
    routingReason: json("routing_reason")
      .$type<{ shortlist: RoutingShortlistEntry[]; chosen_reason: string }>()
      .notNull(),
    latencyMs: int("latency_ms").notNull(),
    occurredAt: timestamp("occurred_at").notNull(),
  },
  (t) => ({ occurredIdx: index("routing_log_occurred_idx").on(t.occurredAt) }),
);

export type RoutingLog = typeof routingLog.$inferSelect;

export const debtAccounts = mysqlTable(
  "debt_accounts",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    balanceAed: double("balance_aed").notNull(),
    ratePct: double("rate_pct").notNull(),
    minPaymentAed: double("min_payment_aed").notNull(),
  },
  (t) => ({ userIdx: index("debt_accounts_user_idx").on(t.userId) }),
);

export type DebtAccount = typeof debtAccounts.$inferSelect;

export const cashflowItems = mysqlTable(
  "cashflow_items",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
    kind: mysqlEnum("kind", ["income", "expense"]).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    amountAedMonthly: double("amount_aed_monthly").notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    recurring: boolean("recurring").notNull().default(true),
  },
  (t) => ({ userIdx: index("cashflow_items_user_idx").on(t.userId) }),
);

export type CashflowItem = typeof cashflowItems.$inferSelect;
