import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import Sparkline from "@/components/Sparkline";
import { Skeleton } from "@/components/ui/skeleton";
import { EASE, genSeries } from "./utils";

export type IndexItem = { name: string; value: number; changePct: number; market: string };

type LiveIndex = IndexItem & { flash: "up" | "down" | null };

/** Index strip — 24h sparklines, values jitter ±0.01% every 4s with a flash. */
export default function IndexStrip({ indices, loading }: { indices?: IndexItem[]; loading: boolean }) {
  const [live, setLive] = useState<LiveIndex[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (indices) setLive(indices.map((i) => ({ ...i, flash: null })));
  }, [indices]);

  useEffect(() => {
    if (!indices || indices.length === 0) return;
    timer.current = setInterval(() => {
      setLive((prev) => {
        if (prev.length === 0) return prev;
        const next = [...prev];
        // jitter 2–3 random cards per tick
        const count = 2 + Math.floor(Math.random() * 2);
        for (let k = 0; k < count; k++) {
          const i = Math.floor(Math.random() * next.length);
          const delta = (Math.random() - 0.5) * 0.02; // ±0.01%
          const it = next[i];
          next[i] = {
            ...it,
            changePct: Math.round((it.changePct + delta) * 100) / 100,
            value: Math.round(it.value * (1 + delta / 100) * 100) / 100,
            flash: delta >= 0 ? "up" : "down",
          };
        }
        return next;
      });
      // clear flash class after the pulse
      setTimeout(() => {
        setLive((prev) => prev.map((p) => ({ ...p, flash: null })));
      }, 260);
    }, 4000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [indices]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        {Array.from({ length: 9 }).map((_, i) => (
          <Skeleton key={i} className="h-[86px] rounded-[14px] bg-ink-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
      {live.map((idx, i) => (
        <IndexCard key={idx.name} idx={idx} delay={i * 0.05} />
      ))}
    </div>
  );
}

function IndexCard({ idx, delay }: { idx: LiveIndex; delay: number }) {
  const up = idx.changePct >= 0;
  const series = useMemo(() => genSeries(`idx:${idx.name}`, 24, idx.changePct), [idx.name, idx.changePct]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
      className={cn(
        "fm-card p-3 transition-colors duration-200",
        idx.flash === "up" && "bg-signal-up/5",
        idx.flash === "down" && "bg-signal-down/5"
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink-500">{idx.name}</p>
      <p className="mt-1 font-mono text-[15px] font-medium tabular-nums text-ink-100">
        {idx.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}
      </p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span
          className={cn(
            "font-mono text-[12px] tabular-nums",
            up ? "text-signal-up" : "text-signal-down"
          )}
        >
          {up ? "+" : "−"}
          {Math.abs(idx.changePct).toFixed(2)}%
        </span>
        <Sparkline
          data={series}
          width={48}
          height={16}
          stroke={up ? "#3DDC97" : "#F0655A"}
          drawOnView
        />
      </div>
    </motion.div>
  );
}
