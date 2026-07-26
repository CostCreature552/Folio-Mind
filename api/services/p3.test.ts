import { describe, expect, it } from "vitest";
import {
  GRAPH_ENTITIES,
  GRAPH_EDGES,
  PRESET_EVENTS,
  impactQuery,
  propagate,
  findPath,
  neighborhood,
} from "./graph";
import { assemblePanel, panelKeyForTicker } from "./experts";
import {
  getComparison,
  attribution,
  aiMistakes,
  MONTHLY,
  performanceSeries,
  DIVERGENCES,
} from "./shadow";

/* ------------------------------ graph -------------------------------- */

describe("knowledge graph inventory (design-p3 §4)", () => {
  it("has exactly 48 entities and 112 edges", () => {
    expect(GRAPH_ENTITIES).toHaveLength(48);
    expect(GRAPH_EDGES).toHaveLength(112);
  });

  it("edges only reference known entities, strengths within −1..1", () => {
    const keys = new Set(GRAPH_ENTITIES.map((e) => e.key));
    for (const e of GRAPH_EDGES) {
      expect(keys.has(e.from)).toBe(true);
      expect(keys.has(e.to)).toBe(true);
      expect(Math.abs(e.strength)).toBeLessThanOrEqual(1);
    }
  });

  it("hero path Fed Rate → … → FI exists in the graph", () => {
    // BFS shortest path runs via the direct fed→tech edge; the design hero
    // chain (via USD) is validated hop-by-hop inside impactQuery.
    expect(findPath("fed_rate", "fi")).toEqual([
      "fed_rate",
      "tech",
      "your_portfolio",
      "fi",
    ]);
  });

  it("BFS propagation attenuates with distance and floors at 0.05%", () => {
    const impacts = propagate("fed_rate", -50); // −50bp shock
    // fed→usd −0.8 → +40 (sign flips through negative edge)
    expect(impacts.get("us_dollar")).toBeCloseTo(40, 5);
    // direct fed→tech −0.7 → +35 (sign flips again)
    expect(impacts.get("tech")).toBeCloseTo(35, 5);
    // deep nodes attenuate; tiny ones drop out below the floor
    for (const v of impacts.values()) expect(Math.abs(v)).toBeGreaterThanOrEqual(0.05);
  });

  it("neighborhood returns 1-hop nodes and edges", () => {
    const n = neighborhood("NVDA");
    expect(n.nodes.some((x) => x.key === "NVDA")).toBe(true);
    expect(n.edges.every((e) => e.from === "NVDA" || e.to === "NVDA")).toBe(true);
    // NVDA has 7 incident edges; both NVDA↔TSMC directions are stored
    expect(n.edges).toHaveLength(7);
    expect(n.nodes).toHaveLength(7); // center + 6 distinct neighbors
  });
});

describe("impact query presets (design-p3 §4 exact outcomes)", () => {
  it("lists the 5 preset events", () => {
    expect(PRESET_EVENTS.map((p) => p.key)).toEqual([
      "fed_cuts_50bp",
      "oil_plus_20",
      "usd_weak_5",
      "nvda_miss_10",
      "cpi_hot_50",
    ]);
  });

  it("fed cuts 2×25bp: hero chain +1.8% portfolio, FI 2 months sooner, House unaffected", () => {
    const r = impactQuery("fed_cuts_50bp")!;
    expect(r.chainsFound).toBe(3);
    const hero = r.chains[0];
    expect(hero.hops.map((h) => h.entityKey)).toEqual([
      "fed_rate",
      "us_dollar",
      "tech",
      "NVDA",
      "your_portfolio",
      "fi",
    ]);
    // per-hop attenuated chips per graph.md §5
    expect(hero.hops[1].chip).toBe("USD −1.2%");
    expect(hero.hops[2].chip).toBe("+2.3%");
    expect(hero.hops[3].chip).toBe("+3.2%");
    expect(hero.hops[4].chip).toBe("+1.8%");
    expect(hero.hops[5].chip).toBe("timeline −2 months");
    expect(r.verdict.portfolio_impact_pct).toBe(1.8);
    expect(r.verdict.goal_impacts).toEqual([
      { goalKey: "fi", goal: "Financial Independence", effect: "arrives ~2 months sooner" },
      { goalKey: "house", goal: "House Down Payment", effect: "unaffected — funded from income, not this portfolio" },
    ]);
  });

  it("all preset outcomes match design table", () => {
    expect(impactQuery("oil_plus_20")!.verdict.portfolio_impact_pct).toBe(0.4);
    expect(impactQuery("usd_weak_5")!.verdict.portfolio_impact_pct).toBe(1.2);
    expect(impactQuery("nvda_miss_10")!.verdict.portfolio_impact_pct).toBe(-1.4);
    expect(impactQuery("cpi_hot_50")!.verdict.portfolio_impact_pct).toBe(-1.1);
    expect(impactQuery("unknown_event")).toBeNull();
  });
});

/* ------------------------------ experts ------------------------------ */

describe("dynamic expert panels (research-experts.md)", () => {
  it("TSLA summons EV + Options + Sentiment with accuracy badges, verdict 41 AVOID", () => {
    const p = assemblePanel("TSLA");
    expect(p.panelKey).toBe("ev_growth");
    expect(p.summonedExperts.map((e) => e.name)).toEqual([
      "EV Industry Expert",
      "Options Specialist",
      "Sentiment Expert",
    ]);
    expect(p.summonedExperts.map((e) => e.accuracyPct)).toEqual([78, 71, 66]);
    expect(p.summonedExperts.map((e) => e.vote)).toEqual(["PASS", "FLAG", "FLAG"]);
    expect(p.verdict.score).toBe(41);
    expect(p.verdict.action).toBe("AVOID");
  });

  it("BTC experts carry null accuracy ('new') and verdict 62 WATCH", () => {
    const p = assemblePanel("BTC");
    expect(p.panelKey).toBe("crypto");
    expect(p.summonedExperts).toHaveLength(2);
    expect(p.summonedExperts.every((e) => e.accuracyPct === null && e.n < 10)).toBe(true);
    expect(p.verdict).toMatchObject({ score: 62, action: "WATCH" });
  });

  it("REIT and NVDA rosters + ticker mapping + default fallback", () => {
    expect(assemblePanel("O").summonedExperts.map((e) => e.name)).toEqual([
      "Property Analyst",
      "Interest Rate Specialist",
      "Dividend Analyst",
    ]);
    expect(assemblePanel("O").verdict).toMatchObject({ score: 74, action: "BUY-SMALL" });
    expect(assemblePanel("NVDA").verdict).toMatchObject({ score: 81, action: "BUY" });
    expect(panelKeyForTicker("MSFT")).toBe("general");
    expect(assemblePanel("MSFT", 78).verdict.score).toBe(78);
  });
});

/* ------------------------------ shadow ------------------------------- */

describe("shadow portfolio (design-p3 §4 exact numbers)", () => {
  it("comparison: user +14.2%, AI +18.9%, gap +4.7pp ≈ AED 17,300", () => {
    const c = getComparison();
    expect(c.user_return_pct).toBe(14.2);
    expect(c.ai_return_pct).toBe(18.9);
    expect(c.gap_pp).toBe(4.7);
    expect(c.gap_aed).toBe(17_300);
    expect(c.since).toBe("2024-01");
    expect(c.trades_executed).toBe(41);
  });

  it("attribution steps sum exactly to the 4.7pp gap (14.2 → 18.9)", () => {
    const a = attribution();
    expect(a.steps.map((s) => s.contributionPp)).toEqual([2.1, 1.4, 0.8, 0.4, -0]);
    expect(a.sum_pp).toBeCloseTo(4.7, 10);
    expect(a.start_user_pct + a.sum_pp).toBeCloseTo(a.end_ai_pct, 10);
    expect(a.gap_pp).toBe(4.7);
    // NVDA anchor ≈ AED 9,400 — consistent with Phase 2 MISSED-CALL
    expect(a.steps[0].aed).toBe(9_400);
  });

  it("AI mistakes total −2.3pp; monthly series sums to endpoints and gap track", () => {
    expect(aiMistakes().total_pp).toBeCloseTo(-2.3, 10);
    expect(MONTHLY).toHaveLength(15);
    expect(MONTHLY.map((m) => m.gapPp)).toEqual([
      0.0, 0.2, 0.5, 0.9, 1.1, 1.0, 1.4, 1.6, 2.0, 2.2, 2.6, 3.1, 3.9, 4.4, 4.7,
    ]);
    const series = performanceSeries();
    expect(series[14].userCumulativePct).toBeCloseTo(14.2, 10);
    expect(series[14].aiCumulativePct).toBeCloseTo(18.9, 10);
    // best/worst month facts
    expect(Math.max(...MONTHLY.map((m) => m.aiReturnPct))).toBe(4.2); // Jan 2025
    expect(MONTHLY[4]).toMatchObject({ month: "2024-05", userReturnPct: -3.8, aiReturnPct: -3.8 });
  });

  it("5 divergence moments: NVDA reduce +2.1pp anchor, 2 user wins, 1 agreement", () => {
    expect(DIVERGENCES).toHaveLength(5);
    expect(DIVERGENCES[0]).toMatchObject({ key: "nvda_reduce", deltaPp: 2.1, direction: "ai_ahead" });
    expect(DIVERGENCES.filter((d) => d.direction === "user_ahead")).toHaveLength(2);
    expect(DIVERGENCES.filter((d) => d.direction === "agreement")).toHaveLength(1);
  });
});
