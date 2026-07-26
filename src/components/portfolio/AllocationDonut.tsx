import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { EASE } from "./format";

export interface DonutSlice {
  key: string;
  pct: number;
}

const COLORS = ["#C9A45C", "#8A744A", "#5B8DEF", "#3DDC97", "#9AA3B2", "#E8B64C", "#F0655A"];

/** Allocation donut with staggered segment sweep + center count-up. */
export default function AllocationDonut({
  slices,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [count, setCount] = useState(0);

  const total = slices.reduce((s, x) => s + x.pct, 0) || 1;
  const size = 200;
  const stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    if (!inView) return;
    const target = parseInt(centerLabel, 10);
    if (Number.isNaN(target)) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      setCount(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, centerLabel]);

  let acc = 0;
  return (
    <div ref={ref} className="fm-card flex h-full flex-col p-5">
      <p className="fm-eyebrow mb-4">Allocation</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-5">
        <div className="relative" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            {slices.map((s, i) => {
              const frac = s.pct / total;
              const dash = frac * c;
              const offset = -(acc / total) * c;
              acc += s.pct;
              return (
                <motion.circle
                  key={s.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={COLORS[i % COLORS.length]}
                  strokeWidth={stroke}
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={offset}
                  initial={{ opacity: 0 }}
                  animate={inView ? { opacity: 1 } : {}}
                  transition={{ duration: 0.5, delay: i * 0.12, ease: EASE }}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-serif text-[34px] leading-none text-ink-100 tabular-nums">
              {count}
            </span>
            <span className="mt-1 text-[12px] text-ink-500">positions</span>
          </div>
        </div>
        <ul className="w-full space-y-1.5">
          {slices.map((s, i) => (
            <li key={s.key} className="flex items-center justify-between text-[13px]">
              <span className="flex items-center gap-2 text-ink-400">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: COLORS[i % COLORS.length] }}
                />
                {s.key}
              </span>
              <span className="font-mono tabular-nums text-ink-100">{s.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
