import { z } from "zod";
import { eq, asc } from "drizzle-orm";
import { getDb } from "./queries/connection";
import { marketQuotes } from "@db/schema";
import { scoreQuote, committeeVerdict } from "./services/scoring";
import { createRouter, publicQuery } from "./middleware";

/** Static index strip (design.md markets page §1). */
const INDICES = [
  { name: "S&P 500", value: 5284.3, changePct: 0.62, market: "US" },
  { name: "NASDAQ", value: 16742, changePct: 0.91, market: "US" },
  { name: "DOW", value: 39512, changePct: 0.44, market: "US" },
  { name: "NIFTY 50", value: 22104, changePct: -0.31, market: "India" },
  { name: "SENSEX", value: 72846, changePct: -0.24, market: "India" },
  { name: "DFMGI", value: 4186, changePct: 0.38, market: "UAE" },
  { name: "ADXGI", value: 9214, changePct: 0.12, market: "UAE" },
  { name: "FTSE 100", value: 8412, changePct: 0.19, market: "UK/EU" },
  { name: "NIKKEI", value: 38920, changePct: 1.08, market: "Japan" },
];

const SNAPSHOT = [
  { label: "US 10Y", value: "4.42%", changePct: 0 },
  { label: "Brent", value: "$84.20", changePct: 2.1 },
  { label: "Gold", value: "$2,418", changePct: 0.3 },
  { label: "USD/AED", value: "3.6725", changePct: 0 },
  { label: "USD/INR", value: "83.42", changePct: 0 },
  { label: "BTC", value: "$67,240", changePct: -1.2 },
];

export const marketsRouter = createRouter({
  overview: publicQuery.query(() => ({
    indices: INDICES,
    snapshot: SNAPSHOT,
    status: [
      { market: "US", open: true },
      { market: "NSE", open: false },
      { market: "DFM", open: true },
    ],
  })),

  quotes: publicQuery
    .input(z.object({ market: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const rows = await db
        .select()
        .from(marketQuotes)
        .where(input?.market ? eq(marketQuotes.market, input.market) : undefined)
        .orderBy(asc(marketQuotes.market), asc(marketQuotes.ticker));
      return rows.map((q) => ({
        ...q,
        computedScore: scoreQuote(q),
      }));
    }),

  quote: publicQuery
    .input(z.object({ ticker: z.string().min(1).max(20) }))
    .query(async ({ input }) => {
      const db = getDb();
      const [q] = await db
        .select()
        .from(marketQuotes)
        .where(eq(marketQuotes.ticker, input.ticker))
        .limit(1);
      if (!q) return null;
      const score = q.score ?? scoreQuote(q);
      return {
        ...q,
        computedScore: score,
        committee: committeeVerdict(
          {
            ticker: q.ticker,
            name: q.name,
            score,
            action: score >= 70 ? "buy" : score < 50 ? "avoid" : "hold",
            pe: q.pe,
            dividendYield: q.dividendYield,
            dayChangePct: q.dayChangePct,
          },
          { riskTolerance: "moderate-aggressive", horizonYears: 25, style: "growth" },
        ),
      };
    }),
});
