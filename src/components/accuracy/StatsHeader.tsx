import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import type { AccuracyStatsLike } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/** Count-up number, 900ms, triggered on viewport entry. */
function CountUp({ value, prefix = "", suffix = "", delay = 0 }: { value: number; prefix?: string; suffix?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * Math.abs(value)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, delay]);
  return (
    <span ref={ref}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

/** Streak dots — 7 green dots, the last pulses gently. */
function StreakDots() {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: 7 }).map((_, i) => (
        <motion.span
          key={i}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.25, delay: i * 0.06 }}
          className={cn("h-2 w-2 rounded-full bg-signal-up", i === 6 && "animate-pulse")}
        />
      ))}
    </div>
  );
}

/** Stats header band: title, streak, 5 stat cells, by-asset-class mini bars. */
export default function StatsHeader({ stats }: { stats: AccuracyStatsLike }) {
  const cells = [
    { value: stats.overallAccuracy, suffix: "%", label: "Overall accuracy", sub: `${stats.resolved} of ${stats.total} resolved`, color: "text-brass" },
    { value: stats.acceptedAccuracy, suffix: "%", label: "When accepted", sub: `36/${stats.acceptedResolved}`, color: "text-signal-up" },
    { value: stats.declinedButRight, suffix: "%", label: "Declined-but-right", sub: `16 of ${stats.declinedResolved} declines would have been correct`, color: "text-amber" },
    { value: stats.calibrationGapPp, prefix: "−", suffix: "pp", label: "Calibration gap", sub: "predicted 76% vs realized 74%", color: "text-confidence-blue" },
    { value: stats.total, label: "Recommendations", sub: "12-month window · 41 accepted · 23 declined", color: "text-ink-100" },
  ];

  return (
    <div className="fm-card p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }}>
          <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Committee Track Record</h1>
          <p className="mt-1 text-[14px] text-ink-400">
            Every recommendation. Checked at 3, 6, and 12 months. Scored in the open.
          </p>
        </motion.div>
        <div className="flex flex-col items-end gap-2">
          <StreakDots />
          <span className="text-[12px] text-ink-500">7 consecutive correct</span>
        </div>
      </div>

      {/* 5 stat cells */}
      <div className="mt-7 grid grid-cols-2 gap-y-6 md:grid-cols-5 md:divide-x md:divide-hairline">
        {cells.map((c, i) => (
          <div key={c.label} className={cn("md:px-5", i === 0 && "md:pl-0")}>
            <p className={cn("font-mono text-[32px] font-medium tabular-nums leading-none", c.color)}>
              <CountUp value={c.value} prefix={c.prefix ?? ""} suffix={c.suffix ?? ""} delay={i * 80} />
            </p>
            <p className="mt-2 text-[12px] uppercase tracking-[0.12em] text-ink-500">{c.label}</p>
            <p className="mt-1 text-[12px] text-ink-500">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* By asset class strip */}
      <AssetStrip rows={stats.byAssetClass} />
    </div>
  );
}

function AssetStrip({ rows }: { rows: AccuracyStatsLike["byAssetClass"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  return (
    <div ref={ref} className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-hairline pt-5">
      <span className="text-[12px] uppercase tracking-[0.12em] text-ink-500">By asset class</span>
      {rows.map((r, i) => (
        <div key={r.assetClass} className="flex items-center gap-2">
          <span className="text-[12px] text-ink-400">{r.assetClass}</span>
          {r.accuracy == null ? (
            <span className="font-mono text-[11px] tabular-nums text-ink-500">- - not covered</span>
          ) : (
            <>
              <span className="relative h-[6px] w-[60px] overflow-hidden rounded-full bg-ink-700">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-brass"
                  initial={{ width: 0 }}
                  animate={inView ? { width: `${r.accuracy}%` } : {}}
                  transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
                />
              </span>
              <span className="font-mono text-[11px] tabular-nums text-brass">{r.accuracy}%</span>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
