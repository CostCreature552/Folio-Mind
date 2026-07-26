import { eq } from "drizzle-orm";
import { getDb } from "./queries/connection";
import { portfolios, holdings } from "@db/schema";
import { computeFlags } from "./services/flags";
import { createRouter, authedQuery } from "./middleware";

/** FX rates to AED (pegged / snapshot — design.md markets page). */
const FX_TO_AED: Record<string, number> = {
  AED: 1,
  USD: 3.6725,
  INR: 3.6725 / 83.42,
  HKD: 0.47,
  EUR: 3.98,
  GBP: 4.62,
  JPY: 0.0235,
};

export function toAed(amount: number, currency: string): number {
  return amount * (FX_TO_AED[currency] ?? 1);
}

function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

function rollup<T extends string>(
  rows: { key: T; valueAed: number }[],
  total: number,
) {
  const map = new Map<T, number>();
  for (const r of rows) map.set(r.key, (map.get(r.key) ?? 0) + r.valueAed);
  return [...map.entries()]
    .map(([key, valueAed]) => ({ key, valueAed: Math.round(valueAed), pct: pct(valueAed, total) }))
    .sort((a, b) => b.valueAed - a.valueAed);
}

export const portfolioRouter = createRouter({
  summary: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const [portfolio] = await db
      .select()
      .from(portfolios)
      .where(eq(portfolios.userId, ctx.user.id))
      .limit(1);
    if (!portfolio) {
      return { portfolio: null, holdings: [], netWorthAed: 0, investedAed: 0, cashAed: 0, dayChangeAed: 0, dayChangePct: 0, allocation: { bySector: [], byCountry: [], byCurrency: [], byAssetClass: [] }, flags: [] };
    }

    const rows = await db
      .select()
      .from(holdings)
      .where(eq(holdings.portfolioId, portfolio.id));

    const enriched = rows.map((h) => {
      const valueAed = toAed(h.quantity * h.currentPrice, h.currency);
      const costAed = toAed(h.quantity * h.avgCost, h.currency);
      return {
        ...h,
        valueAed: Math.round(valueAed),
        costBasisAed: Math.round(costAed),
        gainLossAed: Math.round(valueAed - costAed),
        gainLossPct: costAed > 0 ? Math.round(((valueAed - costAed) / costAed) * 1000) / 10 : 0,
      };
    });

    const investedAed = enriched.reduce((s, h) => s + h.valueAed, 0);
    const cashAed = portfolio.cashAed;
    const netWorthAed = investedAed + cashAed;
    const dayChangeAed = enriched.reduce(
      (s, h) => s + (h.valueAed * h.dayChangePct) / (100 + h.dayChangePct),
      0,
    );
    const total = investedAed + cashAed;

    return {
      portfolio,
      holdings: enriched.map((h) => ({
        ...h,
        weightPct: pct(h.valueAed, investedAed),
      })),
      investedAed: Math.round(investedAed),
      cashAed,
      netWorthAed: Math.round(netWorthAed),
      dayChangeAed: Math.round(dayChangeAed),
      dayChangePct: investedAed > 0 ? Math.round((dayChangeAed / investedAed) * 10000) / 100 : 0,
      allocation: {
        bySector: rollup(rows.map((h) => ({ key: h.sector, valueAed: toAed(h.quantity * h.currentPrice, h.currency) })), investedAed),
        byCountry: rollup(rows.map((h) => ({ key: h.country, valueAed: toAed(h.quantity * h.currentPrice, h.currency) })), investedAed),
        byCurrency: rollup(
          [...rows.map((h) => ({ key: h.currency, valueAed: toAed(h.quantity * h.currentPrice, h.currency) })), { key: "AED", valueAed: cashAed }],
          total,
        ),
        byAssetClass: rollup(
          [...rows.map((h) => ({ key: h.assetClass, valueAed: toAed(h.quantity * h.currentPrice, h.currency) })), { key: "cash", valueAed: cashAed }],
          total,
        ),
      },
      flags: computeFlags(rows, cashAed),
    };
  }),
});
