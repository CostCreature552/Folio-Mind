/**
 * Phase 3 routers — Knowledge Graph, Dynamic Expert Panels, Shadow Portfolio.
 * Additive only; existing routers unchanged.
 */
import { z } from "zod";
import { eq, asc, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./queries/connection";
import {
  graphEntities,
  graphEdges,
  shadowPortfolios,
  shadowHoldings,
  shadowTrades,
  shadowSnapshots,
  expertPanels,
  marketQuotes,
} from "@db/schema";
import { createRouter, authedQuery } from "./middleware";
import {
  GRAPH_ENTITIES,
  GRAPH_EDGES,
  PRESET_EVENTS,
  impactQuery,
  neighborhood,
  propagate,
  type GraphNodeDef,
  type GraphEdgeDef,
} from "./services/graph";
import { assemblePanel } from "./services/experts";
import {
  getComparison,
  attribution,
  aiMistakes,
  performanceSeries,
  DIVERGENCES,
} from "./services/shadow";
import { scoreQuote } from "./services/scoring";

/* ------------------------------ graph ------------------------------- */

/** Load graph from DB; fall back to the canonical constants pre-seed. */
async function loadGraph(): Promise<{ nodes: GraphNodeDef[]; edges: GraphEdgeDef[] }> {
  const db = getDb();
  const ents = await db.select().from(graphEntities);
  if (ents.length === 0) {
    return { nodes: GRAPH_ENTITIES, edges: GRAPH_EDGES };
  }
  const eds = await db.select().from(graphEdges);
  const byId = new Map(ents.map((e) => [e.id, e]));
  const nodes: GraphNodeDef[] = ents.map((e) => ({
    key: e.key,
    name: e.name,
    type: e.type,
    subtype: e.subtype ?? undefined,
    metadata: (e.metadata as Record<string, unknown>) ?? undefined,
  }));
  const edges: GraphEdgeDef[] = eds.map((e) => ({
    from: byId.get(e.fromEntityId)?.key ?? String(e.fromEntityId),
    to: byId.get(e.toEntityId)?.key ?? String(e.toEntityId),
    relationship: e.relationship,
    strength: e.strength,
    evidence: e.evidence ?? undefined,
  }));
  return { nodes, edges };
}

export const graphRouter = createRouter({
  /** All entities + edges for the explorer canvas. */
  entities: authedQuery.query(async () => {
    const { nodes, edges } = await loadGraph();
    return {
      nodes,
      edges,
      stats: {
        entities: nodes.length,
        edges: edges.length,
        coverageNote: `β — ${nodes.length} of 480 entities targeted`,
      },
    };
  }),

  /** 1-hop neighborhood of one entity (NodeEvidencePanel). */
  neighborhood: authedQuery
    .input(z.object({ key: z.string().min(1) }))
    .query(async ({ input }) => {
      const { nodes, edges } = await loadGraph();
      const result = neighborhood(input.key, nodes, edges);
      if (result.nodes.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: `Unknown entity: ${input.key}` });
      }
      return result;
    }),

  /** Impact query: propagation paths + plain-English verdict. */
  impact: authedQuery
    .input(z.object({ eventKey: z.string().min(1) }))
    .query(({ input }) => {
      const result = impactQuery(input.eventKey);
      if (!result) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Event not yet in graph — try a preset",
        });
      }
      return result;
    }),

  /** The 5 preset impact events. */
  events: authedQuery.query(() =>
    PRESET_EVENTS.map((p) => ({
      key: p.key,
      label: p.label,
      sourceKey: p.sourceKey,
      shockDescription: p.shockDescription,
      portfolioImpactPct: p.verdict.portfolio_impact_pct,
    })),
  ),

  /** Generic BFS shock propagation (strength attenuation, 0.05% floor). */
  propagate: authedQuery
    .input(z.object({ sourceKey: z.string().min(1), shockPct: z.number().min(-100).max(100) }))
    .query(async ({ input }) => {
      const { edges } = await loadGraph();
      const impacts = propagate(input.sourceKey, input.shockPct, edges);
      return Object.fromEntries(
        [...impacts.entries()].map(([k, v]) => [k, Math.round(v * 100) / 100]),
      );
    }),
});

/* ------------------------------ experts ----------------------------- */

export const expertsRouter = createRouter({
  /** Planner-assembled expert panel for a ticker. */
  panel: authedQuery
    .input(z.object({ ticker: z.string().min(1).max(20) }))
    .query(async ({ input }) => {
      const db = getDb();
      const t = input.ticker.toUpperCase();
      const [quote] = await db
        .select()
        .from(marketQuotes)
        .where(eq(marketQuotes.ticker, t))
        .limit(1);
      const liveScore = quote ? scoreQuote(quote) : undefined;
      const panel = assemblePanel(t, liveScore);
      // Cross-check roster against the seeded expert_panels table when present.
      const [roster] = await db
        .select()
        .from(expertPanels)
        .where(eq(expertPanels.assetClassKey, panel.panelKey))
        .limit(1);
      return {
        ...panel,
        quoteScore: quote?.score ?? liveScore ?? null,
        rosterSeeded: Boolean(roster),
      };
    }),

  /** All seeded panel rosters (for admin/debug). */
  rosters: authedQuery.query(() => getDb().select().from(expertPanels)),
});

/* ------------------------------ shadow ------------------------------ */

async function loadShadowPortfolio(userId: number) {
  const db = getDb();
  const [sp] = await db
    .select()
    .from(shadowPortfolios)
    .where(eq(shadowPortfolios.userId, userId))
    .limit(1);
  if (!sp) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Shadow portfolio not seeded for this user yet.",
    });
  }
  return sp;
}

export const shadowRouter = createRouter({
  comparison: authedQuery.query(async ({ ctx }) => {
    const sp = await loadShadowPortfolio(ctx.user.id);
    return {
      ...getComparison(),
      ai_return_pct: sp.totalReturnPct, // DB is source of truth (= 18.9)
      virtual_cash: sp.virtualCash,
      inception_date: sp.inceptionDate,
    };
  }),

  attribution: authedQuery.query(async ({ ctx }) => {
    await loadShadowPortfolio(ctx.user.id);
    return { ...attribution(), ai_mistakes: aiMistakes() };
  }),

  holdings: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const sp = await loadShadowPortfolio(ctx.user.id);
    const rows = await db
      .select()
      .from(shadowHoldings)
      .where(eq(shadowHoldings.shadowPortfolioId, sp.id))
      .orderBy(desc(shadowHoldings.weightPct));
    return {
      holdings: rows,
      totals: {
        virtualValueAed: 412_850,
        cashAed: sp.virtualCash,
        cashWeightPct: 12,
        totalReturnPct: sp.totalReturnPct,
      },
    };
  }),

  trades: authedQuery
    .input(
      z
        .object({
          filter: z.enum(["all", "buy", "sell", "diverged"]).default("all"),
          month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
          limit: z.number().int().min(1).max(50).default(50),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const sp = await loadShadowPortfolio(ctx.user.id);
      let rows = await db
        .select()
        .from(shadowTrades)
        .where(eq(shadowTrades.shadowPortfolioId, sp.id))
        .orderBy(desc(shadowTrades.date), asc(shadowTrades.id));
      const filter = input?.filter ?? "all";
      if (filter === "buy") rows = rows.filter((r) => r.action === "BUY");
      if (filter === "sell") rows = rows.filter((r) => r.action === "SELL" || r.action === "TRIM");
      if (filter === "diverged") rows = rows.filter((r) => r.userEcho && r.userEcho !== "acted");
      const month = input?.month;
      if (month) rows = rows.filter((r) => r.date.startsWith(month));
      return { trades: rows.slice(0, input?.limit ?? 50), total: rows.length };
    }),

  snapshots: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const sp = await loadShadowPortfolio(ctx.user.id);
    const rows = await db
      .select()
      .from(shadowSnapshots)
      .where(eq(shadowSnapshots.shadowPortfolioId, sp.id))
      .orderBy(asc(shadowSnapshots.month));
    return { snapshots: rows, series: performanceSeries() };
  }),

  divergences: authedQuery.query(async ({ ctx }) => {
    await loadShadowPortfolio(ctx.user.id);
    return { divergences: DIVERGENCES };
  }),
});
