import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Check, AlertTriangle, OctagonX, ChevronDown, Stamp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StageNote } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const VERDICT_STYLE: Record<StageNote["verdict"], { ring: string; icon: typeof Check; iconColor: string }> = {
  pass: { ring: "border-brass/50", icon: Check, iconColor: "#C9A45C" },
  flag: { ring: "border-amber/50", icon: AlertTriangle, iconColor: "#E8B64C" },
  veto: { ring: "border-signal-down/50", icon: OctagonX, iconColor: "#F0655A" },
};

interface Props {
  stages: StageNote[];
}

/** Stage-by-stage committee verdict cards; lights up left→right; dissent expands on click. */
export default function CommitteeFlow({ stages }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div ref={ref} className="relative">
      {/* connecting hairline */}
      <motion.span
        aria-hidden
        className="absolute left-6 top-0 hidden h-px bg-ink-700 md:block"
        initial={{ width: 0 }}
        animate={inView ? { width: "calc(100% - 3rem)" } : {}}
        transition={{ duration: 1.2, ease: EASE }}
        style={{ transform: "translateY(-1px)" }}
      />
      <div className="grid gap-3 md:grid-cols-6">
        {stages.map((s, i) => {
          const v = VERDICT_STYLE[s.verdict];
          const Icon = v.icon;
          const isFinal = /final|verdict/i.test(s.stage);
          const isDissent = /devil/i.test(s.stage);
          const expandable = isDissent || s.note.length > 90;
          const expanded = open === i;
          return (
            <motion.button
              key={s.stage}
              type="button"
              disabled={!expandable}
              onClick={() => setOpen(expanded ? null : i)}
              initial={{ opacity: 0.2, y: 8 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: i * 0.15, ease: EASE }}
              className={cn(
                "relative rounded-xl border bg-ink-800/60 p-3 text-left transition-colors",
                v.ring,
                expandable && "cursor-pointer hover:bg-ink-800",
                !expandable && "cursor-default"
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  {s.stage}
                </span>
                {isFinal ? (
                  <Stamp size={14} style={{ color: v.iconColor }} />
                ) : (
                  <Icon size={14} style={{ color: v.iconColor }} />
                )}
              </div>
              <p
                className={cn(
                  "text-[12px] leading-relaxed text-ink-400",
                  !expanded && "line-clamp-3"
                )}
              >
                {s.note}
              </p>
              <AnimatePresence>
                {expanded && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-2 border-t border-hairline pt-2 text-[11px] italic text-amber/90"
                  >
                    {isDissent ? "Dissent memo — tap to collapse." : "Expanded note."}
                  </motion.p>
                )}
              </AnimatePresence>
              {expandable && (
                <ChevronDown
                  size={12}
                  className={cn(
                    "absolute bottom-2 right-2 text-ink-500 transition-transform",
                    expanded && "rotate-180"
                  )}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
