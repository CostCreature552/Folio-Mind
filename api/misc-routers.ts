import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { getDb } from "./queries/connection";
import {
  watchlistItems,
  marketQuotes,
  goals,
  dailyBriefs,
  timelineEvents,
  memoryEvents,
} from "@db/schema";
import { scoreQuote } from "./services/scoring";
import { computeFlags, POLICY } from "./services/flags";
import { portfolios, holdings } from "@db/schema";
import { createRouter, authedQuery } from "./middleware";

/* ------------------------------- watchlist ------------------------------ */

export const watchlistRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const items = await db
      .select()
      .from(watchlistItems)
      .where(eq(watchlistItems.userId, ctx.user.id))
      .orderBy(desc(watchlistItems.addedAt));
    const quotes = await db.select().from(marketQuotes);
    const byTicker = new Map(quotes.map((q) => [q.ticker, q]));
    return items.map((item) => {
      const q = byTicker.get(item.ticker);
      const score = q ? (q.score ?? scoreQuote(q)) : null;
      const distanceToTargetPct =
        q && item.alertThreshold
          ? Math.round(((q.price - item.alertThreshold) / item.alertThreshold) * 1000) / 10
          : null;
      return {
        ...item,
        quote: q ?? null,
        score,
        distanceToTargetPct,
        triggered:
          item.alertType === "price_below" && q != null && item.alertThreshold != null
            ? q.price <= item.alertThreshold
            : false,
      };
    });
  }),

  add: authedQuery
    .input(
      z.object({
        ticker: z.string().min(1).max(20),
        alertType: z.string().max(20).optional(),
        alertThreshold: z.number().optional(),
        notes: z.string().max(1000).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await getDb().insert(watchlistItems).values({
        userId: ctx.user.id,
        ticker: input.ticker,
        alertType: input.alertType ?? null,
        alertThreshold: input.alertThreshold ?? null,
        notes: input.notes ?? null,
      });
      return { ok: true };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await getDb()
        .delete(watchlistItems)
        .where(
          and(
            eq(watchlistItems.id, input.id),
            eq(watchlistItems.userId, ctx.user.id),
          ),
        );
      return { ok: true };
    }),
});

/* --------------------------------- goals -------------------------------- */

export const goalsRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const rows = await getDb()
      .select()
      .from(goals)
      .where(eq(goals.userId, ctx.user.id));
    return rows.map((g) => {
      const progressPct =
        g.targetAed > 0
          ? Math.round((g.currentAed / g.targetAed) * 1000) / 10
          : 0;
      const remaining = Math.max(0, g.targetAed - g.currentAed);
      const monthsToGo =
        g.monthlyContribution > 0
          ? Math.ceil(remaining / g.monthlyContribution)
          : null;
      return {
        ...g,
        progressPct,
        monthlyPlan:
          g.monthlyContribution > 0
            ? `Investing AED ${g.monthlyContribution.toLocaleString()}/month closes the remaining AED ${Math.round(remaining).toLocaleString()} in ~${monthsToGo} months. Redirect freed-up allocations when this goal completes.`
            : "No monthly contribution set — assign part of your AED 3,000 budget to this goal.",
      };
    });
  }),
});

/* --------------------------------- brief -------------------------------- */

export const briefRouter = createRouter({
  today: authedQuery.query(async ({ ctx }) => {
    const today = new Date().toISOString().slice(0, 10);
    const [row] = await getDb()
      .select()
      .from(dailyBriefs)
      .where(
        and(
          eq(dailyBriefs.userId, ctx.user.id),
          eq(dailyBriefs.briefDate, today),
        ),
      )
      .limit(1);
    return row ?? null;
  }),

  byDate: authedQuery
    .input(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
    .query(async ({ ctx, input }) => {
      const [row] = await getDb()
        .select()
        .from(dailyBriefs)
        .where(
          and(
            eq(dailyBriefs.userId, ctx.user.id),
            eq(dailyBriefs.briefDate, input.date),
          ),
        )
        .limit(1);
      return row ?? null;
    }),
});

/* -------------------------------- timeline ------------------------------- */

export const timelineRouter = createRouter({
  list: authedQuery
    .input(z.object({ type: z.string().max(40).optional() }).optional())
    .query(({ ctx, input }) => {
      const cond = input?.type
        ? and(
            eq(timelineEvents.userId, ctx.user.id),
            eq(timelineEvents.type, input.type),
          )
        : eq(timelineEvents.userId, ctx.user.id);
      return getDb()
        .select()
        .from(timelineEvents)
        .where(cond)
        .orderBy(desc(timelineEvents.occurredAt));
    }),
});

/* --------------------------------- memory -------------------------------- */

export const memoryRouter = createRouter({
  list: authedQuery.query(({ ctx }) =>
    getDb()
      .select()
      .from(memoryEvents)
      .where(eq(memoryEvents.userId, ctx.user.id))
      .orderBy(desc(memoryEvents.occurredAt)),
  ),

  reflections: authedQuery.query(({ ctx }) =>
    getDb()
      .select()
      .from(memoryEvents)
      .where(
        and(
          eq(memoryEvents.userId, ctx.user.id),
          eq(memoryEvents.kind, "reflection"),
        ),
      )
      .orderBy(desc(memoryEvents.occurredAt)),
  ),
});

/* ---------------------------------- risk --------------------------------- */

export const riskRouter = createRouter({
  /** Computed risk metrics (design.md §8 / risk.md) + live concentration
   *  rollups from holdings. */
  metrics: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [portfolio] = await db
      .select()
      .from(portfolios)
      .where(eq(portfolios.userId, ctx.user.id))
      .limit(1);
    const rows = portfolio
      ? await db
          .select()
          .from(holdings)
          .where(eq(holdings.portfolioId, portfolio.id))
      : [];

    const invested = rows.reduce((s, h) => s + h.quantity * h.currentPrice, 0);
    const bySector = new Map<string, number>();
    const byCurrency = new Map<string, number>();
    for (const h of rows) {
      const v = h.quantity * h.currentPrice;
      bySector.set(h.sector, (bySector.get(h.sector) ?? 0) + v);
      byCurrency.set(h.currency, (byCurrency.get(h.currency) ?? 0) + v);
    }
    const roll = (m: Map<string, number>) =>
      [...m.entries()]
        .map(([key, value]) => ({
          key,
          pct: invested > 0 ? Math.round((value / invested) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.pct - a.pct);

    const sorted = rows
      .map((h) => h.quantity * h.currentPrice)
      .sort((a, b) => b - a);
    const top3Pct =
      invested > 0
        ? Math.round((sorted.slice(0, 3).reduce((s, v) => s + v, 0) / invested) * 1000) / 10
        : 0;

    return {
      riskScore: 6.8,
      riskBand: "Moderate-High",
      policyBand: [4, 7],
      volatility1Y: 18.6,
      benchmarkVolatility: 13.2,
      sharpe: 1.34,
      maxDrawdown: -22.4,
      maxDrawdownDate: "2025-03",
      recoveryDays: 61,
      beta: 1.21,
      betaBand: [1.0, 1.4],
      concentration: {
        sector: roll(bySector),
        sectorLimitPct: POLICY.sectorLimitPct,
        top3Pct,
        top3LimitPct: POLICY.top3LimitPct,
        largestSingle: rows.length
          ? {
              ticker: rows.reduce((a, b) =>
                a.quantity * a.currentPrice > b.quantity * b.currentPrice ? a : b,
              ).ticker,
              pct: invested > 0 ? Math.round((sorted[0] / invested) * 1000) / 10 : 0,
              limitPct: 15,
            }
          : null,
      },
      currencyExposure: roll(byCurrency),
      stressTests: [
        { scenario: "2020 COVID crash", portfolioPct: -31, benchmarkPct: -34, recoveryMonths: 9 },
        { scenario: "2022 rate shock", portfolioPct: -27, benchmarkPct: -25, recoveryMonths: 14 },
        { scenario: "2018 Q4", portfolioPct: -14, benchmarkPct: -14, recoveryMonths: 5 },
        { scenario: "2008 GFC", portfolioPct: -48, benchmarkPct: -51, recoveryMonths: 37, estLossAed: -198_200 },
      ],
      flags: computeFlags(rows, portfolio?.cashAed ?? 0),
      note: "At 22 with a 25-yr horizon, these are survivable — the plan assumes 2 more crashes.",
    };
  }),
});
