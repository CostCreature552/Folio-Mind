import { forwardRef, useMemo } from "react";
import { motion } from "framer-motion";
import Sparkline from "@/components/Sparkline";
import { cn } from "@/lib/utils";
import type { AgentDef } from "./fallback";
import { CountUp, StatusPill, VIOLET, agentIcon, seededSeries } from "./common";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface AgentCardProps {
  agent: AgentDef;
  index: number;
  flash?: boolean;
  onReview: (key: string) => void;
}

function Metric({
  label,
  value,
  accent,
  delay,
  title,
}: {
  label: string;
  value: React.ReactNode;
  accent?: string;
  delay: number;
  title?: string;
}) {
  return (
    <div className="min-w-0" title={title}>
      <p className="text-[10.5px] uppercase tracking-[0.08em] text-ink-500">{label}</p>
      <p className={cn("fm-mono mt-0.5 truncate text-[13.5px]", accent ?? "text-ink-100")}>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay }}
        >
          {value}
        </motion.span>
      </p>
    </div>
  );
}

/** One agent-as-employee card (design-p4 §3.8 + agents.md §3). */
const AgentCard = forwardRef<HTMLDivElement, AgentCardProps>(function AgentCard(
  { agent, index, flash, onReview },
  ref
) {
  const Icon = agentIcon(agent.key);
  const isPlanner = agent.key === "planner";
  const degraded = agent.status === "degraded";
  const spark = useMemo(
    () => seededSeries(agent.key, agent.accuracyPct ?? agent.calibrationPct ?? 80),
    [agent.key, agent.accuracyPct, agent.calibrationPct]
  );
  const fmtLatency = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);

  return (
    <motion.div
      ref={ref}
      id={`agent-${agent.key}`}
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.05 + index * 0.06, ease: EASE }}
      className={cn(
        "fm-card group relative flex flex-col p-5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-ink-700",
        isPlanner && "border-brass/60 before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:rounded-t-[14px] before:bg-brass",
        degraded && "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-[14px] before:bg-amber",
        flash && "ring-2 ring-amber"
      )}
    >
      {/* header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Icon
            className={cn("h-8 w-8 shrink-0", isPlanner ? "text-brass" : "text-ink-400")}
            strokeWidth={1.5}
          />
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-ink-100">{agent.name}</h3>
            <p className="truncate text-[12px] text-ink-500">{agent.role}</p>
          </div>
        </div>
        <StatusPill status={agent.status} />
      </div>

      {/* metric grid 2×3 */}
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <Metric
          label="Accuracy"
          delay={0.15}
          title={agent.accuracyNote}
          value={
            agent.accuracyPct !== null ? (
              <>
                <CountUp value={agent.accuracyPct} suffix="%" delay={0.15} />
                {agent.accuracyNote && (
                  <span className="ml-1 text-[10.5px] text-ink-500">({agent.accuracyNote})</span>
                )}
              </>
            ) : (
              <span className="text-ink-500">n/a — engine</span>
            )
          }
        />
        <Metric
          label="Avg latency"
          delay={0.19}
          accent={degraded ? "text-amber" : undefined}
          value={
            degraded ? (
              <span className="text-amber">260ms→p95 1.9s</span>
            ) : (
              <CountUp value={agent.latencyMs} suffix="ms" delay={0.19} />
            )
          }
        />
        <Metric
          label={agent.key === "simulation" ? "Backtest calibration" : "Calibration"}
          delay={0.23}
          value={
            agent.calibrationPct !== null ? (
              <CountUp value={agent.calibrationPct} suffix="%" delay={0.23} />
            ) : (
              "—"
            )
          }
        />
        <Metric
          label="Last improvement"
          delay={0.27}
          title="vs prior quarter"
          accent="text-signal-up"
          value={<CountUp value={agent.lastImprovementPct} prefix="+" suffix="%" delay={0.27} />}
        />
        <Metric
          label="Calls (30d)"
          delay={0.31}
          value={<CountUp value={agent.requests30d} delay={0.31} />}
        />
        <Metric
          label="Cost / 1k calls"
          delay={0.35}
          accent="text-[#8B7FD4]"
          value={<CountUp value={agent.costPer1kAed} prefix="AED " decimals={2} delay={0.35} />}
        />
      </div>

      {/* degraded note */}
      {degraded && (
        <p className="mt-3 text-[12px] leading-snug text-amber">
          Exchange data-provider incident — routed around for time-sensitive briefs · ETA 2h.
        </p>
      )}

      {/* sparkline */}
      <div className="mt-4 h-9 w-full transition-opacity group-hover:opacity-100">
        <Sparkline
          data={spark}
          width={260}
          height={36}
          stroke={degraded ? "#E8B64C" : "#C9A45C"}
          className="h-9 w-full opacity-80 group-hover:opacity-100"
          drawOnView
        />
        <p className="mt-1 text-[10.5px] text-ink-500">Accuracy trend — trailing 12 weeks</p>
      </div>

      {/* speciality chip + planner footer stat */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-ink-800 px-2.5 py-1 text-[11px] text-ink-400">
          {agent.speciality}
        </span>
      </div>
      {isPlanner && (
        <p className="fm-mono mt-2 text-[11px] text-brass">
          routes 9,412 req/mo · routing quality 91%
        </p>
      )}

      {/* footer */}
      <div className="mt-4 border-t border-hairline pt-3">
        <button
          onClick={() => onReview(agent.key)}
          className="text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
        >
          Performance review →
        </button>
      </div>
    </motion.div>
  );
});

export default AgentCard;
export { VIOLET };
