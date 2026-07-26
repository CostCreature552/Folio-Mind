import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { SnapshotRow } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface Props {
  s: SnapshotRow;
  index?: number;
  selected?: boolean;
  /** e.g. best month (brass border) / shared loss (both bars red) */
  highlight?: "best" | "shared_loss" | null;
  onSelect?: (month: string) => void;
}

function monthLabel(ym: string): string {
  const d = new Date(`${ym}-01T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

/**
 * Month-by-month comparison card: two mini numbers, diverging bar pair,
 * running gap (brass, never green). Click filters the trade feed.
 */
export default function MonthlySnapshotCard({ s, index = 0, selected = false, highlight = null, onSelect }: Props) {
  const maxAbs = 4.5;
  const barH = (v: number) => Math.max(2, (Math.abs(v) / maxAbs) * 28);

  return (
    <motion.button
      type="button"
      onClick={() => onSelect?.(s.month)}
      title={s.story ?? `${monthLabel(s.month)} — You ${signed(s.userReturnPct)}% · AI ${signed(s.aiReturnPct)}%`}
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-5%" }}
      transition={{ duration: 0.35, delay: index * 0.03, ease: EASE }}
      className={cn(
        "fm-card group p-3 text-left transition-colors",
        highlight === "best" && "border-brass/60",
        selected && "border-brass ring-1 ring-brass/40",
        onSelect && "hover:border-ink-700"
      )}
    >
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[12px] tabular-nums text-ink-400">{monthLabel(s.month)}</span>
        <span className="font-mono text-[11px] tabular-nums text-brass">
          gap +{s.gapPp.toFixed(1)}pp
        </span>
      </div>

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="space-y-0.5">
          <p className={cn("font-mono text-[13px] tabular-nums", s.userReturnPct >= 0 ? "text-signal-up" : "text-signal-down")}>
            You {signed(s.userReturnPct)}%
          </p>
          <p className={cn("font-mono text-[13px] tabular-nums", s.aiReturnPct >= 0 ? "text-signal-up" : "text-signal-down")}>
            AI&nbsp;&nbsp;{signed(s.aiReturnPct)}%
          </p>
        </div>
        {/* diverging bar pair */}
        <div className="flex h-8 items-end gap-1">
          <span
            className={cn("w-[3px] rounded-full", highlight === "shared_loss" || s.userReturnPct < 0 ? "bg-signal-down/70" : "bg-ink-100")}
            style={{ height: barH(s.userReturnPct) }}
          />
          <span
            className={cn("w-[3px] rounded-full", highlight === "shared_loss" || s.aiReturnPct < 0 ? "bg-signal-down/70" : "bg-brass-soft")}
            style={{ height: barH(s.aiReturnPct) }}
          />
        </div>
      </div>

      {highlight === "best" && (
        <p className="mt-2 text-[11px] text-brass">AI best month +4.2% — semis rally</p>
      )}
      {highlight === "shared_loss" && (
        <p className="mt-2 text-[11px] text-ink-500">both −3.8% — shared drawdown</p>
      )}
    </motion.button>
  );
}

function signed(v: number): string {
  return `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
}
