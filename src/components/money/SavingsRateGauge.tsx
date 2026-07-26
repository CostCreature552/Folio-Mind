import { motion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/**
 * SavingsRateGauge (design-p4 §3.12) — compact semicircular dial.
 * Brass arc to current savings rate, teal needle tick at the 40% target,
 * ink-700 gap segment between current and target.
 */
export default function SavingsRateGauge({
  valuePct,
  targetPct,
}: {
  valuePct: number;
  targetPct: number;
}) {
  const W = 240;
  const H = 140;
  const cx = W / 2;
  const cy = 128;
  const r = 96;
  const MAX = 50; // gauge scale 0–50%

  const angleFor = (pct: number) => Math.PI - (Math.min(pct, MAX) / MAX) * Math.PI;
  const point = (pct: number, radius: number) => {
    const a = angleFor(pct);
    return { x: cx + radius * Math.cos(a), y: cy - radius * Math.sin(a) };
  };
  const arc = (fromPct: number, toPct: number, radius: number) => {
    const p0 = point(fromPct, radius);
    const p1 = point(toPct, radius);
    const large = toPct - fromPct > MAX / 2 ? 1 : 0;
    return `M ${p0.x} ${p0.y} A ${radius} ${radius} 0 ${large} 1 ${p1.x} ${p1.y}`;
  };

  const t0 = point(targetPct, r + 9);
  const t1 = point(targetPct, r - 11);

  return (
    <div className="flex flex-col items-center">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="overflow-visible">
        {/* track */}
        <path d={arc(0, MAX, r)} fill="none" stroke="#232A38" strokeWidth={10} strokeLinecap="round" />
        {/* value arc — brass sweep */}
        <motion.path
          d={arc(0, valuePct, r)}
          fill="none"
          stroke="#C9A45C"
          strokeWidth={10}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
        />
        {/* target needle — draws last */}
        <motion.line
          x1={t0.x}
          y1={t0.y}
          x2={t1.x}
          y2={t1.y}
          stroke="#4FB3A9"
          strokeWidth={3}
          strokeLinecap="round"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.3, delay: 0.8 }}
        />
        {/* ticks */}
        {[0, 25, 50].map((t) => {
          const p = point(t, r - 18);
          return (
            <text key={t} x={p.x} y={p.y + 4} textAnchor="middle" className="fill-ink-500" fontSize={10} fontFamily="'IBM Plex Mono', monospace">
              {t}
            </text>
          );
        })}
      </svg>
      <div className="-mt-[76px] flex flex-col items-center">
        <span className="font-mono text-[24px] tabular-nums text-ink-100">
          {Math.round(valuePct)}%
        </span>
        <span className="mt-1 text-[12px] text-ink-500">savings rate · target {targetPct}%</span>
      </div>
    </div>
  );
}
