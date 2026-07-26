import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

interface ScoreDialProps {
  value: number; // 0..max
  max?: number; // default 100
  size?: number;
  tone?: "brass" | "red" | "blue";
  label?: string; // center override
  className?: string;
}

const toneColor: Record<string, string> = {
  brass: "#C9A45C",
  red: "#F0655A",
  blue: "#5B8DEF",
};

/** Circular 0–100 (or 0–max) dial with animated arc sweep. */
export default function ScoreDial({
  value,
  max = 100,
  size = 72,
  tone = "brass",
  label,
  className,
}: ScoreDialProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.min(1, Math.max(0, value / max));
  const color = toneColor[tone];
  const display = max === 10 ? value.toFixed(1) : Math.round(value).toString();

  return (
    <div ref={ref} className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#232A38" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={inView ? { strokeDashoffset: c * (1 - frac) } : {}}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-mono font-medium tabular-nums" style={{ color, fontSize: size > 80 ? 22 : 16 }}>
        {label ?? display}
      </span>
    </div>
  );
}
