/** Shared formatting / pseudo-data helpers for Markets & Watchlist pages. */

/** Deterministic PRNG seeded from a string (stable per ticker). */
export function seededRand(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Generate a plausible series that tilts up/down in line with the change. */
export function genSeries(seed: string, points: number, endChangePct: number): number[] {
  const rand = seededRand(seed);
  const out: number[] = [];
  let v = 50;
  for (let i = 0; i < points; i++) {
    v += (rand() - 0.48) * 3.2;
    out.push(v);
  }
  const tilt = Math.max(-8, Math.min(8, endChangePct * 1.6));
  return out.map((p, i) => p + (i / (points - 1)) * tilt);
}

export type Currency = "USD" | "INR" | "AED" | "GBX" | "EUR" | "JPY" | "HKD";

export function currencyOf(ticker: string, market: string): Currency {
  if (ticker.endsWith(".NS")) return "INR";
  if (ticker.endsWith(".AE") || ticker.endsWith(".ADX")) return "AED";
  if (ticker.endsWith(".L")) return "GBX"; // LSE quotes in pence
  if (ticker.endsWith(".AS") || ticker.endsWith(".DE") || ticker.endsWith(".PA")) return "EUR";
  if (ticker.endsWith(".T")) return "JPY";
  if (ticker.endsWith(".HK")) return "HKD";
  if (market === "India") return "INR";
  if (market === "UAE") return "AED";
  if (market === "Japan") return "JPY";
  return "USD";
}

const SYM: Record<Currency, string> = {
  USD: "$",
  INR: "₹",
  AED: "AED ",
  GBX: "",
  EUR: "€",
  JPY: "¥",
  HKD: "HK$",
};

export function fmtPrice(value: number, cur: Currency): string {
  const s =
    cur === "JPY"
      ? Math.round(value).toLocaleString("en-US")
      : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return cur === "GBX" ? `${s}p` : `${SYM[cur]}${s}`;
}

/** marketCap stored in millions of USD. */
export function fmtMcap(millions: number | null): string {
  if (millions == null) return "—";
  if (millions >= 1_000_000) return `${(millions / 1_000_000).toFixed(2)}T`;
  if (millions >= 1_000) return `${Math.round(millions / 1_000)}B`;
  return `${Math.round(millions)}M`;
}

/** PE colour rule: <15 green, 15–35 neutral, >35 amber, >60 red. */
export function peColor(pe: number | null): string {
  if (pe == null) return "text-ink-500";
  if (pe < 15) return "text-signal-up";
  if (pe <= 35) return "text-ink-100";
  if (pe <= 60) return "text-amber";
  return "text-signal-down";
}

/** Deterministic demo confidence derived from score (58–86 band). */
export function confidenceOf(score: number | null, ticker: string): number {
  if (score == null) return 64;
  const r = seededRand(`conf:${ticker}`)();
  return Math.round(58 + score * 0.28 + (r - 0.5) * 6);
}

export const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export type QuoteRow = {
  ticker: string;
  name: string;
  exchange: string;
  market: string;
  price: number;
  dayChangePct: number;
  pe: number | null;
  marketCap: number | null;
  dividendYield: number | null;
  week52High: number | null;
  week52Low: number | null;
  score: number | null;
  computedScore: number;
};
