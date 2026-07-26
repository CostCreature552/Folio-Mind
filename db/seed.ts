/**
 * FolioMind seed — idempotent.
 *
 * `npx tsx db/seed.ts` seeds global market quotes, then seeds the demo
 * persona (Ashwin) for the first user in the users table.
 * `seedDemoUser(userId)` is also called lazily from the profile router on
 * first login when a user has no investor profile yet.
 *
 * All numbers follow design.md §8 "Consistent Numbers":
 *   Net worth AED 412,850 = portfolio AED 368,200 + cash AED 44,650.
 */
import { eq } from "drizzle-orm";
import { getDb } from "../api/queries/connection";
import {
  users,
  investorProfiles,
  portfolios,
  holdings,
  goals,
  marketQuotes,
  watchlistItems,
  recommendations,
  timelineEvents,
  memoryEvents,
  dailyBriefs,
  digitalTwin,
  twinHistory,
  evaluationOutcomes,
  crisisScenarios,
  graphEntities,
  graphEdges,
  shadowPortfolios,
  shadowHoldings,
  shadowTrades,
  shadowSnapshots,
  expertPanels,
  householdGroups,
  householdMembers,
  householdGoals,
  householdActivity,
  lifeScenarios,
  lifeEvents,
  agentPerformance,
  routingLog,
  debtAccounts,
  cashflowItems,
} from "./schema";
import { scoreQuote } from "../api/services/scoring";
import { GRAPH_ENTITIES, GRAPH_EDGES } from "../api/services/graph";
import { EXPERT_PANELS } from "../api/services/experts";
import { MONTHLY } from "../api/services/shadow";
import { CANONICAL_EVENTS, CANONICAL_ANSWER } from "../api/services/life";
import { AGENT_ROSTER, CONTRACT_SPECIALISTS, ROUTING_LOG_ROWS } from "../api/services/agents";
import { LOAN_X, CASHFLOW_ITEMS } from "../api/services/money";

export const AED_PER_USD = 3.6725;

/* ------------------------------------------------------------------ */
/* Market quotes (global, shared across users)                          */
/* ------------------------------------------------------------------ */

type SeedQuote = {
  ticker: string;
  name: string;
  exchange: string;
  market: string;
  price: number;
  dayChangePct: number;
  pe?: number;
  marketCap?: number; // in local currency, absolute (e.g. 2_910_000 = 2.91T USD millions)
  dividendYield?: number;
  week52High?: number;
  week52Low?: number;
};

const QUOTES: SeedQuote[] = [
  // US
  { ticker: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", market: "US", price: 189.84, dayChangePct: 1.2, pe: 29.5, marketCap: 2_910_000, dividendYield: 0.52, week52High: 199.62, week52Low: 164.08 },
  { ticker: "MSFT", name: "Microsoft Corp.", exchange: "NASDAQ", market: "US", price: 425.32, dayChangePct: 0.8, pe: 35.9, marketCap: 3_160_000, dividendYield: 0.72, week52High: 468.35, week52Low: 385.58 },
  { ticker: "NVDA", name: "NVIDIA Corp.", exchange: "NASDAQ", market: "US", price: 131.2, dayChangePct: -2.4, pe: 62.1, marketCap: 3_230_000, dividendYield: 0.03, week52High: 158.71, week52Low: 86.62 },
  { ticker: "TSLA", name: "Tesla Inc.", exchange: "NASDAQ", market: "US", price: 248.5, dayChangePct: -1.8, pe: 68.4, marketCap: 792_000, week52High: 278.98, week52Low: 138.8 },
  { ticker: "AMZN", name: "Amazon.com Inc.", exchange: "NASDAQ", market: "US", price: 186.1, dayChangePct: 0.6, pe: 42.8, marketCap: 1_940_000, week52High: 201.2, week52Low: 151.61 },
  { ticker: "GOOGL", name: "Alphabet Inc. Class A", exchange: "NASDAQ", market: "US", price: 178.4, dayChangePct: 0.9, pe: 24.1, marketCap: 2_200_000, dividendYield: 0.45, week52High: 191.75, week52Low: 140.53 },
  { ticker: "META", name: "Meta Platforms Inc.", exchange: "NASDAQ", market: "US", price: 512.7, dayChangePct: 1.4, pe: 28.3, marketCap: 1_300_000, dividendYield: 0.39, week52High: 602.95, week52Low: 442.65 },
  { ticker: "AMD", name: "Advanced Micro Devices", exchange: "NASDAQ", market: "US", price: 162.3, dayChangePct: -0.7, pe: 44.2, marketCap: 262_000, week52High: 187.28, week52Low: 121.05 },
  { ticker: "SPY", name: "SPDR S&P 500 ETF", exchange: "NYSE Arca", market: "US", price: 528.1, dayChangePct: 0.6, pe: 24.9, marketCap: 528_000, dividendYield: 1.31, week52High: 541.22, week52Low: 465.7 },
  { ticker: "VOO", name: "Vanguard S&P 500 ETF", exchange: "NYSE Arca", market: "US", price: 486.2, dayChangePct: 0.6, pe: 25.1, marketCap: 1_100_000, dividendYield: 1.34, week52High: 498.4, week52Low: 428.9 },
  { ticker: "QQQ", name: "Invesco QQQ Trust", exchange: "NASDAQ", market: "US", price: 452.8, dayChangePct: 0.9, pe: 29.7, marketCap: 178_000, dividendYield: 0.55, week52High: 468.1, week52Low: 392.4 },
  { ticker: "VWO", name: "Vanguard Emerging Markets ETF", exchange: "NYSE Arca", market: "US", price: 43.1, dayChangePct: -0.2, pe: 13.4, marketCap: 82_000, dividendYield: 3.12, week52High: 46.05, week52Low: 39.88 },
  // India
  { ticker: "RELIANCE.NS", name: "Reliance Industries", exchange: "NSE", market: "India", price: 2912.4, dayChangePct: -0.4, pe: 28.2, marketCap: 19_700_000, dividendYield: 0.31, week52High: 3217.6, week52Low: 2630.1 },
  { ticker: "TCS.NS", name: "Tata Consultancy Services", exchange: "NSE", market: "India", price: 3842.1, dayChangePct: 0.5, pe: 30.1, marketCap: 13_900_000, dividendYield: 1.24, week52High: 4254.75, week52Low: 3591.3 },
  { ticker: "HDFCBANK.NS", name: "HDFC Bank", exchange: "NSE", market: "India", price: 1486.2, dayChangePct: 0.2, pe: 17.4, marketCap: 11_300_000, dividendYield: 1.28, week52High: 1794.0, week52Low: 1363.55 },
  { ticker: "INFY.NS", name: "Infosys Ltd.", exchange: "NSE", market: "India", price: 1512.8, dayChangePct: -0.1, pe: 24.6, marketCap: 6_300_000, dividendYield: 2.41, week52High: 1724.1, week52Low: 1358.35 },
  { ticker: "TATAMOTORS.NS", name: "Tata Motors", exchange: "NSE", market: "India", price: 942.3, dayChangePct: 1.1, pe: 10.2, marketCap: 3_100_000, dividendYield: 0.32, week52High: 1065.6, week52Low: 787.65 },
  { ticker: "INDY", name: "iShares India 50 ETF", exchange: "NASDAQ", market: "US", price: 52.4, dayChangePct: 0.3, pe: 22.8, marketCap: 1_300, dividendYield: 0.4, week52High: 56.9, week52Low: 46.1 },
  // UAE
  { ticker: "EMAAR.AE", name: "Emaar Properties", exchange: "DFM", market: "UAE", price: 8.42, dayChangePct: 0.7, pe: 6.8, marketCap: 74_400, dividendYield: 5.9, week52High: 9.12, week52Low: 7.05 },
  { ticker: "FAB.ADX", name: "First Abu Dhabi Bank", exchange: "ADX", market: "UAE", price: 13.1, dayChangePct: 0.2, pe: 9.4, marketCap: 144_800, dividendYield: 5.4, week52High: 14.24, week52Low: 11.62 },
  { ticker: "SALIK.AE", name: "Salik Company", exchange: "DFM", market: "UAE", price: 3.62, dayChangePct: -0.3, pe: 18.2, marketCap: 27_200, dividendYield: 4.1, week52High: 3.98, week52Low: 3.21 },
  { ticker: "DEWA.AE", name: "Dubai Electricity & Water", exchange: "DFM", market: "UAE", price: 2.48, dayChangePct: 0.4, pe: 15.6, marketCap: 124_000, dividendYield: 5.0, week52High: 2.71, week52Low: 2.25 },
  { ticker: "EAND.AE", name: "e& (Etisalat Group)", exchange: "ADX", market: "UAE", price: 17.84, dayChangePct: -0.1, pe: 13.9, marketCap: 155_100, dividendYield: 4.5, week52High: 19.6, week52Low: 15.9 },
  // Hong Kong (opportunity)
  { ticker: "ASMPT.HK", name: "ASMPT Ltd. (Asian semiconductors)", exchange: "HKEX", market: "Hong Kong", price: 71.8, dayChangePct: 6.2, pe: 21.6, marketCap: 29_600, dividendYield: 1.8, week52High: 96.4, week52Low: 61.2 },
  // UK/EU
  { ticker: "HSBA.L", name: "HSBC Holdings", exchange: "LSE", market: "UK/EU", price: 712.4, dayChangePct: 0.4, pe: 9.8, marketCap: 128_000, dividendYield: 5.1, week52High: 768.2, week52Low: 602.1 },
  { ticker: "SHEL.L", name: "Shell plc", exchange: "LSE", market: "UK/EU", price: 2512.0, dayChangePct: 0.9, pe: 11.2, marketCap: 158_000, dividendYield: 3.9, week52High: 2898.5, week52Low: 2310.0 },
  { ticker: "ASML.AS", name: "ASML Holding", exchange: "Euronext AMS", market: "UK/EU", price: 872.4, dayChangePct: 1.1, pe: 38.6, marketCap: 342_000, dividendYield: 0.75, week52High: 945.2, week52Low: 662.4 },
  { ticker: "SAP.DE", name: "SAP SE", exchange: "XETRA", market: "UK/EU", price: 188.6, dayChangePct: 0.6, pe: 41.2, marketCap: 220_000, dividendYield: 1.2, week52High: 205.4, week52Low: 158.9 },
  { ticker: "MC.PA", name: "LVMH Moët Hennessy", exchange: "Euronext PAR", market: "UK/EU", price: 682.5, dayChangePct: -0.5, pe: 22.4, marketCap: 341_000, dividendYield: 1.9, week52High: 762.4, week52Low: 618.1 },
  // Japan
  { ticker: "7203.T", name: "Toyota Motor Corp.", exchange: "TSE", market: "Japan", price: 3412.0, dayChangePct: 0.9, pe: 8.9, marketCap: 44_600_000, dividendYield: 2.8, week52High: 3980.0, week52Low: 2812.0 },
  { ticker: "6758.T", name: "Sony Group Corp.", exchange: "TSE", market: "Japan", price: 2985.0, dayChangePct: 1.3, pe: 21.4, marketCap: 18_200_000, dividendYield: 0.6, week52High: 3380.0, week52Low: 2412.0 },
  { ticker: "9984.T", name: "SoftBank Group", exchange: "TSE", market: "Japan", price: 8920.0, dayChangePct: -0.6, pe: 14.7, marketCap: 12_900_000, dividendYield: 0.5, week52High: 10480.0, week52Low: 7210.0 },
  { ticker: "8306.T", name: "Mitsubishi UFJ Financial", exchange: "TSE", market: "Japan", price: 1624.0, dayChangePct: 0.5, pe: 12.3, marketCap: 19_800_000, dividendYield: 3.1, week52High: 1890.0, week52Low: 1302.0 },
];

export async function seedMarketQuotes() {
  const db = getDb();
  for (const q of QUOTES) {
    const row = {
      ticker: q.ticker,
      name: q.name,
      exchange: q.exchange,
      market: q.market,
      price: q.price,
      dayChangePct: q.dayChangePct,
      pe: q.pe ?? null,
      marketCap: q.marketCap ?? null,
      dividendYield: q.dividendYield ?? null,
      week52High: q.week52High ?? null,
      week52Low: q.week52Low ?? null,
      score: scoreQuote(q),
    };
    await db
      .insert(marketQuotes)
      .values(row)
      .onDuplicateKeyUpdate({ set: row });
  }
  return QUOTES.length;
}

/* ------------------------------------------------------------------ */
/* Demo user (Ashwin persona) — idempotent per userId                   */
/* ------------------------------------------------------------------ */

const D = (s: string) => new Date(`${s}T09:00:00Z`);

export async function seedDemoUser(userId: number) {
  const db = getDb();

  // Idempotency: if the user already has a profile, do nothing.
  const existing = await db
    .select({ id: investorProfiles.id })
    .from(investorProfiles)
    .where(eq(investorProfiles.userId, userId))
    .limit(1);
  if (existing.length > 0) return { seeded: false };

  await seedMarketQuotes();

  /* Profile — Ashwin, 22, Dubai */
  await db.insert(investorProfiles).values({
    userId,
    age: 22,
    country: "United Arab Emirates",
    taxResidency: "UAE",
    annualIncome: 240_000,
    monthlyExpenses: 8_200,
    savings: 44_650,
    emergencyFundMonths: 4.2,
    debtTotal: 12_400,
    monthlyBudget: 3_000,
    experience: "intermediate",
    riskTolerance: "moderate-aggressive",
    style: "growth",
    horizonYears: 25,
    preferredMarkets: ["US", "India", "UAE"],
    preferredIndustries: ["Technology", "Semiconductors", "Financials"],
    liquidityNeeds: "Low — 25-year horizon, emergency fund separate",
  });

  /* Portfolio + holdings (values in AED, USD positions at 3.6725) */
  const [{ id: portfolioId }] = await db
    .insert(portfolios)
    .values({ userId, name: "Main portfolio", cashAed: 44_650 })
    .$returningId();

  await db.insert(holdings).values([
    { portfolioId, ticker: "NVDA", name: "NVIDIA Corp.", exchange: "NASDAQ", assetClass: "equity", sector: "US Tech", country: "US", currency: "USD", quantity: 116.1525, avgCost: 55.4, currentPrice: 131.2, dayChangePct: -2.4, pe: 62.1, marketCap: 3_230_000, dividendYield: 0.03, beta: 1.72 },
    { portfolioId, ticker: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", assetClass: "equity", sector: "US Tech", country: "US", currency: "USD", quantity: 43.03, avgCost: 152.2, currentPrice: 189.84, dayChangePct: 1.2, pe: 29.5, marketCap: 2_910_000, dividendYield: 0.52, beta: 1.24 },
    { portfolioId, ticker: "MSFT", name: "Microsoft Corp.", exchange: "NASDAQ", assetClass: "equity", sector: "US Tech", country: "US", currency: "USD", quantity: 14.2267, avgCost: 318.5, currentPrice: 425.32, dayChangePct: 0.8, pe: 35.9, marketCap: 3_160_000, dividendYield: 0.72, beta: 0.98 },
    { portfolioId, ticker: "AMZN", name: "Amazon.com Inc.", exchange: "NASDAQ", assetClass: "equity", sector: "US Tech", country: "US", currency: "USD", quantity: 13.1684, avgCost: 142.8, currentPrice: 186.1, dayChangePct: 0.6, pe: 42.8, marketCap: 1_940_000, dividendYield: 0, beta: 1.15 },
    { portfolioId, ticker: "GOOGL", name: "Alphabet Inc. Class A", exchange: "NASDAQ", assetClass: "equity", sector: "US Tech", country: "US", currency: "USD", quantity: 12.2105, avgCost: 138.6, currentPrice: 178.4, dayChangePct: 0.9, pe: 24.1, marketCap: 2_200_000, dividendYield: 0.45, beta: 1.04 },
    { portfolioId, ticker: "VOO", name: "Vanguard S&P 500 ETF", exchange: "NYSE Arca", assetClass: "etf", sector: "Broad Market", country: "US", currency: "USD", quantity: 40.6324, avgCost: 412.3, currentPrice: 486.2, dayChangePct: 0.6, pe: 25.1, marketCap: 1_100_000, dividendYield: 1.34, beta: 1.0 },
    { portfolioId, ticker: "QQQ", name: "Invesco QQQ Trust", exchange: "NASDAQ", assetClass: "etf", sector: "Broad Market", country: "US", currency: "USD", quantity: 36.0814, avgCost: 388.2, currentPrice: 452.8, dayChangePct: 0.9, pe: 29.7, marketCap: 178_000, dividendYield: 0.55, beta: 1.18 },
    { portfolioId, ticker: "VWO", name: "Vanguard Emerging Markets ETF", exchange: "NYSE Arca", assetClass: "etf", sector: "Emerging Markets", country: "Global EM", currency: "USD", quantity: 139.5712, avgCost: 41.6, currentPrice: 43.1, dayChangePct: -0.2, pe: 13.4, marketCap: 82_000, dividendYield: 3.12, beta: 0.86 },
    { portfolioId, ticker: "INDY", name: "iShares India 50 ETF", exchange: "NASDAQ", assetClass: "etf", sector: "India", country: "India", currency: "USD", quantity: 172.2, avgCost: 47.9, currentPrice: 52.4, dayChangePct: 0.3, pe: 22.8, marketCap: 1_300, dividendYield: 0.4, beta: 0.72 },
    { portfolioId, ticker: "GLD", name: "SPDR Gold Shares", exchange: "NYSE Arca", assetClass: "commodity", sector: "Gold", country: "US", currency: "USD", quantity: 36.2435, avgCost: 208.6, currentPrice: 221.3, dayChangePct: 0.3, pe: null, marketCap: null, dividendYield: 0, beta: 0.12 },
    { portfolioId, ticker: "EMAAR.AE", name: "Emaar Properties", exchange: "DFM", assetClass: "equity", sector: "Real Estate", country: "UAE", currency: "AED", quantity: 3061.0451, avgCost: 7.55, currentPrice: 8.42, dayChangePct: 0.7, pe: 6.8, marketCap: 74_400, dividendYield: 5.9, beta: 0.92 },
  ]);

  /* Goals (design.md §8 + goals.md) */
  await db.insert(goals).values([
    { userId, type: "emergency_fund", name: "Emergency Fund", targetAed: 49_200, currentAed: 34_400, targetDate: "2025-10", monthlyContribution: 800 },
    { userId, type: "house", name: "House Down Payment", targetAed: 250_000, currentAed: 84_000, targetDate: "2031-06", monthlyContribution: 1_500 },
    { userId, type: "financial_independence", name: "Financial Independence", targetAed: 1_200_000, currentAed: 108_000, targetDate: "2044-12", monthlyContribution: 700 },
  ]);

  /* Recommendations (design.md §8) */
  await db.insert(recommendations).values([
    {
      userId,
      ticker: "VWO",
      action: "buy",
      title: "Increase Emerging Markets allocation by 4%",
      summary:
        "Shift 4% of portfolio into VWO (Vanguard Emerging Markets ETF), funded from this month's budget plus a 2% QQQ trim. EM trades at a 19% discount to long-run valuation while you hold 6% against a 10% policy target.",
      compositeScore: 84,
      scoreBreakdown: {
        financialHealth: 88, valuation: 91, growth: 74, portfolioFit: 86,
        risk: 68, macroOutlook: 79, technicalMomentum: 62, newsSentiment: 71,
        industryOutlook: 83,
      },
      confidenceBreakdown: { data: 98, model: 92, macro: 65, valuation: 80, historical: 83, final: 78 },
      why: "Emerging markets trade at a 19% discount to their long-run valuation while your portfolio holds 6% against a 10% policy target. India remains your highest-conviction EM exposure, and a 4% shift funded from this month's budget plus trimming QQQ by 2% restores policy weights without selling concentrated winners. Confidence ≠ score: macro risk tempers an otherwise strong signal.",
      supportingMetrics: [
        { label: "Fwd P/E", value: "11.2" },
        { label: "P/B", value: "1.6" },
        { label: "Div yield", value: "3.12%" },
        { label: "Expense ratio", value: "0.08%" },
        { label: "5-yr CAGR", value: "7.4%" },
      ],
      risks: [
        "China property overhang could drag EM indices another leg down.",
        "USD strength pressures EM returns in AED terms.",
        "EM rallies have failed 3 times since 2021.",
      ],
      alternatives: [
        { ticker: "EEM", title: "iShares MSCI Emerging Markets ETF", score: 71, reason: "Rejected — higher expense ratio (0.70% vs 0.08%)." },
        { ticker: "IEMG", title: "iShares Core MSCI Emerging Markets", score: 78, reason: "Similar exposure, slightly lower dividend yield than VWO." },
        { ticker: "INDY", title: "Increase India ETF directly", score: 74, reason: "Rejected — India already 9% of portfolio; concentration." },
        { ticker: "MCHI", title: "China ETF", score: 58, reason: "Rejected — FX and regulatory risk; score below threshold." },
      ],
      bullCase: "EM re-rates to 14× earnings → +25% in 24 months; dollar weakness amplifies returns.",
      bearCase: "Hard landing in China + strong USD → −18% drawdown; India de-rates from premium.",
      horizon: "3–5 years · add 4% now, DCA over 3 months · max position 12%",
      portfolioImpact: "US Tech 34%→32%, EM 6%→10%, projected volatility 18.6%→18.1%, expected return +0.4pp.",
      committeeStages: [
        { stage: "CIO Brief", verdict: "pass", note: "Initiated: EM underweight vs policy." },
        { stage: "Fundamental Analysis", verdict: "pass", note: "Valuation & growth screens green; India overweight within EM." },
        { stage: "Technical Analysis", verdict: "pass", note: "Trend stabilising above the 200-day average." },
        { stage: "Macro Outlook", verdict: "pass", note: "Rate path supportive; USD peak likely behind us." },
        { stage: "Risk Manager", verdict: "pass", note: "Adds currency risk; keeps portfolio vol ≤ 19%." },
        { stage: "Devil's Advocate", verdict: "flag", note: "EM rallies have failed 3 times since 2021; China property unresolved." },
        { stage: "Compliance Rule Engine", verdict: "pass", note: "Within sector, country & liquidity policies." },
        { stage: "Final Verdict", verdict: "pass", note: "BUY — increase 4%. Composite 84/100, confidence 78." },
      ],
      status: "pending",
      createdAt: D("2025-05-14"),
    },
    {
      userId,
      ticker: "TSLA",
      action: "avoid",
      title: "Delay buying Tesla until after CPI",
      summary:
        "TSLA score dropped 52→41 after the deliveries miss. Valuation at 68× earnings with negative momentum; revisit after Wednesday's CPI print. No position changes required.",
      compositeScore: 41,
      scoreBreakdown: {
        financialHealth: 48, valuation: 22, growth: 55, portfolioFit: 40,
        risk: 38, macroOutlook: 45, technicalMomentum: 30, newsSentiment: 35,
        industryOutlook: 60,
      },
      confidenceBreakdown: { data: 95, model: 88, macro: 70, valuation: 85, historical: 79, final: 82 },
      why: "Tesla missed Q1 deliveries by 6% and trades at 68.4× earnings — the richest multiple on your watchlist. The quality floor policy vetoes buying sub-50 score assets. Waiting costs little: your 25-year horizon does not require catching this exact entry.",
      supportingMetrics: [
        { label: "P/E", value: "68.4" },
        { label: "Deliveries surprise", value: "−6%" },
        { label: "Score change", value: "52 → 41" },
      ],
      risks: [
        "Narrative-driven rallies can be sharp and fast — missing them is the cost of discipline.",
      ],
      alternatives: [
        { ticker: "7203.T", title: "Toyota Motor", score: 70, reason: "Cheaper EV exposure (P/E 8.9) if auto exposure is desired." },
        { ticker: "QQQ", title: "Invesco QQQ", score: 66, reason: "Diversified tech beta instead of single-name risk." },
      ],
      bullCase: "Robotaxi catalyst re-rates the stock +30% on narrative alone.",
      bearCase: "Multiple compresses toward 35× → −45% from current levels.",
      horizon: "Revisit post-CPI (this week) and after Q2 deliveries (July).",
      portfolioImpact: "No change — avoidance preserves capital for the EM recommendation.",
      committeeStages: [
        { stage: "CIO Brief", verdict: "pass", note: "Watchlist alert: TSLA score fell below 50." },
        { stage: "Fundamental Analysis", verdict: "flag", note: "P/E 68.4 with declining deliveries — valuation screen red." },
        { stage: "Technical Analysis", verdict: "flag", note: "Momentum negative (−1.8% today), below 50-day average." },
        { stage: "Macro Outlook", verdict: "pass", note: "Rate path neutral for autos." },
        { stage: "Risk Manager", verdict: "flag", note: "Single-name volatility incompatible with current concentration." },
        { stage: "Devil's Advocate", verdict: "flag", note: "Score 41 is below the 50 threshold — burden of proof unmet." },
        { stage: "Compliance Rule Engine", verdict: "veto", note: "VETO: buying a sub-50 score asset violates the quality floor policy." },
        { stage: "Final Verdict", verdict: "veto", note: "AVOID — composite 41/100. Delay until post-CPI review." },
      ],
      status: "pending",
      createdAt: D("2025-05-14"),
    },
    {
      userId,
      ticker: null,
      action: "debt",
      title: "Pay off Loan X (AED 12,400 @ 6.9%)",
      summary:
        "Clear Loan X before next month's investment cycle. A guaranteed 6.9% after-tax return beats the expected return on the marginal equity dirham this quarter.",
      compositeScore: 76,
      scoreBreakdown: {
        financialHealth: 90, valuation: 78, growth: 40, portfolioFit: 82,
        risk: 95, macroOutlook: 70, technicalMomentum: 50, newsSentiment: 60,
        industryOutlook: 50,
      },
      confidenceBreakdown: { data: 99, model: 95, macro: 80, valuation: 90, historical: 88, final: 90 },
      why: "Loan X costs 6.9% annually — a guaranteed, risk-free return if repaid. Your emergency fund stays at 4.2 months after payoff, and freeing the AED 520/month installment raises future investment capacity.",
      supportingMetrics: [
        { label: "Balance", value: "AED 12,400" },
        { label: "Rate", value: "6.9%" },
        { label: "Monthly installment freed", value: "AED 520" },
        { label: "EF after payoff", value: "4.2 months" },
      ],
      risks: ["Reduces cash buffer temporarily by AED 12,400 (buffer stays within policy)."],
      alternatives: [
        { ticker: null, title: "Keep investing, pay minimums", score: 52, reason: "Negative carry: 6.9% cost vs ~7% expected equity return with full volatility." },
        { ticker: null, title: "Refinance to a lower rate", score: 61, reason: "Balance too small to justify fees and paperwork." },
      ],
      bullCase: "Debt-free by June; AED 520/month redirects to the house goal.",
      bearCase: "Opportunity cost if markets rally >7% annualized short-term.",
      horizon: "Immediate — execute before 1 June investment cycle.",
      portfolioImpact: "Cash 44,650 → 32,250; debt → 0; net worth unchanged; risk score 6.8 → 6.5.",
      committeeStages: [
        { stage: "CIO Brief", verdict: "pass", note: "Debt review ahead of June investment cycle." },
        { stage: "Fundamental Analysis", verdict: "pass", note: "Guaranteed 6.9% return clears the hurdle rate." },
        { stage: "Technical Analysis", verdict: "pass", note: "N/A — balance-sheet action." },
        { stage: "Macro Outlook", verdict: "pass", note: "Rates plateaued; no refinance windfall expected soon." },
        { stage: "Risk Manager", verdict: "pass", note: "Cash buffer remains ≥ 3.9 months post-payoff." },
        { stage: "Devil's Advocate", verdict: "flag", note: "Liquidity is optionality — a smaller buffer reduces flexibility." },
        { stage: "Compliance Rule Engine", verdict: "pass", note: "Liquidity floor respected (≥ 3 months expenses)." },
        { stage: "Final Verdict", verdict: "pass", note: "EXECUTE — composite 76/100, confidence 90." },
      ],
      status: "pending",
      createdAt: D("2025-05-14"),
    },
    {
      userId,
      ticker: "ASMPT.HK",
      action: "buy",
      title: "New opportunity: Asian Semiconductor ETF (ASMPT)",
      summary:
        "ASMPT crossed your $74 entry zone after +6.2% today. Asian semiconductor supply-chain exposure complements your US-heavy tech allocation. Score 81, confidence 78.",
      compositeScore: 81,
      scoreBreakdown: {
        financialHealth: 82, valuation: 84, growth: 86, portfolioFit: 88,
        risk: 64, macroOutlook: 72, technicalMomentum: 78, newsSentiment: 80,
        industryOutlook: 90,
      },
      confidenceBreakdown: { data: 90, model: 84, macro: 62, valuation: 82, historical: 76, final: 78 },
      why: "Semiconductor equipment demand in Asia is inflecting with the AI capex cycle. ASMPT gives you the picks-and-shovels exposure your direct NVDA position lacks geographic diversification for, at 21.6× earnings with a 1.8% yield.",
      supportingMetrics: [
        { label: "P/E", value: "21.6" },
        { label: "Div yield", value: "1.8%" },
        { label: "Distance to target", value: "crossed entry ✓" },
      ],
      risks: ["HKD/USD peg and China exposure add macro risk.", "Small-cap liquidity — size positions accordingly."],
      alternatives: [
        { ticker: "NVDA", title: "Add more NVDA instead", score: 63, reason: "Rejected — already 15.2% of portfolio, above the 15% single-stock limit." },
        { ticker: "AMD", title: "AMD", score: 58, reason: "US-listed but valuation screen weaker (P/E 44.2)." },
      ],
      bullCase: "AI capex cycle broadens to OSAT/equipment → +35% over 24 months.",
      bearCase: "Export-control escalation → −25% drawdown.",
      horizon: "2–4 years · starter position 2%, max 5%.",
      portfolioImpact: "US Tech 34%→33.5%, Asia ex-India 0%→2%, beta roughly unchanged.",
      committeeStages: [
        { stage: "CIO Brief", verdict: "pass", note: "Watchlist trigger: ASMPT crossed entry zone." },
        { stage: "Fundamental Analysis", verdict: "pass", note: "Valuation reasonable; order book recovering." },
        { stage: "Technical Analysis", verdict: "pass", note: "Breakout day +6.2% on volume." },
        { stage: "Macro Outlook", verdict: "pass", note: "Asia export cycle improving." },
        { stage: "Risk Manager", verdict: "pass", note: "Starter size keeps single-position risk small." },
        { stage: "Devil's Advocate", verdict: "flag", note: "Chasing a +6% breakout day; consider a limit order below close." },
        { stage: "Compliance Rule Engine", verdict: "pass", note: "New market (HKEX) within preferred-markets policy." },
        { stage: "Final Verdict", verdict: "pass", note: "BUY (starter) — composite 81/100, confidence 78." },
      ],
      status: "pending",
      createdAt: D("2025-05-14"),
    },
  ]);

  /* Timeline — 23 events, newest first (timeline.md) */
  await db.insert(timelineEvents).values([
    { userId, type: "recommendation", title: "Recommendation issued — Increase EM by 4%", body: "Composite score 84 · confidence 78 · status: pending.", amountAed: null, ticker: "VWO", occurredAt: D("2025-05-14") },
    { userId, type: "dividend", title: "Dividend received — AAPL", body: "Quarterly dividend reinvested per policy.", amountAed: 96, ticker: "AAPL", occurredAt: D("2025-05-13") },
    { userId, type: "macro", title: "Warning — US Tech concentration crossed 34%", body: "Sector weight 34% vs 25% policy limit. Rebalance review queued.", amountAed: null, ticker: null, occurredAt: D("2025-05-12") },
    { userId, type: "recommendation_accepted", title: "Accepted — Rebalance QQQ → VWO", body: "Trade executed: sold AED 4,200 QQQ, bought VWO.", amountAed: 4_200, ticker: "VWO", occurredAt: D("2025-05-09") },
    { userId, type: "goal", title: "Milestone — House fund crossed 34%", body: "AED 84,000 of AED 250,000 target.", amountAed: 84_000, ticker: null, occurredAt: D("2025-04-28") },
    { userId, type: "recommendation_declined", title: "Declined — Trim NVDA (score 58)", body: "Your note: \"Want to hold through earnings.\"", amountAed: null, ticker: "NVDA", occurredAt: D("2025-04-22") },
    { userId, type: "macro", title: "US CPI 2.9% — cooler than expected", body: "Markets +1.8% on the print.", amountAed: null, ticker: null, occurredAt: D("2025-04-15") },
    { userId, type: "dividend", title: "Dividend received — MSFT", body: "Quarterly dividend.", amountAed: 148, ticker: "MSFT", occurredAt: D("2025-04-03") },
    { userId, type: "recommendation_declined", title: "Declined — Reduce NVDA exposure (score 52)", body: "Annotated later: \"NVDA −18% since.\" Linked to Memory reflection.", amountAed: null, ticker: "NVDA", occurredAt: D("2025-03-20") },
    { userId, type: "buy", title: "Bought GLD — 4 units", body: "Thesis: hedge + central-bank demand.", amountAed: 2_680, ticker: "GLD", occurredAt: D("2025-03-12") },
    { userId, type: "macro", title: "Fed held rates at 4.25–4.50%", body: "Statement neutral; dot plot unchanged.", amountAed: null, ticker: null, occurredAt: D("2025-03-05") },
    { userId, type: "rebalance", title: "Auto-rebalanced — drift corrected", body: "Equity weight corrected 89% → 86%.", amountAed: null, ticker: null, occurredAt: D("2025-02-26") },
    { userId, type: "buy", title: "Bought VOO — monthly plan", body: "Scheduled monthly investment.", amountAed: 3_000, ticker: "VOO", occurredAt: D("2025-02-14") },
    { userId, type: "goal", title: "Milestone — Net worth crossed AED 400,000", body: "From AED 10k first milestone in Mar 2023.", amountAed: 400_000, ticker: null, occurredAt: D("2025-02-02") },
    { userId, type: "buy", title: "Bought INDY", body: "India long-term conviction.", amountAed: 1_500, ticker: "INDY", occurredAt: D("2025-01-28") },
    { userId, type: "dividend", title: "Dividend received — VOO", body: "Quarterly distribution.", amountAed: 68, ticker: "VOO", occurredAt: D("2025-01-15") },
    { userId, type: "macro", title: "RBI cut rates 25bp", body: "NIFTY +2.1% on the cut.", amountAed: null, ticker: null, occurredAt: D("2025-01-06") },
    { userId, type: "recommendation_accepted", title: "Accepted — Build cash buffer to 10%", body: "Committee liquidity recommendation executed.", amountAed: null, ticker: null, occurredAt: D("2024-12-18") },
    { userId, type: "buy", title: "Bought EMAAR.AE — 350 shares", body: "UAE home-market exposure.", amountAed: 2_856, ticker: "EMAAR.AE", occurredAt: D("2024-12-05") },
    { userId, type: "goal", title: "Goal created — Financial Independence", body: "Target AED 1,200,000 (25× expenses) by 2044.", amountAed: 1_200_000, ticker: null, occurredAt: D("2024-12-01") },
    { userId, type: "buy", title: "Bought QQQ", body: "Tech momentum sleeve.", amountAed: 3_000, ticker: "QQQ", occurredAt: D("2024-11-22") },
    { userId, type: "recommendation", title: "First committee review completed", body: "FolioMind committee pipeline initialized.", amountAed: null, ticker: null, occurredAt: D("2024-11-10") },
    { userId, type: "buy", title: "Bought NVDA — initial position", body: "Thesis: AI infrastructure spend cycle.", amountAed: 5_400, ticker: "NVDA", occurredAt: D("2024-01-15") },
  ]);

  /* Memory events (memory.md) */
  await db.insert(memoryEvents).values([
    { userId, kind: "reflection", title: "In March you declined my recommendation to trim Nvidia. It's down 18% since.", body: "Your stated reason: \"AI thesis intact, holding through earnings.\" The committee's concern was position size, not thesis — both were true. Suggested learning: trim ≠ exit.", ticker: "NVDA", verdict: "incorrect", occurredAt: D("2025-05-10") },
    { userId, kind: "decision", title: "Bought NVDA Jan 2024 — \"AI infrastructure spend cycle\"", body: "Outcome +142%.", ticker: "NVDA", verdict: "correct", occurredAt: D("2024-01-15") },
    { userId, kind: "decision", title: "Declined NVDA trim Mar 2025 — \"holding through earnings\"", body: "Outcome −18% since the decline.", ticker: "NVDA", verdict: "incorrect", occurredAt: D("2025-03-20") },
    { userId, kind: "decision", title: "Bought GLD Mar 2025 — \"hedge + central-bank demand\"", body: "Outcome +6.4% so far.", ticker: "GLD", verdict: "correct", occurredAt: D("2025-03-12") },
    { userId, kind: "decision", title: "Bought EMAAR Dec 2024 — \"home-market exposure\"", body: "Outcome +11.2% plus 5.9% yield.", ticker: "EMAAR.AE", verdict: "correct", occurredAt: D("2024-12-05") },
    { userId, kind: "habit", title: "You accept valuation-driven recommendations 80% of the time, momentum-driven only 30%.", body: null, ticker: null, verdict: null, occurredAt: D("2025-04-30") },
    { userId, kind: "habit", title: "You never sell winners — consider partial trims as compromise.", body: null, ticker: null, verdict: null, occurredAt: D("2025-04-30") },
    { userId, kind: "habit", title: "You invest on the 1st–3rd of each month; briefs arrive best the evening before.", body: null, ticker: null, verdict: null, occurredAt: D("2025-04-30") },
    { userId, kind: "habit", title: "Drawdowns don't scare you (held through −12% Oct 2024) — high risk tolerance confirmed.", body: null, ticker: null, verdict: null, occurredAt: D("2025-04-30") },
    { userId, kind: "reflection", title: "Noted: you checked the app 11 times on NVDA earnings day.", body: null, ticker: "NVDA", verdict: "pending", occurredAt: D("2025-02-27") },
    { userId, kind: "reflection", title: "Noted: you increased monthly budget AED 2,500 → 3,000 in Feb.", body: null, ticker: null, verdict: "pending", occurredAt: D("2025-02-01") },
    { userId, kind: "reflection", title: "Noted: you read every brief except Sundays.", body: null, ticker: null, verdict: "pending", occurredAt: D("2025-03-30") },
  ]);

  /* Watchlist (watchlist.md) */
  await db.insert(watchlistItems).values([
    { userId, ticker: "ASMPT.HK", addedAt: D("2025-04-18"), alertType: "price_below", alertThreshold: 74, notes: "Target entry $74 — crossed ✓ (triggered)" },
    { userId, ticker: "TSLA", addedAt: D("2025-02-11"), alertType: "price_below", alertThreshold: 195, notes: "Score dropped below 50 → moved to Avoid" },
    { userId, ticker: "NVDA", addedAt: D("2024-01-15"), alertType: "price_below", alertThreshold: 110, notes: "Add-on zone if it revisits $110" },
    { userId, ticker: "RELIANCE.NS", addedAt: D("2025-03-02"), alertType: "price_below", alertThreshold: 2700, notes: "Earnings Thursday — 5% miss brings entry zone" },
    { userId, ticker: "EMAAR.AE", addedAt: D("2024-12-05"), alertType: "price_below", alertThreshold: 7.8, notes: "Add on dips below AED 7.80" },
    { userId, ticker: "HDFCBANK.NS", addedAt: D("2025-01-20"), alertType: null, alertThreshold: null, notes: null },
    { userId, ticker: "ASML.AS", addedAt: D("2025-03-25"), alertType: "score_above", alertThreshold: 80, notes: "Semicap Europe — watch score" },
    { userId, ticker: "7203.T", addedAt: D("2025-04-02"), alertType: null, alertThreshold: null, notes: "Cheap EV exposure alternative to TSLA" },
  ]);

  /* Today's daily brief (brief.md) */
  const today = new Date().toISOString().slice(0, 10);
  await db.insert(dailyBriefs).values({
    userId,
    briefDate: today,
    marketSummary:
      "US futures point to a higher open after cooler PPI, with the S&P 500 closing at 5,284.30 (+0.62%) and NASDAQ +0.91%. Asia was mixed — Nikkei +1.08% on yen weakness while India closed slightly lower (NIFTY −0.31%). Brent crude rose 2.1% to $84.20 after OPEC comments. DFM is expected flat-to-positive with EMAAR steady at AED 8.42.",
    portfolioSummary:
      "Portfolio +1.24% (+AED 5,060) overnight to AED 368,200; net worth AED 412,850. Best: NVDA position rebounded +3.1% overnight. Worst: INDY −0.4%. Dividends incoming: MSFT AED 148 on 21 May.",
    watchlistUpdates: [
      { ticker: "ASMPT.HK", text: "ASMPT +6.2% — crossed entry zone ✓", changePct: 6.2 },
      { ticker: "TSLA", text: "TSLA score 52→41 after deliveries miss", changePct: -1.8 },
      { ticker: "RELIANCE.NS", text: "RELIANCE earnings Thursday", changePct: -0.4 },
      { ticker: "NVDA", text: "NVDA −18% since your March decline", changePct: -2.4 },
    ],
    economicCalendar: [
      { date: "Today", event: "US PPI", timeGst: "4:30pm", impact: 3 },
      { date: "Today", event: "Fed's Waller speaks", timeGst: "7:00pm", impact: 2 },
      { date: "Wed", event: "US CPI", timeGst: "4:30pm", impact: 3 },
      { date: "Wed", event: "India CPI", timeGst: "", impact: 2 },
      { date: "Thu", event: "UAE non-oil PMI", timeGst: "", impact: 1 },
      { date: "Fri", event: "US retail sales", timeGst: "", impact: 2 },
    ],
    earningsCalendar: [
      { date: "Thu", ticker: "RELIANCE.NS", event: "Reliance Industries Q4 earnings" },
    ],
    risks: [
      "CPI surprise could hit your 34% US tech exposure.",
      "USD strength pressures the EM thesis.",
    ],
    opportunities: [
      "ASMPT in entry zone (crossed $74 target).",
      "EM valuation gap widest since 2021.",
      "Oil strength benefits your EMAAR/UAE holdings.",
    ],
    actionItems: [
      { text: "Review VWO recommendation (score 84)", done: false },
      { text: "Confirm loan payoff transfer AED 12,400", done: false },
      { text: "Set RELIANCE alert < ₹2,700", done: false },
      { text: "Skip TSLA — revisit post-CPI", done: false },
    ],
  });

  await seedPhase2(userId);
  await seedPhase3(userId);
  await seedPhase4(userId);

  return { seeded: true };
}

/* ------------------------------------------------------------------ */
/* Phase 2 — digital twin, evaluation loop, crisis scenarios            */
/* Numbers follow design-p2.md §4 exactly. Idempotent per part.         */
/* ------------------------------------------------------------------ */

const BREAKDOWN_70 = {
  financialHealth: 72, valuation: 70, growth: 68, portfolioFit: 74,
  risk: 66, macroOutlook: 70, technicalMomentum: 62, newsSentiment: 65,
  industryOutlook: 70,
};

type PastRec = {
  key: string;
  ticker: string | null;
  action: string;
  title: string;
  score: number;
  confidence: number;
  status: "accepted" | "declined";
  createdAt: Date;
  why: string;
  outcomes: {
    checkpoint: "3m" | "6m" | "12m";
    outcomePct: number | null;
    correct: boolean | null;
    why?: string;
  }[];
};

/**
 * Past recommendations + checkpoint outcomes. Budget is tuned so the
 * computed stats match design-p2.md §4 exactly:
 *   resolved rows 36 · correct 30 → 83% overall
 *   accepted 26 resolved / 23 correct → 88%
 *   declined 10 resolved / 7 correct → 70% (declined-but-right)
 *   70–80 confidence band: predicted 74 vs realized 67 → over-confident
 */
const PAST_RECS: PastRec[] = [
  {
    key: "smci", ticker: "SMCI", action: "avoid",
    title: "Avoid momentum buy: SMCI", score: 64, confidence: 76,
    status: "accepted", createdAt: D("2025-06-10"),
    why: "SMCI +58% in 90 days matches your hype-chase loss pattern; twin applied −8pt penalty.",
    outcomes: [
      { checkpoint: "3m", outcomePct: -22.0, correct: true, why: "SMCI −22% next 3M — dodge confirmed." },
      { checkpoint: "6m", outcomePct: -19.4, correct: true },
      { checkpoint: "12m", outcomePct: -11.8, correct: true },
    ],
  },
  {
    key: "qqq", ticker: "QQQ", action: "buy",
    title: "Add QQQ on −9% dip", score: 77, confidence: 81,
    status: "accepted", createdAt: D("2025-04-08"),
    why: "Dip-buy within policy band; tech trend intact.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 8.1, correct: true },
      { checkpoint: "6m", outcomePct: 11.4, correct: true },
      { checkpoint: "12m", outcomePct: 14.2, correct: true },
    ],
  },
  {
    key: "inda", ticker: "INDY", action: "sell",
    title: "Rebalance trim: India ETF", score: 69, confidence: 82,
    status: "accepted", createdAt: D("2025-02-12"),
    why: "India sleeve above policy weight after rally.",
    outcomes: [
      { checkpoint: "3m", outcomePct: -3.2, correct: true },
      { checkpoint: "6m", outcomePct: -1.8, correct: true },
      { checkpoint: "12m", outcomePct: 0.9, correct: true },
    ],
  },
  {
    key: "gld", ticker: "GLD", action: "buy",
    title: "Increase gold hedge +3%", score: 72, confidence: 74,
    status: "accepted", createdAt: D("2025-01-15"),
    why: "Central-bank demand + diversification vs tech concentration.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 4.8, correct: true },
      { checkpoint: "6m", outcomePct: -2.4, correct: false, why: "−2.4% vs SPX over 6M window." },
      { checkpoint: "12m", outcomePct: 9.6, correct: true },
    ],
  },
  {
    key: "aapl", ticker: "AAPL", action: "sell",
    title: "Trim AAPL after run-up", score: 58, confidence: 74,
    status: "accepted", createdAt: D("2024-12-10"),
    why: "Post-rally valuation trim.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 6.2, correct: false },
      { checkpoint: "6m", outcomePct: 9.8, correct: false },
      { checkpoint: "12m", outcomePct: 14.0, correct: true, why: "INCORRECT — AAPL continued +14% post-trim. Committee underweighted services-margin expansion; scoring model patched in v7." },
    ],
  },
  {
    key: "msft", ticker: "MSFT", action: "buy",
    title: "Add MSFT — AI platform exposure", score: 78, confidence: 84,
    status: "accepted", createdAt: D("2024-11-05"),
    why: "22nd-percentile valuation vs peers; fits semiconductor/SaaS preference.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 5.4, correct: true },
      { checkpoint: "6m", outcomePct: 8.9, correct: true },
      { checkpoint: "12m", outcomePct: 13.1, correct: true },
    ],
  },
  {
    key: "voo", ticker: "VOO", action: "buy",
    title: "Monthly plan: VOO add", score: 74, confidence: 85,
    status: "accepted", createdAt: D("2024-10-01"),
    why: "Scheduled DCA into broad US.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 3.1, correct: true },
      { checkpoint: "6m", outcomePct: 5.6, correct: true },
      { checkpoint: "12m", outcomePct: 9.4, correct: true },
    ],
  },
  {
    key: "emaar", ticker: "EMAAR.AE", action: "buy",
    title: "Buy EMAAR — home-market exposure", score: 73, confidence: 80,
    status: "accepted", createdAt: D("2024-09-15"),
    why: "UAE diversification at 6.8× earnings with 5.9% yield.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 4.2, correct: true },
      { checkpoint: "6m", outcomePct: 7.8, correct: true },
      { checkpoint: "12m", outcomePct: 11.2, correct: true },
    ],
  },
  {
    key: "hdfc", ticker: "HDFCBANK.NS", action: "buy",
    title: "Add HDFC Bank", score: 71, confidence: 80,
    status: "accepted", createdAt: D("2025-03-25"),
    why: "India financials at a valuation discount; fits preferred industries.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 3.6, correct: true },
      { checkpoint: "6m", outcomePct: 5.1, correct: true },
      { checkpoint: "12m", outcomePct: null, correct: null, why: "12M check pending." },
    ],
  },
  {
    key: "nvda", ticker: "NVDA", action: "sell",
    title: "Reduce NVDA position by 30%", score: 34, confidence: 82,
    status: "declined", createdAt: D("2025-03-12"),
    why: "Score 34 (avoid): valuation percentile 96 + insider-selling cluster. Twin-adjusted sizing: 30% + staged limits.",
    outcomes: [
      { checkpoint: "3m", outcomePct: -9.6, correct: true, why: "NVDA down — thesis was position size, not AI cycle." },
      { checkpoint: "6m", outcomePct: -18.0, correct: true, why: "Declined reduce-rec; NVDA −18% over 6 months. Opportunity cost ≈ AED 9,400. Now a twin memory — raised 'panics during corrections' confidence and triggered adherence-aware sizing." },
      { checkpoint: "12m", outcomePct: -12.4, correct: true, why: "MISSED-CALL finalized: committee was right at every checkpoint." },
    ],
  },
  {
    key: "tsla", ticker: "TSLA", action: "avoid",
    title: "Avoid TSLA momentum chase", score: 44, confidence: 71,
    status: "declined", createdAt: D("2025-01-20"),
    why: "Valuation 96th percentile; user bought anyway.",
    outcomes: [
      { checkpoint: "3m", outcomePct: -7.8, correct: true },
      { checkpoint: "6m", outcomePct: -11.2, correct: true },
      { checkpoint: "12m", outcomePct: 6.4, correct: false, why: "TSLA recovered on narrative rally — avoid call wrong at 12M." },
    ],
  },
  {
    key: "meta", ticker: "META", action: "sell",
    title: "Trim META after earnings spike", score: 62, confidence: 69,
    status: "declined", createdAt: D("2024-10-28"),
    why: "Post-earnings valuation trim suggestion.",
    outcomes: [
      { checkpoint: "3m", outcomePct: -4.6, correct: true },
      { checkpoint: "6m", outcomePct: -2.9, correct: true },
    ],
  },
  {
    key: "amd", ticker: "AMD", action: "buy",
    title: "Buy AMD — semis laggard", score: 58, confidence: 66,
    status: "declined", createdAt: D("2024-09-05"),
    why: "Catch-up thesis vs NVDA; weak momentum screen.",
    outcomes: [
      { checkpoint: "3m", outcomePct: 9.4, correct: false, why: "AMD rallied — committee's caution wrong here." },
      { checkpoint: "6m", outcomePct: 12.1, correct: false },
    ],
  },
];

/** Twin v7 — design-p2.md §4 / twin.md exact state. */
const TWIN_V7 = {
  riskAppetite: 73,
  behaviorTag: "Panics during corrections",
  behaviorConfidence: 88,
  preferredIndustries: ["Technology", "Semiconductors", "Financials"],
  avgHoldingYears: 2.8,
  cashComfortPct: 15,
  emotionalBias: "Recency bias",
  emotionalBiasConfidence: 86,
  commonMistake: "Overbuying hype stocks",
  commonMistakeConfidence: 79,
};

const TWIN_PROVENANCE = {
  risk_appetite: { value: 73, confidence: 92, derived_from_count: 20, note: "Derived from 14 memories · 6 behaviors. Mar 2024: held NVDA through 18% drop without selling; Jun 2024: increased allocation after correction. Drifted up from 68 twelve months ago." },
  behavior: { value: "Panics during corrections", confidence: 88, derived_from_count: 3, note: "3 sell-low events on record (Apr 2022: sold INDA at −14%, recovered in 6 weeks; Oct 2023: sold QQQ at −9%). Improving: zero panic sells in the last 14 months." },
  preferred_industries: { value: ["Technology", "Semiconductors", "Financials"], confidence: 84, derived_from_count: 31, note: "11 of 31 closed positions in these sectors (semis 6, cloud 3, India fin 2)." },
  avg_holding_years: { value: 2.8, confidence: 95, derived_from_count: 31, note: "31 closed positions, median 2.6 yrs." },
  cash_comfort_pct: { value: 15, confidence: 81, derived_from_count: 8, note: "8 rebalancing behaviors; tops up cash whenever it falls below ~13%. UNDER REVIEW — user flagged 'That's not me' 3 days ago; cash-related recommendations use the conservative 10–18% band until resolved." },
  emotional_bias: { value: "Recency bias", confidence: 86, derived_from_count: 9, note: "Self-directed picks overweight last-90-day performance in 7 of 9 cases." },
  common_mistake: { value: "Overbuying hype stocks", confidence: 79, derived_from_count: 4, note: "4 flagged purchases after >40% run-ups; avg 6M return after purchase −11.3%. Twin applies a −8pt score penalty to momentum-chasing buys." },
};

const TWIN_HISTORY: { version: number; reason: string; daysAgo: number }[] = [
  { version: 7, reason: "Cash comfort band widened after rebalancing behavior", daysAgo: 12 },
  { version: 6, reason: "Recency-bias confidence 78→86%", daysAgo: 55 },
  { version: 5, reason: "Added India financials to preferred industries", daysAgo: 105 },
  { version: 4, reason: "Panic-sell tendency lowered (14 clean months)", daysAgo: 160 },
  { version: 3, reason: "Hype-chase penalty introduced (−8pts)", daysAgo: 220 },
  { version: 2, reason: "Holding period revised 2.1→2.8 yrs", daysAgo: 290 },
  { version: 1, reason: "Initial model from onboarding interview", daysAgo: 365 },
];

/** Crisis scenarios — design-p2.md §4 crisis table (exact numbers). */
const CRISIS_SCENARIOS = [
  {
    key: "gfc_2008",
    name: "Global Financial Crisis",
    period: "SEP 2008–MAR 2009",
    description: "Credit-spread divergence and the Lehman collapse; your gold sleeve and 12.1% cash buffer are why your curve bends less than the index.",
    portfolioDrawdownPct: -31.2,
    benchmarkDrawdownPct: -50.9,
    committeeDrawdownPct: -24.9,
    recoveryMonths: 14,
    sectorImpacts: [
      { sector: "US Tech", pct: -46, weightPct: 34 },
      { sector: "Financials/other", pct: -41, weightPct: 12 },
      { sector: "Broad US (S&P)", pct: -38, weightPct: 22 },
      { sector: "India equities", pct: -34, weightPct: 8 },
      { sector: "Emerging Markets", pct: -29, weightPct: 12 },
      { sector: "Gold", pct: 9.8, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−3mo", action: "Early warning: credit-spread divergence + yield-curve inversion triggers a macro caution flag; committee raises cash target 12%→18%.", effectPp: 0 },
      { date: "T−1mo", action: "Concentration trim: US Tech at 34% exceeds limit; trim to 27% via staged sells.", effectPp: -4.1 },
      { date: "T+1mo", action: "De-risk: after first −10% leg, rotate 6% into gold + short-duration; no panic-selling of core ETFs.", effectPp: -2.2 },
      { date: "T+6mo", action: "Re-entry plan: at market bottom, pre-committed ladder redeploys cash over 4 months (counters 'panics during corrections' — the twin enforces the plan).", effectPp: 0 },
      { date: "T+14mo", action: "Outcome: recovery at month 14 vs 37 buy-and-hold index path; total drawdown −31.2% (−24.9% with actions).", effectPp: 6.3 },
    ],
  },
  {
    key: "covid_2020",
    name: "COVID Crash",
    period: "FEB–MAR 2020",
    description: "Fastest bear market on record; the diversified sleeve and cash buffer cut the drawdown vs SPX −33.9%.",
    portfolioDrawdownPct: -24.8,
    benchmarkDrawdownPct: -33.9,
    committeeDrawdownPct: -19.8,
    recoveryMonths: 4,
    sectorImpacts: [
      { sector: "US Tech", pct: -28, weightPct: 34 },
      { sector: "Emerging Markets", pct: -31, weightPct: 12 },
      { sector: "India equities", pct: -30, weightPct: 8 },
      { sector: "Broad US (S&P)", pct: -30, weightPct: 22 },
      { sector: "Financials/other", pct: -33, weightPct: 12 },
      { sector: "Gold", pct: 3.4, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−2wk", action: "Liquidity flag: raise cash target to 15% ahead of known tail risk.", effectPp: -1.8 },
      { date: "T+2wk", action: "No panic-selling; pre-committed re-entry ladder into broad ETFs.", effectPp: -3.2 },
      { date: "T+4mo", action: "Outcome: recovery at month 4 vs ~6 buy-and-hold index path.", effectPp: 5.0 },
    ],
  },
  {
    key: "dotcom_2000",
    name: "Dot-com Bust",
    period: "MAR 2000–OCT 2002",
    description: "Most damaging to this portfolio — driven by the 34% US Tech concentration; the committee would cap it at 27%.",
    portfolioDrawdownPct: -44.6,
    benchmarkDrawdownPct: -49.1,
    committeeDrawdownPct: -36.4,
    recoveryMonths: 38,
    sectorImpacts: [
      { sector: "US Tech", pct: -71, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -42, weightPct: 22 },
      { sector: "Emerging Markets", pct: -38, weightPct: 12 },
      { sector: "India equities", pct: -35, weightPct: 8 },
      { sector: "Financials/other", pct: -30, weightPct: 12 },
      { sector: "Gold", pct: 12.4, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−6mo", action: "Valuation regime flag: tech multiples at historic extremes; cap US Tech at 27%.", effectPp: -5.6 },
      { date: "T+3mo", action: "Rotate 5% into value/financials and gold as breadth collapses.", effectPp: -2.6 },
      { date: "T+38mo", action: "Outcome: multi-year grind; staged re-entry preserves the 25-year plan.", effectPp: 8.2 },
    ],
  },
  {
    key: "inflation_1970s",
    name: "High Inflation (1970s-style)",
    period: "24-MO SYNTHETIC",
    description: "Synthetic 1970s-style regime — real (inflation-adjusted) returns; nominal line available in tooltip.",
    portfolioDrawdownPct: -18.9,
    benchmarkDrawdownPct: -27.4,
    committeeDrawdownPct: -14.6,
    recoveryMonths: 21,
    sectorImpacts: [
      { sector: "US Tech (growth)", pct: -33, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -25, weightPct: 22 },
      { sector: "Emerging Markets", pct: -19, weightPct: 12 },
      { sector: "India equities", pct: -17, weightPct: 8 },
      { sector: "Financials/other", pct: -12, weightPct: 12 },
      { sector: "Gold", pct: 34.0, weightPct: 12 },
      { sector: "Cash", pct: -8.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−3mo", action: "Inflation regime flag: shorten duration, add real assets; gold target 12%→15%.", effectPp: -2.8 },
      { date: "T+6mo", action: "Rotate toward pricing-power financials and EM value.", effectPp: -1.5 },
      { date: "T+21mo", action: "Outcome: real recovery at month 21; gold sleeve is the hero.", effectPp: 4.3 },
    ],
  },
  {
    key: "rate_shock_2022",
    name: "Rate Shock 2022",
    period: "JAN–OCT 2022",
    description: "Simultaneous stock/bond drawdown as the Fed hiked; growth sleeves bore the brunt.",
    portfolioDrawdownPct: -26.3,
    benchmarkDrawdownPct: -25.4,
    committeeDrawdownPct: -20.9,
    recoveryMonths: 13,
    sectorImpacts: [
      { sector: "US Tech", pct: -35, weightPct: 34 },
      { sector: "Broad US (S&P)", pct: -24, weightPct: 22 },
      { sector: "Emerging Markets", pct: -27, weightPct: 12 },
      { sector: "India equities", pct: -16, weightPct: 8 },
      { sector: "Financials/other", pct: -14, weightPct: 12 },
      { sector: "Gold", pct: -0.7, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T−1mo", action: "Rate-path flag: trim highest-multiple names; raise cash to 16%.", effectPp: -2.9 },
      { date: "T+4mo", action: "Tax-loss harvest and rebalance into broad ETFs.", effectPp: -2.5 },
      { date: "T+13mo", action: "Outcome: recovery at month 13; drawdown held near the index despite tech tilt.", effectPp: 5.4 },
    ],
  },
  {
    key: "regional_banking_2023",
    name: "Regional Banking 2023",
    period: "MAR–MAY 2023",
    description: "SVB contagion in regional banks; shallow for this portfolio with no direct regional-bank exposure.",
    portfolioDrawdownPct: -6.1,
    benchmarkDrawdownPct: -8.2,
    committeeDrawdownPct: -4.7,
    recoveryMonths: 3,
    sectorImpacts: [
      { sector: "Financials/other", pct: -14, weightPct: 12 },
      { sector: "Broad US (S&P)", pct: -7, weightPct: 22 },
      { sector: "US Tech", pct: -3, weightPct: 34 },
      { sector: "Emerging Markets", pct: -5, weightPct: 12 },
      { sector: "India equities", pct: -4, weightPct: 8 },
      { sector: "Gold", pct: 4.1, weightPct: 12 },
      { sector: "Cash", pct: 0.0, weightPct: 12.1 },
    ],
    committeeActions: [
      { date: "T+1wk", action: "Contagion screen: confirm no direct regional-bank exposure; hold course.", effectPp: 0 },
      { date: "T+3mo", action: "Outcome: shallow −6.1% dip, recovered in 3 months.", effectPp: 1.4 },
    ],
  },
];

/** Crisis scenarios — global (not per-user), idempotent upsert by key. */
export async function seedCrisisScenarios() {
  const db = getDb();
  for (const s of CRISIS_SCENARIOS) {
    await db
      .insert(crisisScenarios)
      .values(s)
      .onDuplicateKeyUpdate({ set: s });
  }
  return CRISIS_SCENARIOS.length;
}

export async function seedPhase2(userId: number) {
  const db = getDb();

  await seedCrisisScenarios();

  /* Digital twin v7 + history — skip if twin exists. */
  const [existingTwin] = await db
    .select({ id: digitalTwin.id })
    .from(digitalTwin)
    .where(eq(digitalTwin.userId, userId))
    .limit(1);
  if (!existingTwin) {
    await db.insert(digitalTwin).values({
      userId,
      version: 7,
      ...TWIN_V7,
      fieldsProvenance: TWIN_PROVENANCE,
    });
    for (const h of TWIN_HISTORY) {
      await db.insert(twinHistory).values({
        userId,
        version: h.version,
        snapshot: {
          ...TWIN_V7,
          version: h.version,
          // Earlier versions carry their historical field values approximately.
          ...(h.version <= 2 ? { avgHoldingYears: 2.1 } : {}),
          ...(h.version <= 5 ? { emotionalBiasConfidence: 78 } : {}),
          fieldsProvenance: TWIN_PROVENANCE,
        },
        changeReason: h.reason,
        createdAt: new Date(Date.now() - h.daysAgo * 86_400_000),
      });
    }
  }

  /* Past recommendations + evaluation outcomes — skip if any exist. */
  const [existingOutcome] = await db
    .select({ id: evaluationOutcomes.id })
    .from(evaluationOutcomes)
    .where(eq(evaluationOutcomes.userId, userId))
    .limit(1);
  if (!existingOutcome) {
    for (const rec of PAST_RECS) {
      const [{ id: recId }] = await db
        .insert(recommendations)
        .values({
          userId,
          ticker: rec.ticker,
          action: rec.action,
          title: rec.title,
          summary: rec.why,
          compositeScore: rec.score,
          scoreBreakdown: BREAKDOWN_70,
          confidenceBreakdown: {
            data: 92, model: 88, macro: 62, valuation: 80, historical: 78,
            final: rec.confidence,
          },
          why: rec.why,
          supportingMetrics: [{ label: "Composite score", value: String(rec.score) }],
          risks: ["See original research note."],
          alternatives: [],
          committeeStages: [
            { stage: "CIO Brief", verdict: "pass", note: `Initiated review of ${rec.title}.` },
            { stage: "Final Verdict", verdict: "pass", note: `${rec.action.toUpperCase()} — composite ${rec.score}/100.` },
          ],
          status: rec.status,
          createdAt: rec.createdAt,
        })
        .$returningId();
      for (const o of rec.outcomes) {
        await db.insert(evaluationOutcomes).values({
          userId,
          recommendationId: recId,
          ticker: rec.ticker,
          action: rec.action,
          accepted: rec.status === "accepted",
          userAction: rec.status,
          checkpoint: o.checkpoint,
          outcomePct: o.outcomePct,
          correct: o.correct,
          why: o.why ?? null,
          evaluatedAt: new Date(rec.createdAt.getTime() + 100 * 86_400_000),
        });
      }
    }
  }

  return { seeded: true };
}

/* ------------------------------------------------------------------ */
/* Phase 3 — knowledge graph, expert panels, shadow portfolio           */
/* Numbers follow design-p3.md §4 exactly. Idempotent per part.         */
/* ------------------------------------------------------------------ */

/** Graph entities + edges — global, idempotent. */
export async function seedGraph() {
  const db = getDb();

  for (const e of GRAPH_ENTITIES) {
    const row = {
      key: e.key,
      name: e.name,
      type: e.type,
      subtype: e.subtype ?? null,
      metadata: e.metadata ?? null,
    };
    await db.insert(graphEntities).values(row).onDuplicateKeyUpdate({
      set: { name: row.name, type: row.type, subtype: row.subtype, metadata: row.metadata },
    });
  }

  const existingEdges = await db.select({ id: graphEdges.id }).from(graphEdges);
  if (existingEdges.length === GRAPH_EDGES.length) return { entities: GRAPH_ENTITIES.length, edges: existingEdges.length };

  // Rebuild edges (strengths/evidence may have been refit).
  await db.delete(graphEdges);
  const ents = await db.select().from(graphEntities);
  const idByKey = new Map(ents.map((r) => [r.key, r.id]));
  for (const e of GRAPH_EDGES) {
    const fromId = idByKey.get(e.from);
    const toId = idByKey.get(e.to);
    if (!fromId || !toId) throw new Error(`graph edge references unknown entity: ${e.from} → ${e.to}`);
    await db.insert(graphEdges).values({
      fromEntityId: fromId,
      toEntityId: toId,
      relationship: e.relationship,
      strength: e.strength,
      evidence: e.evidence ?? null,
    });
  }
  return { entities: GRAPH_ENTITIES.length, edges: GRAPH_EDGES.length };
}

/** Expert panel rosters — global, idempotent upsert by asset_class_key. */
export async function seedExpertPanels() {
  const db = getDb();
  const panels = Object.values(EXPERT_PANELS);
  for (const p of panels) {
    const row = {
      assetClassKey: p.panelKey,
      experts: p.experts.map((x) => ({
        key: x.key,
        name: x.name,
        speciality: x.speciality,
        accuracy_pct: x.accuracyPct,
        memo_template: x.memo.join(" "),
      })),
    };
    await db.insert(expertPanels).values(row).onDuplicateKeyUpdate({ set: { experts: row.experts } });
  }
  return panels.length;
}

/** Shadow portfolio + holdings + trades + snapshots — per user, idempotent. */
export async function seedPhase3(userId: number) {
  const db = getDb();

  await seedGraph();
  await seedExpertPanels();

  const [existing] = await db
    .select({ id: shadowPortfolios.id })
    .from(shadowPortfolios)
    .where(eq(shadowPortfolios.userId, userId))
    .limit(1);
  if (existing) return { seeded: false };

  const [{ id: spId }] = await db
    .insert(shadowPortfolios)
    .values({
      userId,
      inceptionDate: "2024-01-01",
      totalReturnPct: 18.9,
      virtualCash: 49_540, // 12% advised cash floor of AED 412,850
    })
    .$returningId();

  /* Recommendation lookup for trade/holding links (Rec #id · score n). */
  const recs = await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.userId, userId));
  const findRec = (ticker: string, action: "buy" | "sell") =>
    recs.find((r) => r.ticker === ticker && r.action === action) ??
    recs.find((r) => r.ticker === ticker);
  const recRef = (ticker: string, action: "buy" | "sell") => {
    const rec = findRec(ticker, action);
    return rec
      ? { recommendationId: rec.id, recLabel: `Rec #${rec.id} · score ${rec.compositeScore}` }
      : { recommendationId: null, recLabel: null };
  };

  /* Holdings — shadow.md §7 (weights sum 88% + 12% cash = 100%). */
  const HOLDINGS: {
    ticker: string; name: string; weight: number; entryDate: string;
    entry: number; current: number; ret: number; recCount: number; recAction?: "buy" | "sell";
  }[] = [
    { ticker: "VWO", name: "Vanguard Emerging Markets ETF", weight: 18, entryDate: "2024-02-05", entry: 41.2, current: 46.85, ret: 13.7, recCount: 4, recAction: "buy" },
    { ticker: "NVDA", name: "NVIDIA Corp. (post-trim)", weight: 12, entryDate: "2024-01-15", entry: 118.4, current: 131.2, ret: 10.8, recCount: 3, recAction: "sell" },
    { ticker: "MSFT", name: "Microsoft Corp.", weight: 11, entryDate: "2024-03-04", entry: 402.1, current: 441.6, ret: 9.8, recCount: 2, recAction: "buy" },
    { ticker: "ASMPT.HK", name: "ASMPT Ltd. (Asian semiconductors)", weight: 9, entryDate: "2024-05-20", entry: 96.0, current: 108.3, ret: 12.8, recCount: 2, recAction: "buy" },
    { ticker: "INDA", name: "iShares India ETF", weight: 8, entryDate: "2024-02-19", entry: 51.3, current: 55.9, ret: 9.0, recCount: 3, recAction: "buy" },
    { ticker: "GLD", name: "SPDR Gold Shares", weight: 7, entryDate: "2024-04-08", entry: 198.2, current: 232.4, ret: 17.3, recCount: 1, recAction: "buy" },
    { ticker: "SMH", name: "VanEck Semiconductor ETF", weight: 6, entryDate: "2024-06-10", entry: 221.0, current: 248.7, ret: 12.5, recCount: 2, recAction: "buy" },
    { ticker: "VOO", name: "Vanguard S&P 500 ETF", weight: 6, entryDate: "2024-01-22", entry: 412.3, current: 486.2, ret: 17.9, recCount: 2, recAction: "buy" },
    { ticker: "QQQ", name: "Invesco QQQ Trust", weight: 5, entryDate: "2024-03-18", entry: 388.2, current: 452.8, ret: 16.6, recCount: 1, recAction: "buy" },
    { ticker: "EMAAR.AE", name: "Emaar Properties", weight: 3, entryDate: "2024-09-15", entry: 7.55, current: 8.42, ret: 11.5, recCount: 1, recAction: "buy" },
    { ticker: "SPY", name: "SPDR S&P 500 ETF", weight: 3, entryDate: "2024-07-01", entry: 465.7, current: 528.1, ret: 13.4, recCount: 1, recAction: "buy" },
  ];
  for (const h of HOLDINGS) {
    const ref = h.recAction ? recRef(h.ticker, h.recAction) : { recommendationId: null };
    await db.insert(shadowHoldings).values({
      shadowPortfolioId: spId,
      ticker: h.ticker,
      name: h.name,
      weightPct: h.weight,
      entryDate: h.entryDate,
      entryPrice: h.entry,
      currentPrice: h.current,
      returnPct: h.ret,
      recommendationId: ref.recommendationId,
      recCount: h.recCount,
    });
  }

  /* Trades — 41 virtual executions (shadow.md §8). */
  type TradeRow = {
    ticker: string; action: "BUY" | "SELL" | "TRIM"; date: string; price: number | null;
    amount: number; outcome: number | null; echo: "acted" | "declined" | "different" | "ignored_right";
    note?: string; recAction?: "buy" | "sell";
  };
  const DETAILED_TRADES: TradeRow[] = [
    { ticker: "VWO", action: "BUY", date: "2025-03-12", price: 46.85, amount: 12_000, outcome: 4.1, echo: "acted", note: "AED 12,000 · 256 sh", recAction: "buy" },
    { ticker: "NVDA", action: "TRIM", date: "2025-02-28", price: 124.9, amount: 4_560, outcome: 2.2, echo: "declined", note: "−12 sh · user declined — divergence moment", recAction: "sell" },
    { ticker: "ASMPT.HK", action: "BUY", date: "2025-02-14", price: 107.7, amount: 8_400, outcome: 6.7, echo: "acted", note: "AED 8,400 · 78 sh", recAction: "buy" },
    { ticker: "GLD", action: "BUY", date: "2025-02-03", price: 223.6, amount: 6_000, outcome: 3.9, echo: "different", note: "26 sh · user bought half", recAction: "buy" },
    { ticker: "IWM", action: "SELL", date: "2025-01-20", price: 218.4, amount: 9_100, outcome: -3.1, echo: "ignored_right", note: "Small-cap rotation call — user ignored (right). The AI's own losing trade." },
  ];
  // 36 deterministic filler trades across 2024 (3 per month).
  const FILLER_TICKERS = ["VOO", "MSFT", "VWO", "INDA", "QQQ", "GLD", "SMH", "EMAAR.AE", "NVDA", "ASMPT.HK", "VOO", "MSFT"];
  const FILLER_PRICES: Record<string, number> = {
    VOO: 428.4, MSFT: 405.2, VWO: 42.1, INDA: 52.0, QQQ: 402.6, GLD: 205.3,
    SMH: 228.4, "EMAAR.AE": 7.8, NVDA: 122.5, "ASMPT.HK": 98.2,
  };
  const filler: TradeRow[] = [];
  for (let m = 0; m < 12; m++) {
    const month = `2024-${String(m + 1).padStart(2, "0")}`;
    for (let k = 0; k < 3; k++) {
      const i = m * 3 + k;
      const ticker = FILLER_TICKERS[(i + k) % FILLER_TICKERS.length];
      const action: TradeRow["action"] = i % 8 === 7 ? "TRIM" : "BUY";
      filler.push({
        ticker,
        action,
        date: `${month}-${String(3 + ((i * 7) % 24)).padStart(2, "0")}`,
        price: FILLER_PRICES[ticker] ?? 100,
        amount: 3_000 + ((i * 1_300) % 7_000),
        outcome: Math.round((((i * 37) % 180) / 10 - 4) * 10) / 10,
        echo: i % 6 === 5 ? "different" : "acted",
        recAction: action === "BUY" ? "buy" : "sell",
      });
    }
  }
  for (const t of [...DETAILED_TRADES, ...filler]) {
    const ref = t.recAction ? recRef(t.ticker, t.recAction) : { recommendationId: null, recLabel: null };
    await db.insert(shadowTrades).values({
      shadowPortfolioId: spId,
      ticker: t.ticker,
      action: t.action,
      date: t.date,
      price: t.price,
      amountAed: t.amount,
      recommendationId: ref.recommendationId,
      recLabel: ref.recLabel,
      outcomePct: t.outcome,
      userEcho: t.echo,
      note: t.note ?? null,
    });
  }

  /* Monthly snapshots — design-p3 §4 running gaps, service MONTHLY series. */
  for (const s of MONTHLY) {
    await db.insert(shadowSnapshots).values({
      shadowPortfolioId: spId,
      month: s.month,
      userReturnPct: s.userReturnPct,
      aiReturnPct: s.aiReturnPct,
      gapPp: s.gapPp,
      story: s.story ?? null,
    });
  }

  return { seeded: true, holdings: HOLDINGS.length, trades: DETAILED_TRADES.length + filler.length, snapshots: MONTHLY.length };
}

/* ------------------------------------------------------------------ */
/* Phase 4 — household, life simulator, agent registry, money           */
/* All numbers follow design-p4.md §4 exactly.                          */
/* ------------------------------------------------------------------ */

export async function seedPhase4(userId: number) {
  const db = getDb();

  const [existingHh] = await db
    .select({ id: householdGroups.id })
    .from(householdGroups)
    .where(eq(householdGroups.createdBy, userId))
    .limit(1);
  if (existingHh) return { seeded: false };

  /* Household — "Al Nair Household" (design-p4 §4) */
  const [{ id: hhId }] = await db
    .insert(householdGroups)
    .values({ name: "Al Nair Household", createdBy: userId })
    .$returningId();

  const [{ id: ashwinId }] = await db
    .insert(householdMembers)
    .values({
      householdId: hhId,
      userId,
      name: "Ashwin Nair",
      role: "owner",
      relationship: "Self · 22",
      avatarInitial: "A",
      netWorthAed: 412_850, // portfolio 368,200 + cash 44,650 (Phase 1)
      permissions: {
        view: true, manage: true, readonly: false,
        scopes: { viewBalances: true, viewGoals: true, proposeTrades: true, executeTrades: true, manageMembers: true },
        memoryTwinShared: false,
      },
      status: "active",
    })
    .$returningId();
  const [{ id: saraId }] = await db
    .insert(householdMembers)
    .values({
      householdId: hhId,
      userId: null,
      name: "Sara Nair",
      role: "member",
      relationship: "Spouse",
      avatarInitial: "S",
      netWorthAed: 244_450, // portfolio 218,300 + cash 26,150
      permissions: {
        view: true, manage: false, readonly: false,
        scopes: { viewBalances: true, viewGoals: true, proposeTrades: true, executeTrades: false, manageMembers: false },
        memoryTwinShared: false, // joint approval required over AED 10,000
      },
      status: "active",
    })
    .$returningId();
  const [{ id: ayaanId }] = await db
    .insert(householdMembers)
    .values({
      householdId: hhId,
      userId: null,
      name: "Ayaan Nair",
      role: "child",
      relationship: "Child · 4",
      avatarInitial: "A",
      netWorthAed: 41_600, // Education Fund (parent-managed)
      permissions: {
        view: false, manage: false, readonly: true,
        scopes: { viewBalances: false, viewGoals: false, proposeTrades: false, executeTrades: false, manageMembers: false },
        memoryTwinShared: false, // auto-unlocks: view at 13, propose at 18
      },
      status: "active",
    })
    .$returningId();
  const [{ id: priyaId }] = await db
    .insert(householdMembers)
    .values({
      householdId: hhId,
      userId: null,
      name: "Priya Menon",
      role: "advisor",
      relationship: "Family advisor",
      avatarInitial: "P",
      netWorthAed: 0, // read-only — no assets on platform
      permissions: {
        view: true, manage: false, readonly: true,
        scopes: { viewBalances: true, viewGoals: false, proposeTrades: false, executeTrades: false, manageMembers: false },
        memoryTwinShared: false,
      },
      status: "invited",
    })
    .$returningId();
  // Consolidated net worth = 412,850 + 244,450 + 41,600 + shared EF 22,500 = AED 721,400.

  await db.insert(householdGoals).values([
    { householdId: hhId, name: "Ayaan Education Fund", targetAed: 120_000, currentAed: 41_600, ownerMemberId: ayaanId },
    { householdId: hhId, name: "Shared Emergency Fund", targetAed: 49_200, currentAed: 22_500, ownerMemberId: ashwinId },
    { householdId: hhId, name: "Retirement (joint FI)", targetAed: 2_600_000, currentAed: 96_400, ownerMemberId: ashwinId },
  ]);

  /* Household activity — design-p4 §4 (8 feed rows + 1 pending approval row) */
  const H = (h: number) => new Date(Date.now() - h * 3_600_000);
  await db.insert(householdActivity).values([
    { householdId: hhId, memberId: saraId, action: "contribution", detail: "Sara contributed AED 500 to Ayaan Education Fund", occurredAt: H(2) },
    { householdId: hhId, memberId: priyaId, action: "access", detail: "Priya viewed Household Q1 review", occurredAt: H(5) },
    { householdId: hhId, memberId: ashwinId, action: "approval", detail: "Joint approval requested: AED 12,000 VWO purchase — awaiting Sara", occurredAt: H(24) },
    { householdId: hhId, memberId: ashwinId, action: "contribution", detail: "Ashwin increased Shared EF contribution to AED 2,000/mo", occurredAt: H(72) },
    { householdId: hhId, memberId: ashwinId, action: "rebalance", detail: "Education fund rebalanced 60/40 by committee", occurredAt: H(144) },
    { householdId: hhId, memberId: saraId, action: "recommendation", detail: "Sara accepted recommendation #61 (EM +4%)", occurredAt: H(168) },
    { householdId: hhId, memberId: ashwinId, action: "income", detail: "Thursday Club dividend AED 210 received", occurredAt: H(180) },
    { householdId: hhId, memberId: priyaId, action: "access", detail: "Priya's read-only access renewed", occurredAt: H(336) },
    { householdId: hhId, memberId: saraId, action: "approval", detail: "Pending joint approval: VWO AED 12,000 — 22h remaining, then auto-expires", occurredAt: H(26) },
  ]);

  /* Life scenarios — base (default) + conservative/optimistic presets */
  const [{ id: baseScenarioId }] = await db
    .insert(lifeScenarios)
    .values({
      userId,
      name: "Base plan — retire at 58",
      preset: "base",
      inflationPct: 5,
      returnPct: 7.1,
      salaryGrowthPct: 3,
      retirementAge: 58,
      probabilityPct: 78,
      answer: { ...CANONICAL_ANSWER },
      isDefault: true,
    })
    .$returningId();
  await db.insert(lifeScenarios).values([
    {
      userId, name: "Conservative", preset: "conservative",
      inflationPct: 6, returnPct: 5.4, salaryGrowthPct: 2, retirementAge: 58,
      probabilityPct: 61, answer: { ...CANONICAL_ANSWER }, isDefault: false,
    },
    {
      userId, name: "Optimistic", preset: "optimistic",
      inflationPct: 4, returnPct: 8.3, salaryGrowthPct: 4, retirementAge: 58,
      probabilityPct: 88, answer: { ...CANONICAL_ANSWER }, isDefault: false,
    },
  ]);

  const EVENT_TYPE: Record<string, "house" | "children" | "crash" | "sabbatical" | "retirement" | "custom"> = {
    house: "house", children: "children", crash: "crash",
    sabbatical: "sabbatical", retirement: "retirement", custom: "custom",
  };
  await db.insert(lifeEvents).values(
    CANONICAL_EVENTS.map((e, i) => ({
      scenarioId: baseScenarioId,
      type: EVENT_TYPE[e.type],
      name: e.name,
      year: e.year,
      impact: e.impact,
      sortOrder: i,
    })),
  );

  /* Agent registry — 14 platform agents (design-p4 §4) + P3 contract specialists */
  await db.insert(agentPerformance).values(
    AGENT_ROSTER.map((a) => ({
      agentKey: a.key,
      name: a.name,
      role: a.role,
      accuracyPct: a.accuracyPct,
      avgLatencyMs: a.latencyMs,
      calibrationPct: a.calibrationPct,
      lastImprovementPct: a.lastImprovementPct,
      speciality: a.speciality,
      requestsTotal: a.requests30d,
      costAedTotal: a.costAed30d,
      status: a.status === "degraded" ? ("degraded" as const) : ("active" as const),
      period: "30d",
    })),
  );
  await db.insert(agentPerformance).values(
    CONTRACT_SPECIALISTS.map((c) => ({
      agentKey: `contract_${c.key}`,
      name: c.name,
      role: "Contract specialist — summoned per asset class",
      accuracyPct: c.accuracyPct, // null → "new"
      avgLatencyMs: 0,
      calibrationPct: null,
      lastImprovementPct: 0,
      speciality: `n=${c.n} resolved calls`,
      requestsTotal: c.n,
      costAedTotal: 0,
      status: "active" as const,
      period: "90d",
    })),
  );

  /* Routing log — the 5 demo rows exactly (agents.md §2) */
  const today = new Date();
  await db.insert(routingLog).values(
    ROUTING_LOG_ROWS.map((r, i) => {
      const [hh, mm, ss] = ["09:41:22", "09:38:07", "09:31:54", "09:22:10", "09:15:40"][i]
        .split(":")
        .map(Number);
      const at = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), hh, mm, ss));
      return {
        requestSummary: r.requestSummary,
        agentsCalled: r.agentsCalled,
        routingReason: { shortlist: r.shortlist, chosen_reason: r.chosenReason },
        latencyMs: r.latencyMs,
        occurredAt: at,
      };
    }),
  );

  /* Money — Loan X + cash-flow items (expenses sum exactly to AED 8,200) */
  await db.insert(debtAccounts).values({
    userId,
    name: LOAN_X.name,
    balanceAed: LOAN_X.balanceAed,
    ratePct: LOAN_X.ratePct,
    minPaymentAed: LOAN_X.minPaymentAed,
  });
  await db.insert(cashflowItems).values(
    CASHFLOW_ITEMS.map((c) => ({
      userId,
      kind: c.kind,
      name: c.name,
      amountAedMonthly: c.amountAedMonthly,
      category: c.category,
      recurring: c.recurring,
    })),
  );

  return { seeded: true };
}

/* ------------------------------------------------------------------ */

async function seed() {
  const db = getDb();
  console.log("Seeding market quotes...");
  const n = await seedMarketQuotes();
  console.log(`  ${n} quotes upserted.`);
  const c = await seedCrisisScenarios();
  console.log(`  ${c} crisis scenarios upserted.`);
  const g = await seedGraph();
  console.log(`  graph: ${g.entities} entities / ${g.edges} edges.`);
  const p = await seedExpertPanels();
  console.log(`  ${p} expert panel rosters upserted.`);

  // Seed demo persona for the first registered user (if any).
  const [firstUser] = await db.select().from(users).limit(1);
  if (firstUser) {
    const r = await seedDemoUser(firstUser.id);
    console.log(
      r.seeded
        ? `Demo persona seeded for user ${firstUser.id}.`
        : `User ${firstUser.id} already seeded — skipped.`,
    );
    if (!r.seeded) {
      // Phase 2 tables are idempotent — ensure they exist even for users
      // seeded before Phase 2 landed.
      await seedPhase2(firstUser.id);
      console.log(`Phase 2 seed ensured for user ${firstUser.id}.`);
      const r3 = await seedPhase3(firstUser.id);
      console.log(
        r3.seeded
          ? `Phase 3 shadow seeded for user ${firstUser.id}: ${r3.holdings} holdings, ${r3.trades} trades, ${r3.snapshots} snapshots.`
          : `Phase 3 shadow already present for user ${firstUser.id} — skipped.`,
      );
      const r4 = await seedPhase4(firstUser.id);
      console.log(
        r4.seeded
          ? `Phase 4 seeded for user ${firstUser.id} (household, life, agents, money).`
          : `Phase 4 already present for user ${firstUser.id} — skipped.`,
      );
    }
  } else {
    console.log("No users yet — demo persona will seed on first login.");
  }

  console.log("Done.");
  process.exit(0); // close MySQL connection pool
}

if (process.argv[1] && process.argv[1].endsWith("seed.ts")) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
