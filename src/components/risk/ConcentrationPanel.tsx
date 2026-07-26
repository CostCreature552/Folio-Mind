import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE } from "@/components/portfolio/format";

export interface ConcentrationItem {
  label: string;
  pct: number;
  limitPct: number | null;
  note?: string;
}

export default function ConcentrationPanel({ items }: { items: ConcentrationItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });

  return (
    <div ref={ref} className="fm-card h-full p-5">
      <p className="fm-eyebrow mb-4">Concentration vs policy</p>
      <div className="space-y-5">
        {items.map((it, i) => {
          const over = it.limitPct !== null && it.pct > it.limitPct;
          const max = Math.max(it.pct, it.limitPct ?? 0) * 1.25;
          return (
            <div key={it.label}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-[13px] text-ink-400">{it.label}</span>
                <span className="font-mono text-[12px] tabular-nums">
                  <span className={cn(over ? "text-signal-down" : "text-ink-100")}>{it.pct}%</span>
                  {it.limitPct !== null && (
                    <span className="text-ink-500"> / {it.limitPct}%</span>
                  )}
                  {it.limitPct === null && <span className="text-ink-500"> · no limit</span>}
                </span>
              </div>
              <div className="relative h-2.5 overflow-visible rounded-full bg-ink-800">
                <motion.div
                  className="h-2.5 rounded-l-full"
                  style={{ background: over ? "#8A744A" : "#C9A45C" }}
                  initial={{ width: 0 }}
                  animate={inView ? { width: `${(Math.min(it.pct, it.limitPct ?? it.pct) / max) * 100}%` } : {}}
                  transition={{ duration: 0.8, delay: i * 0.08, ease: EASE }}
                />
                {over && it.limitPct !== null && (
                  <motion.div
                    className="absolute top-0 h-2.5 rounded-r-full bg-signal-down"
                    style={{ left: `${(it.limitPct / max) * 100}%` }}
                    initial={{ width: 0, opacity: 0 }}
                    animate={
                      inView
                        ? { width: `${((it.pct - it.limitPct) / max) * 100}%`, opacity: [0, 1, 0.4, 1] }
                        : {}
                    }
                    transition={{ duration: 0.6, delay: 0.7 + i * 0.08, ease: EASE }}
                  />
                )}
                {it.limitPct !== null && (
                  <motion.span
                    className="absolute -top-1 h-[18px] border-l border-dashed border-signal-down/80"
                    style={{ left: `${(it.limitPct / max) * 100}%` }}
                    initial={{ opacity: 0 }}
                    animate={inView ? { opacity: 1 } : {}}
                    transition={{ duration: 0.2, delay: 0.9 + i * 0.08 }}
                  />
                )}
              </div>
              {it.note && <p className="mt-1 text-[12px] text-ink-500">{it.note}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
