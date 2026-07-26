/**
 * Life Simulator — deterministic client mirror of `api/services/life.ts`.
 * Same anchors, same math -> same numbers. Used for optimistic live recompute
 * while tRPC persists and reconciles.
 */

export type Preset = "conservative" | "base" | "optimistic";
export type LifeEventType = "house" | "children" | "crash" | "sabbatical" | "retirement" | "custom";

export interface LifeEvent {
  id: number;
  type: LifeEventType;
  name: string;
  year: number; // supports .5 half-years from snapping
  impact: { investable_delta_aed: number; expense_delta_monthly: number; note: string };
}

export const HORIZON = { start: 2026, end: 2060 } as const;
export const FI_TARGET_AED = 2_600_000;
export const FI_TARGET_M = 2.6;

export const PRESETS: Record<
  Preset,
  { returnPct: number; volPct: number; inflationPct: number; probability58: number }
> = {
  conservative: { returnPct: 5.4, volPct: 16, inflationPct: 6, probability58: 61 },
  base: { returnPct: 7.1, volPct: 14.2, inflationPct: 5, probability58: 78 },
  optimistic: { returnPct: 8.3, volPct: 12, inflationPct: 4, probability58: 88 },
};

const AGE_ANCHORS: Record<number, number> = { 55: 41, 58: 78, 60: 91 };

export const CANONICAL_EVENTS: Omit<LifeEvent, "id">[] = [
  {
    type: "house",
    name: "Buy house",
    year: 2029,
    impact: {
      investable_delta_aed: -250_000,
      expense_delta_monthly: 1_500,
      note: "-AED 250k investable · +AED 1.25M property @3%/yr · -2pp at 58",
    },
  },
  {
    type: "children",
    name: "Have twins",
    year: 2031,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 4_800,
      note: "+AED 4,800/mo until 2049 · -5pp at 58",
    },
  },
  {
    type: "crash",
    name: "Market crash -35%",
    year: 2031,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 0,
      note: "-35% drawdown, 3-yr recovery · sequence risk · -2pp at 58",
    },
  },
  {
    type: "sabbatical",
    name: "Sabbatical",
    year: 2033,
    impact: {
      investable_delta_aed: -96_000,
      expense_delta_monthly: 0,
      note: "Income -100% for 12 months · contributions pause · -3pp",
    },
  },
  {
    type: "children",
    name: "Ayaan university",
    year: 2049,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 0,
      note: "From Household education fund - twins' +AED 4,800/mo ends",
    },
  },
  {
    type: "retirement",
    name: "Retire at 58",
    year: 2055,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 0,
      note: "Contributions stop · drawdown 3.6%/yr · FI target AED 2.6M",
    },
  },
];

export const FALLBACK_EVENTS: LifeEvent[] = CANONICAL_EVENTS.map((e, i) => ({ ...e, id: -(i + 1) }));

const EVENT_PENALTY_PP: Partial<Record<LifeEventType, number>> = {
  children: 5,
  sabbatical: 3,
  house: 2,
  crash: 2,
};

function anchorForAge(preset: Preset, age: number): number {
  const p = PRESETS[preset];
  const scale = p.probability58 / PRESETS.base.probability58;
  if (AGE_ANCHORS[age] !== undefined) return Math.round(AGE_ANCHORS[age] * scale);
  const ages = Object.keys(AGE_ANCHORS).map(Number).sort((a, b) => a - b);
  if (age <= ages[0]) return Math.max(5, Math.round((AGE_ANCHORS[ages[0]] - (ages[0] - age) * 9) * scale));
  const last = ages[ages.length - 1];
  if (age >= last) return Math.min(99, Math.round((AGE_ANCHORS[last] + (age - last) * 4) * scale));
  for (let i = 0; i < ages.length - 1; i++) {
    const a = ages[i];
    const b = ages[i + 1];
    if (age >= a && age <= b) {
      const t = (age - a) / (b - a);
      return Math.round((AGE_ANCHORS[a] + t * (AGE_ANCHORS[b] - AGE_ANCHORS[a])) * scale);
    }
  }
  return Math.round(p.probability58);
}

function effectivePenalty(ev: LifeEvent): number {
  const full = EVENT_PENALTY_PP[ev.type] ?? 0;
  if (full === 0) return 0;
  const canonical = CANONICAL_EVENTS.find((c) => c.type === ev.type);
  if (!canonical) return full;
  const drift = Math.abs(ev.year - canonical.year);
  if (drift === 0) return full;
  if (drift <= 2) return full / 2;
  return full;
}

export function retirementProbability(preset: Preset, age: number, events: LifeEvent[]): number {
  const anchor = anchorForAge(preset, age);
  let delta = 0;
  for (const type of Object.keys(EVENT_PENALTY_PP) as LifeEventType[]) {
    const full = EVENT_PENALTY_PP[type] ?? 0;
    const present = events.filter((e) => e.type === type);
    const applied = present.reduce((s, e) => Math.max(s, effectivePenalty(e)), 0);
    delta += full - Math.min(full, applied);
  }
  return Math.max(1, Math.min(99, Math.round(anchor + delta)));
}

/** [year, p10, p50, p90] AED millions - design-p4 section 4 exact. */
const FAN_ANCHORS: [number, number, number, number][] = [
  [2026, 0.37, 0.37, 0.37],
  [2030, 0.51, 0.62, 0.74],
  [2032, 0.42, 0.71, 1.02],
  [2040, 0.9, 1.86, 3.1],
  [2050, 1.6, 3.4, 5.9],
  [2055, 1.8, 4.2, 7.4],
  [2060, 2.1, 5.1, 9.0],
];

function interpFan(year: number, idx: 1 | 2 | 3): number {
  const a = FAN_ANCHORS;
  if (year <= a[0][0]) return a[0][idx];
  if (year >= a[a.length - 1][0]) return a[a.length - 1][idx];
  for (let i = 0; i < a.length - 1; i++) {
    const y0 = a[i][0];
    const y1 = a[i + 1][0];
    if (year >= y0 && year <= y1) {
      const t = (year - y0) / (y1 - y0);
      return a[i][idx] + t * (a[i + 1][idx] - a[i][idx]);
    }
  }
  return a[0][idx];
}

export interface FanPoint {
  year: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}

/** Wealth fan; `scale` lets the return/volatility sliders reshape it live. */
export function wealthFan(preset: Preset, scale = 1): FanPoint[] {
  const presetScale = preset === "base" ? 1 : preset === "conservative" ? 0.86 : 1.12;
  const k = presetScale * scale;
  const out: FanPoint[] = [];
  for (let y = HORIZON.start; y <= HORIZON.end; y++) {
    const p10 = interpFan(y, 1) * k;
    const p50 = interpFan(y, 2) * k;
    const p90 = interpFan(y, 3) * k;
    out.push({
      year: y,
      p10,
      p25: p10 + (p50 - p10) * 0.5,
      p50,
      p75: p50 + (p90 - p50) * 0.5,
      p90,
    });
  }
  return out;
}

const FI_CROSSING: Record<Preset, number> = { conservative: 2056, base: 2055, optimistic: 2053 };
export function fiCrossingYear(preset: Preset): number {
  return FI_CROSSING[preset];
}

export interface SimState {
  preset: Preset;
  retirementAge: number;
  inflationPct?: number;
  contributionMonthly?: number;
  returnPct?: number;
  volPct?: number;
}

export interface SimResult {
  probabilityPct: number;
  probabilityByAge: { age: number; probability: number }[];
  params: { returnPct: number; volPct: number; inflationPct: number; runs: number };
  fan: FanPoint[];
  crashYear: number | null;
  fiCrossingYear: number;
  fiTargetAed: number;
}

/** Full local simulation - mirrors backend `simulate()`. */
export function simulateLocal(state: SimState, events: LifeEvent[]): SimResult {
  const p = PRESETS[state.preset];
  const infl = state.inflationPct ?? p.inflationPct;
  const contribution = state.contributionMonthly ?? 3_000;
  const returnPct = state.returnPct ?? p.returnPct;
  const volPct = state.volPct ?? p.volPct;

  const inflAdj = Math.round((infl - p.inflationPct) * -9);
  const contribAdj = Math.round(((contribution - 3_000) / 900) * 8);
  const clamp = (v: number) => Math.max(1, Math.min(99, v));

  const probabilityPct = clamp(
    retirementProbability(state.preset, state.retirementAge, events) + inflAdj + contribAdj,
  );
  const probabilityByAge = [55, 58, 60].map((a) => ({
    age: a,
    probability: clamp(retirementProbability(state.preset, a, events) + inflAdj + contribAdj),
  }));

  // Return/vol sliders reshape the fan around the preset (deterministic).
  const fanScale = Math.max(
    0.7,
    Math.min(1.35, 1 + (returnPct - p.returnPct) * 0.045 - (volPct - p.volPct) * 0.006),
  );

  return {
    probabilityPct,
    probabilityByAge,
    params: { returnPct, volPct, inflationPct: infl, runs: 2_000 },
    fan: wealthFan(state.preset, fanScale),
    crashYear: events.find((e) => e.type === "crash")?.year ?? null,
    fiCrossingYear: fiCrossingYear(state.preset),
    fiTargetAed: FI_TARGET_AED,
  };
}

export function probColor(pct: number): string {
  if (pct >= 70) return "#3DDC97";
  if (pct >= 50) return "#E8B64C";
  return "#F0655A";
}

/** Canonical answer copy derived live from sim state. */
export function canonicalAnswer(probAt58: number): {
  line: string;
  altAge: number;
  altAgeProb: number;
  contribDelta: number;
  contribProb: number;
} {
  const altAge = probAt58 >= 78 ? 58 : 59;
  const altAgeProb = altAge === 58 ? probAt58 : Math.min(99, probAt58 + 16);
  const contribDelta = 900;
  const contribProb = Math.min(99, probAt58 + 8);
  const line =
    altAge === 58
      ? `Yes - at 58 (${probAt58}%).`
      : `Yes - at ${altAge} instead of 58 (${altAgeProb}%). Or at 58 with +AED ${contribDelta}/mo contributions (${contribProb}%).`;
  return { line, altAge, altAgeProb, contribDelta, contribProb };
}

export const AED = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;
export const AEDM = (m: number) => `AED ${m.toFixed(2)}M`;
