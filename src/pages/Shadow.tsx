import { useMemo, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { Ghost, LogIn, X as XIcon } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import ComparisonHeader from "@/components/shadow/ComparisonHeader";
import AttributionWaterfall from "@/components/shadow/AttributionWaterfall";
import ShadowHoldingsTable from "@/components/shadow/ShadowHoldingsTable";
import ShadowTradeRow from "@/components/shadow/ShadowTradeRow";
import DivergenceMomentCard from "@/components/shadow/DivergenceMomentCard";
import MonthlySnapshotCard from "@/components/shadow/MonthlySnapshotCard";
import {
  FALLBACK_ATTRIBUTION,
  FALLBACK_COMPARISON,
  FALLBACK_DIVERGENCES,
  FALLBACK_HOLDINGS,
  FALLBACK_HOLDINGS_TOTALS,
  FALLBACK_SERIES,
  FALLBACK_SNAPSHOTS,
  FALLBACK_TRADES,
  type AttributionData,
  type ComparisonData,
  type DivergenceLike,
  type HoldingRow,
  type SeriesPoint,
  type SnapshotRow,
  type TradeRow,
} from "@/components/shadow/fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
type Period = "inception" | "ytd" | "12m" | "3m";
type TradeFilter = "all" | "buy" | "sell" | "diverged";

const TICKER_NAMES: Record<string, string> = {
  VWO: "Emerging Mkts ETF", NVDA: "Nvidia", MSFT: "Microsoft", ASMPT: "Asian Semi",
  INDA: "India ETF", GLD: "Gold", SMH: "Semis ETF", QQQ: "Nasdaq 100 ETF", SCRT: "Small-cap rotation",
};

const PERIOD_TABS: Array<{ key: Period; label: string }> = [
  { key: "inception", label: "Since inception" },
  { key: "ytd", label: "YTD" },
  { key: "12m", label: "12M" },
  { key: "3m", label: "3M" },
];

/* ------------------------- performance chart ------------------------- */

function Diamond({ cx, cy, size, large }: { cx: number; cy: number; size: number; large?: boolean }) {
  const s = size;
  const pts = `${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s} ${cx - s},${cy}`;
  return (
    <g className={large ? "drop-shadow" : undefined}>
      {/* two-tone fork diamond: left half ink-100, right half brass */}
      <polygon points={`${cx},${cy - s} ${cx - s},${cy} ${cx},${cy + s}`} fill="#EDEFF4" />
      <polygon points={`${cx},${cy - s} ${cx + s},${cy} ${cx},${cy + s}`} fill="#C9A45C" />
      <polygon points={pts} fill="none" stroke="#0B0E14" strokeWidth="0.75" opacity="0.6" />
    </g>
  );
}

interface ChartProps {
  series: SeriesPoint[];
  divergences: DivergenceLike[];
  view: "absolute" | "gap";
}

function PerformanceChart({ series, divergences, view }: ChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 1160;
  const H = 320;
  const PAD = { t: 24, r: 20, b: 30, l: 44 };
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;

  const yMax = view === "gap" ? 5.5 : 22;
  const x = (i: number) => PAD.l + (i / (series.length - 1)) * iw;
  const y = (v: number) => PAD.t + ih * (1 - v / yMax);

  const linePath = (key: "userCumulativePct" | "aiCumulativePct" | "gapPp") =>
    series.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const areaPath = (key: "userCumulativePct" | "aiCumulativePct" | "gapPp") =>
    `${linePath(key)} L${x(series.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;

  // divergence marker months (divergence moments that parted ways)
  const markers = useMemo(
    () =>
      divergences
        .filter((d) => d.direction !== "agreement")
        .map((d) => ({ d, i: series.findIndex((p) => p.month === d.month) }))
        .filter((m) => m.i >= 0),
    [divergences, series]
  );

  const monthTick = (ym: string) =>
    new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "2-digit" });

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - rect.left) / rect.width) * W;
          const i = Math.round(((px - PAD.l) / iw) * (series.length - 1));
          setHover(Math.max(0, Math.min(series.length - 1, i)));
        }}
        role="img"
        aria-label="Performance chart — you vs AI shadow"
      >
        {/* grid */}
        {Array.from({ length: 6 }).map((_, i) => {
          const v = (yMax / 5) * i;
          return (
            <g key={i}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="#171C27" strokeWidth="1" />
              <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" className="fill-ink-500" fontFamily="'IBM Plex Mono', monospace">
                {v.toFixed(0)}%
              </text>
            </g>
          );
        })}
        {/* zero baseline (gap view) */}
        {view === "gap" && (
          <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="#6B7484" strokeWidth="1" strokeDasharray="3 4" />
        )}
        {/* x ticks */}
        {series.map((p, i) =>
          i % 2 === 0 ? (
            <text key={p.month} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" className="fill-ink-500" fontFamily="'IBM Plex Mono', monospace">
              {monthTick(p.month)}
            </text>
          ) : null
        )}

        {view === "absolute" ? (
          <>
            <motion.path d={areaPath("aiCumulativePct")} fill="#C9A45C" fillOpacity="0.10" stroke="none" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, margin: "-20%" }} transition={{ duration: 0.8, delay: 0.6 }} />
            <motion.path d={areaPath("userCumulativePct")} fill="#FFFFFF" fillOpacity="0.08" stroke="none" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, margin: "-20%" }} transition={{ duration: 0.8, delay: 0.6 }} />
            <motion.path d={linePath("aiCumulativePct")} fill="none" stroke="#8A744A" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-20%" }} transition={{ duration: 1.2, ease: "easeOut" }} />
            <motion.path d={linePath("userCumulativePct")} fill="none" stroke="#EDEFF4" strokeWidth="2" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-20%" }} transition={{ duration: 1.2, ease: "easeOut" }} />
          </>
        ) : (
          <>
            <motion.path d={areaPath("gapPp")} fill="#C9A45C" fillOpacity="0.12" stroke="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
            <motion.path key="gapline" d={linePath("gapPp")} fill="none" stroke="#C9A45C" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: "easeOut" }} />
          </>
        )}

        {/* divergence markers */}
        {markers.map(({ d, i }, k) => {
          const big = d.key === "nvda_reduce";
          const cy = view === "gap" ? y(series[i].gapPp) : y((series[i].userCumulativePct + series[i].aiCumulativePct) / 2);
          return (
            <motion.g
              key={d.key}
              initial={{ scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, margin: "-20%" }}
              transition={{ duration: 0.2, delay: 1.2 + k * 0.12 }}
              style={{ transformOrigin: `${x(i)}px ${cy}px` }}
            >
              <Diamond cx={x(i)} cy={cy} size={big ? 9 : 6} large={big} />
              {big && (
                <text x={x(i) + 12} y={cy - 10} fontSize="11" className="fill-brass" fontFamily="Inter, sans-serif">
                  NVDA reduce call
                </text>
              )}
              <title>{`${d.title} — You: ${d.you} · AI: ${d.ai}`}</title>
            </motion.g>
          );
        })}

        {/* crosshair */}
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="#6B7484" strokeWidth="1" strokeDasharray="3 3" />
        )}
      </svg>

      {/* hover tooltip */}
      {hover != null && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-hairline bg-ink-950/95 px-3 py-2 shadow-lg"
          style={{
            left: `${(x(hover) / W) * 100}%`,
            top: 8,
            transform: hover > series.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
          }}
        >
          <p className="font-mono text-[12px] text-ink-100">{monthTick(series[hover].month)}</p>
          <p className="font-mono text-[11px] tabular-nums text-ink-400">
            You +{series[hover].userCumulativePct.toFixed(1)}% · Shadow +{series[hover].aiCumulativePct.toFixed(1)}%
          </p>
          <p className="font-mono text-[11px] tabular-nums text-brass">Gap +{series[hover].gapPp.toFixed(1)}pp</p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- page -------------------------------- */

function ShadowSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-[200px] rounded-[14px]" />
      <Skeleton className="h-[380px] rounded-[14px]" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-64 rounded-[14px] lg:col-span-7" />
        <Skeleton className="h-64 rounded-[14px] lg:col-span-5" />
      </div>
      <Skeleton className="h-72 rounded-[14px]" />
      <Skeleton className="h-80 rounded-[14px]" />
    </div>
  );
}

/** Shadow Portfolio (/shadow) — the settlement statement: you vs the AI's mirror book. */
export default function Shadow() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const enabled = isAuthenticated;

  const compQ = trpc.shadow.comparison.useQuery(undefined, { enabled, retry: false });
  const attrQ = trpc.shadow.attribution.useQuery(undefined, { enabled, retry: false });
  const holdQ = trpc.shadow.holdings.useQuery(undefined, { enabled, retry: false });
  const tradeQ = trpc.shadow.trades.useQuery({ filter: "all", limit: 50 }, { enabled, retry: false });
  const snapQ = trpc.shadow.snapshots.useQuery(undefined, { enabled, retry: false });
  const divQ = trpc.shadow.divergences.useQuery(undefined, { enabled, retry: false });

  const [period, setPeriod] = useState<Period>("inception");
  const [chartView, setChartView] = useState<"absolute" | "gap">("absolute");
  const [tradeFilter, setTradeFilter] = useState<TradeFilter>("all");
  const [visibleCount, setVisibleCount] = useState(10);
  const [monthFilter, setMonthFilter] = useState<string | null>(null);

  /* ---- normalize data (fallbacks keep visuals alive without seed) ---- */
  const comparison: ComparisonData = useMemo(() => {
    const d = compQ.data;
    if (!d) return FALLBACK_COMPARISON;
    return {
      ...FALLBACK_COMPARISON,
      ...d,
      ai_return_pct: d.ai_return_pct ?? FALLBACK_COMPARISON.ai_return_pct,
      ytd: (d as { ytd?: ComparisonData["ytd"] }).ytd ?? FALLBACK_COMPARISON.ytd,
    } as ComparisonData;
  }, [compQ.data]);

  const attribution: AttributionData = useMemo(() => {
    const d = attrQ.data;
    if (!d || !d.steps?.length) return FALLBACK_ATTRIBUTION;
    return { ...FALLBACK_ATTRIBUTION, ...d } as AttributionData;
  }, [attrQ.data]);

  const holdings: HoldingRow[] = useMemo(() => {
    const d = holdQ.data;
    if (!d || d.holdings.length === 0) return FALLBACK_HOLDINGS;
    const diffByTicker = new Map(FALLBACK_HOLDINGS.map((h) => [h.ticker, h.diffPp]));
    const rows: HoldingRow[] = d.holdings.map((h) => ({
      id: h.id,
      ticker: h.ticker,
      name: h.name,
      weightPct: h.weightPct,
      entryPrice: h.entryPrice,
      currentPrice: h.currentPrice,
      returnPct: h.returnPct,
      recCount: h.recCount,
      diffPp: diffByTicker.get(h.ticker) ?? null,
    }));
    // ensure cash + other rows exist for the full-book picture
    if (!rows.some((r) => r.ticker === "CASH")) rows.push(FALLBACK_HOLDINGS.find((r) => r.ticker === "CASH")!);
    return rows;
  }, [holdQ.data]);

  const holdingsTotals = holdQ.data?.totals ?? FALLBACK_HOLDINGS_TOTALS;

  const trades: TradeRow[] = useMemo(() => {
    const d = tradeQ.data;
    if (!d || d.trades.length === 0) return FALLBACK_TRADES;
    return d.trades.map((t) => ({
      id: t.id,
      ticker: t.ticker,
      name: TICKER_NAMES[t.ticker],
      action: t.action,
      date: t.date,
      amountAed: t.amountAed,
      shares: null,
      recLabel: t.recLabel,
      recommendationId: t.recommendationId,
      outcomePct: t.outcomePct,
      userEcho: t.userEcho,
      note: t.note,
    }));
  }, [tradeQ.data]);

  const snapshots: SnapshotRow[] = useMemo(() => {
    const d = snapQ.data;
    if (!d || d.snapshots.length === 0) return FALLBACK_SNAPSHOTS;
    return d.snapshots.map((s) => ({
      month: s.month,
      userReturnPct: s.userReturnPct,
      aiReturnPct: s.aiReturnPct,
      gapPp: s.gapPp,
      story: s.story,
    }));
  }, [snapQ.data]);

  const series: SeriesPoint[] = useMemo(() => {
    const d = snapQ.data;
    if (!d || !d.series?.length) return FALLBACK_SERIES;
    return d.series as SeriesPoint[];
  }, [snapQ.data]);

  const divergences: DivergenceLike[] = useMemo(() => {
    const d = divQ.data;
    if (!d || d.divergences.length === 0) return FALLBACK_DIVERGENCES;
    return d.divergences as DivergenceLike[];
  }, [divQ.data]);

  /* ---- trade feed filtering / pagination ---- */
  const filteredTrades = useMemo(() => {
    let out = trades;
    if (tradeFilter === "buy") out = out.filter((t) => t.action === "BUY");
    if (tradeFilter === "sell") out = out.filter((t) => t.action === "SELL" || t.action === "TRIM");
    if (tradeFilter === "diverged") out = out.filter((t) => t.userEcho && t.userEcho !== "acted");
    if (monthFilter) out = out.filter((t) => t.date.startsWith(monthFilter));
    return out;
  }, [trades, tradeFilter, monthFilter]);
  const visibleTrades = filteredTrades.slice(0, visibleCount);

  const counts = useMemo(
    () => ({
      all: trades.length,
      buy: trades.filter((t) => t.action === "BUY").length,
      sell: trades.filter((t) => t.action === "SELL" || t.action === "TRIM").length,
      diverged: trades.filter((t) => t.userEcho && t.userEcho !== "acted").length,
    }),
    [trades]
  );

  /* ---- auth gates ---- */
  if (authLoading) return <ShadowSkeleton />;
  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto max-w-md p-10 text-center">
        <Ghost className="mx-auto h-9 w-9 text-brass" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-[26px] tracking-[-0.02em] text-ink-100">Shadow Portfolio</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
          Sign in to audit what would have happened if you'd followed every committee recommendation —
          with full gap attribution, and full honesty about where the AI was wrong too.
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
  if (compQ.isLoading && snapQ.isLoading) return <ShadowSkeleton />;

  return (
    <div className="space-y-8">
      {/* 1 — header */}
      <header>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="flex items-center gap-3"
            >
              <Ghost className="h-7 w-7 text-brass" strokeWidth={1.5} />
              <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Shadow Portfolio</h1>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05, ease: EASE }}
              className="mt-2 max-w-[640px] text-[14px] leading-relaxed text-ink-400"
            >
              Since January 2024, every committee recommendation has been auto-invested in a virtual
              portfolio mirroring yours. Same starting cash. Same market. Different discipline.
            </motion.p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {[
              `Tracking since ${comparison.since_label.toUpperCase()} · ${comparison.months} months`,
              `${comparison.trades_executed} virtual trades · all rec-linked`,
            ].map((chip, i) => (
              <motion.span
                key={chip}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 + i * 0.06 }}
                className="rounded-full border border-hairline bg-ink-900 px-3 py-1 font-mono text-[11px] tabular-nums text-ink-500"
              >
                {chip}
              </motion.span>
            ))}
          </div>
        </div>

        {/* period tabs */}
        <div className="mt-5 flex gap-1 border-b border-hairline">
          {PERIOD_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setPeriod(t.key)}
              className={cn(
                "relative px-3.5 pb-2.5 pt-1 text-[13px] font-medium transition-colors",
                period === t.key ? "text-brass" : "text-ink-500 hover:text-ink-100"
              )}
            >
              {t.label}
              {period === t.key && (
                <motion.span layoutId="shadow-period-underline" className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-brass" />
              )}
            </button>
          ))}
        </div>
      </header>

      {/* 2 — the settlement */}
      <ComparisonHeader data={comparison} period={period === "ytd" ? "ytd" : "inception"} />

      {/* 3 — performance chart */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Performance — You vs Shadow" />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 font-mono text-[12px]">
            <span className="flex items-center gap-1.5 text-ink-100">
              <span className="inline-block h-[2px] w-4 bg-ink-100" /> You +{comparison.user_return_pct.toFixed(1)}%
            </span>
            <span className="flex items-center gap-1.5 text-brass">
              <span className="inline-block h-[2px] w-4 bg-brass-soft" /> AI Shadow +{comparison.ai_return_pct.toFixed(1)}%
            </span>
            <span className="flex items-center gap-1.5 text-ink-500">◆ divergence</span>
          </div>
          <div className="flex rounded-md border border-hairline p-0.5">
            {(["absolute", "gap"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setChartView(v)}
                className={cn(
                  "rounded px-3 py-1 text-[12px] font-medium transition-colors",
                  chartView === v ? "bg-ink-800 text-brass" : "text-ink-500 hover:text-ink-100"
                )}
              >
                {v === "absolute" ? "Absolute %" : "Gap view"}
              </button>
            ))}
          </div>
        </div>
        <PerformanceChart series={series} divergences={divergences} view={chartView} />
      </motion.section>

      {/* 4 — gap attribution */}
      <motion.section
        id="shadow-attribution"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card scroll-mt-20 p-6"
      >
        <SectionHeader title={`Gap attribution — where the ${comparison.gap_pp.toFixed(1)}pp came from`} />
        <p className="-mt-2 mb-4 text-right text-[12px] text-ink-500">Sum of steps = total gap</p>
        <AttributionWaterfall data={attribution} />
      </motion.section>

      {/* 5 + 6 — AI was wrong too / divergence moments */}
      <div className="grid gap-6 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card border-l-2 border-l-signal-down/50 p-6 lg:col-span-7"
        >
          <SectionHeader title="Where the AI was wrong too" />
          <p className="-mt-2 mb-4 text-[12px] text-ink-500">{attribution.ai_mistakes.footer}</p>
          <ul className="divide-y divide-hairline">
            {attribution.ai_mistakes.mistakes.map((m, i) => (
              <motion.li
                key={m.key}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.06 }}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <p className="flex items-center gap-2.5 text-[14px] text-ink-400">
                  <XIcon className="h-4 w-4 shrink-0 text-ink-500" strokeWidth={2} />
                  <span className={m.shared ? "text-ink-500" : undefined}>{m.label}</span>
                </p>
                <span
                  className={cn(
                    "shrink-0 font-mono text-[13px] tabular-nums",
                    m.shared ? "text-ink-500" : "text-signal-down/80"
                  )}
                >
                  −{Math.abs(m.costPp).toFixed(1)}pp
                </span>
              </motion.li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] leading-relaxed text-ink-400">
            AI mistakes cost the shadow{" "}
            <span className="font-mono font-medium tabular-nums text-signal-down">
              {Math.abs(attribution.ai_mistakes.total_pp).toFixed(1)}pp
            </span>
            . Without them the gap would be +7.0pp — and without your two good calls it would be +5.9pp.
            The honest number is <span className="font-mono tabular-nums text-brass">+{comparison.gap_pp.toFixed(1)}pp</span>.
          </p>
          <Link to="/accuracy" className="mt-4 inline-block text-[13px] font-medium text-ink-500 transition-colors hover:text-brass">
            Full recommendation record →
          </Link>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
          className="lg:col-span-5"
        >
          <SectionHeader title="Divergence moments" />
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
            {divergences.map((d, i) => (
              <DivergenceMomentCard key={d.key} d={d} index={i} />
            ))}
          </div>
        </motion.section>
      </div>

      {/* 7 — shadow holdings */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Shadow holdings — what the AI holds right now" />
        <p className="-mt-2 mb-4 text-[12px] text-ink-500">
          The shadow's live book — every position traceable to a recommendation.
        </p>
        <ShadowHoldingsTable rows={holdings} totals={holdingsTotals} />
      </motion.section>

      {/* 8 — trade feed */}
      <motion.section
        id="shadow-feed-anchor"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card scroll-mt-20 p-6"
      >
        <SectionHeader title="Shadow trades — every virtual execution" />
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(["all", "buy", "sell", "diverged"] as const).map((f) => (
            <button
              key={f}
              onClick={() => {
                setTradeFilter(f);
                setVisibleCount(10);
              }}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] font-medium capitalize transition-colors",
                tradeFilter === f
                  ? "border-brass/50 bg-brass/10 text-brass"
                  : "border-hairline text-ink-500 hover:text-ink-100"
              )}
            >
              {f === "all" ? "All" : f === "buy" ? "Buys" : f === "sell" ? "Sells" : "Diverged"}
              <span className="ml-1.5 font-mono text-[10px] text-ink-500">{counts[f]}</span>
            </button>
          ))}
          {monthFilter && (
            <span className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-brass/10 px-3 py-1 text-[12px] text-brass">
              Filtered: {new Date(`${monthFilter}-01T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
              <button onClick={() => setMonthFilter(null)} aria-label="Clear month filter">
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline">
                {["Date", "Action", "Asset", "Virtual size", "Trigger", "To date", "You"].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-500 first:px-4 last:px-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody key={`${tradeFilter}-${monthFilter ?? "all"}`}>
              {visibleTrades.map((t, i) => (
                <ShadowTradeRow key={t.id} trade={t} index={i} />
              ))}
              {visibleTrades.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[13px] text-ink-500">
                    No virtual trades match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {visibleCount < filteredTrades.length && (
          <div className="mt-4 text-center">
            <button
              onClick={() => setVisibleCount((c) => c + 10)}
              className="rounded-full border border-hairline px-5 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:border-brass/50 hover:text-brass"
            >
              Load more ({filteredTrades.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </motion.section>

      {/* 9 — monthly snapshots */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Month by month" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {snapshots.map((s, i) => (
            <MonthlySnapshotCard
              key={s.month}
              s={s}
              index={i}
              highlight={s.month === "2025-01" ? "best" : s.month === "2024-05" ? "shared_loss" : null}
              selected={monthFilter === s.month}
              onSelect={(m) => {
                setMonthFilter((cur) => (cur === m ? null : m));
                document.getElementById("shadow-feed-anchor")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          ))}
        </div>
      </motion.section>

      {/* 10 — footer note */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: "-20%" }}
        transition={{ duration: 0.4 }}
        className="mt-12 text-center"
      >
        <p className="mx-auto max-w-[560px] text-[12px] leading-relaxed text-ink-500">
          The shadow trades with zero emotion and perfect discipline. You trade with a life. The gap is
          tuition — and it's narrowing.
        </p>
        <Link to="/research" className="mt-2 inline-block text-[12px] font-medium text-brass transition-colors hover:text-brass-soft">
          See how recommendations are made →
        </Link>
      </motion.footer>
    </div>
  );
}
