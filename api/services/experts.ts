/**
 * Phase 3 — Dynamic Expert Panel service.
 *
 * The Planner maps an asset to a per-asset-class expert roster and each
 * expert produces a deterministic specialized memo consistent with the
 * asset's existing score / committee verdict (research-experts.md,
 * design-p3.md §4). Pure functions only — NO LLM, NO randomness.
 */

export type ExpertVote = "PASS" | "FLAG" | "VETO";

export type ExpertMemo = {
  key: string;
  name: string;
  speciality: string;
  icon: string; // lucide icon name
  accuracyPct: number | null; // null → "new" (n < 10)
  n: number; // calls on record
  confidence: number;
  vote: ExpertVote;
  state: "pass" | "flag"; // chip state color
  memo: string[];
  sources: string[];
};

export type FixedStage = {
  key: string;
  name: string;
  vote: ExpertVote;
  state: "pass" | "flag";
  memo: string[];
};

export type PanelVerdict = {
  score: number;
  action: "AVOID" | "WATCH" | "BUY-SMALL" | "BUY";
  state: "red" | "amber" | "brass";
  note: string;
};

export type ExpertPanelDef = {
  panelKey: string;
  assetClassLabel: string; // e.g. "EV / growth equity"
  tickers: string[];
  plannerRationale: string[];
  experts: ExpertMemo[];
  fixedStages: FixedStage[];
  verdict: PanelVerdict;
};

const FIXED = (
  risk: FixedStage["memo"],
  riskState: "pass" | "flag",
  devils: FixedStage["memo"],
  compliance: FixedStage["memo"],
): FixedStage[] => [
  { key: "risk_manager", name: "Risk Manager", vote: riskState === "flag" ? "FLAG" : "PASS", state: riskState, memo: risk },
  { key: "devils_advocate", name: "Devil's Advocate", vote: "PASS", state: "pass", memo: devils },
  { key: "compliance", name: "Compliance", vote: "PASS", state: "pass", memo: compliance },
];

export const EXPERT_PANELS: Record<string, ExpertPanelDef> = {
  ev_growth: {
    panelKey: "ev_growth",
    assetClassLabel: "EV / growth equity",
    tickers: ["TSLA", "7203.T", "TATAMOTORS.NS"],
    plannerRationale: [
      "61% of revenue from EVs → EV Industry Expert",
      "Options volume in top 1% of the market → Options Specialist",
      "Sentiment beta 2.1× (news-driven) → Sentiment Expert",
    ],
    experts: [
      {
        key: "ev_industry_expert",
        name: "EV Industry Expert",
        speciality: "Global EV market & competitive share",
        icon: "car",
        accuracyPct: 78,
        n: 23,
        confidence: 74,
        vote: "PASS",
        state: "pass",
        memo: [
          "Global EV penetration 18% → 24% YoY, but TSLA's share of EV sales fell 11.2% → 9.8%.",
          "China price war compressing auto gross margin (17.1%, ex-credits ~15%).",
          "Model 2 ramp is the 2026 swing factor — unproven.",
        ],
        sources: ["Q4 delivery report", "CPCA China data"],
      },
      {
        key: "options_specialist",
        name: "Options Specialist",
        speciality: "Dealer positioning & derivatives flow",
        icon: "git-branch",
        accuracyPct: 71,
        n: 17,
        confidence: 68,
        vote: "FLAG",
        state: "flag",
        memo: [
          "Dealer gamma positioning negative above $260 — rallies get sold.",
          "Put/call skew at 92nd percentile: smart money paying for downside.",
          "IV 58% vs realized 44% — options market prices more chaos than delivered, but tail hedging is expensive for a reason.",
        ],
        sources: ["Options flow, 20-day"],
      },
      {
        key: "sentiment_expert",
        name: "Sentiment Expert",
        speciality: "News & social sentiment NLP",
        icon: "message-circle",
        accuracyPct: 66,
        n: 31,
        confidence: 61,
        vote: "FLAG",
        state: "flag",
        memo: [
          "Sentiment beta 2.1×: TSLA moves 2.1% per 1σ news-sentiment shock — highest in mega-cap.",
          "CEO-attention risk index elevated (3 concurrent ventures).",
          "Reddit/X mention volume decaying −34% from peak: retail bid fading.",
        ],
        sources: ["NLP over 1.2M posts, 90d"],
      },
    ],
    fixedStages: FIXED(
      ["At score 41 with 34% existing US-tech concentration, any add breaches the 25% sector ceiling further. Max admissible: 0%."],
      "flag",
      ["Bear-case rebuttal: if Model 2 ships on time and FSD licensing lands, score re-rates above 70. Re-analysis trigger set: delivery print > 510k/qtr."],
      ["No restricted-list conflict. Analysis discloses committee's prior TSLA calls (2 correct, 1 pending)."],
    ),
    verdict: {
      score: 41,
      action: "AVOID",
      state: "red",
      note: "EV Expert confirms the franchise is intact; Options and Sentiment say the entry is wrong. Revisit on delivery print. Recommended alternative: MSFT (78) — see Why Not? panel.",
    },
  },

  crypto: {
    panelKey: "crypto",
    assetClassLabel: "crypto / alternative",
    tickers: ["BTC", "ETH"],
    plannerRationale: [
      "No cash flows to model → Crypto Expert for network/tokenomics",
      "On-chain flows precede price by ~6 days historically → On-chain Analyst",
    ],
    experts: [
      {
        key: "crypto_expert",
        name: "Crypto Expert",
        speciality: "Network valuation & cycle analysis",
        icon: "bitcoin",
        accuracyPct: null, // "new" — n < 10
        n: 4,
        confidence: 70,
        vote: "PASS",
        state: "pass",
        memo: [
          "Cycle position: 14 months post-halving, historically mid-cycle.",
          "ETF net inflows $1.8B/mo absorbing 2.4× new issuance.",
          "Exchange balances at 5-yr low — supply squeeze intact.",
          "Valuation: MVRV 2.1, heated but not terminal (>3.5).",
        ],
        sources: ["Cycle & ETF flow data, weekly"],
      },
      {
        key: "onchain_analyst",
        name: "On-chain Analyst",
        speciality: "On-chain flows & holder behavior",
        icon: "link",
        accuracyPct: null, // "new"
        n: 3,
        confidence: 66,
        vote: "PASS",
        state: "pass",
        memo: [
          "Long-term holder supply rising (accumulation).",
          "Dormancy flow low — old coins not moving, no distribution.",
          "Exchange netflows −12k BTC/30d.",
          "Whales (1k+) added 0.8% of supply last quarter.",
        ],
        sources: ["On-chain snapshots, daily"],
      },
    ],
    fixedStages: FIXED(
      ["Vol 62% annualized. Committee policy: crypto sleeve ≤ 3% of portfolio (AED ~11,000). Score capped at 62 until 12-month accuracy record exists — crypto experts are `new`."],
      "flag",
      ["Narrative cycles cut both ways: the same reflexivity that drives +40% months drives −30% ones. Sizing is the whole answer."],
      ["Crypto coverage disclosed as outside the Accuracy page's 12-month record — consistent with 'Crypto n/a'."],
    ),
    verdict: {
      score: 62,
      action: "WATCH",
      state: "amber",
      note: "Setup constructive, record unproven. Watchlist with alert at MVRV 2.6.",
    },
  },

  reit: {
    panelKey: "reit",
    assetClassLabel: "income real estate / rate-sensitive",
    tickers: ["O", "REIT", "VNQ"],
    plannerRationale: [
      "FFO-driven valuation → Property Analyst",
      "Duration ~8y, rate-sensitive → Interest Rate Specialist",
      "5.6% yield sustainability is the thesis → Dividend Analyst",
    ],
    experts: [
      {
        key: "property_analyst",
        name: "Property Analyst",
        speciality: "Portfolio quality, occupancy & AFFO",
        icon: "building-2",
        accuracyPct: 84,
        n: 12,
        confidence: 80,
        vote: "PASS",
        state: "pass",
        memo: [
          "15,450 properties, 98.7% occupancy, 73% investment-grade tenants.",
          "AFFO $4.21/sh, payout 74% — covered.",
          "Cap-rate expansion mostly priced; acquisition spreads turning accretive again.",
        ],
        sources: ["Q4 supplemental", "REIT sector comps"],
      },
      {
        key: "interest_rate_specialist",
        name: "Interest Rate Specialist",
        speciality: "Rate path & duration sensitivity",
        icon: "percent",
        accuracyPct: 81,
        n: 15,
        confidence: 72,
        vote: "FLAG",
        state: "flag",
        memo: [
          "Duration ~8y: each +50bp on the 10Y ≈ −4% price.",
          "If the two Fed cuts materialize (see Knowledge Graph chain), est. +6–8% tailwind.",
          "Rate path is the whole trade — size accordingly.",
        ],
        sources: ["CME FedWatch · live", "Knowledge Graph: Fed cuts preset (+1.8% est.)"],
      },
      {
        key: "dividend_analyst",
        name: "Dividend Analyst",
        speciality: "Payout coverage & dividend durability",
        icon: "coins",
        accuracyPct: 88,
        n: 19,
        confidence: 83,
        vote: "PASS",
        state: "pass",
        memo: [
          "5.6% yield, 30-yr record, 109 consecutive quarterly increases.",
          "Coverage 1.35× AFFO.",
          "Dividend growth 3.1%/yr — income, not growth, is the thesis.",
        ],
        sources: ["Dividend history, 30y"],
      },
    ],
    fixedStages: FIXED(
      ["Rate Specialist's flag caps position size: 1.5% starter until cuts confirm."],
      "pass",
      ["If cuts slip to 2026, the carry still pays 5.6% while you wait — the downside case is boredom, not impairment."],
      ["REIT allocation within sector policy; no restricted-list conflict."],
    ),
    verdict: {
      score: 74,
      action: "BUY-SMALL",
      state: "brass",
      note: "1.5% starter position. Rate Specialist's flag caps conviction until cuts confirm.",
    },
  },

  semiconductor: {
    panelKey: "semiconductor",
    assetClassLabel: "semiconductors / AI infrastructure",
    tickers: ["NVDA", "AMD", "ASML.AS", "ASMPT.HK", "SMH", "TSM"],
    plannerRationale: [
      "Datacenter 87% of revenue → Semiconductor Analyst",
      "TSMC CoWoS capacity is the binding constraint → Supply-Chain Analyst",
    ],
    experts: [
      {
        key: "semiconductor_analyst",
        name: "Semiconductor Analyst",
        speciality: "AI compute demand & margins",
        icon: "cpu",
        accuracyPct: 83,
        n: 26,
        confidence: 82,
        vote: "PASS",
        state: "pass",
        memo: [
          "DC revenue 87% of mix, +93% YoY.",
          "Blackwell ramp on schedule; gross margin 74.5%.",
          "Score 81/100 with 9-component breakdown above.",
        ],
        sources: ["Q4 earnings · beat, DC revenue +93%"],
      },
      {
        key: "supply_chain_analyst",
        name: "Supply-Chain Analyst",
        speciality: "Foundry capacity & lead times",
        icon: "truck",
        accuracyPct: 77,
        n: 14,
        confidence: 70,
        vote: "FLAG",
        state: "flag",
        memo: [
          "TSMC CoWoS-L lead times 34 → 41 weeks — capacity is the binding constraint, not demand.",
          "Any TSMC disruption cascades (graph distance 1) — see TSMC node in the Knowledge Graph.",
        ],
        sources: ["Supply-chain checks, monthly", "Knowledge Graph: TSMC node"],
      },
    ],
    fixedStages: FIXED(
      ["Position already held (8.4% + indirect). No add at concentration 34% — consistent with March trim guidance (MISSED-CALL case)."],
      "pass",
      ["If AI capex digestion arrives, multiple compresses toward 35× — the trim discipline matters more than the thesis."],
      ["Prior NVDA calls disclosed: reduce call (Mar) verified correct at all checkpoints — see Accuracy page."],
    ),
    verdict: {
      score: 81,
      action: "BUY",
      state: "brass",
      note: "Position already held (8.4% + indirect). Committee: hold, no add at concentration 34% — consistent with March trim guidance.",
    },
  },

  general: {
    panelKey: "general",
    assetClassLabel: "general equity",
    tickers: [],
    plannerRationale: [
      "No specialized roster for this asset class → Fundamental / Technical / Macro default panel",
    ],
    experts: [
      {
        key: "fundamental_analyst",
        name: "Fundamental Analyst",
        speciality: "Financials, valuation & quality",
        icon: "file-text",
        accuracyPct: 79,
        n: 34,
        confidence: 75,
        vote: "PASS",
        state: "pass",
        memo: [
          "9-component fundamental screen within normal ranges.",
          "Valuation percentile and quality factors drive the composite score.",
        ],
        sources: ["Company filings", "FolioMind scoring engine"],
      },
      {
        key: "technical_analyst",
        name: "Technical Analyst",
        speciality: "Trend, momentum & positioning",
        icon: "trending-up",
        accuracyPct: 72,
        n: 29,
        confidence: 68,
        vote: "PASS",
        state: "pass",
        memo: [
          "Trend vs 50/200-day averages assessed; momentum score feeds the composite.",
        ],
        sources: ["Price/volume history, 2y"],
      },
      {
        key: "macro_analyst",
        name: "Macro Analyst",
        speciality: "Rate path & regime",
        icon: "globe",
        accuracyPct: 74,
        n: 22,
        confidence: 65,
        vote: "PASS",
        state: "pass",
        memo: [
          "Macro regime: risk-selective. Rate path and USD are the dominant macro factors — see Knowledge Graph for propagation.",
        ],
        sources: ["FOMC minutes", "Knowledge Graph macro nodes"],
      },
    ],
    fixedStages: FIXED(
      ["Position sizing within sector and concentration policy."],
      "pass",
      ["Counter-case heard and logged; re-analysis triggers set on the material swing factors."],
      ["No restricted-list conflict; prior committee calls disclosed."],
    ),
    verdict: {
      score: 70,
      action: "WATCH",
      state: "amber",
      note: "Default panel verdict — see the 9-component score breakdown for the full picture.",
    },
  },
};

/** Map a ticker to its expert panel key. */
export function panelKeyForTicker(ticker: string): string {
  const t = ticker.toUpperCase();
  for (const panel of Object.values(EXPERT_PANELS)) {
    if (panel.tickers.includes(t)) return panel.panelKey;
  }
  return "general";
}

export type AssembledPanel = {
  ticker: string;
  panelKey: string;
  assetClassLabel: string;
  assemblyLine: string;
  plannerRationale: string[];
  summonedExperts: ExpertMemo[];
  fixedStages: FixedStage[];
  verdict: PanelVerdict;
};

/**
 * Assemble the expert panel for an asset. Deterministic: same ticker →
 * same roster, rationale, memos, votes and verdict. An optional live score
 * (e.g. from scoring.ts) overrides the verdict score for the default panel.
 */
export function assemblePanel(ticker: string, scoreOverride?: number): AssembledPanel {
  const t = ticker.toUpperCase();
  const panel = EXPERT_PANELS[panelKeyForTicker(t)];
  const verdict =
    scoreOverride !== undefined && panel.panelKey === "general"
      ? {
          ...panel.verdict,
          score: scoreOverride,
          action: (scoreOverride >= 75
            ? "BUY"
            : scoreOverride >= 60
              ? "WATCH"
              : "AVOID") as PanelVerdict["action"],
        }
      : panel.verdict;
  return {
    ticker: t,
    panelKey: panel.panelKey,
    assetClassLabel: panel.assetClassLabel,
    assemblyLine: `Expert panel assembled for: ${panel.assetClassLabel} · ${panel.experts.length} domain experts summoned by the Planner`,
    plannerRationale: panel.plannerRationale,
    summonedExperts: panel.experts,
    fixedStages: panel.fixedStages,
    verdict,
  };
}
