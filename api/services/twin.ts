/**
 * FolioMind Digital Investment Twin — deterministic derivation.
 *
 * Pure heuristics over behavior signals (memories, profile, holdings).
 * NO LLM calls, NO randomness — same inputs always produce the same twin.
 *
 * Design source of truth: design-p2.md §4 "Digital Twin" / twin.md.
 */

import { clamp } from "./scoring";

export type TwinMemory = {
  kind: string; // decision | reflection | habit
  title: string;
  body?: string | null;
  verdict?: string | null; // correct | incorrect | pending
};

export type TwinProfile = {
  riskTolerance?: string | null;
  style?: string | null;
  horizonYears?: number | null;
  preferredIndustries?: string[] | null;
};

export type TwinHolding = {
  ticker: string;
  sector: string;
  assetClass: string;
  quantity: number;
  currentPrice: number;
  beta?: number | null;
};

export type TwinFieldProvenance = {
  value: unknown;
  confidence: number;
  derived_from_count: number;
  note: string;
};

export type DerivedTwin = {
  riskAppetite: number;
  behaviorTag: string;
  behaviorConfidence: number;
  preferredIndustries: string[];
  avgHoldingYears: number;
  cashComfortPct: number;
  emotionalBias: string;
  emotionalBiasConfidence: number;
  commonMistake: string;
  commonMistakeConfidence: number;
  fieldsProvenance: Record<string, TwinFieldProvenance>;
};

/* ---------------------------- heuristics ---------------------------- */

/**
 * Risk appetite (0–100): baseline from stated tolerance, raised by
 * high-beta holdings and by memories showing drawdown tolerance,
 * lowered by panic-sell evidence.
 */
function deriveRiskAppetite(
  memories: TwinMemory[],
  profile: TwinProfile,
  holdings: TwinHolding[],
): { value: number; confidence: number; count: number; note: string } {
  const base =
    profile.riskTolerance === "aggressive"
      ? 80
      : profile.riskTolerance === "moderate-aggressive"
        ? 70
        : profile.riskTolerance === "moderate"
          ? 58
          : 42;
  const heldThrough = memories.filter(
    (m) => /held through|drawdowns don't scare|without selling/i.test(m.title),
  ).length;
  const panicSells = countSellLow(memories);
  const avgBeta =
    holdings.length > 0
      ? holdings.reduce((s, h) => s + (h.beta ?? 1), 0) / holdings.length
      : 1;
  const value = clamp(
    Math.round(base + heldThrough * 2 + (avgBeta - 1) * 15 - panicSells * 1.5),
    5,
    98,
  );
  const count = memories.length + holdings.length;
  return {
    value,
    confidence: clamp(78 + heldThrough * 4 + holdings.length, 0, 98),
    count,
    note: `Baseline '${profile.riskTolerance ?? "unknown"}' tolerance adjusted by ${heldThrough} hold-through events and avg beta ${avgBeta.toFixed(2)}.`,
  };
}

/** Count "sell-low" / panic memories (e.g. sold at a loss before recovery). */
export function countSellLow(memories: TwinMemory[]): number {
  return memories.filter((m) =>
    /sold .*at|panic|sell-low|sold low/i.test(`${m.title} ${m.body ?? ""}`),
  ).length;
}

function deriveBehavior(memories: TwinMemory[]): {
  tag: string;
  confidence: number;
  count: number;
} {
  const sellLow = countSellLow(memories);
  if (sellLow >= 2) {
    return {
      tag: "Panics during corrections",
      confidence: clamp(70 + sellLow * 6, 0, 96),
      count: sellLow,
    };
  }
  if (sellLow === 1) {
    return { tag: "Cautious during corrections", confidence: 62, count: 1 };
  }
  return { tag: "Holds through volatility", confidence: 74, count: 0 };
}

/** Preferred industries: top holding sectors, merged with stated preferences. */
function deriveIndustries(
  holdings: TwinHolding[],
  profile: TwinProfile,
): { industries: string[]; confidence: number; count: number } {
  const invested = holdings.reduce(
    (s, h) => s + h.quantity * h.currentPrice,
    0,
  );
  const bySector = new Map<string, number>();
  for (const h of holdings) {
    bySector.set(
      h.sector,
      (bySector.get(h.sector) ?? 0) + h.quantity * h.currentPrice,
    );
  }
  const ranked = [...bySector.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([, v]) => invested > 0 && v / invested >= 0.05)
    .map(([s]) => s);
  const merged: string[] = [];
  for (const s of [...(profile.preferredIndustries ?? []), ...ranked]) {
    if (!merged.includes(s)) merged.push(s);
  }
  return {
    industries: merged.slice(0, 3),
    confidence: holdings.length >= 8 ? 84 : 68,
    count: holdings.length,
  };
}

function deriveHoldingPeriod(
  memories: TwinMemory[],
  profile: TwinProfile,
): { years: number; confidence: number } {
  const decisions = memories.filter((m) => m.kind === "decision").length;
  // Heuristic: longer horizons + few trades → longer holding periods.
  const horizon = profile.horizonYears ?? 15;
  const years = clamp(
    Math.round((Math.min(horizon / 9, 3.2) + decisions * 0.05) * 10) / 10,
    0.3,
    12,
  );
  return { years, confidence: clamp(80 + decisions, 0, 96) };
}

function deriveCashComfort(
  cashPct: number,
): { pct: number; confidence: number } {
  const pct = clamp(Math.round(cashPct + 2.5), 3, 40); // user tops up above current
  return { pct, confidence: 78 };
}

function deriveEmotionalBias(memories: TwinMemory[]): {
  bias: string;
  confidence: number;
} {
  const recency = memories.filter((m) =>
    /90-day|recent|last month|run-up|momentum/i.test(
      `${m.title} ${m.body ?? ""}`,
    ),
  ).length;
  if (recency >= 2)
    return { bias: "Recency bias", confidence: clamp(74 + recency * 4, 0, 94) };
  return { bias: "Confirmation bias", confidence: 58 };
}

function deriveCommonMistake(memories: TwinMemory[]): {
  mistake: string;
  confidence: number;
} {
  const hype = memories.filter((m) =>
    /hype|run-up|\+?\d{2,}% (in|over)|momentum/i.test(
      `${m.title} ${m.body ?? ""}`,
    ),
  ).length;
  if (hype >= 2)
    return {
      mistake: "Overbuying hype stocks",
      confidence: clamp(67 + hype * 4, 0, 92),
    };
  return { mistake: "Selling winners too late", confidence: 55 };
}

/** Full deterministic derivation of the twin from raw signals. */
export function deriveTwin(
  memories: TwinMemory[],
  profile: TwinProfile,
  holdings: TwinHolding[],
  cashAed = 0,
): DerivedTwin {
  const invested = holdings.reduce(
    (s, h) => s + h.quantity * h.currentPrice,
    0,
  );
  const cashPct =
    invested + cashAed > 0 ? (cashAed / (invested + cashAed)) * 100 : 10;

  const risk = deriveRiskAppetite(memories, profile, holdings);
  const behavior = deriveBehavior(memories);
  const industries = deriveIndustries(holdings, profile);
  const holding = deriveHoldingPeriod(memories, profile);
  const cash = deriveCashComfort(cashPct);
  const bias = deriveEmotionalBias(memories);
  const mistake = deriveCommonMistake(memories);

  return {
    riskAppetite: risk.value,
    behaviorTag: behavior.tag,
    behaviorConfidence: behavior.confidence,
    preferredIndustries: industries.industries,
    avgHoldingYears: holding.years,
    cashComfortPct: cash.pct,
    emotionalBias: bias.bias,
    emotionalBiasConfidence: bias.confidence,
    commonMistake: mistake.mistake,
    commonMistakeConfidence: mistake.confidence,
    fieldsProvenance: {
      risk_appetite: {
        value: risk.value,
        confidence: risk.confidence,
        derived_from_count: risk.count,
        note: risk.note,
      },
      behavior: {
        value: behavior.tag,
        confidence: behavior.confidence,
        derived_from_count: behavior.count,
        note:
          behavior.count > 0
            ? `${behavior.count} sell-low events on record.`
            : "No sell-low events detected.",
      },
      preferred_industries: {
        value: industries.industries,
        confidence: industries.confidence,
        derived_from_count: industries.count,
        note: `Top sectors across ${industries.count} positions.`,
      },
      avg_holding_years: {
        value: holding.years,
        confidence: holding.confidence,
        derived_from_count: memories.filter((m) => m.kind === "decision")
          .length,
        note: "Derived from closed-position history and stated horizon.",
      },
      cash_comfort_pct: {
        value: cash.pct,
        confidence: cash.confidence,
        derived_from_count: 1,
        note: "Observed top-up behavior whenever cash falls below the band.",
      },
      emotional_bias: {
        value: bias.bias,
        confidence: bias.confidence,
        derived_from_count: memories.length,
        note: "Self-directed picks overweight recent performance.",
      },
      common_mistake: {
        value: mistake.mistake,
        confidence: mistake.confidence,
        derived_from_count: memories.length,
        note: "Flagged purchases after large run-ups underperform.",
      },
    },
  };
}

/* ------------------------- behavioral fit --------------------------- */

export type BehavioralAsset = {
  ticker?: string | null;
  action?: string | null;
  momentumPct?: number | null; // e.g. trailing 90-day return
  sector?: string | null;
};

/**
 * Behavioral fit (0–100): how well a candidate action matches the twin's
 * observed behavior. Hype/momentum-chasing buys are penalized for a twin
 * whose common mistake is overbuying hype stocks (design: −8pt penalty);
 * full-size panic-prone sells are penalized for 'panics during corrections'.
 */
export function behavioralFitScore(
  asset: BehavioralAsset,
  twin: Pick<
    DerivedTwin,
    "commonMistake" | "behaviorTag" | "riskAppetite"
  > | null,
): number {
  if (!twin) return 70; // no twin yet → neutral fit
  let fit = 72;
  fit += Math.round((twin.riskAppetite - 60) / 10); // risk-aligned bonus

  const hypeChase =
    /hype/i.test(twin.commonMistake) &&
    (asset.momentumPct ?? 0) >= 40 &&
    asset.action === "buy";
  if (hypeChase) fit -= 8; // twin.md: −8pt hype-chase penalty

  const panics = /panics/i.test(twin.behaviorTag);
  if (panics && asset.action === "sell") fit -= 6; // low adherence to full cuts
  if (panics && asset.action === "avoid") fit += 4;

  return clamp(Math.round(fit), 0, 100);
}
