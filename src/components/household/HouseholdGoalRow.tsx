import { motion } from "framer-motion";
import GoalRing from "@/components/GoalRing";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TEAL, fmtAed, type ViewGoal } from "./data";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const SEG_COLORS = [TEAL, "#3A7A74", "#C9A45C"];

interface HouseholdGoalRowProps {
  goal: ViewGoal;
  index: number;
  onClick?: () => void;
}

/** A shared household goal row (design-p4 §3.4) — ring + funded-by + progress + split micro-bar. */
export default function HouseholdGoalRow({ goal, index, onClick }: HouseholdGoalRowProps) {
  const pct = Math.min(100, (goal.currentAed / goal.targetAed) * 100);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: EASE }}
      className="flex min-h-[64px] w-full flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 text-left transition-colors hover:bg-ink-800"
    >
      <GoalRing percent={pct} size={44} stroke="#C9A45C" centerLabel={`${Math.round(pct)}%`} />

      <div className="min-w-[180px] flex-1">
        <p className="text-[15px] font-semibold text-ink-100">{goal.name}</p>
        <p className="mt-0.5 text-[12px] text-ink-500">{goal.fundedBy}</p>
      </div>

      <p className="font-mono text-[13px] tabular-nums text-ink-100">
        AED {fmtAed(goal.currentAed)} <span className="text-ink-500">/ {fmtAed(goal.targetAed)}</span>
      </p>

      <span className="rounded-full bg-ink-800 px-2.5 py-1 font-mono text-[11px] tabular-nums text-ink-400">
        {goal.eta}
      </span>

      {/* per-member contribution split micro-bar (120px) */}
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="flex h-[3px] w-[120px] overflow-hidden rounded-full bg-ink-700">
              {goal.splits.map((s, i) => (
                <motion.span
                  key={s.label}
                  className="h-full"
                  style={{ backgroundColor: SEG_COLORS[i % SEG_COLORS.length] }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${s.pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.2 + index * 0.06, ease: EASE }}
                />
              ))}
            </span>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-[12px]">
            {goal.splits.map((s) => (
              <p key={s.label} className="font-mono tabular-nums">
                {s.label} · {s.monthly}
              </p>
            ))}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </motion.button>
  );
}
