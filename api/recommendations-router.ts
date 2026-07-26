import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./queries/connection";
import { recommendations, timelineEvents, memoryEvents } from "@db/schema";
import { createRouter, authedQuery } from "./middleware";
import { behavioralFitFor } from "./p2-routers";

export const recommendationsRouter = createRouter({
  list: authedQuery.query(async ({ ctx }) => {
    const rows = await getDb()
      .select()
      .from(recommendations)
      .where(eq(recommendations.userId, ctx.user.id))
      .orderBy(desc(recommendations.createdAt));
    // Additive Phase 2 field: behavioral fit vs the user's digital twin.
    return Promise.all(
      rows.map(async (r) => ({
        ...r,
        behavioral_fit: await behavioralFitFor(ctx.user.id, r),
      })),
    );
  }),

  byId: authedQuery
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [row] = await getDb()
        .select()
        .from(recommendations)
        .where(
          and(
            eq(recommendations.id, input.id),
            eq(recommendations.userId, ctx.user.id),
          ),
        )
        .limit(1);
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });
      return row;
    }),

  /** Accept or decline a recommendation — also logs to Timeline and Memory. */
  respond: authedQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        action: z.enum(["accepted", "declined"]),
        reason: z.string().max(500).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [rec] = await db
        .select()
        .from(recommendations)
        .where(
          and(
            eq(recommendations.id, input.id),
            eq(recommendations.userId, ctx.user.id),
          ),
        )
        .limit(1);
      if (!rec) throw new TRPCError({ code: "NOT_FOUND" });

      await db
        .update(recommendations)
        .set({ status: input.action })
        .where(eq(recommendations.id, rec.id));

      const accepted = input.action === "accepted";
      const now = new Date();
      await db.insert(timelineEvents).values({
        userId: ctx.user.id,
        type: accepted ? "recommendation_accepted" : "recommendation_declined",
        title: `${accepted ? "Accepted" : "Declined"} — ${rec.title}`,
        body: input.reason ?? `Composite score ${rec.compositeScore}.`,
        ticker: rec.ticker,
        occurredAt: now,
      });
      await db.insert(memoryEvents).values({
        userId: ctx.user.id,
        kind: "decision",
        title: `${accepted ? "Accepted" : "Declined"} recommendation: ${rec.title}`,
        body: input.reason ?? null,
        ticker: rec.ticker,
        verdict: "pending",
        occurredAt: now,
      });

      return { ...rec, status: input.action };
    }),
});
