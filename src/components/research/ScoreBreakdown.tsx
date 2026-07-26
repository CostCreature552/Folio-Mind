import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import type { ScoreComponent } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface Props {
  components: ScoreComponent[];
  composite: number;
}

/** Animated weighted score breakdown bars with hover tooltips. */
export default function ScoreBreakdown({ components, composite }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div ref={ref} className="space-y-3">
      {components.map((c, i) => {
        const low = c.value < 65;
        const color = low ? "#E8B64C" : "#C9A45C";
        return (
          <div
            key={c.label}
            className="group relative"
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-[13px] text-ink-400">
                {c.label}
                <span className="rounded-full border border-hairline px-1.5 py-px font-mono text-[10px] tabular-nums text-ink-500">
                  {c.weight}%
                </span>
              </span>
              <span className="font-mono text-[13px] font-medium tabular-nums" style={{ color }}>
                {c.value}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
                initial={{ width: 0 }}
                animate={inView ? { width: `${c.value}%` } : {}}
                transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
              />
            </div>
            <AnimatePresence>
              {hovered === i && c.metrics && c.metrics.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-72 rounded-lg border border-ink-700 bg-ink-800 p-3 shadow-lg"
                >
                  <p className="mb-1 font-mono text-[11px] text-brass">
                    {c.label} {c.value} — supporting metrics
                  </p>
                  {c.metrics.map((m) => (
                    <p key={m} className="text-[12px] leading-relaxed text-ink-400">
                      · {m}
                    </p>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
      <div className="border-t border-hairline pt-3 text-right font-mono text-[12px] tabular-nums text-ink-500">
        Σ weighted = <span className="text-brass">{composite}</span> / 100
      </div>
    </div>
  );
}
