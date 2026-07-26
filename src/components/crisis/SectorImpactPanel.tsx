import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import SectionHeader from "@/components/SectionHeader";
import { EASE } from "@/components/portfolio/format";
import type { SectorImpact } from "./data";

const CRISIS_RED = "#A63A33";

export default function SectorImpactPanel({ impacts }: { impacts: SectorImpact[] }) {
  const sorted = [...impacts].sort((a, b) => a.pct - b.pct);
  const maxAbs = Math.max(...sorted.map((s) => Math.abs(s.pct)), 1);
  return (
    <div className="fm-card flex h-full flex-col p-5">
      <SectionHeader title="Where it would hurt" />
      <div className="mt-4 space-y-3">
        {sorted.map((s, i) => {
          const isGold = s.pct > 0;
          const isCash = s.sector === "Cash";
          const w = (Math.abs(s.pct) / maxAbs) * 100;
          return (
            <div key={s.sector}>
              <div className="flex items-baseline justify-between gap-2 text-[12px]">
                <p className="text-ink-100">{s.sector}</p>
                <div className="flex items-center gap-2">
                  {s.sector === "US Tech" && (s.weightPct ?? 0) > 25 && (
                    <span className="rounded border border-amber/40 bg-amber/10 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-amber">
                      over limit
                    </span>
                  )}
                  {isCash && (
                    <span className="text-[10px] italic text-ink-500">the ballast</span>
                  )}
                  <span
                    className="font-mono tabular-nums"
                    style={{ color: isGold ? "#3DDC97" : isCash ? "#6B7484" : "#F0655A" }}
                  >
                    {s.pct > 0 ? "+" : s.pct === 0 ? "" : "−"}
                    {Math.abs(s.pct).toFixed(1)}%
                  </span>
                  <span className="w-10 text-right font-mono text-[11px] tabular-nums text-ink-500">
                    {s.weightPct ?? 0}%
                  </span>
                </div>
              </div>
              <div className="mt-1 h-[6px] overflow-hidden rounded-full bg-ink-800">
                {isCash ? (
                  <div className="h-full w-full border-b border-dashed border-ink-500/40" />
                ) : (
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: isGold ? "#3DDC97" : CRISIS_RED }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.max(w, 2)}%` }}
                    viewport={{ once: true, margin: "-10% 0px" }}
                    transition={{
                      duration: 0.8,
                      delay: i * 0.06,
                      ease: isGold ? [0.34, 1.56, 0.64, 1] : EASE,
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-auto pt-4 text-[12px] italic leading-relaxed text-ink-500">
        Sector proxies mapped from your current holdings; correlation spikes to ~0.9 assumed
        during crisis weeks.
      </p>
    </div>
  );
}
