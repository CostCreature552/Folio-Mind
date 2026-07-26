import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type CheckpointState = "correct" | "incorrect" | "pending" | "future";

export interface Checkpoint {
  state: CheckpointState;
  note?: string;
}

const LABELS = ["3M", "6M", "12M"] as const;

const pillStyles: Record<CheckpointState, string> = {
  correct: "border-transparent bg-signal-up/10 text-signal-up",
  incorrect: "border-transparent bg-signal-down/10 text-signal-down",
  pending: "border border-dashed border-hairline bg-ink-800 text-ink-500",
  future: "border border-dashed border-hairline bg-ink-800 text-ink-500 opacity-40",
};

/** Row of 3M/6M/12M outcome checkpoint pills; resolved pills show a tooltip note. */
export default function CheckpointPills({ checks }: { checks: [Checkpoint, Checkpoint, Checkpoint] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  return (
    <div ref={ref} className="flex items-center gap-1.5">
      {LABELS.map((label, i) => {
        const c = checks[i];
        return (
          <motion.span
            key={label}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={inView ? { scale: 1, opacity: 1 } : {}}
            transition={{ duration: 0.25, delay: i * 0.1 }}
            title={c.note}
            className={cn(
              "inline-flex h-[22px] w-[36px] items-center justify-center gap-0.5 rounded-[11px] font-mono text-[11px] tabular-nums",
              pillStyles[c.state]
            )}
          >
            {c.state === "correct" ? (
              <Check size={11} strokeWidth={2.5} />
            ) : c.state === "incorrect" ? (
              <X size={11} strokeWidth={2.5} />
            ) : (
              label
            )}
          </motion.span>
        );
      })}
    </div>
  );
}
