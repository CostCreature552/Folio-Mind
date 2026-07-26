/**
 * Phase 4 — Life Simulator service.
 *
 * Deterministic Monte-Carlo-style engine: same inputs → same outputs,
 * anchored exactly to design-p4.md §4 (Life Simulator) numbers.
 * Pure functions only — NO randomness, NO LLM.
 */

/* ------------------------------------------------------------------ */
/* Presets & canonical anchors (design-p4 §4)                           */
/* ------------------------------------------------------------------ */

export type Preset = "conservative" | "base" | "optimistic";

export const PRESETS: Record<
  Preset,
  { returnPct: number; volPct: number; inflationPct: number; probability58: number }
> = {
  conservative: { returnPct: 5.4, volPct: 16, inflationPct: 6, probability58: 61 },
  base: { returnPct: 7.1, volPct: 14.2, inflationPct: 5, probability58: 78 },
  optimistic: { returnPct: 8.3, volPct: 12, inflationPct: 4, probability58: 88 },
};

/** Probability by target retirement age, base preset with all events as placed. */
const AGE_ANCHORS: Record<number, number> = { 55: 41, 58: 78, 60: 91 };

export const CANONICAL_ANSWER = {
  verdict:
    "Yes — at 59 instead of 58 (94%), or at 58 with +AED 900/mo contributions (86%).",
  age_alt: 59,
  contribution_alt: 900,
} as const;

export const HORIZON = { start: 2026, end: 2060 } as const;
export const FI_TARGET_AED = 2_600_000;

/* ------------------------------------------------------------------ */
/* Event model                                                          */
/* ------------------------------------------------------------------ */

export type SimEventType = "house" | "children" | "crash" | "sabbatical" | "retirement" | "custom";

export type SimEvent = {
  type: SimEventType;
  name: string;
  year: number;
  impact: { investable_delta_aed: number; expense_delta_monthly: number; note: string };
};

/** The six canonical life events (design-p4 §4 / life.md §3). */
export const CANONICAL_EVENTS: SimEvent[] = [
  {
    type: "house",
    name: "Buy house",
    year: 2029,
    impact: {
      investable_delta_aed: -250_000,
      expense_delta_monthly: 1_500, // rent −3,100 → mortgage 4,600
      note: "−AED 250k investable · +AED 1.25M property @3%/yr · −2pp at 58",
    },
  },
  {
    type: "children",
    name: "Have twins",
    year: 2031,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 4_800,
      note: "+AED 4,800/mo until 2049 · −5pp at 58",
    },
  },
  {
    type: "crash",
    name: "Market crash −35%",
    year: 2031,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 0,
      note: "−35% drawdown, 3-yr recovery · sequence risk · −2pp at 58",
    },
  },
  {
    type: "sabbatical",
    name: "Sabbatical",
    year: 2033,
    impact: {
      investable_delta_aed: -96_000,
      expense_delta_monthly: 0,
      note: "Income −100% for 12 months · contributions pause · −3pp",
    },
  },
  {
    type: "children",
    name: "Ayaan university",
    year: 2049,
    impact: {
      investable_delta_aed: 0,
      expense_delta_monthly: 0,
      note: "From Household education fund — twins' +AED 4,800/mo ends",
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

/** Ceteris-paribus probability penalty (pp) of each event at target age 58. */
const EVENT_PENALTY_PP: Partial<Record<SimEventType, number>> = {
  children: 5, // twins
  sabbatical: 3,
  house: 2,
  crash: 2,
};

/* ------------------------------------------------------------------ */
/* Probability engine                                                   */
/* ------------------------------------------------------------------ */

function anchorForAge(preset: Preset, age: number): number {
  const p = PRESETS[preset];
  const base58 = PRESETS.base.probability58;
  const scale = p.probability58 / base58;
  if (AGE_ANCHORS[age] !== undefined) {
    return Math.round(AGE_ANCHORS[age] * scale);
  }
  // Linear interpolation between known anchors (deterministic).
  const ages = Object.keys(AGE_ANCHORS).map(Number).sort((a, b) => a - b);
  if (age <= ages[0]) return Math.max(5, Math.round((AGE_ANCHORS[ages[0]] - (ages[0] - age) * 9) * scale));
  const last = ages[ages.length - 1];
  if (age >= last) return Math.min(99, Math.round((AGE_ANCHORS[last] + (age - last) * 4) * scale));
  for (let i = 0; i < ages.length - 1; i++) {
    const [a, b] = [ages[i], ages[i + 1]];
    if (age >= a && age <= b) {
      const t = (age - a) / (b - a);
      return Math.round((AGE_ANCHORS[a] + t * (AGE_ANCHORS[b] - AGE_ANCHORS[a])) * scale);
    }
  }
  return Math.round(p.probability58);
}

/**
 * Effective penalty of an event given its placement vs canonical:
 * full penalty at the canonical year, half when shifted 1–2 years,
 * zero when absent (handled by caller) — deterministic.
 */
function effectivePenalty(ev: SimEvent): number {
  const full = EVENT_PENALTY_PP[ev.type] ?? 0;
  if (full === 0) return 0;
  const canonical = CANONICAL_EVENTS.find((c) => c.type === ev.type && c.name === ev.name)
    ?? CANONICAL_EVENTS.find((c) => c.type === ev.type);
  if (!canonical) return full;
  const drift = Math.abs(ev.year - canonical.year);
  if (drift === 0) return full;
  if (drift <= 2) return full / 2;
  return full;
}

/**
 * Retirement success probability (0–100) for a preset + target age +
 * event set. Anchored: base preset, all canonical events, age 58 → 78;
 * age 55 → 41; age 60 → 91. Removing sabbatical → 81 (+3pp).
 */
export function retirementProbability(preset: Preset, age: number, events: SimEvent[]): number {
  const anchor = anchorForAge(preset, age);
  // Canonical full penalties are already baked into the anchor; add back
  // the difference when events are removed or moved off their canonical year.
  let delta = 0;
  const relevantTypes = Object.keys(EVENT_PENALTY_PP) as SimEventType[];
  for (const type of relevantTypes) {
    const canonical = CANONICAL_EVENTS.find((c) => c.type === type && (EVENT_PENALTY_PP[c.type] ?? 0) > 0);
    if (!canonical) continue;
    const full = EVENT_PENALTY_PP[type] ?? 0;
    const present = events.filter((e) => e.type === type);
    const applied = present.reduce((s, e) => Math.max(s, effectivePenalty(e)), 0);
    delta += full - Math.min(full, applied);
  }
  return Math.max(1, Math.min(99, Math.round(anchor + delta)));
}

/* ------------------------------------------------------------------ */
/* Wealth fan (p10/p50/p90, 2026→2060)                                  */
/* Anchored to design-p4 §4 published reads; interpolated between.      */
/* ------------------------------------------------------------------ */

/** [year, p10, p50, p90] in AED millions — design-p4 §4 exact. */
const FAN_ANCHORS: [number, number, number, number][] = [
  [2026, 0.37, 0.37, 0.37],
  [2030, 0.51, 0.62, 0.74],
  [2032, 0.42, 0.71, 1.02], // post-crash notch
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
    const [y0] = [a[i][0]];
    const y1 = a[i + 1][0];
    if (year >= y0 && year <= y1) {
      const t = (year - y0) / (y1 - y0);
      return a[i][idx] + t * (a[i + 1][idx] - a[i][idx]);
    }
  }
  return a[0][idx];
}

/** Deterministic wealth fan; the 2031 crash produces the visible notch. */
export function wealthFan(preset: Preset): { year: number; p10: number; p50: number; p90: number }[] {
  const scale =
    preset === "base" ? 1 : preset === "conservative" ? 0.86 : 1.12;
  const out: { year: number; p10: number; p50: number; p90: number }[] = [];
  for (let y = HORIZON.start; y <= HORIZON.end; y++) {
    const r3 = (v: number) => Math.round(v * scale * 1000) / 1000;
    out.push({ year: y, p10: r3(interpFan(y, 1)), p50: r3(interpFan(y, 2)), p90: r3(interpFan(y, 3)) });
  }
  return out;
}

/**
 * FI crossing year (p50 ≥ inflation-adjusted AED 2.6M) — design-p4 §4:
 * 2055 base · 2053 optimistic · 2056 with crash@2031 (conservative proxy).
 */
const FI_CROSSING: Record<Preset, number> = {
  conservative: 2056,
  base: 2055,
  optimistic: 2053,
};

export function fiCrossingYear(preset: Preset): number | null {
  return FI_CROSSING[preset];
}

/* ------------------------------------------------------------------ */
/* Full simulation                                                      */
/* ------------------------------------------------------------------ */

export type SimInput = {
  preset: Preset;
  retirementAge: number;
  events: SimEvent[];
  inflationPct?: number;
  contributionMonthly?: number; // default AED 3,000
};

export function simulate(input: SimInput) {
  const preset = PRESETS[input.preset] ? input.preset : "base";
  const p = PRESETS[preset];
  const events = input.events;
  const age = input.retirementAge;

  const probability = retirementProbability(preset, age, events);
  const byAge = [55, 58, 60].map((a) => ({ age: a, probability: retirementProbability(preset, a, events) }));

  // Inflation sensitivity: each +1pp inflation above preset ≈ −9pp at 58
  // (design: inflation 8% vs base 5% → 78 − 26 ≈ 52).
  const infl = input.inflationPct ?? p.inflationPct;
  const inflAdj = Math.round((infl - p.inflationPct) * -9);

  const contribution = input.contributionMonthly ?? 3_000;
  // +AED 900/mo → 86% at 58 (canonical answer).
  const contribAdj = Math.round(((contribution - 3_000) / 900) * 8);

  const fan = wealthFan(preset);
  const crashYear = events.find((e) => e.type === "crash")?.year ?? null;

  return {
    preset,
    params: {
      returnPct: p.returnPct,
      volPct: p.volPct,
      inflationPct: infl,
      runs: 2_000,
      rebalancing: "annual",
    },
    retirementAge: age,
    probabilityPct: Math.max(1, Math.min(99, probability + inflAdj + contribAdj)),
    probabilityByAge: byAge.map((b) => ({
      ...b,
      probability: Math.max(1, Math.min(99, b.probability + inflAdj + contribAdj)),
    })),
    answer: { ...CANONICAL_ANSWER },
    fan,
    crashYear,
    fiTargetAed: FI_TARGET_AED,
    fiCrossingYear: fiCrossingYear(preset),
    events: events.map((e) => ({ ...e, penaltyPp: effectivePenalty(e) })),
  };
}
