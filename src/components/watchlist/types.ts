import type { QuoteRow } from "@/components/markets/utils";

/** Row shape returned by trpc.watchlist.list */
export type WatchRow = {
  id: number;
  userId: number;
  ticker: string;
  addedAt: Date | string;
  alertType: string | null;
  alertThreshold: number | null;
  notes: string | null;
  quote: QuoteRow | null;
  score: number | null;
  distanceToTargetPct: number | null;
  triggered: boolean;
};

export const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
