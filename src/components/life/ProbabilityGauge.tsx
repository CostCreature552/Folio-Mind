import { useEffect, useRef, useState } from "react";
import { motion, animate, useInView } from "framer-motion";
import { probColor } from "./engine";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface ProbabilityGaugeProps {
  value: number; // 0..100
  caption?: string;
  size?: number; // width px
  className?: string;
}

/**
 * Semicircular threshold-banded gauge (design-p4 3.6).
 * Arc + numeral tween on recompute; single ripple ring + needle pulse
 * on threshold-band cross. Never jumps.
 */
export default function ProbabilityGauge({
  value,
  caption = "probability of retiring at 58",
  size = 280,
  className,
}: ProbabilityGaugeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [display, setDisplay] = useState(0);
  const [ripple, setRipple] = useState(0);
  const prevBand = useRef(probColor(0));
  const prevValue = useRef(0);

  // Tween numeral + arc on value change (600ms recompute signature).
  useEffect(() => {
    if (!inView) return;
    const from = prevValue.current;
    const controls = animate(from, value, {
      duration: from === 0 ? 0.9 : 0.6,
      ease: EASE,
      onUpdate: (v) => setDisplay(v),
    });
    const bandBefore = prevBand.current;
    const bandAfter = probColor(value);
    if (bandBefore !== bandAfter && from !== 0) {
      setRipple((r) => r + 1); // single ripple on threshold cross
    }
    prevValue.current = value;
    prevBand.current = bandAfter;
    return () => controls.stop();
  }, [value, inView]);

  const w = size;
  const h = Math.round(size * 0.62);
  const cx = w / 2;
  const cy = h - 18;
  const r = w / 2 - 16;
  const arcLen = Math.PI * r;
  const frac = Math.min(1, Math.max(0, display / 100));
  const color = probColor(value);

  // polar -> cartesian (semicircle, 180deg..0deg)
  const pt = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
  };
  const needleDeg = 180 - frac * 180;
  const nInner = pt(needleDeg);
  const ticks = [0, 25, 50, 75, 100];

  return (
    <div ref={ref} className={cn("relative flex flex-col items-center", className)}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {/* track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="#232A38"
          strokeWidth={10}
          strokeLinecap="round"
        />
        {/* value arc, cross-fading color on band change */}
        <motion.path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={arcLen * (1 - frac)}
          animate={{ stroke: color }}
          transition={{ duration: 0.3 }}
        />
        {/* ticks */}
        {ticks.map((t) => {
          const p1 = pt(180 - (t / 100) * 180);
          const rad = ((180 - (t / 100) * 180) * Math.PI) / 180;
          const p2 = { x: cx + (r - 14) * Math.cos(rad), y: cy - (r - 14) * Math.sin(rad) };
          const lp = { x: cx + (r + 1) * Math.cos(rad), y: cy - (r + 1) * Math.sin(rad) };
          return (
            <g key={t}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#6B7484" strokeWidth={1} />
              <text
                x={lp.x}
                y={lp.y + (t === 0 || t === 100 ? -2 : -6)}
                textAnchor="middle"
                className="fill-ink-500"
                fontSize={10}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {t}
              </text>
            </g>
          );
        })}
        {/* brass p50 needle tick */}
        <motion.g
          animate={ripple > 0 ? { scale: [1, 1.05, 1] } : { scale: 1 }}
          transition={{ duration: 0.4 }}
          style={{ transformOrigin: `${nInner.x}px ${nInner.y}px` }}
        >
          <line
            x1={nInner.x}
            y1={nInner.y}
            x2={cx + (r + 8) * Math.cos((needleDeg * Math.PI) / 180)}
            y2={cy - (r + 8) * Math.sin((needleDeg * Math.PI) / 180)}
            stroke="#C9A45C"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </motion.g>
        {/* ripple ring on band cross */}
        {ripple > 0 && (
          <motion.circle
            key={ripple}
            cx={cx}
            cy={cy}
            r={r * 0.4}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
            initial={{ opacity: 0.7, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.4 }}
            transition={{ duration: 0.8, ease: EASE }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          />
        )}
      </svg>
      <div className="-mt-[86px] flex flex-col items-center">
        <span
          className="font-serif tabular-nums tracking-[-0.02em]"
          style={{ fontSize: 56, color: "#EDEFF4", lineHeight: 1 }}
        >
          {Math.round(display)}
          <span style={{ fontSize: 30, color }}>%</span>
        </span>
        <span className="mt-2 text-[12px] text-ink-500">{caption}</span>
      </div>
    </div>
  );
}
