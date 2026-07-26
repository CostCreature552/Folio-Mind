/**
 * Phase 3 — Knowledge Graph service.
 *
 * Deterministic traversal over the typed entity graph (macro → sector →
 * asset → portfolio → goal). Pure functions only — NO LLM, NO randomness.
 * All numbers follow design-p3.md §4 (Knowledge Graph) exactly.
 */

export type GraphNodeType = "macro" | "sector" | "asset" | "portfolio" | "goal";

export type GraphNodeDef = {
  key: string;
  name: string;
  type: GraphNodeType;
  subtype?: string;
  metadata?: Record<string, unknown>;
};

export type GraphEdgeDef = {
  from: string; // entity key
  to: string; // entity key
  relationship: string;
  strength: number; // signed −1..1
  evidence?: string;
};

/* ------------------------------------------------------------------ */
/* Node inventory — design-p3 §4: 48 entities                           */
/* Macro 9 + Sector 8 + Assets 14 + Portfolio 2 + Goals 3 + Others 12   */
/* ------------------------------------------------------------------ */

export const GRAPH_ENTITIES: GraphNodeDef[] = [
  // Macro (9)
  { key: "fed_rate", name: "Fed Rate", type: "macro", metadata: { about: "US federal funds target rate. Currently 5.25–5.50%. Futures price two 25bp cuts this year." } },
  { key: "us_dollar", name: "US Dollar", type: "macro" },
  { key: "us_cpi", name: "US CPI", type: "macro" },
  { key: "oil", name: "Oil", type: "macro" },
  { key: "us10y", name: "US 10Y Yield", type: "macro" },
  { key: "gold_demand", name: "Gold Demand", type: "macro" },
  { key: "global_liquidity", name: "Global Liquidity", type: "macro" },
  { key: "uae_peg", name: "UAE PEG", type: "macro" },
  { key: "india_cpi", name: "India CPI", type: "macro" },
  // Sector (8)
  { key: "tech", name: "Tech Stocks", type: "sector" },
  { key: "semis", name: "Semiconductors", type: "sector" },
  { key: "real_estate", name: "Real Estate", type: "sector" },
  { key: "financials", name: "Financials", type: "sector" },
  { key: "energy", name: "Energy", type: "sector" },
  { key: "healthcare", name: "Healthcare", type: "sector" },
  { key: "em_equities", name: "EM Equities", type: "sector" },
  { key: "ev_industry", name: "EV Industry", type: "sector" },
  // Assets (14)
  { key: "NVDA", name: "NVDA · Nvidia", type: "asset", subtype: "equity" },
  { key: "TSLA", name: "TSLA · Tesla", type: "asset", subtype: "equity" },
  { key: "MSFT", name: "MSFT · Microsoft", type: "asset", subtype: "equity" },
  { key: "BTC", name: "BTC · Bitcoin", type: "asset", subtype: "crypto" },
  { key: "ETH", name: "ETH · Ethereum", type: "asset", subtype: "crypto" },
  { key: "VWO", name: "VWO · Emerging Mkts ETF", type: "asset", subtype: "etf" },
  { key: "INDA", name: "INDA · India ETF", type: "asset", subtype: "etf" },
  { key: "GLD", name: "GLD · Gold", type: "asset", subtype: "etf" },
  { key: "SMH", name: "SMH · Semis ETF", type: "asset", subtype: "etf" },
  { key: "ASMPT", name: "ASMPT · Asian Semi", type: "asset", subtype: "equity" },
  { key: "XLV", name: "XLV · Healthcare ETF", type: "asset", subtype: "etf" },
  { key: "O", name: "O · Realty Income REIT", type: "asset", subtype: "reit" },
  { key: "SPX", name: "SPX · S&P 500", type: "asset", subtype: "index" },
  { key: "QQQ", name: "QQQ · Nasdaq 100", type: "asset", subtype: "etf" },
  // Portfolio (2)
  { key: "your_portfolio", name: "Your Portfolio", type: "portfolio", metadata: { exposure: "AED 368,200 · risk 6.8/10 · beta 1.21" } },
  { key: "shadow_portfolio", name: "Shadow Portfolio", type: "portfolio", subtype: "shadow" },
  // Goals (3)
  { key: "house", name: "House Down Payment", type: "goal" },
  { key: "fi", name: "Financial Independence", type: "goal" },
  { key: "emergency", name: "Emergency Fund", type: "goal" },
  // Others (12) — supporting texture entities
  { key: "tsmc", name: "TSMC", type: "asset", subtype: "equity" },
  { key: "usd_aed", name: "USD/AED", type: "asset", subtype: "fx" },
  { key: "AAPL", name: "AAPL · Apple", type: "asset", subtype: "equity" },
  { key: "VOO", name: "VOO · S&P 500 ETF", type: "asset", subtype: "etf" },
  { key: "RELIANCE", name: "RELIANCE.NS · Reliance", type: "asset", subtype: "equity" },
  { key: "EMAAR", name: "EMAAR.AE · Emaar", type: "asset", subtype: "equity" },
  { key: "ASML", name: "ASML · Semicap", type: "asset", subtype: "equity" },
  { key: "AMD", name: "AMD", type: "asset", subtype: "equity" },
  { key: "risk_free", name: "Risk-Free Rate", type: "macro" },
  { key: "us_recession", name: "US Recession Risk", type: "macro" },
  { key: "china_property", name: "China Property", type: "macro" },
  { key: "btc_etf_flows", name: "BTC ETF Flows", type: "macro" },
];

/* ------------------------------------------------------------------ */
/* Edges — design-p3 §4: 112 edges. Signed strength −1..1.              */
/* ------------------------------------------------------------------ */

const E = (
  from: string,
  to: string,
  relationship: string,
  strength: number,
  evidence?: string,
): GraphEdgeDef => ({ from, to, relationship, strength, evidence });

export const GRAPH_EDGES: GraphEdgeDef[] = [
  /* Fed Rate (6) — graph.md §4.1 */
  E("fed_rate", "us_dollar", "cuts → USD↓", -0.8, "correlation Fed↔DXY 10y"),
  E("fed_rate", "tech", "cuts → tech↑", -0.7, "correlation Fed↔NDX −0.61 over 10y"),
  E("fed_rate", "gold_demand", "cuts → gold↑", -0.5, "real-yield channel"),
  E("fed_rate", "us10y", "policy → yield", 0.9, "FOMC minutes · 12 days ago"),
  E("fed_rate", "global_liquidity", "cuts → liquidity↑", -0.6, "CME FedWatch implied prob · live"),
  E("fed_rate", "real_estate", "cuts → REITs↑", -0.6, "duration channel"),

  /* US Dollar (4) */
  E("us_dollar", "tech", "USD weak → tech earnings↑", 0.6, "earnings translation"),
  E("us_dollar", "em_equities", "USD weak → EM↑", -0.7, "correlation 0.7 over 10y"),
  E("us_dollar", "gold_demand", "gold ← USD↓", -0.6),
  E("us_dollar", "usd_aed", "AED peg", 1.0, "fixed peg 3.6725"),
  E("us_dollar", "SPX", "USD weak → SPX↑", -0.3),
  /* US CPI (3) */
  E("us_cpi", "fed_rate", "CPI hot → Fed hawkish", 0.7),
  E("us_cpi", "us10y", "inflation → yields", 0.5),
  E("us_cpi", "gold_demand", "inflation hedge", 0.4),

  /* Oil (5) */
  E("oil", "energy", "oil↑ → energy↑", 0.8),
  E("oil", "us_cpi", "oil↑ → inflation↑", 0.4),
  E("oil", "EMAAR", "oil↑ → UAE equities↑", 0.5),
  E("oil", "tech", "oil↑ → input costs↑", -0.3),
  E("oil", "SPX", "oil↑ → margin drag", -0.2),
  /* US 10Y (6) */
  E("us10y", "real_estate", "yields↑ → REITs↓", -0.7),
  E("us10y", "financials", "yields↑ → NIM↑", 0.5),
  E("us10y", "tech", "yields↑ → growth↓", -0.6),
  E("us10y", "O", "rates↓ → REITs↑", -0.7),
  E("us10y", "risk_free", "benchmark", 0.9),
  E("us10y", "SPX", "discount rate", -0.4),
  /* Gold demand (2) */
  E("gold_demand", "GLD", "demand → price", 0.9),
  E("gold_demand", "us_recession", "fear gauge", 0.4),
  /* Global liquidity (5) */
  E("global_liquidity", "BTC", "liquidity↑ → BTC↑", 0.6),
  E("global_liquidity", "ETH", "liquidity↑ → ETH↑", 0.5),
  E("global_liquidity", "SPX", "liquidity↑ → equities↑", 0.4),
  E("global_liquidity", "em_equities", "liquidity↑ → EM↑", 0.3),
  E("global_liquidity", "QQQ", "liquidity↑ → Nasdaq↑", 0.3),
  /* UAE peg (2) */
  E("uae_peg", "usd_aed", "peg maintenance", 0.9),
  E("uae_peg", "EMAAR", "no FX effect (AED peg)", 0.3),
  /* India CPI (4) */
  E("india_cpi", "INDA", "CPI hot → India↓", -0.4),
  E("india_cpi", "RELIANCE", "CPI hot → Reliance↓", -0.3),
  E("india_cpi", "financials", "CPI hot → banks↓", -0.2),
  E("india_cpi", "VWO", "CPI hot → EM sleeve↓", -0.2),
  /* Tech sector (6) */
  E("tech", "NVDA", "tech↑ → NVDA↑", 0.9),
  E("tech", "MSFT", "tech↑ → MSFT↑", 0.8),
  E("tech", "AAPL", "tech↑ → AAPL↑", 0.8),
  E("tech", "QQQ", "tech↑ → QQQ↑", 0.9),
  E("tech", "SPX", "tech weight in index", 0.6),
  E("tech", "your_portfolio", "34% tech concentration", 0.34),
  /* Semis (5) */
  E("semis", "NVDA", "semis → NVDA", 0.8),
  E("semis", "SMH", "semis → SMH", 0.9),
  E("semis", "ASMPT", "semis → ASMPT", 0.7),
  E("semis", "AMD", "semis → AMD", 0.8),
  E("semis", "ASML", "semis → ASML", 0.7),
  /* Real estate (2) */
  E("real_estate", "O", "sector → REIT", 0.8),
  E("real_estate", "EMAAR", "sector → Emaar", 0.6),
  /* Financials (2) */
  E("financials", "SPX", "sector weight", 0.3),
  E("financials", "your_portfolio", "financials sleeve", 0.12),
  /* Energy (3) */
  E("energy", "SPX", "sector weight", 0.2),
  E("energy", "EMAAR", "Gulf sentiment", 0.2),
  E("energy", "your_portfolio", "energy sleeve", 0.05),
  /* Healthcare (3) */
  E("healthcare", "XLV", "sector → XLV", 0.9),
  E("healthcare", "SPX", "sector weight", 0.15),
  E("healthcare", "your_portfolio", "XLV position (user pick)", 0.04),
  /* EM equities (4) */
  E("em_equities", "VWO", "EM → VWO", 0.9),
  E("em_equities", "INDA", "EM → India", 0.7),
  E("em_equities", "RELIANCE", "EM → Reliance", 0.6),
  E("em_equities", "your_portfolio", "EM sleeve 26% aggregate", 0.26),
  /* EV industry (2) */
  E("ev_industry", "TSLA", "EV → TSLA", 0.9),
  E("ev_industry", "SPX", "sector weight", 0.1),
  /* NVDA (3) */
  E("NVDA", "your_portfolio", "NVDA 8.4% → you", 0.34, "weight-derived: 34% tech × NVDA 8.4% direct+indirect"),
  E("NVDA", "shadow_portfolio", "NVDA 12% post-trim → shadow", 0.31),
  E("NVDA", "tsmc", "NVDA demand → TSMC", 0.7),
  E("NVDA", "QQQ", "NVDA weight in Nasdaq", 0.4),
  /* TSMC (3) */
  E("tsmc", "NVDA", "semis → NVDA supply", 0.7, "CoWoS capacity is the binding constraint"),
  E("tsmc", "SMH", "TSMC → semis ETF", 0.6),
  E("tsmc", "semis", "TSMC → semis sector", 0.6),
  /* Assets → portfolios */
  E("MSFT", "your_portfolio", "MSFT 11% → you", 0.11),
  E("MSFT", "shadow_portfolio", "MSFT 11% → shadow", 0.11),
  E("MSFT", "SPX", "MSFT weight in index", 0.4),
  E("AAPL", "your_portfolio", "AAPL 9% → you", 0.09),
  E("AAPL", "SPX", "AAPL weight in index", 0.3),
  E("VOO", "your_portfolio", "VOO 6% → you", 0.06),
  E("VOO", "shadow_portfolio", "VOO 6% → shadow", 0.06),
  E("QQQ", "your_portfolio", "QQQ 5% → you", 0.05),
  E("QQQ", "shadow_portfolio", "QQQ 5% → shadow", 0.05),
  E("VWO", "your_portfolio", "VWO 18% → you", 0.18),
  E("VWO", "shadow_portfolio", "VWO 18% → shadow", 0.18),
  E("INDA", "your_portfolio", "INDA 8% → you", 0.08),
  E("INDA", "shadow_portfolio", "INDA 8% → shadow", 0.08),
  E("GLD", "your_portfolio", "GLD 7% → you", 0.07),
  E("GLD", "shadow_portfolio", "GLD 7% → shadow", 0.07),
  E("EMAAR", "your_portfolio", "EMAAR 8% → you", 0.08),
  E("EMAAR", "shadow_portfolio", "EMAAR 3% → shadow", 0.03),
  E("XLV", "your_portfolio", "XLV 2% → you (AI didn't rate it)", 0.02),
  E("SMH", "your_portfolio", "SMH indirect → you", 0.05),
  E("SMH", "shadow_portfolio", "SMH 6% → shadow", 0.06),
  E("ASMPT", "your_portfolio", "ASMPT 2% → you", 0.02),
  E("ASMPT", "shadow_portfolio", "ASMPT 9% → shadow", 0.09),
  E("SPX", "your_portfolio", "broad beta → you", 0.22),
  E("SPX", "shadow_portfolio", "broad beta → shadow", 0.1),
  /* Portfolio → goals */
  E("your_portfolio", "fi", "you → FI goal", 1.0),
  E("your_portfolio", "house", "you → house (34% funded)", 0.6),
  E("your_portfolio", "emergency", "you → emergency fund", 0.3),
  E("shadow_portfolio", "fi", "shadow → FI goal", 0.9),
  /* Crypto / supporting (12) */
  E("BTC", "ETH", "BTC → ETH beta", 0.8),
  E("btc_etf_flows", "BTC", "ETF inflows → BTC", 0.7),
  E("us_recession", "SPX", "recession → equities↓", -0.7),
  E("us_recession", "fed_rate", "recession → cuts", -0.5),
  E("china_property", "em_equities", "China property → EM↓", -0.5),
  E("china_property", "VWO", "China weight → VWO↓", -0.4),
  E("risk_free", "GLD", "real yields↑ → gold↓", -0.4),
  E("risk_free", "O", "risk-free↑ → REIT↓", -0.5),
  E("AMD", "SMH", "AMD → semis ETF", 0.5),
  E("ASML", "tsmc", "ASML → TSMC equipment", 0.6),
  E("ASML", "SMH", "ASML → semis ETF", 0.5),
  E("RELIANCE", "INDA", "Reliance weight → India ETF", 0.5),
];

/* ------------------------------------------------------------------ */
/* Traversal — BFS with strength attenuation + 0.05% floor              */
/* ------------------------------------------------------------------ */

export type AdjEntry = { other: string; edge: GraphEdgeDef; forward: boolean };

export function buildAdjacency(edges: GraphEdgeDef[]): Map<string, AdjEntry[]> {
  const adj = new Map<string, AdjEntry[]>();
  const push = (k: string, e: AdjEntry) => {
    const list = adj.get(k) ?? [];
    list.push(e);
    adj.set(k, list);
  };
  for (const edge of edges) {
    push(edge.from, { other: edge.to, edge, forward: true });
    push(edge.to, { other: edge.from, edge, forward: false });
  }
  return adj;
}

/** Attenuation floor: below |0.05|% the chain ends as "negligible". */
export const ATTENUATION_FLOOR = 0.05;

/**
 * BFS shock propagation from a source entity. Shock sign multiplies by the
 * signed edge strength at each hop (impact × strength, compounded).
 * Returns entity key → attenuated impact pct.
 */
export function propagate(
  sourceKey: string,
  initialPct: number,
  edges: GraphEdgeDef[] = GRAPH_EDGES,
): Map<string, number> {
  const adj = buildAdjacency(edges);
  const result = new Map<string, number>([[sourceKey, initialPct]]);
  const queue: string[] = [sourceKey];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentImpact = result.get(current)!;
    for (const { other, edge } of adj.get(current) ?? []) {
      if (result.has(other)) continue;
      const next = currentImpact * edge.strength;
      if (Math.abs(next) < ATTENUATION_FLOOR) continue; // negligible
      result.set(other, next);
      queue.push(other);
    }
  }
  return result;
}

/** BFS shortest path between two entity keys (undirected), or null. */
export function findPath(
  fromKey: string,
  toKey: string,
  edges: GraphEdgeDef[] = GRAPH_EDGES,
): string[] | null {
  if (fromKey === toKey) return [fromKey];
  const adj = buildAdjacency(edges);
  const prev = new Map<string, string | null>([[fromKey, null]]);
  const queue = [fromKey];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const { other } of adj.get(cur) ?? []) {
      if (prev.has(other)) continue;
      prev.set(other, cur);
      if (other === toKey) {
        const path = [toKey];
        let p = cur;
        while (p !== null) {
          path.unshift(p);
          p = prev.get(p)!;
        }
        return path;
      }
      queue.push(other);
    }
  }
  return null;
}

/** 1-hop neighborhood for the explorer canvas. */
export function neighborhood(
  entityKey: string,
  entities: GraphNodeDef[] = GRAPH_ENTITIES,
  edges: GraphEdgeDef[] = GRAPH_EDGES,
): { nodes: GraphNodeDef[]; edges: GraphEdgeDef[] } {
  const byKey = new Map(entities.map((e) => [e.key, e]));
  const center = byKey.get(entityKey);
  if (!center) return { nodes: [], edges: [] };
  const related = edges.filter((e) => e.from === entityKey || e.to === entityKey);
  const keys = new Set<string>([entityKey]);
  for (const e of related) {
    keys.add(e.from);
    keys.add(e.to);
  }
  return {
    nodes: [...keys].map((k) => byKey.get(k)!).filter(Boolean),
    edges: related,
  };
}

/* ------------------------------------------------------------------ */
/* Impact query presets — design-p3 §4 (must match graph.md exactly)    */
/* ------------------------------------------------------------------ */

export type ImpactHop = {
  entityKey: string;
  name: string;
  type: GraphNodeType;
  edgeStrength: number | null; // edge used to arrive (null for source)
  impactPct: number | null; // attenuated % at this node (null for goal chips)
  chip: string; // floating chip text, e.g. "+2.3%" or "timeline −2 months"
  hopMath?: string;
};

export type GoalImpact = { goalKey: string; goal: string; effect: string };

export type ImpactVerdict = {
  portfolio_impact_pct: number;
  goal_impacts: GoalImpact[];
  summary: string;
  confidence: number;
  detail?: string;
};

export type ImpactChain = { label: string; hops: ImpactHop[] };

export type PresetEvent = {
  key: string;
  label: string;
  sourceKey: string;
  shockDescription: string;
  chains: { label: string; path: string[]; chips: (string | null)[]; hopMath?: (string | undefined)[]; impacts?: (number | null)[] }[];
  verdict: ImpactVerdict;
};

const NODE_BY_KEY = new Map(GRAPH_ENTITIES.map((e) => [e.key, e]));

function edgeBetween(a: string, b: string): GraphEdgeDef | undefined {
  return GRAPH_EDGES.find(
    (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a),
  );
}

export const PRESET_EVENTS: PresetEvent[] = [
  {
    key: "fed_cuts_50bp",
    label: "Fed cuts 2× 25bp",
    sourceKey: "fed_rate",
    shockDescription: "−50bp policy shock",
    chains: [
      {
        label: "Path 1 · via USD",
        path: ["fed_rate", "us_dollar", "tech", "NVDA", "your_portfolio", "fi"],
        impacts: [null, -1.2, 2.3, 3.2, 1.8, null],
        chips: [null, "USD −1.2%", "+2.3%", "+3.2%", "+1.8%", "timeline −2 months"],
        hopMath: [
          undefined,
          "−50bp × 0.8 pass-through",
          "weak USD + discount-rate relief, ×0.6",
          "beta 1.4 to tech, ×0.9",
          "NVDA sleeve 8.4% × 0.34 + broad tech, attenuated",
          "FI funded directly from portfolio, ×1.0",
        ],
      },
      {
        label: "Path 2 · via Gold",
        path: ["fed_rate", "gold_demand", "GLD", "your_portfolio"],
        impacts: [null, 0.9, 1.6, 0.1],
        chips: [null, "+0.9%", "+1.6%", "+0.1%"],
      },
      {
        label: "Path 3 · via EM",
        path: ["fed_rate", "us_dollar", "em_equities", "VWO", "your_portfolio"],
        impacts: [null, -1.2, 1.8, 2.2, 0.4],
        chips: [null, "USD −1.2%", "+1.8%", "+2.2%", "+0.4%"],
      },
    ],
    verdict: {
      portfolio_impact_pct: 1.8,
      goal_impacts: [
        { goalKey: "fi", goal: "Financial Independence", effect: "arrives ~2 months sooner" },
        { goalKey: "house", goal: "House Down Payment", effect: "unaffected — funded from income, not this portfolio" },
      ],
      summary:
        "If the Fed cuts twice: your portfolio est. +1.8%, driven by the tech rally (+2.3%), partially offset by weak-dollar drag on your EM sleeve (−0.5%).",
      confidence: 68,
      detail: "based on 10-yr rate sensitivities · 3 chains aggregated",
    },
  },
  {
    key: "oil_plus_20",
    label: "Oil +20%",
    sourceKey: "oil",
    shockDescription: "+20% crude shock",
    chains: [
      {
        label: "Path 1 · via Energy",
        path: ["oil", "energy", "SPX", "your_portfolio"],
        impacts: [null, 4.1, 0.3, 0.4],
        chips: [null, "+4.1%", "+0.3%", "+0.4%"],
      },
      {
        label: "Path 2 · via UAE",
        path: ["oil", "EMAAR", "your_portfolio"],
        impacts: [null, 2.4, 0.2],
        chips: [null, "+2.4%", "+0.2% (AED peg: no FX effect)"],
      },
    ],
    verdict: {
      portfolio_impact_pct: 0.4,
      goal_impacts: [
        { goalKey: "house", goal: "House Down Payment", effect: "unaffected" },
      ],
      summary:
        "Oil +20%: your portfolio est. +0.4%. Energy sleeve gains and UAE holdings benefit; tech input costs nibble.",
      confidence: 61,
      detail: "based on 10-yr oil beta · 2 chains aggregated",
    },
  },
  {
    key: "usd_weak_5",
    label: "USD weakens 5%",
    sourceKey: "us_dollar",
    shockDescription: "−5% dollar shock",
    chains: [
      {
        label: "Path 1 · via EM",
        path: ["us_dollar", "em_equities", "VWO", "your_portfolio"],
        impacts: [null, 3.5, 3.1, 0.6],
        chips: [null, "+3.5%", "VWO +3.1%", "+0.6%"],
      },
      {
        label: "Path 2 · via India",
        path: ["us_dollar", "em_equities", "INDA", "your_portfolio"],
        impacts: [null, 3.5, 2.8, 0.2],
        chips: [null, "+3.5%", "INDA +2.8%", "+0.2%"],
      },
      {
        label: "Path 3 · via Gold",
        path: ["us_dollar", "gold_demand", "GLD", "your_portfolio"],
        impacts: [null, 3.0, 2.4, 0.2],
        chips: [null, "+3.0%", "GLD +2.4%", "+0.2%"],
      },
    ],
    verdict: {
      portfolio_impact_pct: 1.2,
      goal_impacts: [
        { goalKey: "fi", goal: "Financial Independence", effect: "+0.3% translated" },
      ],
      summary:
        "USD weakens 5%: your portfolio est. +1.2% — your EM and gold sleeves are quietly long this trade.",
      confidence: 64,
      detail: "based on 10-yr FX sensitivities · 3 chains aggregated",
    },
  },
  {
    key: "nvda_miss_10",
    label: "NVDA earnings miss",
    sourceKey: "NVDA",
    shockDescription: "−10% NVDA shock",
    chains: [
      {
        label: "Path 1 · direct",
        path: ["NVDA", "your_portfolio"],
        impacts: [null, -0.84],
        chips: ["−10%", "−0.84% direct"],
        hopMath: [undefined, "−10% × 8.4% weight"],
      },
      {
        label: "Path 2 · semis spillover",
        path: ["NVDA", "semis", "ASMPT", "your_portfolio"],
        impacts: [null, -2.1, -3.4, -0.3],
        chips: [null, "−2.1%", "ASMPT −3.4%", "−0.3%"],
      },
      {
        label: "Path 3 · via SMH",
        path: ["NVDA", "semis", "SMH", "your_portfolio"],
        impacts: [null, -2.1, -2.9, -0.26],
        chips: [null, "−2.1%", "SMH −2.9%", "−0.26%"],
      },
    ],
    verdict: {
      portfolio_impact_pct: -1.4,
      goal_impacts: [
        { goalKey: "fi", goal: "Financial Independence", effect: "arrives ~1 month later" },
        { goalKey: "house", goal: "House Down Payment", effect: "unaffected" },
      ],
      summary:
        "NVDA earnings miss (−10%): your portfolio est. −1.4% (−0.84% direct on the 8.4% position, −0.56% spillover through ASMPT/SMH). This is why the committee capped NVDA — see the March case.",
      confidence: 74,
      detail: "weight-derived · 3 chains aggregated",
    },
  },
  {
    key: "cpi_hot_50",
    label: "US CPI +0.5% hot",
    sourceKey: "us_cpi",
    shockDescription: "+0.5% CPI surprise",
    chains: [
      {
        label: "Path 1 · via Fed",
        path: ["us_cpi", "fed_rate", "tech", "your_portfolio"],
        impacts: [null, 0.35, -2.8, -0.9],
        chips: [null, "cuts priced out", "tech −2.8%", "−0.9%"],
        hopMath: [undefined, "+0.5% × 0.7 pass-through", "hawkish repricing, ×−0.7", "34% tech concentration, attenuated"],
      },
      {
        label: "Path 2 · via yields",
        path: ["us_cpi", "us10y", "SPX", "your_portfolio"],
        impacts: [null, 0.25, -1.4, -0.2],
        chips: [null, "+25bp yields", "SPX −1.4%", "−0.2%"],
      },
    ],
    verdict: {
      portfolio_impact_pct: -1.1,
      goal_impacts: [
        { goalKey: "fi", goal: "Financial Independence", effect: "arrives ~1 month later" },
      ],
      summary:
        "US CPI +0.5% hot: your portfolio est. −1.1%. Two cuts priced by futures would unwind; tech bears the brunt.",
      confidence: 66,
      detail: "based on 10-yr CPI sensitivities · 2 chains aggregated",
    },
  },
];

export type ImpactResult = {
  event: { key: string; label: string; sourceKey: string; shockDescription: string };
  chainsFound: number;
  chains: ImpactChain[];
  verdict: ImpactVerdict;
};

/**
 * Run an impact query. Validates each preset chain against the actual graph
 * (every hop must be a real edge) and returns the propagation paths with
 * per-hop attenuated strengths plus the plain-English verdict.
 */
export function impactQuery(eventKey: string): ImpactResult | null {
  const preset = PRESET_EVENTS.find((p) => p.key === eventKey);
  if (!preset) return null;

  const chains: ImpactChain[] = preset.chains.map((c) => {
    const hops: ImpactHop[] = c.path.map((key, i) => {
      const node = NODE_BY_KEY.get(key);
      const prev = i > 0 ? c.path[i - 1] : null;
      const edge = prev ? edgeBetween(prev, key) : undefined;
      if (i > 0 && !edge) {
        throw new Error(`impact chain ${preset.key}: no edge ${prev} ↔ ${key}`);
      }
      return {
        entityKey: key,
        name: node?.name ?? key,
        type: node?.type ?? "asset",
        edgeStrength: edge ? edge.strength : null,
        impactPct: c.impacts?.[i] ?? null,
        chip: c.chips[i] ?? "",
        hopMath: c.hopMath?.[i],
      };
    });
    return { label: c.label, hops };
  });

  return {
    event: {
      key: preset.key,
      label: preset.label,
      sourceKey: preset.sourceKey,
      shockDescription: preset.shockDescription,
    },
    chainsFound: chains.length,
    chains,
    verdict: preset.verdict,
  };
}
