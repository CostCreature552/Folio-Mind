import { useEffect, useRef, useState } from "react";
import { motion, useInView, useMotionValue, useTransform, animate, AnimatePresence } from "framer-motion";
import { Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import ReflectionSpotlight from "@/components/memory/ReflectionSpotlight";
import HabitCard from "@/components/memory/HabitCard";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface MemoryEvent {
  id: number;
  kind: string;
  title: string;
  body: string | null;
  ticker: string | null;
  verdict: string | null;
  occurredAt: string | Date;
}

/* ------------------------------ toast ------------------------------ */
function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = (msg: string) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(null), 2600);
  };
  const node = (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#8B7FD4]/40 bg-ink-800 px-4 py-2 text-[13px] font-medium text-ink-100 shadow-card"
        >
          {toast}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, node };
}

/* --------------------------- count-up stat -------------------------- */
function StatCard({ label, value, suffix, decimals = 0, tone = "brass", index = 0 }: {
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  tone?: "brass" | "green" | "red" | "violet";
  index?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toFixed(decimals));
  useEffect(() => {
    if (inView) {
      const c = animate(mv, value, { duration: 0.9, ease: EASE });
      return c.stop;
    }
  }, [inView, mv, value]);
  const color =
    tone === "green" ? "#3DDC97" : tone === "red" ? "#F0655A" : tone === "violet" ? "#8B7FD4" : "#C9A45C";
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: EASE }}
      className="fm-card p-5"
    >
      <p className="fm-eyebrow">{label}</p>
      <p className="mt-3 font-mono text-[28px] font-medium tabular-nums" style={{ color }}>
        <motion.span>{text}</motion.span>
        {suffix && <span className="ml-1 text-[16px]">{suffix}</span>}
      </p>
    </motion.div>
  );
}

/* ------------------------ remembered decision card ------------------------ */
const VERDICT: Record<string, { label: string; cls: string }> = {
  correct: { label: "Good call", cls: "border-signal-up/30 bg-signal-up/10 text-signal-up" },
  incorrect: { label: "Costly", cls: "border-signal-down/30 bg-signal-down/10 text-signal-down" },
  pending: { label: "Working", cls: "border-amber/30 bg-amber/10 text-amber" },
};

function DecisionCard({ event, index }: { event: MemoryEvent; index: number }) {
  const v = VERDICT[event.verdict ?? "pending"] ?? VERDICT.pending;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: EASE }}
      className="fm-card relative p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
    >
      {event.ticker && (
        <span className="absolute right-4 top-4 font-mono text-[12px] tabular-nums text-ink-500">
          {event.ticker}
        </span>
      )}
      <p className="pr-12 text-[14px] font-medium leading-snug text-ink-100">{event.title}</p>
      {event.body && <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{event.body}</p>}
      <div className="mt-4 flex items-center justify-between">
        <motion.span
          initial={{ rotate: -8, scale: 1.2, opacity: 0 }}
          whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.35, delay: 0.3 + index * 0.08, ease: EASE }}
          className={cn("rounded-md border px-2.5 py-1 text-[12px] font-semibold", v.cls)}
        >
          {v.label}
        </motion.span>
        <span className="font-mono text-[11px] tabular-nums text-ink-500">
          {new Date(event.occurredAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
        </span>
      </div>
    </motion.div>
  );
}

/* --------------------------------- page --------------------------------- */
export default function Memory() {
  const { data, isLoading } = trpc.memory.list.useQuery();
  const { data: reflectionsData } = trpc.memory.reflections.useQuery();
  const { show, node: toastNode } = useToast();
  const [dismissed, setDismissed] = useState(false);

  const events = (data ?? []) as MemoryEvent[];
  const reflections = ((reflectionsData ?? []) as MemoryEvent[]).filter(
    (r) => r.verdict !== "pending",
  );
  const decisions = events.filter((e) => e.kind === "decision").slice(0, 4);
  const habits = events.filter((e) => e.kind === "habit");
  const journal = events.filter((e) => e.kind === "reflection" && e.verdict === "pending");

  return (
    <div className="space-y-12">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="space-y-2"
      >
        <p className="fm-eyebrow" style={{ color: "#8B7FD4" }}>FolioMind · Memory</p>
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Memory</h1>
        <p className="text-[14px] text-ink-400">I remember why you decided — so we can learn from it.</p>
      </motion.div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 rounded-[14px]" />
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-[14px]" />
            ))}
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="fm-card p-10 text-center">
          <Brain className="mx-auto h-8 w-8 text-[#8B7FD4]" />
          <p className="mt-4 font-serif text-[20px] text-ink-100">Nothing remembered yet</p>
          <p className="mt-2 text-[13px] text-ink-400">
            As you accept, decline, and act on recommendations, FolioMind builds a memory of how you invest.
          </p>
        </div>
      ) : (
        <>
          {/* 1 — Reflection spotlight */}
          {!dismissed && reflections.length > 0 && (
            <ReflectionSpotlight reflections={reflections} onDismiss={() => setDismissed(true)} />
          )}

          {/* 2 — Remembered decisions */}
          <section>
            <SectionHeader title="Remembered decisions" />
            <div className="grid gap-4 md:grid-cols-2">
              {decisions.map((e, i) => (
                <DecisionCard key={e.id} event={e} index={i} />
              ))}
            </div>
          </section>

          {/* 3 — Habits learned */}
          <section>
            <SectionHeader title="What I've learned about you" />
            <div className="grid gap-4 lg:grid-cols-2">
              {habits.map((h, i) => (
                <HabitCard
                  key={h.id}
                  title={h.title}
                  index={i}
                  onCorrected={() => show("Updated — I'll adjust.")}
                />
              ))}
            </div>
          </section>

          {/* 4 — Pattern stats */}
          <section>
            <SectionHeader title="Pattern stats" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Recommendations accepted" value={64} suffix="%" tone="violet" index={0} />
              <StatCard label="Avg outcome · accepted" value={8.2} decimals={1} suffix="%" tone="green" index={1} />
              <StatCard label="Avg outcome · declined" value={-3.1} decimals={1} suffix="%" tone="red" index={2} />
              <StatCard label="Best month · Jan 2025" value={6.8} decimals={1} suffix="%" tone="brass" index={3} />
            </div>
          </section>

          {/* 5 — Memory journal */}
          {journal.length > 0 && (
            <section>
              <SectionHeader title="Memory journal" />
              <div className="fm-card divide-y divide-hairline">
                {journal.map((j, i) => (
                  <motion.div
                    key={j.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-10% 0px" }}
                    transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
                    className="flex items-baseline gap-4 px-5 py-3.5"
                  >
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#8B7FD4]">
                      {new Date(j.occurredAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                    <p className="text-[13px] leading-relaxed text-ink-400">{j.title}</p>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {toastNode}
    </div>
  );
}
