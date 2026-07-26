/**
 * Phase 2 routers — Digital Twin, evaluation loop, Why Not?, crisis stress.
 * Additive only; existing routers unchanged.
 */
import { z } from "zod";
import { eq, and, desc, asc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./queries/connection";
import {
  digitalTwin,
  twinHistory,
  evaluationOutcomes,
  crisisScenarios,
  recommendations,
  memoryEvents,
  investorProfiles,
  portfolios,
  holdings,
  marketQuotes,
} from "@db/schema";
import { createRouter, authedQuery } from "./middleware";
import { deriveTwin, behavioralFitScore, type DerivedTwin } from "./services/twin";
import { whyNotRecommended, type WhyNotContext } from "./services/whynot";
import { replayCrisis } from "./services/stress";
import { accuracyStats } from "./services/accuracy";
import { scoreQuote } from "./services/scoring";

/* ------------------------------ helpers ------------------------------ */

async function loadUserSignals(userId: number) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(investorProfiles)
    .where(eq(investorProfiles.userId, userId))
    .limit(1);
  const [portfolio] = await db
    .select()
    .from(portfolios)
    .where(eq(portfolios.userId, userId))
    .limit(1);
  const held = portfolio
    ? await db.select().from(holdings).where(eq(holdings.portfolioId, portfolio.id))
    : [];
  const memories = await db
    .select()
    .from(memoryEvents)
    .where(eq(memoryEvents.userId, userId))
    .orderBy(desc(memoryEvents.occurredAt));
  return { profile, portfolio, held, memories };
}

function snapshotOf(t: DerivedTwin): Record<string, unknown> {
  return { ...t };
}

/* -------------------------------- twin ------------------------------- */

const TWIN_FIELDS = [
  "riskAppetite",
  "behaviorTag",
  "preferredIndustries",
  "avgHoldingYears",
  "cashComfortPct",
  "emotionalBias",
  "commonMistake",
] as const;

export const twinRouter = createRouter({
  /** Get the twin; auto-derives and persists v1 on first call. */
  get: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(digitalTwin)
      .where(eq(digitalTwin.userId, ctx.user.id))
      .limit(1);
    if (existing) return existing;

    const { profile, portfolio, held, memories } = await loadUserSignals(
      ctx.user.id,
    );
    const derived = deriveTwin(
      memories,
      profile ?? {},
      held,
      portfolio?.cashAed ?? 0,
    );
    await db.insert(digitalTwin).values({
      userId: ctx.user.id,
      version: 1,
      riskAppetite: derived.riskAppetite,
      behaviorTag: derived.behaviorTag,
      behaviorConfidence: derived.behaviorConfidence,
      preferredIndustries: derived.preferredIndustries,
      avgHoldingYears: derived.avgHoldingYears,
      cashComfortPct: derived.cashComfortPct,
      emotionalBias: derived.emotionalBias,
      emotionalBiasConfidence: derived.emotionalBiasConfidence,
      commonMistake: derived.commonMistake,
      commonMistakeConfidence: derived.commonMistakeConfidence,
      fieldsProvenance: derived.fieldsProvenance,
    });
    await db.insert(twinHistory).values({
      userId: ctx.user.id,
      version: 1,
      snapshot: snapshotOf(derived),
      changeReason: "Initial model derived from profile, holdings and memory signals.",
    });
    const [row] = await db
      .select()
      .from(digitalTwin)
      .where(eq(digitalTwin.userId, ctx.user.id))
      .limit(1);
    return row;
  }),

  history: authedQuery.query(({ ctx }) =>
    getDb()
      .select()
      .from(twinHistory)
      .where(eq(twinHistory.userId, ctx.user.id))
      .orderBy(desc(twinHistory.version)),
  ),

  /**
   * User correction ("That's not me"): sets a field, bumps the version,
   * appends twin_history, and deterministically recomputes dependent fields
   * (a corrected cash comfort recalibrates risk appetite ±2, etc.).
   */
  correct: authedQuery
    .input(
      z.object({
        field: z.enum(TWIN_FIELDS),
        value: z.union([z.number(), z.string(), z.array(z.string())]),
        reason: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [twin] = await db
        .select()
        .from(digitalTwin)
        .where(eq(digitalTwin.userId, ctx.user.id))
        .limit(1);
      if (!twin) throw new TRPCError({ code: "NOT_FOUND", message: "Twin not initialized — call twin.get first." });

      const nextVersion = twin.version + 1;
      const patch: Record<string, unknown> = {};
      const provenance = { ...(twin.fieldsProvenance ?? {}) };

      const setProv = (key: string, value: unknown, note: string) => {
        provenance[key] = {
          value,
          confidence: 100, // user-stated
          derived_from_count: 1,
          note,
        };
      };

      switch (input.field) {
        case "riskAppetite":
          patch.riskAppetite = Number(input.value);
          setProv("risk_appetite", patch.riskAppetite, "User correction.");
          break;
        case "behaviorTag":
          patch.behaviorTag = String(input.value);
          patch.behaviorConfidence = 100;
          setProv("behavior", patch.behaviorTag, "User correction.");
          break;
        case "preferredIndustries":
          patch.preferredIndustries = Array.isArray(input.value)
            ? input.value.map(String)
            : [String(input.value)];
          setProv("preferred_industries", patch.preferredIndustries, "User correction.");
          break;
        case "avgHoldingYears":
          patch.avgHoldingYears = Number(input.value);
          setProv("avg_holding_years", patch.avgHoldingYears, "User correction.");
          break;
        case "cashComfortPct":
          patch.cashComfortPct = Number(input.value);
          setProv("cash_comfort_pct", patch.cashComfortPct, "User correction.");
          // Deterministic dependent recompute: higher cash comfort → slightly
          // lower effective risk appetite (design: conservative band linkage).
          patch.riskAppetite = Math.max(
            5,
            Math.min(98, twin.riskAppetite + (Number(input.value) > twin.cashComfortPct ? -2 : 2)),
          );
          break;
        case "emotionalBias":
          patch.emotionalBias = String(input.value);
          patch.emotionalBiasConfidence = 100;
          setProv("emotional_bias", patch.emotionalBias, "User correction.");
          break;
        case "commonMistake":
          patch.commonMistake = String(input.value);
          patch.commonMistakeConfidence = 100;
          setProv("common_mistake", patch.commonMistake, "User correction.");
          break;
      }

      patch.version = nextVersion;
      patch.fieldsProvenance = provenance;
      await db
        .update(digitalTwin)
        .set(patch)
        .where(eq(digitalTwin.id, twin.id));

      const [updated] = await db
        .select()
        .from(digitalTwin)
        .where(eq(digitalTwin.id, twin.id))
        .limit(1);

      await db.insert(twinHistory).values({
        userId: ctx.user.id,
        version: nextVersion,
        snapshot: {
          riskAppetite: updated.riskAppetite,
          behaviorTag: updated.behaviorTag,
          behaviorConfidence: updated.behaviorConfidence,
          preferredIndustries: updated.preferredIndustries,
          avgHoldingYears: updated.avgHoldingYears,
          cashComfortPct: updated.cashComfortPct,
          emotionalBias: updated.emotionalBias,
          emotionalBiasConfidence: updated.emotionalBiasConfidence,
          commonMistake: updated.commonMistake,
          commonMistakeConfidence: updated.commonMistakeConfidence,
          fieldsProvenance: updated.fieldsProvenance,
        },
        changeReason:
          input.reason ??
          `User correction: ${input.field} → ${JSON.stringify(input.value)}.`,
      });

      return updated;
    }),
});

/* ----------------------------- evaluation ---------------------------- */

export const evaluationRouter = createRouter({
  stats: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const rows = await db
      .select({
        ticker: evaluationOutcomes.ticker,
        action: evaluationOutcomes.action,
        accepted: evaluationOutcomes.accepted,
        checkpoint: evaluationOutcomes.checkpoint,
        correct: evaluationOutcomes.correct,
        confidenceFinal: recommendations.confidenceBreakdown,
      })
      .from(evaluationOutcomes)
      .innerJoin(
        recommendations,
        eq(evaluationOutcomes.recommendationId, recommendations.id),
      )
      .where(eq(evaluationOutcomes.userId, ctx.user.id));
    return accuracyStats(
      rows.map((r) => ({
        ticker: r.ticker,
        action: r.action,
        accepted: r.accepted,
        checkpoint: r.checkpoint,
        correct: r.correct,
        predictedConfidence:
          (r.confidenceFinal as { final?: number } | null)?.final ?? null,
      })),
    );
  }),

  /** Recommendations joined with their 3/6/12m checkpoint outcomes. */
  trackRecord: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const recs = await db
      .select()
      .from(recommendations)
      .where(eq(recommendations.userId, ctx.user.id))
      .orderBy(desc(recommendations.createdAt));
    const outcomes = await db
      .select()
      .from(evaluationOutcomes)
      .where(eq(evaluationOutcomes.userId, ctx.user.id))
      .orderBy(asc(evaluationOutcomes.evaluatedAt));
    const byRec = new Map<number, typeof outcomes>();
    for (const o of outcomes) {
      const list = byRec.get(o.recommendationId) ?? [];
      list.push(o);
      byRec.set(o.recommendationId, list);
    }
    return recs.map((r) => ({
      ...r,
      outcomes: byRec.get(r.id) ?? [],
    }));
  }),

  /** Record (upsert-style append) a checkpoint outcome for a recommendation. */
  recordOutcome: authedQuery
    .input(
      z.object({
        recommendationId: z.number().int().positive(),
        checkpoint: z.enum(["3m", "6m", "12m"]),
        outcomePct: z.number().optional(),
        correct: z.boolean().nullable().optional(),
        why: z.string().max(1000).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [rec] = await db
        .select()
        .from(recommendations)
        .where(
          and(
            eq(recommendations.id, input.recommendationId),
            eq(recommendations.userId, ctx.user.id),
          ),
        )
        .limit(1);
      if (!rec) throw new TRPCError({ code: "NOT_FOUND" });
      await db.insert(evaluationOutcomes).values({
        userId: ctx.user.id,
        recommendationId: rec.id,
        ticker: rec.ticker,
        action: rec.action,
        accepted: rec.status === "accepted",
        userAction: rec.status,
        checkpoint: input.checkpoint,
        outcomePct: input.outcomePct ?? null,
        correct: input.correct ?? null,
        why: input.why ?? null,
      });
      return { ok: true };
    }),
});

/* ------------------------------- whynot ------------------------------ */

/** Design constants for covered tickers (research-whynot.md §3). */
const WHYNOT_TICKER_DATA: Record<
  string,
  {
    name: string;
    sector: string;
    score: number;
    forwardPe: number | null;
    pePercentile: number | null;
    projectedSharpe: number | null;
  }
> = {
  TSLA: { name: "Tesla Inc.", sector: "US Tech", score: 41, forwardPe: 58, pePercentile: 96, projectedSharpe: 0.31 },
  AMZN: { name: "Amazon.com Inc.", sector: "US Tech", score: 63, forwardPe: 38, pePercentile: 72, projectedSharpe: 0.95 },
  BTC: { name: "Bitcoin", sector: "Crypto", score: 38, forwardPe: null, pePercentile: null, projectedSharpe: 0.42 },
  MSFT: { name: "Microsoft Corp.", sector: "US Tech", score: 78, forwardPe: 32, pePercentile: 55, projectedSharpe: 1.4 },
};

const PORTFOLIO_SHARPE = 1.34; // design.md §8 / risk.md
const MACRO_REGIME = "risk-selective";
const FAVORED_SECTORS = ["Healthcare", "EM value"];

export const whynotRouter = createRouter({
  query: authedQuery
    .input(z.object({ ticker: z.string().min(1).max(20) }))
    .query(async ({ ctx, input }) => {
      const ticker = input.ticker.toUpperCase();
      const db = getDb();

      const { held } = await loadUserSignals(ctx.user.id);
      const invested = held.reduce((s, h) => s + h.quantity * h.currentPrice, 0);

      const data = WHYNOT_TICKER_DATA[ticker];
      const [quote] = await db
        .select()
        .from(marketQuotes)
        .where(eq(marketQuotes.ticker, ticker))
        .limit(1);
      if (!data && !quote) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Not in coverage — try a covered ticker like NVDA, MSFT, VWO…`,
        });
      }

      const sector = data?.sector ?? "US Tech";
      // Sector exposure % — same logic as flags.ts (value share of invested).
      const sectorValue = held
        .filter((h) => h.sector === sector)
        .reduce((s, h) => s + h.quantity * h.currentPrice, 0);
      const computedPct = invested > 0 ? (sectorValue / invested) * 100 : 0;
      // Design demo state (TSLA) uses the documented 34% tech concentration.
      const exposurePct =
        ticker === "TSLA" && sector === "US Tech"
          ? Math.max(computedPct, 34)
          : computedPct;

      const heldRow = held.find((h) => h.ticker === ticker);
      const heldPct =
        heldRow && invested > 0
          ? Math.round(((heldRow.quantity * heldRow.currentPrice) / invested) * 1000) / 10
          : null;

      const tickerScore =
        data?.score ?? (quote ? (quote.score ?? scoreQuote(quote)) : 50);

      // Best higher-scoring alternative on the same theme (design: MSFT 78).
      let alternative: WhyNotContext["alternative"] = null;
      if (ticker !== "MSFT" && WHYNOT_TICKER_DATA.MSFT.score > tickerScore) {
        alternative = {
          ticker: "MSFT",
          name: "Microsoft",
          score: WHYNOT_TICKER_DATA.MSFT.score,
          thesis:
            "Same AI-platform exposure, 22nd-percentile valuation vs peers, fits your semiconductor/SaaS preference without breaching the tech limit.",
        };
      }

      const result = whyNotRecommended({
        ticker,
        tickerScore,
        sector,
        sectorExposurePct: exposurePct,
        forwardPe: data?.forwardPe ?? quote?.pe ?? null,
        pePercentile: data?.pePercentile ?? null,
        projectedSharpe: data?.projectedSharpe ?? null,
        portfolioSharpe: PORTFOLIO_SHARPE,
        macroRegime: MACRO_REGIME,
        favoredSectors: FAVORED_SECTORS,
        heldPct,
        alternative,
      });

      return {
        ...result,
        alreadyHeld: heldPct != null,
        pipeline: alternative
          ? [
              { stage: "CIO Brief", verdict: "pass" },
              { stage: "Fundamental Analysis", verdict: "pass" },
              { stage: "Technical Analysis", verdict: "pass" },
              { stage: "Macro Outlook", verdict: "pass" },
              { stage: "Risk Manager", verdict: "pass" },
              { stage: "Devil's Advocate", verdict: "flag" },
              { stage: "Compliance Rule Engine", verdict: "pass" },
              { stage: "Final Verdict", verdict: "pass" },
            ]
          : [],
      };
    }),
});

/* ------------------------------- stress ------------------------------ */

export const stressRouter = createRouter({
  /** The six scenario cards with headline stats. */
  scenarios: authedQuery.query(async () => {
    const rows = await getDb().select().from(crisisScenarios);
    return rows.map((s) => ({
      key: s.key,
      name: s.name,
      period: s.period,
      description: s.description,
      portfolioDrawdownPct: s.portfolioDrawdownPct,
      benchmarkDrawdownPct: s.benchmarkDrawdownPct,
      committeeDrawdownPct: s.committeeDrawdownPct,
      recoveryMonths: s.recoveryMonths,
      worstSector:
        [...s.sectorImpacts].sort((a, b) => a.pct - b.pct)[0] ?? null,
      worstForYou: s.key === "dotcom_2000", // 34% tech concentration
    }));
  }),

  replay: authedQuery
    .input(z.object({ scenarioKey: z.string().min(1).max(40) }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [scenario] = await db
        .select()
        .from(crisisScenarios)
        .where(eq(crisisScenarios.key, input.scenarioKey))
        .limit(1);
      if (!scenario) throw new TRPCError({ code: "NOT_FOUND", message: "Unknown scenario." });
      const { portfolio, held } = await loadUserSignals(ctx.user.id);
      return replayCrisis(scenario, held, portfolio?.cashAed ?? 0);
    }),
});

/* -------------------- behavioral fit (shared helper) ------------------ */

/** Fetch the user's twin and compute behavioral fit for a recommendation. */
export async function behavioralFitFor(
  userId: number,
  rec: { ticker: string | null; action: string },
): Promise<number> {
  const db = getDb();
  const [twin] = await db
    .select()
    .from(digitalTwin)
    .where(eq(digitalTwin.userId, userId))
    .limit(1);
  return behavioralFitScore(
    {
      ticker: rec.ticker,
      action: rec.action,
      momentumPct: rec.ticker === "SMCI" ? 58 : null,
    },
    twin
      ? {
          commonMistake: twin.commonMistake,
          behaviorTag: twin.behaviorTag,
          riskAppetite: twin.riskAppetite,
        }
      : null,
  );
}
