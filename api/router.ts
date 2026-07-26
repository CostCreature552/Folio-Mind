import { authRouter } from "./auth-router";
import { profileRouter } from "./profile-router";
import { portfolioRouter } from "./portfolio-router";
import { marketsRouter } from "./markets-router";
import { recommendationsRouter } from "./recommendations-router";
import {
  watchlistRouter,
  goalsRouter,
  briefRouter,
  timelineRouter,
  memoryRouter,
  riskRouter,
} from "./misc-routers";
import {
  twinRouter,
  evaluationRouter,
  whynotRouter,
  stressRouter,
} from "./p2-routers";
import { graphRouter, expertsRouter, shadowRouter } from "./p3-routers";
import {
  householdRouter,
  lifeRouter,
  agentsRouter,
  moneyRouter,
} from "./p4-routers";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,

  profile: profileRouter,
  portfolio: portfolioRouter,
  markets: marketsRouter,
  recommendations: recommendationsRouter,
  watchlist: watchlistRouter,
  goals: goalsRouter,
  brief: briefRouter,
  timeline: timelineRouter,
  memory: memoryRouter,
  risk: riskRouter,

  twin: twinRouter,
  evaluation: evaluationRouter,
  whynot: whynotRouter,
  stress: stressRouter,

  graph: graphRouter,
  experts: expertsRouter,
  shadow: shadowRouter,

  household: householdRouter,
  life: lifeRouter,
  agents: agentsRouter,
  money: moneyRouter,
});

export type AppRouter = typeof appRouter;
