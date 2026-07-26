import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

interface ConfidenceMeterProps {
  value: number; // 0–100
  tone?: "violet" | "blue" | "amber";
  className?: string;
}

const FILLS = { violet: "#8B7FD4", blue: "#5B8DEF", amber: "#E8B64C" };

/** 48px × 4px confidence meter; fill animates 0→value over 600ms on view. */
export default function ConfidenceMeter({ value, tone = "violet", className }: ConfidenceMeterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  return (
    <div ref={ref} className={cn("flex items-center gap-1.5", className)}>
      <div className="h-1 w-12 overflow-hidden rounded-full bg-ink-700">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: FILLS[tone] }}
          initial={{ width: 0 }}
          animate={inView ? { width: `${Math.max(0, Math.min(100, value))}%` } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </div>
      <span className="font-mono text-[11px] tabular-nums text-ink-400">{value}%</span>
    </div>
  );
}
