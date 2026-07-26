import { memo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Sparkline from "@/components/Sparkline";
import { EASE } from "@/components/portfolio/format";
import type { ScenarioMeta } from "./data";
import { sparkFor } from "./data";

interface ScenarioCardProps {
  scenario: ScenarioMeta;
  selected: boolean;
  index: number;
  onSelect: (key: string) => void;
}

const CRISIS_RED = "#A63A33";

/** Crisis scenario selector card (design-p2 §3.8). */
function ScenarioCard({ scenario: s, selected, index, onSelect }: ScenarioCardProps) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(s.key)}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: EASE }}
      className={cn(
        "relative min-h-[140px] w-full shrink-0 snap-start overflow-hidden rounded-[14px] border p-4 text-left transition-colors duration-200",
        "min-w-[220px] sm:min-w-0",
        selected
          ? "border-brass bg-ink-800"
          : "border-hairline bg-ink-900 hover:border-ink-700"
      )}
    >
      {/* brass top rail on select */}
      <motion.span
        className="absolute inset-x-0 top-0 h-[2px] bg-brass"
        initial={false}
        animate={{ scaleX: selected ? 1 : 0, opacity: selected ? 1 : 0 }}
        style={{ transformOrigin: "left" }}
        transition={{ duration: 0.25, ease: EASE }}
      />
      {s.worstForYou && (
        <span className="absolute right-3 top-3 rounded-md border border-amber/40 bg-amber/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-amber">
          Worst for you
        </span>
      )}
      <p className="pr-16 text-[15px] font-semibold leading-snug text-ink-100">{s.name}</p>
      <p className="mt-1 font-mono text-[11px] tracking-wide text-ink-500">{s.period}</p>
      <div className="mt-2 flex items-center gap-2">
        <span
          className="rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums"
          style={{
            color: "#F0655A",
            borderColor: "rgba(240,101,90,0.25)",
            background: "rgba(240,101,90,0.08)",
          }}
        >
          SPX {s.benchmarkDrawdownPct.toFixed(1)}%
        </span>
        {s.key === "inflation_1970s" && (
          <span className="rounded-full border border-ink-700 px-2 py-0.5 text-[10px] text-ink-400">
            real returns
          </span>
        )}
      </div>
      <div className="mt-3 h-[44px]">
        <Sparkline
          key={`${s.key}-${selected}`}
          data={sparkFor(s.key, s.portfolioDrawdownPct)}
          width={168}
          height={44}
          stroke={selected ? CRISIS_RED : "#6B7484"}
          className="w-full"
          drawOnView={selected}
        />
      </div>
    </motion.button>
  );
}

export default memo(ScenarioCard);
