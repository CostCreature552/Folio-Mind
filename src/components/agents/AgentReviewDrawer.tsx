import { useMemo } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { Minus, Plus, CircleAlert } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import Sparkline from "@/components/Sparkline";
import type { AgentDef, AgentReview } from "./fallback";
import { CountUp, StatusPill, agentIcon, seededSeries } from "./common";

interface AgentReviewDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: AgentDef | null;
  review: AgentReview | null;
}

/** Right drawer — an agent's performance review (agents.md §4, P2 ProvenanceDrawer grammar). */
export default function AgentReviewDrawer({ open, onOpenChange, agent, review }: AgentReviewDrawerProps) {
  const spark = useMemo(
    () => (agent ? seededSeries(`${agent.key}-review`, agent.accuracyPct ?? agent.calibrationPct ?? 80) : []),
    [agent]
  );
  if (!agent) return null;
  const Icon = agentIcon(agent.key);
  const fmtLatency = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);

  const scorecard = [
    { label: "Accuracy", node: agent.accuracyPct !== null ? <CountUp value={agent.accuracyPct} suffix="%" /> : <span className="text-ink-500">n/a — engine</span>, spark: true },
    { label: "Latency", node: fmtLatency(agent.latencyMs) },
    { label: "Calibration", node: agent.calibrationPct !== null ? <CountUp value={agent.calibrationPct} suffix="%" /> : "—" },
    { label: "Last improvement", node: <span className="text-signal-up">+<CountUp value={agent.lastImprovementPct} suffix="%" /></span> },
    { label: "Calls (30d)", node: <CountUp value={agent.requests30d} /> },
    { label: "Cost/1k", node: <span className="text-[#8B7FD4]">AED <CountUp value={agent.costPer1kAed} decimals={2} /></span> },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full border-l border-hairline bg-ink-900 p-0 sm:max-w-[480px]"
      >
        <SheetHeader className="border-b border-hairline px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <Icon className="h-8 w-8 text-brass" strokeWidth={1.5} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <SheetTitle className="font-serif text-[24px] tracking-[-0.01em] text-ink-100">
                  {agent.name}
                </SheetTitle>
                <StatusPill status={agent.status} />
              </div>
              <SheetDescription className="text-[13px] text-ink-500">
                {agent.role} · {review?.tenureNote ?? `On the desk since onboarding · ${agent.requests30d.toLocaleString()} calls (30d)`}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="max-h-[calc(100dvh-120px)] overflow-y-auto px-6 py-5">
          {/* scorecard */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={open ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-2 gap-3"
          >
            {scorecard.map((c, i) => (
              <div key={c.label} className="rounded-lg border border-hairline bg-ink-800/50 p-3">
                <p className="text-[10.5px] uppercase tracking-[0.08em] text-ink-500">{c.label}</p>
                <p className="fm-mono mt-1 text-[16px] text-ink-100">{c.node}</p>
                {c.spark && (
                  <Sparkline data={spark} width={150} height={20} className="mt-1 w-full opacity-80" />
                )}
                {i === 0 && !c.spark && null}
              </div>
            ))}
          </motion.div>

          {/* strengths */}
          {review && review.strengths.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={open ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.3, delay: 0.04 }}
              className="mt-6"
            >
              <h4 className="fm-eyebrow mb-2 text-[11px]">Strengths</h4>
              <ul className="space-y-2">
                {review.strengths.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-[13px] leading-snug text-ink-100">
                    <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-up" />
                    {s}
                  </li>
                ))}
              </ul>
            </motion.section>
          )}

          {/* weaknesses */}
          {review && review.weaknesses.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={open ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.3, delay: 0.08 }}
              className="mt-6"
            >
              <h4 className="fm-eyebrow mb-2 text-[11px]">Weaknesses</h4>
              <ul className="space-y-2">
                {review.weaknesses.map((w) => (
                  <li key={w} className="flex items-start gap-2 text-[13px] leading-snug text-ink-100">
                    <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                    {w}
                  </li>
                ))}
              </ul>
            </motion.section>
          )}

          {/* recent misses */}
          {review && review.misses.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={open ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.3, delay: 0.12 }}
              className="mt-6"
            >
              <h4 className="fm-eyebrow mb-2 text-[11px]">Recent misses</h4>
              <ul className="space-y-2">
                {review.misses.map((m) => (
                  <li
                    key={m.label}
                    className="rounded-lg border border-hairline border-l-2 border-l-signal-down bg-ink-800/50 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-down" />
                      <div className="min-w-0">
                        <p className="text-[13px] text-ink-100">{m.label}</p>
                        {m.note && <p className="mt-0.5 text-[11px] text-ink-500">{m.note}</p>}
                        <Link
                          to="/accuracy"
                          className="mt-1 inline-block text-[12px] font-medium text-confidence-blue hover:underline"
                        >
                          View on Accuracy page →
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </motion.section>
          )}

          {/* improvement log */}
          {review && review.improvementLog.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={open ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.3, delay: 0.16 }}
              className="mt-6"
            >
              <h4 className="fm-eyebrow mb-2 text-[11px]">Improvement log</h4>
              <ul className="space-y-0">
                {review.improvementLog.map((l, i) => (
                  <li key={l} className="relative flex gap-3 pb-3 last:pb-0">
                    {i < review.improvementLog.length - 1 && (
                      <span className="absolute left-[5px] top-4 h-full w-px bg-hairline" aria-hidden />
                    )}
                    <span className="mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-brass bg-ink-900" />
                    <span className="text-[13px] leading-snug text-ink-100">{l}</span>
                  </li>
                ))}
              </ul>
            </motion.section>
          )}

          <div className="mt-8 border-t border-hairline pt-4 pb-2">
            <Link
              to="/accuracy"
              className="inline-flex items-center rounded-md border border-hairline px-3.5 py-2 text-[13px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass"
            >
              Full call history →
            </Link>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
