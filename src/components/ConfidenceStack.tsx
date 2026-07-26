import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ConfidenceBar {
  label: string;
  value: number; // 0..100
}

interface ConfidenceStackProps {
  bars?: ConfidenceBar[];
  final?: number;
  className?: string;
}

const DEFAULT_BARS: ConfidenceBar[] = [
  { label: "Data", value: 98 },
  { label: "Model", value: 92 },
  { label: "Macro", value: 65 },
  { label: "Valuation", value: 80 },
  { label: "Historical", value: 83 },
];

/** 5 horizontal confidence bars (blue family; amber highlight when a bar is low) + final score. */
export default function ConfidenceStack({ bars = DEFAULT_BARS, final = 78, className }: ConfidenceStackProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });

  return (
    <div ref={ref} className={cn("space-y-2", className)}>
      {bars.map((b, i) => {
        const low = b.value < 70;
        const color = low ? "#E8B64C" : "#5B8DEF";
        return (
          <div key={b.label} className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-[12px] text-ink-500">{b.label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
                initial={{ width: 0 }}
                animate={inView ? { width: `${b.value}%` } : {}}
                transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <span className="w-8 shrink-0 text-right font-mono text-[12px] tabular-nums" style={{ color }}>
              {b.value}
            </span>
          </div>
        );
      })}
      <div className="flex items-center justify-between border-t border-hairline pt-2">
        <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-400">Final confidence</span>
        <span className="font-mono text-[14px] font-semibold tabular-nums text-confidence-blue">{final}</span>
      </div>
    </div>
  );
}
