/**
 * Phase 4 routers — Household, Life Simulator, Agents registry, Money.
 * Additive only; existing routers unchanged.
 */
import { z } from "zod";
import { eq, asc, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./queries/connection";
import {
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
} from "@db/schema";
import { createRouter, authedQuery } from "./middleware";
import {
  CANONICAL_EVENTS,
  simulate,
  retirementProbability,
  type Preset,
  type SimEvent,
} from "./services/life";
import {
  AGENT_ROSTER,
  CONTRACT_SPECIALISTS,
  DESK_TOTALS,
  ROUTING_LOG_ROWS,
  ROUTING_LOG_TIMES,
  ROUTING_WEIGHTS,
  routeRequest,
  performanceReview,
} from "./services/agents";
import {
  LOAN_X,
  PAYOFF_VERDICT,
  CASHFLOW_ITEMS,
  SURPLUS_ALLOCATION,
  payoffPlan,
  payoffVsInvest,
  cashflowSummary,
  cashflow12Month,
  type Debt,
  type CashflowEntry,
} from "./services/money";

/* ------------------------------ household --------------------------- */

const HOUSEHOLD_TREE = {
  parentsPortfolioAed: 631_150,
  educationFund: { currentAed: 41_600, targetAed: 120_000, monthlyAed: 1_500, split: { ashwin: 1_000, sara: 500 }, note: "60/40 · funded ~2033" },
  sharedEmergencyFund: { currentAed: 22_500, targetAed: 49_200, monthlyAed: 2_000, note: "4.2 → 6 months of AED 8,200" },
  retirementJointFi: { earmarkedAed: 96_400, targetAed: 2_600_000, note: "see Life Simulator" },
  thursdayClub: { totalAed: 18_000, ashwinStakeAed: 6_000, members: 4, note: "view-only · votes off-platform" },
};

const PERMISSION_MATRIX = [
  { member: "Ashwin Nair", view: true, goals: true, propose: true, execute: true, manageMembers: true, memoryTwin: "self" },
  { member: "Sara Nair", view: true, goals: true, propose: true, execute: false, manageMembers: false, memoryTwin: "locked", note: "Joint approval required over AED 10,000" },
  { member: "Ayaan Nair", view: false, goals: false, propose: false, execute: false, manageMembers: false, memoryTwin: "locked", note: "Auto-unlocks: view at 13, propose at 18" },
  { member: "Priya Menon", view: true, goals: false, propose: false, execute: false, manageMembers: false, memoryTwin: "locked" },
];

const PENDING_APPROVAL = {
  id: "vwo-12000",
  title: "VWO purchase — AED 12,000",
  amountAed: 12_000,
  proposedBy: "Ashwin Nair",
  awaiting: "Sara Nair",
  reason: "Exceeds AED 10,000 joint-approval threshold",
  hoursRemaining: 22,
};

async function loadHousehold(userId: number) {
  const db = getDb();
  const [hh] = await db
    .select()
    .from(householdGroups)
    .where(eq(householdGroups.createdBy, userId))
    .limit(1);
  if (!hh) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Household not seeded for this user yet." });
  }
  const members = await db
    .select()
    .from(householdMembers)
    .where(eq(householdMembers.householdId, hh.id))
    .orderBy(asc(householdMembers.id));
  return { hh, members };
}

export const householdRouter = createRouter({
  get: authedQuery.query(async ({ ctx }) => {
    const { hh, members } = await loadHousehold(ctx.user.id);
    const membersNetWorth = members.reduce((s, m) => s + m.netWorthAed, 0);
    const sharedEfAed = HOUSEHOLD_TREE.sharedEmergencyFund.currentAed;
    const consolidated = membersNetWorth + sharedEfAed;
    return {
      household: hh,
      members,
      memberCount: members.length,
      consolidatedNetWorthAed: consolidated, // 721,400
      dayChangePct: 1.1,
      compositionNote: "Ashwin 412,850 · Sara 244,450 · Ayaan 41,600 · Shared EF 22,500",
      thisMonth: { contributionsAed: 6_300, educationFundProgressPct: 35, pendingApprovals: 1 },
      tree: HOUSEHOLD_TREE,
      permissionMatrix: PERMISSION_MATRIX,
      privacyNote:
        "Memory and Digital Twin data is never shared — even within a household.",
      pendingApprovals: [PENDING_APPROVAL],
    };
  }),

  goals: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const { hh } = await loadHousehold(ctx.user.id);
    const rows = await db
      .select()
      .from(householdGoals)
      .where(eq(householdGoals.householdId, hh.id))
      .orderBy(asc(householdGoals.id));
    return { goals: rows };
  }),

  activity: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const { hh } = await loadHousehold(ctx.user.id);
    const rows = await db
      .select()
      .from(householdActivity)
      .where(eq(householdActivity.householdId, hh.id))
      .orderBy(desc(householdActivity.occurredAt));
    return { activity: rows };
  }),

  invite: authedQuery
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(1).max(160),
        role: z.enum(["member", "advisor", "child"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const { hh } = await loadHousehold(ctx.user.id);
      const permissions =
        input.role === "advisor"
          ? { view: true, manage: false, readonly: true, memoryTwinShared: false as const }
          : input.role === "child"
            ? { view: false, manage: false, readonly: true, memoryTwinShared: false as const }
            : { view: true, manage: false, readonly: false, memoryTwinShared: false as const };
      const [row] = await db
        .insert(householdMembers)
        .values({
          householdId: hh.id,
          userId: null,
          name: input.name,
          role: input.role === "child" ? "child" : input.role === "advisor" ? "advisor" : "member",
          relationship: input.role === "advisor" ? "Family advisor" : input.role === "child" ? "Child" : "Member",
          avatarInitial: input.name.slice(0, 1).toUpperCase(),
          netWorthAed: 0,
          permissions,
          status: "invited",
        })
        .$returningId();
      return { invited: true, memberId: row.id, email: input.email, role: input.role };
    }),

  updatePermissions: authedQuery
    .input(
      z.object({
        memberId: z.number().int().positive(),
        permissions: z.object({
          view: z.boolean(),
          manage: z.boolean(),
          readonly: z.boolean(),
          scopes: z
            .object({
              viewBalances: z.boolean().optional(),
              viewGoals: z.boolean().optional(),
              proposeTrades: z.boolean().optional(),
              executeTrades: z.boolean().optional(),
              manageMembers: z.boolean().optional(),
            })
            .optional(),
        }),
      }),
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      // Memory & Twin is never shared — the lock is structural.
      const safe = { ...input.permissions, memoryTwinShared: false as const };
      await db
        .update(householdMembers)
        .set({ permissions: safe })
        .where(eq(householdMembers.id, input.memberId));
      return { updated: true, memberId: input.memberId, permissions: safe };
    }),
});

/* ------------------------------ life -------------------------------- */

async function loadDefaultScenario(userId: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(lifeScenarios)
    .where(eq(lifeScenarios.userId, userId))
    .orderBy(desc(lifeScenarios.isDefault), asc(lifeScenarios.id));
  if (rows.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Life scenarios not seeded for this user yet." });
  }
  return rows;
}

function dbEventsToSim(rows: (typeof lifeEvents.$inferSelect)[]): SimEvent[] {
  return rows.map((r) => ({ type: r.type, name: r.name, year: r.year, impact: r.impact }));
}

export const lifeRouter = createRouter({
  scenarios: authedQuery.query(async ({ ctx }) => {
    const rows = await loadDefaultScenario(ctx.user.id);
    const db = getDb();
    const out = [] as {
      scenario: (typeof rows)[number];
      events: (typeof lifeEvents.$inferSelect)[];
    }[];
    for (const s of rows) {
      const ev = await db
        .select()
        .from(lifeEvents)
        .where(eq(lifeEvents.scenarioId, s.id))
        .orderBy(asc(lifeEvents.sortOrder));
      out.push({ scenario: s, events: ev });
    }
    return { scenarios: out };
  }),

  simulate: authedQuery
    .input(
      z
        .object({
          scenarioId: z.number().int().positive().optional(),
          inline: z
            .object({
              preset: z.enum(["conservative", "base", "optimistic"]).default("base"),
              retirementAge: z.number().int().min(45).max(75).default(58),
              inflationPct: z.number().min(1).max(9).optional(),
              contributionMonthly: z.number().min(0).max(8_000).optional(),
            })
            .optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      let preset: Preset = "base";
      let retirementAge = 58;
      let events: SimEvent[] = CANONICAL_EVENTS;
      let scenarioId: number | null = null;

      if (input?.scenarioId) {
        const [s] = await db.select().from(lifeScenarios).where(eq(lifeScenarios.id, input.scenarioId)).limit(1);
        if (!s) throw new TRPCError({ code: "NOT_FOUND", message: "Scenario not found" });
        preset = s.preset;
        retirementAge = s.retirementAge;
        scenarioId = s.id;
        const rows = await db.select().from(lifeEvents).where(eq(lifeEvents.scenarioId, s.id)).orderBy(asc(lifeEvents.sortOrder));
        events = rows.length > 0 ? dbEventsToSim(rows) : CANONICAL_EVENTS;
      } else {
        const rows = await loadDefaultScenario(ctx.user.id);
        const def = rows[0];
        const evRows = await db.select().from(lifeEvents).where(eq(lifeEvents.scenarioId, def.id)).orderBy(asc(lifeEvents.sortOrder));
        if (evRows.length > 0) events = dbEventsToSim(evRows);
        scenarioId = def.id;
      }
      if (input?.inline) {
        preset = input.inline.preset;
        retirementAge = input.inline.retirementAge;
      }
      const result = simulate({
        preset,
        retirementAge,
        events,
        inflationPct: input?.inline?.inflationPct,
        contributionMonthly: input?.inline?.contributionMonthly,
      });
      return { scenarioId, ...result };
    }),

  events: createRouter({
    add: authedQuery
      .input(
        z.object({
          scenarioId: z.number().int().positive(),
          type: z.enum(["house", "children", "crash", "sabbatical", "retirement", "custom"]),
          name: z.string().min(1).max(160),
          year: z.number().int().min(2026).max(2060),
          impact: z.object({
            investable_delta_aed: z.number(),
            expense_delta_monthly: z.number(),
            note: z.string().max(500),
          }),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const db = getDb();
        const [row] = await db
          .insert(lifeEvents)
          .values({
            scenarioId: input.scenarioId,
            type: input.type,
            name: input.name,
            year: input.year,
            impact: input.impact,
            sortOrder: 90,
          })
          .$returningId();
        const rows = await db.select().from(lifeEvents).where(eq(lifeEvents.scenarioId, input.scenarioId)).orderBy(asc(lifeEvents.sortOrder));
        const [s] = await db.select().from(lifeScenarios).where(eq(lifeScenarios.id, input.scenarioId)).limit(1);
        const probabilityPct = retirementProbability(s?.preset ?? "base", s?.retirementAge ?? 58, dbEventsToSim(rows));
        await db.update(lifeScenarios).set({ probabilityPct }).where(eq(lifeScenarios.id, input.scenarioId));
        return { eventId: row.id, probabilityPct, userId: ctx.user.id };
      }),

    move: authedQuery
      .input(
        z.object({
          eventId: z.number().int().positive(),
          year: z.number().int().min(2026).max(2060),
        }),
      )
      .mutation(async ({ input }) => {
        const db = getDb();
        const [ev] = await db.select().from(lifeEvents).where(eq(lifeEvents.id, input.eventId)).limit(1);
        if (!ev) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
        await db.update(lifeEvents).set({ year: input.year }).where(eq(lifeEvents.id, input.eventId));
        const rows = await db.select().from(lifeEvents).where(eq(lifeEvents.scenarioId, ev.scenarioId)).orderBy(asc(lifeEvents.sortOrder));
        const [s] = await db.select().from(lifeScenarios).where(eq(lifeScenarios.id, ev.scenarioId)).limit(1);
        const probabilityPct = retirementProbability(s?.preset ?? "base", s?.retirementAge ?? 58, dbEventsToSim(rows));
        await db.update(lifeScenarios).set({ probabilityPct }).where(eq(lifeScenarios.id, ev.scenarioId));
        return { eventId: input.eventId, year: input.year, probabilityPct };
      }),

    remove: authedQuery
      .input(z.object({ eventId: z.number().int().positive() }))
      .mutation(async ({ input }) => {
        const db = getDb();
        const [ev] = await db.select().from(lifeEvents).where(eq(lifeEvents.id, input.eventId)).limit(1);
        if (!ev) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
        await db.delete(lifeEvents).where(eq(lifeEvents.id, input.eventId));
        const rows = await db.select().from(lifeEvents).where(eq(lifeEvents.scenarioId, ev.scenarioId)).orderBy(asc(lifeEvents.sortOrder));
        const [s] = await db.select().from(lifeScenarios).where(eq(lifeScenarios.id, ev.scenarioId)).limit(1);
        const probabilityPct = retirementProbability(s?.preset ?? "base", s?.retirementAge ?? 58, dbEventsToSim(rows));
        await db.update(lifeScenarios).set({ probabilityPct }).where(eq(lifeScenarios.id, ev.scenarioId));
        return { removed: true, eventId: input.eventId, probabilityPct };
      }),
  }),
});

/* ------------------------------ agents ------------------------------ */

export const agentsRouter = createRouter({
  roster: authedQuery.query(async () => {
    const db = getDb();
    const rows = await db.select().from(agentPerformance).orderBy(asc(agentPerformance.id));
    return {
      agents: rows.length > 0 ? rows : AGENT_ROSTER,
      contractSpecialists: CONTRACT_SPECIALISTS,
    };
  }),

  deskTotals: authedQuery.query(() => ({ ...DESK_TOTALS, weights: ROUTING_WEIGHTS })),

  routingLog: authedQuery.query(async () => {
    const db = getDb();
    const rows = await db.select().from(routingLog).orderBy(desc(routingLog.occurredAt)).limit(20);
    if (rows.length > 0) return { rows };
    // Pre-seed fallback: canonical constants.
    return {
      rows: ROUTING_LOG_ROWS.map((r, i) => ({
        id: i + 1,
        requestSummary: r.requestSummary,
        agentsCalled: r.agentsCalled,
        routingReason: { shortlist: r.shortlist, chosen_reason: r.chosenReason },
        latencyMs: r.latencyMs,
        occurredAt: ROUTING_LOG_TIMES[i],
      })),
    };
  }),

  route: authedQuery
    .input(
      z.object({
        requestType: z.string().min(1),
        context: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .query(({ input }) => routeRequest(input.requestType, input.context ?? {})),

  performanceReview: authedQuery
    .input(z.object({ agentKey: z.string().min(1) }))
    .query(({ input }) => {
      const review = performanceReview(input.agentKey);
      if (!review) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown agent" });
      return review;
    }),
});

/* ------------------------------ money ------------------------------- */

async function loadDebts(userId: number): Promise<Debt[]> {
  const db = getDb();
  const rows = await db.select().from(debtAccounts).where(eq(debtAccounts.userId, userId));
  if (rows.length === 0) return [LOAN_X];
  return rows.map((r) => ({
    name: r.name,
    balanceAed: r.balanceAed,
    ratePct: r.ratePct,
    minPaymentAed: r.minPaymentAed,
  }));
}

async function loadCashflow(userId: number): Promise<CashflowEntry[]> {
  const db = getDb();
  const rows = await db.select().from(cashflowItems).where(eq(cashflowItems.userId, userId));
  if (rows.length === 0) return CASHFLOW_ITEMS;
  return rows.map((r) => ({
    kind: r.kind,
    name: r.name,
    amountAedMonthly: r.amountAedMonthly,
    category: r.category,
    recurring: r.recurring,
  }));
}

export const moneyRouter = createRouter({
  debts: authedQuery.query(async ({ ctx }) => {
    const debts = await loadDebts(ctx.user.id);
    return {
      debts,
      standingAdvice: PAYOFF_VERDICT,
      plans: {
        avalanche: payoffPlan(debts, 2_500, "avalanche"),
        snowball: payoffPlan(debts, 2_500, "snowball"),
      },
    };
  }),

  payoff: authedQuery
    .input(
      z.object({
        strategy: z.enum(["avalanche", "snowball"]).default("avalanche"),
        monthlyAed: z.number().min(250).max(50_000).default(2_500),
      }),
    )
    .query(async ({ ctx, input }) => {
      const debts = await loadDebts(ctx.user.id);
      return {
        plan: payoffPlan(debts, input.monthlyAed, input.strategy),
        comparison: payoffVsInvest(),
        verdict: PAYOFF_VERDICT,
      };
    }),

  cashflow: authedQuery.query(async ({ ctx }) => {
    const items = await loadCashflow(ctx.user.id);
    const summary = cashflowSummary(items);
    return {
      summary,
      months: cashflow12Month(summary),
      allocation: SURPLUS_ALLOCATION,
    };
  }),

  whatIf: authedQuery
    .input(
      z.object({
        salaryDeltaPct: z.number().min(0).max(25).default(0),
        rentDeltaPct: z.number().min(0).max(20).default(0),
      }),
    )
    .query(async ({ ctx, input }) => {
      const items = await loadCashflow(ctx.user.id);
      const result = cashflowSummary(items, {
        salaryDeltaPct: input.salaryDeltaPct,
        rentDeltaPct: input.rentDeltaPct,
      });
      return { ...result, months: cashflow12Month(result) };
    }),
});
