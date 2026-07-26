import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

interface GoalRingProps {
  percent: number; // 0..100
  size?: number;
  stroke?: string;
  centerLabel?: string;
  className?: string;
}

/** Progress ring with % center, brass stroke on ink-700 track. */
export default function GoalRing({ percent, size = 72, stroke = "#C9A45C", centerLabel, className }: GoalRingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const sw = 6;
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const frac = Math.min(1, Math.max(0, percent / 100));

  return (
    <div ref={ref} className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#232A38" strokeWidth={sw} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={inView ? { strokeDashoffset: c * (1 - frac) } : {}}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-mono text-[15px] font-medium tabular-nums text-ink-100">
        {centerLabel ?? `${Math.round(percent)}%`}
      </span>
    </div>
  );
}
