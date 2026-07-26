import { useState } from "react";
import { motion } from "framer-motion";
import ChangePill from "@/components/ChangePill";
import { useCountUp } from "./useCountUp";
import type { ComparisonData } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface Props {
  data: ComparisonData;
  /** "inception" (14.2/18.9/4.7) or "ytd" (6.1/8.3/2.2) — recomputed by parent tabs */
  period?: "inception" | "ytd";
}

/**
 * The Settlement — paper document band: You vs AI Shadow with the brass gap dial.
 * Gap is always brass, never green ("Not a scoreboard — an audit").
 */
export default function ComparisonHeader({ data, period = "inception" }: Props) {
  const [tipOpen, setTipOpen] = useState(false);

  const userPct = period === "ytd" ? data.ytd.userReturnPct : data.user_return_pct;
  const aiPct = period === "ytd" ? data.ytd.aiReturnPct : data.ai_return_pct;
  const gapPp = period === "ytd" ? data.ytd.gapPp : data.gap_pp;
  const gapAed = period === "ytd" ? Math.round((data.gap_aed * data.ytd.gapPp) / data.gap_pp) : data.gap_aed;

  const userTween = useCountUp(userPct, 900);
  const aiTween = useCountUp(aiPct, 900);
  const gapTween = useCountUp(gapPp, 800);

  // Gap dial ring geometry (96px)
  const R = 40;
  const C = 2 * Math.PI * R;
  const frac = Math.min(1, Math.abs(gapPp) / 10); // scale: 10pp = full ring

  const scrollToAttribution = () => {
    document.getElementById("shadow-attribution")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTipOpen(false);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="rounded-[14px] bg-paper p-7 shadow-card lg:px-8"
      aria-label="Settlement statement — you vs AI shadow"
    >
      <div className="grid items-center gap-8 md:grid-cols-[1fr_auto_1fr]">
        {/* YOU */}
        <div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-[#6B7280]">You</p>
          <p className="mt-1 font-serif text-[48px] leading-none tracking-[-0.02em] text-[#1A1A1A]">
            +{userTween}%
          </p>
          <p className="mt-2 font-mono text-[12px] tabular-nums text-[#6B7280]">
            AED {data.portfolio_aed.toLocaleString("en-US")} portfolio · since {data.since_label}
          </p>
          <div className="mt-3">
            <ChangePill value={data.ytd.userReturnPct} suffix="YTD" />
          </div>
        </div>

        {/* GAP DIAL */}
        <div className="relative flex flex-col items-center text-center">
          <button
            type="button"
            onMouseEnter={() => setTipOpen(true)}
            onMouseLeave={() => setTipOpen(false)}
            onFocus={() => setTipOpen(true)}
            onBlur={() => setTipOpen(false)}
            className="relative block h-24 w-24"
            aria-label={`Gap dial — AI ahead by ${gapPp} percentage points`}
          >
            <svg width="96" height="96" viewBox="0 0 96 96">
              <circle cx="48" cy="48" r={R} fill="none" stroke="#E4DED2" strokeWidth="6" />
              <motion.circle
                cx="48"
                cy="48"
                r={R}
                fill="none"
                stroke="#C9A45C"
                strokeWidth="6"
                strokeLinecap="round"
                transform="rotate(-90 48 48)"
                strokeDasharray={C}
                initial={{ strokeDashoffset: C }}
                animate={{ strokeDashoffset: C * (1 - frac) }}
                transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-[22px] font-semibold tabular-nums text-[#1A1A1A]">
                +{gapTween}pp
              </span>
            </span>
          </button>
          <p className="mt-1 text-[12px] text-[#6B7280]">AI ahead</p>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 1.0, ease: EASE }}
            className="mt-2 max-w-[220px] text-[12px] leading-snug text-[#4B5563]"
          >
            ≈ AED {gapAed.toLocaleString("en-US")} had every recommendation been followed
          </motion.p>
          <p className="mt-1.5 text-[12px] italic text-[#6B7280]">Not a scoreboard — an audit.</p>

          {/* tooltip */}
          {tipOpen && (
            <div className="absolute -top-16 left-1/2 z-20 w-64 -translate-x-1/2 rounded-lg border border-hairline bg-ink-900 p-3 text-left shadow-lg">
              <p className="text-[12px] leading-snug text-ink-400">
                Gap = shadow return − your return, same period, same base.{" "}
                <button onClick={scrollToAttribution} className="font-medium text-confidence-blue hover:underline">
                  Attribution below
                </button>
              </p>
            </div>
          )}
        </div>

        {/* AI SHADOW */}
        <div className="md:text-right">
          <p className="text-[12px] uppercase tracking-[0.14em] text-[#6B7280]">AI Shadow</p>
          <p className="mt-1 font-serif text-[48px] leading-none tracking-[-0.02em] text-[#1A1A1A]">
            +{aiTween}%
          </p>
          <p className="mt-2 font-mono text-[12px] tabular-nums text-[#6B7280]">
            AED {data.virtual_value_aed.toLocaleString("en-US")} virtual · {data.trades_executed} executed
            recommendations
          </p>
          <div className="mt-3 md:flex md:justify-end">
            <ChangePill value={data.ytd.aiReturnPct} suffix="YTD" />
          </div>
        </div>
      </div>
    </motion.section>
  );
}
