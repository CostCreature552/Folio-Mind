import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { LogIn, Pause, Play, Bot } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import { Skeleton } from "@/components/ui/skeleton";
import SectionHeader from "@/components/SectionHeader";
import Sparkline from "@/components/Sparkline";
import { cn } from "@/lib/utils";
import AgentCard from "@/components/agents/AgentCard";
import RoutingLogRow from "@/components/agents/RoutingLogRow";
import AgentReviewDrawer from "@/components/agents/AgentReviewDrawer";
import {
  AGENT_ROSTER,
  CONTRACT_SPECIALISTS,
  DESK_TOTALS,
  LIVE_POOL,
  ROUTING_ROWS,
  ROUTING_WEIGHTS,
  fallbackReview,
  type AgentDef,
  type AgentReview,
  type RoutingRow,
} from "@/components/agents/fallback";
import { CountUp, PlannerMark, VIOLET, seededSeries } from "@/components/agents/common";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* ------------------------------ normalization ------------------------------ */

type ApiAgent = {
  agentKey?: string;
  key?: string;
  name: string;
  role: string;
  accuracyPct: number | null;
  avgLatencyMs?: number;
  latencyMs?: number;
  calibrationPct: number | null;
  lastImprovementPct: number;
  speciality: string | null;
  requestsTotal?: number;
  requests30d?: number;
  costAedTotal?: number;
  costAed30d?: number;
  status: AgentDef["status"];
};

function normalizeAgent(a: ApiAgent): AgentDef {
  const key = a.agentKey ?? a.key ?? a.name;
  const fb = AGENT_ROSTER.find((r) => r.key === key);
  const requests = a.requestsTotal ?? a.requests30d ?? fb?.requests30d ?? 0;
  const costAed30d = a.costAedTotal ?? a.costAed30d ?? fb?.costAed30d ?? 0;
  return {
    key,
    name: a.name,
    role: a.role,
    icon: fb?.icon ?? "workflow",
    accuracyPct: a.accuracyPct ?? null,
    latencyMs: a.avgLatencyMs ?? a.latencyMs ?? fb?.latencyMs ?? 0,
    calibrationPct: a.calibrationPct ?? null,
    lastImprovementPct: a.lastImprovementPct ?? 0,
    speciality: a.speciality ?? fb?.speciality ?? "",
    status: a.status ?? "active",
    requests30d: requests,
    costAed30d,
    costPer1kAed: fb?.costPer1kAed ?? (requests > 0 ? Math.round((costAed30d / requests) * 1000 * 100) / 100 : 0),
    accuracyNote: fb?.accuracyNote,
  };
}

const COST_BY_SUMMARY: Record<string, number> = Object.fromEntries(
  [...ROUTING_ROWS, ...LIVE_POOL.map((r, i) => ({ ...r, id: 100 + i, time: "" }))].map((r) => [
    r.requestSummary,
    r.costAed,
  ])
);

type ApiRoutingRow = {
  id: number | string;
  requestSummary: string;
  agentsCalled: string[];
  routingReason?: {
    shortlist?: { agent: string; score: number; factors: Partial<RoutingRow["shortlist"][number]["factors"]> }[];
    chosen_reason?: string;
  };
  latencyMs: number;
  occurredAt: string | Date;
};

function timeLabel(occurredAt: string | Date): string {
  if (typeof occurredAt === "string" && /^\d{2}:\d{2}:\d{2}$/.test(occurredAt)) return occurredAt;
  const d = new Date(occurredAt);
  if (Number.isNaN(d.getTime())) return String(occurredAt);
  return d.toTimeString().slice(0, 8);
}

function normalizeRow(r: ApiRoutingRow, i: number): RoutingRow {
  const fb = ROUTING_ROWS.find((x) => x.requestSummary === r.requestSummary);
  const shortlist = (r.routingReason?.shortlist ?? fb?.shortlist ?? []).map((c) => ({
    agent: c.agent,
    score: c.score,
    factors: {
      accuracy: c.factors.accuracy ?? 0,
      asset_class: c.factors.asset_class ?? 0,
      market_context: c.factors.market_context ?? 0,
      latency: c.factors.latency ?? 0,
      confidence: c.factors.confidence ?? 0,
      cost: c.factors.cost ?? 0,
    },
    ...("skipped" in c ? { skipped: (c as { skipped?: boolean }).skipped } : {}),
    ...("skipReason" in c ? { skipReason: (c as { skipReason?: string }).skipReason } : {}),
  }));
  return {
    id: typeof r.id === "number" ? r.id : 1000 + i,
    time: timeLabel(r.occurredAt),
    requestSummary: r.requestSummary,
    agentsCalled: r.agentsCalled,
    why: r.routingReason?.chosen_reason ?? fb?.why ?? "",
    latencyMs: r.latencyMs,
    costAed: COST_BY_SUMMARY[r.requestSummary] ?? fb?.costAed ?? 0.31,
    shortlist,
    rerouted: fb?.rerouted,
  };
}

/* ------------------------------ sub-sections ------------------------------ */

function AgentsSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-12 w-80" />
      <Skeleton className="h-24 rounded-[14px]" />
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-96 rounded-[14px] lg:col-span-7" />
        <Skeleton className="h-96 rounded-[14px] lg:col-span-5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-72 rounded-[14px]" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-[14px]" />
    </div>
  );
}

/** One desk-total stat cell with hover sparkline popover (Phase 1 ticker-row pattern). */
function DeskStat({
  label,
  caption,
  children,
  spark,
  delay,
  onClick,
}: {
  label: string;
  caption: React.ReactNode;
  children: React.ReactNode;
  spark?: number[];
  delay: number;
  onClick?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: EASE }}
      className={cn("group relative min-w-0", onClick && "cursor-pointer")}
      onClick={onClick}
    >
      <p className="fm-mono text-[24px] text-ink-100">{children}</p>
      <p className="mt-1 text-[11px] uppercase tracking-[0.1em] text-ink-500">{label}</p>
      <p className="mt-0.5 text-[11px] text-ink-500">{caption}</p>
      {spark && (
        <div className="pointer-events-none absolute -top-2 left-0 z-10 hidden -translate-y-full rounded-lg border border-hairline bg-ink-800 p-3 shadow-lg group-hover:block">
          <Sparkline data={spark} width={140} height={32} />
          <p className="mt-1 text-[10px] text-ink-500">trailing 30 days</p>
        </div>
      )}
    </motion.div>
  );
}

/* ------------------------------ main page ------------------------------ */

type Filter = "all" | "active" | "degraded";
type SortKey = "accuracy" | "latency" | "cost" | "calls";

export default function Agents() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const enabled = isAuthenticated;

  const rosterQ = trpc.agents.roster.useQuery(undefined, { enabled, retry: false });
  const totalsQ = trpc.agents.deskTotals.useQuery(undefined, { enabled, retry: false });
  const logQ = trpc.agents.routingLog.useQuery(undefined, { enabled, retry: false });

  const [paused, setPaused] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [liveRows, setLiveRows] = useState<RoutingRow[]>([]);
  const poolIdx = useRef(0);
  const idSeq = useRef(1000);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<SortKey>("accuracy");
  const [flashTA, setFlashTA] = useState(false);
  const [reviewKey, setReviewKey] = useState<string | null>(null);

  /* data with design fallbacks */
  const agents: AgentDef[] = useMemo(() => {
    const rows = rosterQ.data?.agents;
    if (!rows || rows.length === 0) return AGENT_ROSTER;
    return (rows as unknown as ApiAgent[]).map(normalizeAgent);
  }, [rosterQ.data]);

  const specialists = useMemo(() => {
    const s = rosterQ.data?.contractSpecialists;
    return s && s.length > 0 ? s : CONTRACT_SPECIALISTS;
  }, [rosterQ.data]);

  const totals = totalsQ.data ?? { ...DESK_TOTALS, weights: ROUTING_WEIGHTS };

  const baseRows: RoutingRow[] = useMemo(() => {
    const rows = logQ.data?.rows;
    if (!rows || rows.length === 0) return ROUTING_ROWS;
    return (rows as unknown as ApiRoutingRow[]).map(normalizeRow);
  }, [logQ.data]);

  /* live feed — a new demo row slides in every ~4s, capped at 20 */
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      const src = LIVE_POOL[poolIdx.current % LIVE_POOL.length];
      poolIdx.current += 1;
      const row: RoutingRow = {
        ...src,
        id: idSeq.current++,
        time: new Date().toTimeString().slice(0, 8),
      };
      setLiveRows((prev) => [row, ...prev].slice(0, Math.max(0, 20 - baseRows.length)));
    }, 4000);
    return () => window.clearInterval(t);
  }, [paused, baseRows.length]);

  const allRows = [...liveRows, ...baseRows];

  /* roster filter + sort */
  const visibleAgents = useMemo(() => {
    let list = [...agents];
    if (filter !== "all") list = list.filter((a) => (filter === "degraded" ? a.status !== "active" : a.status === "active"));
    const key = (a: AgentDef) =>
      sort === "accuracy"
        ? a.accuracyPct ?? -1
        : sort === "latency"
          ? -a.latencyMs
          : sort === "cost"
            ? a.costPer1kAed
            : a.requests30d;
    list.sort((a, b) => key(b) - key(a));
    return list;
  }, [agents, filter, sort]);

  const reviewAgent = reviewKey ? agents.find((a) => a.key === reviewKey) ?? null : null;

  const scrollToDegraded = () => {
    const el = document.getElementById("agent-technical_analysis");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlashTA(true);
    window.setTimeout(() => setFlashTA(false), 1800);
  };

  /* ---- auth gates ---- */
  if (authLoading) return <AgentsSkeleton />;
  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto max-w-md p-10 text-center">
        <Bot className="mx-auto h-9 w-9 text-brass" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-[26px] tracking-[-0.02em] text-ink-100">Agents</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
          Sign in to meet the 14 agents running your financial OS — measured, routed, and reviewed
          like employees, with every miss on the record.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-brass/40 px-5 py-2.5 text-[13.5px] font-medium text-ink-100 transition-colors hover:border-brass"
        >
          <LogIn className="h-4 w-4 text-brass" />
          Sign in to continue
        </Link>
      </div>
    );
  }
  if (rosterQ.isLoading && totalsQ.isLoading && logQ.isLoading) return <AgentsSkeleton />;

  return (
    <div className="space-y-10">
      {/* 1 — header + desk totals */}
      <header>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex items-start gap-3"
          >
            <PlannerMark size={28} className="mt-1.5" />
            <div>
              <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Agents</h1>
              <p className="mt-1 text-[13px] text-ink-500">
                The 14 agents running your financial OS — measured, routed, reviewed.
              </p>
            </div>
          </motion.div>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ink-900 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-signal-up",
                paused && "text-ink-500"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  paused ? "bg-ink-500" : "animate-pulse bg-signal-up"
                )}
              />
              {paused ? "Paused" : "Live"}
            </span>
            <button
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-md border border-hairline px-3 py-1.5 text-[12.5px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Resume routing" : "Pause routing"}
            </button>
          </div>
        </div>

        {/* desk totals band */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="fm-card mt-6 grid grid-cols-2 gap-x-4 gap-y-6 px-6 py-5 md:grid-cols-3 xl:grid-cols-6"
        >
          <DeskStat
            label="Routed requests (30d)"
            caption="across 14 agents"
            spark={seededSeries("totals-req", 300, 30)}
            delay={0}
          >
            <CountUp value={totals.routedRequests30d} delay={0} />
          </DeskStat>
          <DeskStat
            label="Mean latency"
            caption={<span className="text-amber">p95 1.4s</span>}
            spark={seededSeries("totals-lat", 500, 40)}
            delay={0.06}
          >
            <CountUp value={totals.meanLatencyMs} suffix="ms" delay={0.06} />
          </DeskStat>
          <DeskStat
            label="Total compute cost"
            caption="AED 2.10 / 1k calls"
            spark={seededSeries("totals-cost", 0.6, 0.2)}
            delay={0.12}
          >
            <span className="text-[#8B7FD4]">
              AED <CountUp value={totals.totalCostAed} decimals={2} delay={0.12} />
            </span>
          </DeskStat>
          <DeskStat
            label="Mean accuracy"
            caption="resolved calls, trailing 90d · committee 83%"
            spark={seededSeries("totals-acc", 87, 1.5)}
            delay={0.18}
          >
            <CountUp value={totals.meanAccuracyPct} suffix="%" delay={0.18} />
          </DeskStat>
          <DeskStat
            label="Active agents"
            caption={<span className="text-amber">1 degraded — jump to card</span>}
            spark={seededSeries("totals-active", 13, 0.4)}
            delay={0.24}
            onClick={scrollToDegraded}
          >
            {totals.activeAgents} / {totals.totalAgents}
          </DeskStat>
          <DeskStat
            label="Most improved"
            caption="measured outcome delta"
            spark={seededSeries("totals-improved", 4, 1)}
            delay={0.3}
          >
            <span className="text-signal-up">
              {totals.mostImproved.agent} +{totals.mostImproved.improvementPct}%
            </span>
          </DeskStat>
        </motion.div>
      </header>

      {/* 2 — the Planner's desk */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* routing log */}
        <div className="fm-card overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <h2 className="fm-eyebrow text-[11px]">Routing log · Live</h2>
            <span className="fm-mono text-[11px] text-ink-500">{allRows.length} rows</span>
          </div>
          <div>
            <AnimatePresence initial={false}>
              {allRows.map((row) => (
                <motion.div
                  key={row.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <RoutingLogRow
                    row={row}
                    expanded={expandedId === row.id}
                    onToggle={() => setExpandedId((cur) => (cur === row.id ? null : row.id))}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {paused && (
            <div className="flex flex-col items-center gap-2 border-t border-dashed border-ink-700 px-4 py-8 text-center">
              <PlannerMark size={32} className="opacity-40" />
              <p className="text-[13px] text-ink-500">Routing paused — the desk is holding new requests.</p>
            </div>
          )}
          <p className="border-t border-hairline px-4 py-3 text-[12px] text-ink-400">
            Routed like an institutional desk: the best available specialist for this task — not the
            same agent every time.
          </p>
        </div>

        {/* how the Planner decides */}
        <div className="fm-card p-6 lg:col-span-5">
          <div className="flex items-center gap-3">
            <PlannerMark size={28} />
            <div className="flex-1">
              <h3 className="text-[15px] font-semibold text-ink-100">The Planner — desk manager</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ink-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-signal-up">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-up" />
              Active
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
            {ROUTING_WEIGHTS.map((w, i) => (
              <div key={w.key} className="flex items-center gap-3">
                <span className="w-[150px] shrink-0 text-[13px] text-ink-400">{w.label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(w.weight / 0.3) * 100}%` }}
                    transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: EASE }}
                    className="h-full rounded-full bg-brass"
                  />
                </div>
                <span className="fm-mono w-[36px] text-right text-[12px] text-ink-100">
                  {w.weight.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 text-[13px] leading-relaxed text-ink-400">
            Every request is decomposed into tasks; each task is scored against the roster in real
            time. A degraded agent is routed around — accuracy is protected before speed.
          </p>

          <div className="mt-5 rounded-lg border border-hairline bg-ink-800/50 p-4">
            <p className="text-[11px] uppercase tracking-[0.1em] text-ink-500">Example trace</p>
            <p className="mt-2 text-[13px] text-ink-100">"TSLA deep-dive" → 4 tasks decomposed</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink-400">
              61% revenue from EVs · options volume top 1% · sentiment beta 2.1× → EV + Options +
              Sentiment.
            </p>
          </div>

          <Link
            to="/research"
            className="mt-5 inline-block text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            See the Planner assemble an expert panel live →
          </Link>
        </div>
      </section>

      {/* 3 — the roster */}
      <section>
        <SectionHeader title="The roster — 14 employees" />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {(["all", "active", "degraded"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[12px] font-medium capitalize transition-colors",
                  filter === f
                    ? "border-brass/60 text-brass"
                    : "border-hairline text-ink-400 hover:text-ink-100"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[12px] text-ink-500">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-md border border-hairline bg-ink-900 px-2 py-1 text-[12px] text-ink-100 outline-none"
            >
              <option value="accuracy">Accuracy</option>
              <option value="latency">Latency</option>
              <option value="cost">Cost</option>
              <option value="calls">Calls</option>
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleAgents.map((a, i) => (
            <AgentCard
              key={a.key}
              agent={a}
              index={i}
              flash={flashTA && a.key === "technical_analysis"}
              onReview={setReviewKey}
            />
          ))}
        </div>
      </section>

      {/* 4 — cost & contract specialists */}
      <section className="grid gap-4 lg:grid-cols-2">
        {/* cost panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="fm-card p-6"
        >
          <h2 className="fm-eyebrow text-[11px]">Compute cost — 30 days</h2>
          <p className="fm-mono mt-3 text-[28px] text-[#8B7FD4]">
            AED <CountUp value={totals.totalCostAed} decimals={2} />
          </p>
          <p className="mt-1 text-[12px] text-ink-500">≈ AED 0.66/day — less than a karak chai.</p>

          <div className="mt-5 space-y-2.5">
            {[
              { name: "Simulation", v: 4.2, note: "high per-call 0.84 × 96 calls" },
              { name: "Financial Analysis", v: 3.1 },
              { name: "Recommendation", v: 2.6 },
              { name: "Market Intelligence", v: 2.2 },
              { name: "Daily Briefing", v: 1.9 },
              { name: "Others", v: 5.8 },
            ].map((b, i) => (
              <div key={b.name} className="flex items-center gap-3" title={b.note}>
                <span className="w-[140px] shrink-0 truncate text-[12px] text-ink-400">{b.name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-700">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(b.v / 5.8) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: VIOLET, opacity: 0.7 }}
                  />
                </div>
                <span className="fm-mono w-[40px] text-right text-[12px] text-ink-100">
                  {b.v.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[12px] leading-relaxed text-ink-500">
            Cost is a routing criterion (weight 0.10) — expensive agents are only called when their
            accuracy justifies it.
          </p>
        </motion.div>

        {/* contract specialists */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.45, delay: 0.06, ease: EASE }}
          className="fm-card p-6"
        >
          <h2 className="fm-eyebrow text-[11px]">Contract specialists — summoned per asset</h2>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-400">
            The 10 dynamic experts from the Research page are contractors — summoned by the Planner
            per asset class, paid per call, reviewed like everyone else.
          </p>
          <ul className="mt-4 divide-y divide-hairline">
            {specialists.map((s, i) => (
              <motion.li
                key={s.key}
                initial={{ opacity: 0, scale: 0.97 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.25, delay: i * 0.03 }}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="rounded-full border border-dashed border-brass/50 px-2.5 py-1 text-[12px] text-brass">
                  {s.name}
                </span>
                <span className="fm-mono text-[12px] text-ink-100">
                  {s.accuracyPct !== null ? (
                    <span className="text-signal-up">{s.accuracyPct}%</span>
                  ) : (
                    <span className="rounded border border-hairline px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-ink-400">
                      new
                    </span>
                  )}
                  <span className="ml-2 text-ink-500">(n={s.n})</span>
                </span>
              </motion.li>
            ))}
          </ul>
          <Link
            to="/research"
            className="mt-4 inline-block text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            See a panel assembled live →
          </Link>
        </motion.div>
      </section>

      {/* 5 — accountability footer */}
      <motion.footer
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: EASE }}
        className="rounded-[14px] bg-paper px-8 py-5 text-center"
      >
        <p className="text-[15px] font-semibold text-ink-950">
          Every agent's record is public inside FolioMind. Every miss links to the Accuracy page.
          Every dirham of compute is accounted for.
        </p>
        <p className="mt-1.5 text-[12px] text-[#6B7280]">
          Committee accuracy 83% (12 months, n=52) · Agents are routed, not trusted.
        </p>
      </motion.footer>

      <ReviewDrawerContainer reviewKey={reviewKey} agent={reviewAgent} onClose={() => setReviewKey(null)} enabled={enabled} />
    </div>
  );
}

/** Drawer + its tRPC review query (separate component so hooks stay conditional-safe). */
function ReviewDrawerContainer({
  reviewKey,
  agent,
  onClose,
  enabled,
}: {
  reviewKey: string | null;
  agent: AgentDef | null;
  onClose: () => void;
  enabled: boolean;
}) {
  const reviewQ = trpc.agents.performanceReview.useQuery(
    { agentKey: reviewKey ?? "financial_analysis" },
    { enabled: enabled && reviewKey !== null, retry: false }
  );
  const review: AgentReview | null = useMemo(() => {
    if (reviewQ.data && reviewKey) {
      const d = reviewQ.data;
      return {
        tenureNote: d.tenureNote,
        strengths: d.strengths,
        weaknesses: d.weaknesses,
        misses: (d.misses ?? []).map((m) => ({ label: m.label, link: "/accuracy", note: m.note })),
        improvementLog: d.improvementLog,
      };
    }
    return reviewKey ? fallbackReview(reviewKey) : null;
  }, [reviewQ.data, reviewKey]);

  return (
    <AgentReviewDrawer
      open={reviewKey !== null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      agent={agent}
      review={review}
    />
  );
}
