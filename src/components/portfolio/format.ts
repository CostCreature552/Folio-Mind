/** Shared helpers for Portfolio/Risk pages. */

export const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export function fmtAed(v: number, decimals = 0): string {
  return v.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtSigned(v: number, decimals = 1): string {
  const sign = v >= 0 ? "+" : "−";
  return `${sign}${Math.abs(v).toFixed(decimals)}`;
}

/** Deterministic pseudo-random series seeded by a string (for sparklines/charts). */
export function seededSeries(seed: string, n: number, drift = 0.6): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: number[] = [];
  let v = 50;
  for (let i = 0; i < n; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const r = ((h >>> 0) % 1000) / 1000;
    v = Math.max(5, v + (r - 0.46) * 6 + drift * 0.15);
    out.push(v);
  }
  return out;
}

/** Monthly underwater (drawdown) curve, always <= 0, trough at given month index. */
export function drawdownCurve(points = 24, troughPct = -22.4, troughIdx = 14): number[] {
  const out: number[] = [];
  for (let i = 0; i < points; i++) {
    const d = Math.abs(i - troughIdx);
    const base = troughPct * Math.exp(-(d * d) / 18);
    const wobble = Math.sin(i * 2.3) * 1.4 - 1.2;
    out.push(Math.min(0, Math.round((base + wobble) * 10) / 10));
  }
  out[0] = 0;
  out[troughIdx] = troughPct;
  return out;
}
