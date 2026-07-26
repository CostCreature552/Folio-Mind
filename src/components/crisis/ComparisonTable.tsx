import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import SectionHeader from "@/components/SectionHeader";
import { EASE } from "@/components/portfolio/format";
import type { ScenarioMeta } from "./data";

export default function ComparisonTable({
  scenarios,
  selectedKey,
  onSelect,
}: {
  scenarios: ScenarioMeta[];
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const sorted = [...scenarios].sort((a, b) => a.portfolioDrawdownPct - b.portfolioDrawdownPct);
  const maxAbs = Math.max(...sorted.map((s) => Math.abs(s.portfolioDrawdownPct)), 1);
  return (
    <div>
      <SectionHeader title="All six, side by side" />
      <div className="fm-card overflow-x-auto">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead>
            <tr className="border-b border-hairline">
              {[
                "Scenario",
                "Portfolio DD",
                "SPX DD",
                "Δ vs index",
                "Recovery",
                "Worst sleeve",
                "With-committee DD",
                "",
              ].map((h, i) => (
                <th
                  key={h || "select"}
                  className={cn(
                    "h-11 px-4 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500",
                    i === 0 ? "text-left" : i === 7 ? "text-right" : "text-right"
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, i) => {
              const delta = s.portfolioDrawdownPct - s.benchmarkDrawdownPct;
              const better = delta >= 0;
              return (
                <motion.tr
                  key={s.key}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-10% 0px" }}
                  transition={{ duration: 0.4, delay: i * 0.04, ease: EASE }}
                  className={cn(
                    "h-12 border-b border-hairline/60 transition-colors hover:bg-ink-800",
                    s.key === selectedKey && "bg-ink-800/60",
                    s.worstForYou && "border-l-2 border-l-amber bg-amber/[0.03]"
                  )}
                >
                  <td className="px-4 font-medium text-ink-100">
                    {s.name}
                    {s.worstForYou && (
                      <span className="ml-2 text-[11px] text-amber">
                        Most damaging — 34% US Tech; committee would cap at 27%
                      </span>
                    )}
                    {s.key === "inflation_1970s" && (
                      <span className="ml-2 text-[11px] text-ink-500">(real)</span>
                    )}
                  </td>
                  <td className="relative px-4 text-right font-mono tabular-nums text-signal-down">
                    <motion.span
                      className="absolute inset-y-2 right-2 -z-0 rounded"
                      style={{ background: "rgba(166,58,51,0.14)" }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${(Math.abs(s.portfolioDrawdownPct) / maxAbs) * 90}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: i * 0.04, ease: EASE }}
                    />
                    <span className="relative">{s.portfolioDrawdownPct.toFixed(1)}%</span>
                  </td>
                  <td className="relative px-4 text-right font-mono tabular-nums text-ink-400">
                    {s.benchmarkDrawdownPct.toFixed(1)}%
                  </td>
                  <td className="relative px-4 text-right">
                    <span
                      className={cn(
                        "inline-block rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums",
                        better
                          ? "border-signal-up/25 bg-signal-up/10 text-signal-up"
                          : "border-signal-down/25 bg-signal-down/10 text-signal-down"
                      )}
                    >
                      {better ? "+" : "−"}
                      {Math.abs(delta).toFixed(1)}pp
                    </span>
                  </td>
                  <td className="relative px-4 text-right font-mono tabular-nums text-ink-400">
                    {s.recoveryMonths} mo
                  </td>
                  <td className="relative px-4 text-right text-[12px] text-ink-400">
                    {s.worstSector
                      ? `${s.worstSector.sector} ${s.worstSector.pct.toFixed(0)}%`
                      : "—"}
                  </td>
                  <td className="relative px-4 text-right font-mono tabular-nums text-brass">
                    {s.committeeDrawdownPct.toFixed(1)}%
                  </td>
                  <td className="relative px-4 text-right">
                    <button
                      onClick={() => onSelect(s.key)}
                      className={cn(
                        "rounded-md border px-3 py-1 text-[12px] font-medium transition-colors",
                        s.key === selectedKey
                          ? "border-brass/50 text-brass"
                          : "border-ink-700 text-ink-400 hover:border-brass/40 hover:text-brass"
                      )}
                    >
                      {s.key === selectedKey ? "Loaded" : "Select"}
                    </button>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
