import { describe, expect, it } from "vitest";
import {
  CANONICAL_EVENTS,
  CANONICAL_ANSWER,
  PRESETS,
  simulate,
  retirementProbability,
  wealthFan,
  fiCrossingYear,
} from "./life";
import {
  AGENT_ROSTER,
  DESK_TOTALS,
  ROUTING_LOG_ROWS,
  routeRequest,
  performanceReview,
} from "./agents";
import {
  CASHFLOW_ITEMS,
  LOAN_X,
  cashflowSummary,
  payoffPlan,
  payoffVsInvest,
} from "./money";

describe("life simulator (design-p4 §4 anchors)", () => {
  it("base preset retires at 58 → 78%, 55 → 41%, 60 → 91%", () => {
    const r = simulate({ preset: "base", retirementAge: 58, events: CANONICAL_EVENTS });
    expect(r.probabilityPct).toBe(78);
    const byAge = Object.fromEntries(r.probabilityByAge.map((p) => [p.age, p.probability]));
    expect(byAge[55]).toBe(41);
    expect(byAge[58]).toBe(78);
    expect(byAge[60]).toBe(91);
  });

  it("presets anchor: conservative 61%, optimistic 88% at 58", () => {
    expect(simulate({ preset: "conservative", retirementAge: 58, events: CANONICAL_EVENTS }).probabilityPct).toBe(61);
    expect(simulate({ preset: "optimistic", retirementAge: 58, events: CANONICAL_EVENTS }).probabilityPct).toBe(88);
  });

  it("2031 crash creates the fan notch: p10 dips to AED 0.42M in 2032", () => {
    const fan = wealthFan("base");
    const at = (y: number) => fan.find((p) => p.year === y)!;
    expect(at(2032).p10).toBeCloseTo(0.42, 2);
    expect(at(2032).p10).toBeLessThan(at(2030).p10); // visible notch
    expect(at(2034).p10).toBeGreaterThan(at(2032).p10); // recovery by 2034
    expect(fiCrossingYear("base")).toBe(2055);
  });

  it("event moves recompute deterministically: remove sabbatical +3pp → 81%", () => {
    const without = CANONICAL_EVENTS.filter((e) => e.type !== "sabbatical");
    expect(retirementProbability("base", 58, without)).toBe(81);
    // Same inputs → same outputs.
    expect(simulate({ preset: "base", retirementAge: 58, events: CANONICAL_EVENTS })).toEqual(
      simulate({ preset: "base", retirementAge: 58, events: CANONICAL_EVENTS }),
    );
  });

  it("canonical answer: retire at 59, or at 58 with +AED 900/mo", () => {
    expect(CANONICAL_ANSWER.age_alt).toBe(59);
    expect(CANONICAL_ANSWER.contribution_alt).toBe(900);
    expect(CANONICAL_ANSWER.verdict).toContain("Yes");
  });

  it("preset params match design table", () => {
    expect(PRESETS.base).toMatchObject({ returnPct: 7.1, volPct: 14.2, inflationPct: 5 });
    expect(PRESETS.conservative.returnPct).toBe(5.4);
    expect(PRESETS.optimistic.returnPct).toBe(8.3);
  });
});

describe("agents registry & routing (design-p4 §4)", () => {
  it("roster has exactly 14 agents; Technical Analysis is degraded", () => {
    expect(AGENT_ROSTER).toHaveLength(14);
    const ta = AGENT_ROSTER.find((a) => a.key === "technical_analysis")!;
    expect(ta.status).toBe("degraded");
    expect(AGENT_ROSTER.find((a) => a.key === "financial_analysis")).toMatchObject({
      accuracyPct: 89, latencyMs: 620, calibrationPct: 92, lastImprovementPct: 4,
    });
  });

  it("desk totals: 9,412 requests · AED 19.80 · 87% mean accuracy", () => {
    expect(DESK_TOTALS.routedRequests30d).toBe(9_412);
    expect(DESK_TOTALS.totalCostAed).toBe(19.8);
    expect(DESK_TOTALS.meanAccuracyPct).toBe(87);
    expect(DESK_TOTALS.activeAgents).toBe(13);
  });

  it("morning brief reroutes around degraded Technical Analysis", () => {
    const d = routeRequest("morning_brief");
    expect(d.agentsCalled).toEqual(["news_intelligence", "market_intelligence", "daily_briefing"]);
    expect(d.agentsCalled).not.toContain("technical_analysis");
    expect(d.rerouted).toMatchObject({ from: "technical_analysis", to: "news_intelligence" });
    const skipped = d.shortlist.find((c) => c.agent === "technical_analysis")!;
    expect(skipped.skipped).toBe(true);
    expect(skipped.skipReason).toContain("DEGRADED");
    // Deterministic.
    expect(routeRequest("morning_brief")).toEqual(d);
  });

  it("routing log has the 5 design rows incl. TSLA deep-dive shortlist", () => {
    expect(ROUTING_LOG_ROWS).toHaveLength(5);
    const tsla = ROUTING_LOG_ROWS[0];
    expect(tsla.requestSummary).toBe("Score TSLA for research deep-dive");
    expect(tsla.agentsCalled).toContain("financial_analysis");
    expect(tsla.shortlist[0]).toMatchObject({ agent: "financial_analysis", score: 0.93 });
    expect(ROUTING_LOG_ROWS[4].agentsCalled).toEqual(["portfolio_analysis", "goal_planning"]);
  });

  it("Financial Analysis performance review links the Feb miss to Accuracy", () => {
    const r = performanceReview("financial_analysis")!;
    expect(r.strengths.join(" ")).toContain("94% in growth stocks");
    expect(r.weaknesses.join(" ")).toContain("Small-caps accuracy 71%");
    expect(r.misses[0].link).toBe("/accuracy");
    expect(performanceReview("unknown_agent")).toBeNull();
  });
});

describe("money — debt optimizer & cash flow (design-p4 §4)", () => {
  it("avalanche: AED 2,500/mo → debt-free in 5 months, AED 232 interest saved", () => {
    const plan = payoffPlan([LOAN_X], 2_500, "avalanche");
    expect(plan.monthsToDebtFree).toBe(5);
    expect(plan.interestSavedAed).toBe(232);
    expect(plan.interestOnPlanAed).toBe(187);
    expect(plan.interestOnMinimumsAed).toBe(419);
    expect(plan.schedule[plan.schedule.length - 1].balanceAed).toBe(0);
    const m2 = plan.milestones.find((m) => m.month === 2)!;
    const m4 = plan.milestones.find((m) => m.month === 4)!;
    expect(m2.balanceAed).toBe(7_558);
    expect(m4.balanceAed).toBe(2_634);
    // Snowball identical with a single loan.
    expect(payoffPlan([LOAN_X], 2_500, "snowball").interestSavedAed).toBe(232);
  });

  it("payoff vs invest: payoff path AED 1,180 ahead at month 24", () => {
    const series = payoffVsInvest();
    expect(series).toHaveLength(25);
    expect(series[24].gapAed).toBe(1_180);
    expect(series[1].payoffPathAed).toBeGreaterThan(series[1].investPathAed);
  });

  it("cash-flow: income 12,000 / expenses sum exactly 8,200 / surplus 3,800", () => {
    const s = cashflowSummary(CASHFLOW_ITEMS);
    expect(s.incomeAedMonthly).toBe(12_000);
    expect(s.expensesAedMonthly).toBe(8_200);
    expect(s.surplusAedMonthly).toBe(3_800);
    expect(s.savingsRatePctInt).toBe(31);
    expect(s.projected12mSurplusAed).toBe(45_600);
    expect(s.categories.reduce((t, c) => t + c.amountAed, 0)).toBe(8_200);
    expect(s.categories[0]).toMatchObject({ name: "Rent", amountAed: 3_100 });
  });

  it("what-if: salary +15% → 40.6% (target hit); rent +10% → 29.1%", () => {
    const up = cashflowSummary(CASHFLOW_ITEMS, { salaryDeltaPct: 15 });
    expect(up.surplusAedMonthly).toBe(5_600);
    expect(up.savingsRatePct).toBeCloseTo(40.6, 1);
    expect(up.targetHit).toBe(true);
    const rent = cashflowSummary(CASHFLOW_ITEMS, { rentDeltaPct: 10 });
    expect(rent.surplusAedMonthly).toBe(3_490);
    expect(rent.savingsRatePct).toBeCloseTo(29.1, 1);
  });
});
