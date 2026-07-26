import { motion } from "framer-motion";
import { AlertTriangle, Diamond, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import SectionHeader from "@/components/SectionHeader";
import { EASE } from "@/components/portfolio/format";
import type { CommitteeAction } from "./data";
import { actionMonth } from "./data";

function kindOf(a: CommitteeAction): "warning" | "action" | "outcome" {
  if (a.date.startsWith("T−") || a.date.startsWith("T-")) return "warning";
  if (/^Outcome/i.test(a.action)) return "outcome";
  return "action";
}

export default function ActionTimeline({
  actions,
  playhead,
}: {
  actions: CommitteeAction[];
  playhead: number;
}) {
  return (
    <div className="fm-card flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <SectionHeader title="Committee actions · timestamped to replay" />
        <span className="rounded-full border border-ink-700 px-2 py-0.5 text-[10px] text-ink-400">
          hindsight-calibrated
        </span>
      </div>
      {/* rail */}
      <motion.div
        className="relative mt-5 flex-1 pl-8"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-10% 0px" }}
      >
        <motion.span
          className="absolute bottom-2 left-[9px] top-2 w-px bg-ink-700"
          variants={{ hidden: { scaleY: 0 }, show: { scaleY: 1 } }}
          style={{ transformOrigin: "top" }}
          transition={{ duration: 0.6, ease: EASE }}
        />
        <div className="space-y-5">
          {actions.map((a, i) => {
            const kind = kindOf(a);
            const active = playhead >= actionMonth(a.date);
            const Icon = kind === "warning" ? AlertTriangle : kind === "outcome" ? CheckCircle2 : Diamond;
            const color =
              kind === "warning" ? "#E8B64C" : kind === "outcome" ? "#3DDC97" : "#C9A45C";
            return (
              <motion.div
                key={`${a.date}-${i}`}
                className="relative"
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.4, delay: i * 0.06, ease: EASE }}
              >
                <motion.span
                  className="absolute -left-8 top-0.5 grid h-[19px] w-[19px] place-items-center rounded-full border bg-ink-900"
                  style={{ borderColor: color }}
                  animate={{ scale: active ? 1.3 : 1 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  <Icon className="h-2.5 w-2.5" style={{ color }} />
                </motion.span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-ink-500">{a.date}</span>
                  {a.effectPp !== undefined && a.effectPp !== 0 && (
                    <span
                      className={cn(
                        "rounded border px-1.5 py-px font-mono text-[10px] tabular-nums",
                        a.effectPp < 0
                          ? "border-signal-up/30 bg-signal-up/10 text-signal-up"
                          : "border-ink-700 text-ink-400"
                      )}
                    >
                      {a.effectPp < 0
                        ? `${a.effectPp.toFixed(1)}pp drawdown`
                        : `+${a.effectPp.toFixed(1)}pp`}
                    </span>
                  )}
                  {i === 3 && (
                    <span className="rounded border px-1.5 py-px font-mono text-[10px]" style={{ borderColor: "rgba(139,127,212,0.4)", color: "#8B7FD4" }}>
                      twin-enforced
                    </span>
                  )}
                </div>
                <p
                  className={cn(
                    "mt-1 text-[13px] leading-relaxed transition-colors duration-200",
                    active ? "text-ink-100" : "text-ink-400"
                  )}
                >
                  {a.action}
                </p>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
