import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "./queries/connection";
import { investorProfiles } from "@db/schema";
import { seedDemoUser } from "@db/seed";
import { createRouter, authedQuery } from "./middleware";

const profileInput = z.object({
  age: z.number().int().min(16).max(120).optional(),
  country: z.string().max(100).optional(),
  taxResidency: z.string().max(100).optional(),
  annualIncome: z.number().min(0).optional(),
  monthlyExpenses: z.number().min(0).optional(),
  savings: z.number().min(0).optional(),
  emergencyFundMonths: z.number().min(0).optional(),
  debtTotal: z.number().min(0).optional(),
  monthlyBudget: z.number().min(0).optional(),
  experience: z.string().max(50).optional(),
  riskTolerance: z.string().max(50).optional(),
  style: z.string().max(50).optional(),
  horizonYears: z.number().int().min(1).max(60).optional(),
  preferredMarkets: z.array(z.string()).optional(),
  preferredIndustries: z.array(z.string()).optional(),
  liquidityNeeds: z.string().max(255).optional(),
});

export const profileRouter = createRouter({
  /** Get the caller's investor profile — auto-seeds the demo persona on
   *  first login when the user has no profile yet. */
  get: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    let [profile] = await db
      .select()
      .from(investorProfiles)
      .where(eq(investorProfiles.userId, ctx.user.id))
      .limit(1);
    if (!profile) {
      await seedDemoUser(ctx.user.id);
      [profile] = await db
        .select()
        .from(investorProfiles)
        .where(eq(investorProfiles.userId, ctx.user.id))
        .limit(1);
    }
    return profile ?? null;
  }),

  upsert: authedQuery.input(profileInput).mutation(async ({ ctx, input }) => {
    const db = getDb();
    const [existing] = await db
      .select({ id: investorProfiles.id })
      .from(investorProfiles)
      .where(eq(investorProfiles.userId, ctx.user.id))
      .limit(1);
    if (existing) {
      await db
        .update(investorProfiles)
        .set(input)
        .where(eq(investorProfiles.id, existing.id));
    } else {
      await db.insert(investorProfiles).values({ ...input, userId: ctx.user.id });
    }
    const [profile] = await db
      .select()
      .from(investorProfiles)
      .where(eq(investorProfiles.userId, ctx.user.id))
      .limit(1);
    return profile;
  }),
});
