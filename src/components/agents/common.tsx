import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import {
  Workflow,
  UserCheck,
  Globe,
  BarChart3,
  Newspaper,
  Landmark,
  Activity,
  Scale,
  PieChart,
  Shield,
  Target,
  FlaskConical,
  Sunrise,
  Stamp,
  Zap,
  CandlestickChart,
  HeartPulse,
  DollarSign,
  Cpu,
  GitBranch,
  Bitcoin,
  Link2,
  Bot,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AGENT_ROSTER, CONTRACT_SPECIALISTS } from "./fallback";

export const VIOLET = "#8B7FD4"; // cost-violet (design-p4 §2)

const ICONS: Record<string, LucideIcon> = {
  workflow: Workflow,
  "user-check": UserCheck,
  globe: Globe,
  "bar-chart-3": BarChart3,
  newspaper: Newspaper,
  landmark: Landmark,
  activity: Activity,
  scale: Scale,
  "pie-chart": PieChart,
  shield: Shield,
  target: Target,
  "flask-conical": FlaskConical,
  sunrise: Sunrise,
  stamp: Stamp,
  // contract specialists (P3)
  ev: Zap,
  options: CandlestickChart,
  sentiment: HeartPulse,
  property: Landmark,
  interest_rate: DollarSign,
  dividend: DollarSign,
  semiconductor: Cpu,
  supply_chain: GitBranch,
  crypto: Bitcoin,
  on_chain: Link2,
};

export function agentIcon(key: string): LucideIcon {
  const roster = AGENT_ROSTER.find((a) => a.key === key);
  return ICONS[key] ?? (roster ? ICONS[roster.icon] : undefined) ?? Bot;
}

export function agentName(key: string): string {
  return (
    AGENT_ROSTER.find((a) => a.key === key)?.name ??
    CONTRACT_SPECIALISTS.find((s) => s.key === key)?.name ??
    key
  );
}

export function isContract(key: string): boolean {
  return CONTRACT_SPECIALISTS.some((s) => s.key === key);
}

/** Count-up number (900ms, cubic-out), triggered on viewport entry. */
export function CountUp({
  value,
  decimals = 0,
  delay = 0,
  duration = 900,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  delay?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(eased * value);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, delay, duration]);
  const text =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-US");
  return (
    <span ref={ref} className={className}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

/** StatusPill — ACTIVE green / DEGRADED amber / PAUSED-PROBATION grey (design-p4 §3.8). */
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const s = status.toUpperCase();
  const color =
    s === "ACTIVE" ? "text-signal-up" : s === "DEGRADED" ? "text-amber" : "text-ink-500";
  const dot = s === "ACTIVE" ? "bg-signal-up" : s === "DEGRADED" ? "bg-amber" : "bg-ink-500";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ink-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
        color,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {s}
    </span>
  );
}

/** planner-mark.svg inline equivalent — brass hexagonal node with dashed connector stubs (P3). */
export function PlannerMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#C9A45C"
      strokeWidth={1.5}
      className={className}
      aria-hidden
    >
      <path d="M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5L12 3.5z" />
      <circle cx="12" cy="12" r="2.2" fill="#C9A45C" stroke="none" />
      <path d="M12 5.7v4.1M17.5 9.2l-3.6 2.1M17.5 14.8l-3.6-2.1M12 18.3v-4.1M6.5 14.8l3.6-2.1M6.5 9.2l3.6 2.1" strokeDasharray="2 2" />
    </svg>
  );
}

/** Deterministic 12-point sparkline series seeded by a string key. */
export function seededSeries(key: string, base: number, spread = 3): number[] {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < 12; i++) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    const r = ((h >>> 9) % 1000) / 1000 - 0.5;
    v = Math.max(1, v + r * spread);
    out.push(Math.round(v * 10) / 10);
  }
  return out;
}
