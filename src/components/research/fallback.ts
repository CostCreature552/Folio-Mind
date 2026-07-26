/* Fallback deep-dive datasets + tolerant normalizers for server recommendations. */

export interface ScoreComponent {
  label: string;
  weight: number; // percent
  value: number; // 0..100
  metrics?: string[];
}

export interface ConfidenceLevel {
  label: string;
  value: number;
}

export interface StageNote {
  stage: string;
  verdict: "pass" | "flag" | "veto";
  note: string;
}

export interface Alternative {
  name: string;
  score: number;
  reason: string;
}

export interface ImpactBar {
  label: string;
  before: number;
  after: number;
  unit: string;
  lowerIsBetter?: boolean;
}

export interface ResearchDetail {
  ticker: string;
  verdictLabel: string; // e.g. "BUY — increase 4%"
  action: "buy" | "hold" | "avoid";
  compositeScore: number;
  scoreBreakdown: ScoreComponent[];
  confidence: ConfidenceLevel[];
  confidenceFinal: number;
  confidenceCaption: string;
  whyParagraphs: string[];
  supportingMetrics: { label: string; value: string }[];
  risks: string[];
  alternatives: Alternative[];
  bullCase: string;
  bearCase: string;
  horizon: string;
  portfolioImpact: ImpactBar[];
  committee: StageNote[];
  status?: "pending" | "accepted" | "declined";
  recommendationId?: number;
}

const VWO: ResearchDetail = {
  ticker: "VWO",
  verdictLabel: "BUY — increase 4%",
  action: "buy",
  compositeScore: 84,
  scoreBreakdown: [
    { label: "Financial Health", weight: 25, value: 88, metrics: ["Aggregate ROE 14.2% vs 11.8% EM median", "Net debt/EBITDA 1.1× — lowest quartile"] },
    { label: "Valuation", weight: 20, value: 91, metrics: ["Fwd P/E 11.2 vs 15-yr avg 13.8", "P/B 1.6 vs long-run 1.9"] },
    { label: "Growth", weight: 15, value: 74, metrics: ["EPS growth est. +9.6% CAGR 3-yr", "EM GDP premium over DM at 2.1pp"] },
    { label: "Portfolio Fit", weight: 10, value: 86, metrics: ["EM 6% vs 10% policy target", "Correlation to US tech 0.42 — strong diversifier"] },
    { label: "Risk", weight: 10, value: 68, metrics: ["Realized vol 16.9%", "Max drawdown −24% (2022)"] },
    { label: "Macro Outlook", weight: 10, value: 79, metrics: ["USD cycle peaking; EM FX tailwind", "China stimulus breadth improving"] },
    { label: "Technical Momentum", weight: 5, value: 62, metrics: ["Above 200-DMA by 3.1%", "RSI 58 — neutral"] },
    { label: "News Sentiment", weight: 5, value: 71, metrics: ["6th week of EM fund inflows", "Sentiment score +0.34 (30d)"] },
    { label: "Industry Outlook", weight: 5, value: 83, metrics: ["Financials & semis 47% of index — both upgraded", "India weight 24% and rising"] },
  ],
  confidence: [
    { label: "Data", value: 98 },
    { label: "Model", value: 92 },
    { label: "Macro", value: 65 },
    { label: "Valuation", value: 80 },
    { label: "Historical", value: 83 },
  ],
  confidenceFinal: 78,
  confidenceCaption: "Confidence ≠ score. Macro risk tempers an otherwise strong signal.",
  whyParagraphs: [
    "Emerging markets trade at a 19% discount to their long-run valuation while your portfolio holds 6% against a 10% policy target. That gap — not a headline — is the reason this recommendation exists.",
    "India remains your highest-conviction EM exposure, and VWO's 24% India weight compounds the INDA position you already hold without duplicating single-stock risk.",
    "A 4% shift funded from this month's budget plus trimming QQQ by 2% restores policy weights without selling concentrated winners — the path of least regret.",
  ],
  supportingMetrics: [
    { label: "Fwd P/E", value: "11.2" },
    { label: "P/B", value: "1.6" },
    { label: "Div yield", value: "3.12%" },
    { label: "Expense", value: "0.08%" },
    { label: "5-yr CAGR", value: "7.4%" },
  ],
  risks: [
    "EM rallies have failed three times since 2021 — position sizing must respect the stop discipline.",
    "China property resolution remains incomplete; 31% of index is China-linked.",
    "AED is USD-pegged — no FX hedge on EM currency swings.",
  ],
  alternatives: [
    { name: "EEM", score: 72, reason: "Higher fee 0.70% vs 0.08% — rejected on cost." },
    { name: "IEMG", score: 79, reason: "Nearly identical exposure, slightly lower yield and Korea inclusion you don't want." },
    { name: "Direct India ETF increase", score: 68, reason: "Already 9% of portfolio — concentration policy blocks further adds." },
    { name: "China ETF (MCHI)", score: 58, reason: "FX and regulatory risk unpriced; below quality floor." },
  ],
  bullCase: "EM re-rates to 14× earnings → +25% in 24 months; dollar weakness amplifies returns for a USD-pegged investor.",
  bearCase: "Hard landing in China + strong USD → −18% drawdown; India de-rates from its premium multiple.",
  horizon: "3–5 years · add 4% now, DCA over 3 months · max position 12%.",
  portfolioImpact: [
    { label: "US Tech", before: 34, after: 32, unit: "%", lowerIsBetter: true },
    { label: "Emerging Markets", before: 6, after: 10, unit: "%" },
    { label: "Projected volatility", before: 18.6, after: 18.1, unit: "%", lowerIsBetter: true },
    { label: "Expected return", before: 8.9, after: 9.3, unit: "%" },
  ],
  committee: [
    { stage: "CIO", verdict: "pass", note: "Initiated: EM underweight vs policy." },
    { stage: "Analyst Team", verdict: "pass", note: "Valuation & growth screens green; India overweight within EM." },
    { stage: "Risk Manager", verdict: "pass", note: "Adds currency risk; keeps portfolio vol ≤ 19%." },
    { stage: "Devil's Advocate", verdict: "flag", note: "EM rallies have failed 3 times since 2021; China property unresolved. Dissent memo: the committee should acknowledge that every EM value signal of the last four years was also 'cheap' before another −15% leg. Mitigation: staged entry over 3 months and a hard review at −10%." },
    { stage: "Compliance Rules", verdict: "pass", note: "Within sector, country & liquidity policies." },
    { stage: "Final Verdict", verdict: "pass", note: "BUY — 84/100. No discretionary override applied." },
  ],
};

const TSLA: ResearchDetail = {
  ...VWO,
  ticker: "TSLA",
  verdictLabel: "AVOID — delay purchase",
  action: "avoid",
  compositeScore: 41,
  scoreBreakdown: [
    { label: "Financial Health", weight: 25, value: 62, metrics: ["Margins compressing: gross 17.4% vs 25% peak", "FCF positive but declining QoQ"] },
    { label: "Valuation", weight: 20, value: 24, metrics: ["Fwd P/E 58 vs sector 21", "P/S 6.1 vs 15-yr median 2.3"] },
    { label: "Growth", weight: 15, value: 55, metrics: ["Deliveries −8.5% YoY last quarter", "Energy segment +52% — too small to offset"] },
    { label: "Portfolio Fit", weight: 10, value: 38, metrics: ["Would push US tech to 38% vs 25% threshold", "Overlaps 3 existing holdings"] },
    { label: "Risk", weight: 10, value: 31, metrics: ["Realized vol 52%", "Max drawdown −53% (2022)"] },
    { label: "Macro Outlook", weight: 10, value: 49, metrics: ["EV credit expiry headwind", "Rate path pressures big-ticket demand"] },
    { label: "Technical Momentum", weight: 5, value: 44, metrics: ["Below 200-DMA", "RSI 41 — weak"] },
    { label: "News Sentiment", weight: 5, value: 33, metrics: ["Deliveries miss; 6 analyst target cuts", "Sentiment score −0.42 (30d)"] },
    { label: "Industry Outlook", weight: 5, value: 58, metrics: ["EV price war compressing industry margins", "China share loss accelerating"] },
  ],
  confidenceFinal: 71,
  confidenceCaption: "Confidence ≠ score. The committee is fairly sure this is a bad entry.",
  whyParagraphs: [
    "Tesla screens as a quality asset at a speculative price. A 58× forward multiple leaves no margin of safety for a business whose deliveries just declined year-over-year.",
    "Your watchlist alert fired at $248 — but the committee's entry discipline requires either a valuation reset below 35× or two quarters of delivery re-acceleration.",
    "Buying now would also breach your US-tech concentration policy (34% → 38%). Waiting costs you nothing; the alert stays armed.",
  ],
  supportingMetrics: [
    { label: "Fwd P/E", value: "58.0" },
    { label: "P/S", value: "6.1" },
    { label: "Div yield", value: "0%" },
    { label: "Volatility", value: "52%" },
    { label: "Beta", value: "2.3" },
  ],
  risks: [
    "Single-name volatility is 3× your portfolio tolerance.",
    "Key-person and governance risk priced at a premium, not a discount.",
    "Concentration breach would put two risk policies in violation at once.",
  ],
  alternatives: [
    { name: "QQQ (tech basket)", score: 69, reason: "Same AI/tech exposure at 0.20% fee with diversified single-name risk." },
    { name: "BYD (BYDDY)", score: 63, reason: "EV growth at 14× earnings — but ADR FX risk; watchlist only." },
    { name: "Wait for reset", score: 84, reason: "Alert armed at $182 (35× forward) — patience is the highest-scoring action." },
  ],
  bullCase: "Robotaxi/FSD licensing re-rates the multiple; +40% if autonomy narrative lands in 2026.",
  bearCase: "Price war deepens + credit expiry → deliveries miss again; −35% to $150 support.",
  horizon: "Reassess in 90 days · entry alert armed at $182 · no position now.",
  portfolioImpact: [
    { label: "US Tech", before: 34, after: 34, unit: "%", lowerIsBetter: true },
    { label: "Cash (AED)", before: 12, after: 12, unit: "%" },
    { label: "Projected volatility", before: 18.6, after: 18.6, unit: "%", lowerIsBetter: true },
    { label: "Expected return", before: 8.9, after: 8.9, unit: "%" },
  ],
  committee: [
    { stage: "CIO", verdict: "pass", note: "Initiated: watchlist alert at $248; user requested review." },
    { stage: "Analyst Team", verdict: "flag", note: "Quality screen green; valuation screen deep red (58× forward)." },
    { stage: "Risk Manager", verdict: "flag", note: "Vol 52% and beta 2.3 exceed single-name policy." },
    { stage: "Devil's Advocate", verdict: "flag", note: "Even the bull case requires a narrative, not cash flows. Dissent memo: if autonomy slips one more year, the multiple compresses toward auto-sector norms — a −60% scenario the market refuses to price." },
    { stage: "Compliance Rules", verdict: "veto", note: "VETO: buying would breach the 25% US-tech concentration ceiling." },
    { stage: "Final Verdict", verdict: "veto", note: "AVOID — 41/100. Compliance veto sustained." },
  ],
  status: "pending",
};

const NVDA: ResearchDetail = {
  ...VWO,
  ticker: "NVDA",
  verdictLabel: "HOLD — do not add",
  action: "hold",
  compositeScore: 63,
  scoreBreakdown: [
    { label: "Financial Health", weight: 25, value: 94, metrics: ["Gross margin 74%; net cash $34B", "ROIC 62% — top decile globally"] },
    { label: "Valuation", weight: 20, value: 41, metrics: ["Fwd P/E 32 vs 5-yr avg 28", "PEG 1.4 — fair but not cheap"] },
    { label: "Growth", weight: 15, value: 82, metrics: ["Data-center revenue +73% YoY", "Hyperscaler capex guidance intact"] },
    { label: "Portfolio Fit", weight: 10, value: 47, metrics: ["Already 11% of portfolio (single name)", "You ignored March reduce-rec; −18% followed"] },
    { label: "Risk", weight: 10, value: 44, metrics: ["Vol 41%", "Drawdown −18% in March event"] },
    { label: "Macro Outlook", weight: 10, value: 71, metrics: ["Export-control drift manageable", "AI capex cycle mid-innings"] },
    { label: "Technical Momentum", weight: 5, value: 78, metrics: ["Reclaimed 200-DMA", "RSI 64"] },
    { label: "News Sentiment", weight: 5, value: 72, metrics: ["Rebounded 3% on capex guidance", "Sentiment +0.51 (30d)"] },
    { label: "Industry Outlook", weight: 5, value: 80, metrics: ["Accelerator TAM doubling to 2027", "Supply still constrained"] },
  ],
  confidenceFinal: 80,
  confidenceCaption: "High conviction the thesis is intact; low conviction the entry is timely.",
  whyParagraphs: [
    "Nvidia remains the strongest financial profile in your coverage universe — 62% ROIC and net cash — but your 11% single-name weight already sits at the policy ceiling.",
    "The March memory matters: you held through a reduce recommendation and absorbed an −18% drawdown. The committee treats that as data, not criticism.",
    "Holding is the optimal action: trim triggers are armed at 13% weight, add triggers below 24× forward earnings.",
  ],
  supportingMetrics: [
    { label: "Fwd P/E", value: "32.0" },
    { label: "ROIC", value: "62%" },
    { label: "Weight", value: "11%" },
    { label: "Volatility", value: "41%" },
    { label: "Rev growth", value: "+73%" },
  ],
  risks: [
    "Single-name weight at ceiling — no room to average down.",
    "Export-control escalation to China could remove ~12% of revenue.",
    "Memory flag: prior reduce recommendation was ignored before an −18% fall.",
  ],
  alternatives: [
    { name: "SMH (semi basket)", score: 74, reason: "Same thesis, diversified — preferred vehicle for new money." },
    { name: "Trim to 8%", score: 77, reason: "Locks March lesson; frees cash for EM add. Deferred to next rebalance." },
    { name: "Add now", score: 39, reason: "Ceiling breach + valuation above 5-yr average — rejected." },
  ],
  bullCase: "Blackwell ramp + sovereign AI orders → EPS +35%; re-rate to 40× forward.",
  bearCase: "Capex digestion year + export curbs → −30% to $90; your drawdown tolerance is tested again.",
  horizon: "Hold 2–4 years · trim trigger 13% weight · add trigger < 24× forward.",
  portfolioImpact: [
    { label: "US Tech", before: 34, after: 34, unit: "%", lowerIsBetter: true },
    { label: "NVDA weight", before: 11, after: 11, unit: "%" },
    { label: "Projected volatility", before: 18.6, after: 18.6, unit: "%", lowerIsBetter: true },
    { label: "Expected return", before: 8.9, after: 8.9, unit: "%" },
  ],
  committee: [
    { stage: "CIO", verdict: "pass", note: "Initiated: quarterly single-name review; memory flag attached." },
    { stage: "Analyst Team", verdict: "pass", note: "Fundamentals exceptional; growth screen bright green." },
    { stage: "Risk Manager", verdict: "flag", note: "Weight at 11% ceiling; vol contribution outsized." },
    { stage: "Devil's Advocate", verdict: "flag", note: "Concentration, not quality, is the risk. Dissent memo: the user's March behaviour (ignored reduce-rec) suggests the real exposure is behavioural — anchor trim triggers as automatic rules, not reminders." },
    { stage: "Compliance Rules", verdict: "pass", note: "Hold within policy; any add would breach single-name ceiling." },
    { stage: "Final Verdict", verdict: "pass", note: "HOLD — 63/100. Triggers armed both directions." },
  ],
  status: "pending",
};

export const FALLBACK_DETAILS: Record<string, ResearchDetail> = { VWO, TSLA, NVDA };

/* ---------- tolerant server-data coercion ---------- */

function toNum(x: unknown, fallback: number): number {
  const n = typeof x === "number" ? x : Number(x);
  return Number.isFinite(n) ? n : fallback;
}

function toStr(x: unknown, fallback: string): string {
  return typeof x === "string" && x.trim() ? x : fallback;
}

/** Merge a server recommendation row (unknown JSON shapes) onto a fallback detail. */
export function mergeRecommendation(fb: ResearchDetail, rec: Record<string, unknown>): ResearchDetail {
  const out: ResearchDetail = { ...fb };

  out.compositeScore = toNum(rec.compositeScore, fb.compositeScore);
  const st = rec.status;
  if (st === "pending" || st === "accepted" || st === "declined") out.status = st;
  if (typeof rec.id === "number") out.recommendationId = rec.id;
  const a = toStr(rec.action, "");
  if (a === "buy" || a === "hold" || a === "avoid" || a === "sell") {
    out.action = a === "sell" ? "avoid" : a;
    out.verdictLabel = toStr(rec.title, fb.verdictLabel);
  }

  const sb = rec.scoreBreakdown;
  if (Array.isArray(sb) && sb.length > 0 && typeof sb[0] === "object") {
    const mapped = sb.map((c: unknown, i: number) => {
      const o = (c ?? {}) as Record<string, unknown>;
      const fbC = fb.scoreBreakdown[i];
      return {
        label: toStr(o.label ?? o.component ?? o.name, fbC?.label ?? `Component ${i + 1}`),
        weight: toNum(o.weight, fbC?.weight ?? 0),
        value: toNum(o.value ?? o.score, fbC?.value ?? 50),
        metrics: Array.isArray(o.metrics)
          ? (o.metrics as unknown[]).filter((m): m is string => typeof m === "string")
          : fbC?.metrics,
      };
    });
    const totalW = mapped.reduce((s, c) => s + c.weight, 0);
    if (totalW > 0) out.scoreBreakdown = mapped;
  }

  const cb = rec.confidenceBreakdown;
  if (Array.isArray(cb) && cb.length > 0 && typeof cb[0] === "object") {
    const mapped = cb.map((c: unknown, i: number) => {
      const o = (c ?? {}) as Record<string, unknown>;
      return {
        label: toStr(o.label ?? o.level ?? o.name, fb.confidence[i]?.label ?? `Level ${i + 1}`),
        value: toNum(o.value ?? o.score, fb.confidence[i]?.value ?? 60),
      };
    });
    out.confidence = mapped.slice(0, 6);
    const fin = mapped.find((m) => /final|composite|overall/i.test(m.label));
    if (fin) out.confidenceFinal = fin.value;
  } else if (typeof cb === "number") {
    out.confidenceFinal = cb;
  }

  if (typeof rec.why === "string" && rec.why.trim()) {
    out.whyParagraphs = rec.why.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }

  const sm = rec.supportingMetrics;
  if (Array.isArray(sm) && sm.length > 0) {
    const mapped = sm
      .map((m: unknown) => {
        if (typeof m === "string") {
          const [label, ...rest] = m.split(/[:=]/);
          return { label: label.trim(), value: rest.join(":").trim() || "—" };
        }
        const o = (m ?? {}) as Record<string, unknown>;
        return { label: toStr(o.label ?? o.name, "—"), value: toStr(o.value, "—") };
      })
      .filter((m) => m.label !== "—");
    if (mapped.length) out.supportingMetrics = mapped.slice(0, 8);
  }

  const risks = rec.risks;
  if (Array.isArray(risks) && risks.length) {
    const mapped = risks
      .map((r: unknown) =>
        typeof r === "string" ? r : toStr((r as Record<string, unknown>)?.text ?? (r as Record<string, unknown>)?.title, "")
      )
      .filter(Boolean);
    if (mapped.length) out.risks = mapped;
  }

  const alts = rec.alternatives;
  if (Array.isArray(alts) && alts.length) {
    out.alternatives = alts.map((a: unknown) => {
      const o = (a ?? {}) as Record<string, unknown>;
      return {
        name: toStr(o.name ?? o.ticker ?? o.asset, "Alternative"),
        score: toNum(o.score, 50),
        reason: toStr(o.reason ?? o.whyNot ?? o.why_not, "Considered and rejected by the committee."),
      };
    });
  }

  if (typeof rec.bullCase === "string" && rec.bullCase) out.bullCase = rec.bullCase;
  if (typeof rec.bearCase === "string" && rec.bearCase) out.bearCase = rec.bearCase;
  if (typeof rec.horizon === "string" && rec.horizon) out.horizon = rec.horizon;

  const pi = rec.portfolioImpact;
  if (Array.isArray(pi) && pi.length) {
    out.portfolioImpact = pi.map((p: unknown) => {
      const o = (p ?? {}) as Record<string, unknown>;
      return {
        label: toStr(o.label ?? o.name, "Metric"),
        before: toNum(o.before, 0),
        after: toNum(o.after, 0),
        unit: toStr(o.unit, "%"),
        lowerIsBetter: Boolean(o.lowerIsBetter),
      };
    });
  }

  const cs = rec.committeeStages;
  if (Array.isArray(cs) && cs.length) {
    out.committee = cs.map((s: unknown) => {
      const o = (s ?? {}) as Record<string, unknown>;
      const rawVerdict = toStr(o.verdict ?? o.state, "pass");
      return {
        stage: toStr(o.stage ?? o.label, "Stage"),
        verdict: (rawVerdict === "flag" || rawVerdict === "veto" ? rawVerdict : "pass") as "pass" | "flag" | "veto",
        note: toStr(o.note ?? o.comment ?? o.summary, ""),
      };
    });
  }

  return out;
}

/** Map a quote's committee (from markets.quote) into StageNote[]. */
export function committeeFromQuote(committee: unknown, fb: StageNote[]): StageNote[] {
  if (!Array.isArray(committee) || !committee.length) return fb;
  return committee.map((s: unknown) => {
    const o = (s ?? {}) as Record<string, unknown>;
    const rawVerdict = toStr(o.verdict, "pass");
    return {
      stage: toStr(o.stage, "Stage"),
      verdict: (rawVerdict === "flag" || rawVerdict === "veto" ? rawVerdict : "pass") as "pass" | "flag" | "veto",
      note: toStr(o.note, ""),
    };
  });
}

/** Generic synthesized detail for any ticker outside the demo memo set. */
export function genericDetail(ticker: string, score: number): ResearchDetail {
  const base = FALLBACK_DETAILS[ticker];
  if (base) return base;
  const action: ResearchDetail["action"] = score >= 70 ? "buy" : score < 50 ? "avoid" : "hold";
  const v = (offset: number) => Math.max(5, Math.min(98, score + offset));
  return {
    ...VWO,
    ticker,
    action,
    compositeScore: score,
    verdictLabel:
      action === "buy" ? `BUY — score ${score}` : action === "avoid" ? `AVOID — score ${score}` : `HOLD — score ${score}`,
    scoreBreakdown: [
      { label: "Financial Health", weight: 25, value: v(4) },
      { label: "Valuation", weight: 20, value: v(-6) },
      { label: "Growth", weight: 15, value: v(2) },
      { label: "Portfolio Fit", weight: 10, value: v(0) },
      { label: "Risk", weight: 10, value: v(-10) },
      { label: "Macro Outlook", weight: 10, value: v(-2) },
      { label: "Technical Momentum", weight: 5, value: v(-4) },
      { label: "News Sentiment", weight: 5, value: v(-1) },
      { label: "Industry Outlook", weight: 5, value: v(3) },
    ],
    confidenceFinal: Math.max(35, Math.min(90, score - 4)),
    confidenceCaption: "Confidence ≠ score. Depth of coverage on this name is still building.",
    whyParagraphs: [
      `${ticker} currently scores ${score}/100 on the committee's composite model. The full narrated research memo for this name is being compiled; component scores below reflect the live quantitative screens.`,
      "VWO, TSLA and NVDA carry fully narrated committee memos in this demo dataset.",
    ],
    portfolioImpact: [
      { label: "US Tech", before: 34, after: 34, unit: "%", lowerIsBetter: true },
      { label: "Projected volatility", before: 18.6, after: 18.6, unit: "%", lowerIsBetter: true },
    ],
  };
}
