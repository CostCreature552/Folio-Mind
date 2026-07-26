import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

export type StageState = "pass" | "flag" | "veto" | "pending";

export interface CommitteeStage {
  label: string;
  state: StageState;
}

interface CommitteePipelineProps {
  stages?: CommitteeStage[];
  className?: string;
}

const DEFAULT_STAGES: CommitteeStage[] = [
  { label: "CIO", state: "pass" },
  { label: "Analysts", state: "pass" },
  { label: "Risk", state: "pass" },
  { label: "Devil's Advocate", state: "flag" },
  { label: "Compliance", state: "pass" },
  { label: "Verdict", state: "pass" },
];

const stateStyles: Record<StageState, string> = {
  pass: "border-brass/40 bg-brass/10 text-brass",
  flag: "border-amber/40 bg-amber/10 text-amber",
  veto: "border-signal-down/40 bg-signal-down/10 text-signal-down",
  pending: "border-hairline bg-ink-800 text-ink-500",
};

/** Horizontal committee stage chips with connecting line; lights up left→right. */
export default function CommitteePipeline({ stages = DEFAULT_STAGES, className }: CommitteePipelineProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });

  return (
    <div ref={ref} className={cn("flex flex-wrap items-center", className)}>
      {stages.map((s, i) => (
        <div key={s.label} className="flex items-center">
          <motion.span
            initial={{ opacity: 0.25 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ duration: 0.3, delay: i * 0.15 }}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide",
              stateStyles[s.state]
            )}
          >
            {s.label}
          </motion.span>
          {i < stages.length - 1 && <span className="mx-1 h-px w-3 bg-ink-700" aria-hidden />}
        </div>
      ))}
    </div>
  );
}
