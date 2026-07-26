import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import { ShieldAlert, TrendingDown, Activity, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import RiskGauge from "@/components/risk/RiskGauge";
import DrawdownChart from "@/components/risk/DrawdownChart";
import ConcentrationPanel, {
  type ConcentrationItem,
} from "@/components/risk/ConcentrationPanel";
import { EASE } from "@/components/portfolio/format";
import CrisisSection from "@/components/crisis/CrisisSection";

/* ---------- Fallback data (design.md §8 / risk.md) ---------- */
const FALLBACK = {
  riskScore: 6.8,
  riskBand: "Moderate-High",
  policyBand: [4, 7] as [number, number],
  volatility1Y: 18.6,
  benchmarkVolatility: 13.2,
  sharpe: 1.34,
  maxDrawdown: -22.4,
  maxDrawdownDate: "Mar 2025",
  recoveryDays: 61,
  beta: 1.21,
  betaBand: [1.0, 1.4] as [number, number],
  concentration: [
    { label: "US Tech", pct: 34, limitPct: 25, note: "Largest single risk" },
    { label: "Top-3 positions", pct: 41, limitPct: 40, note: "1% over limit" },
    { label: "Single stock max · NVDA", pct: 15.2, limitPct: 15 },
    { label: "Currency · USD", pct: 71, limitPct: null },
  ] as ConcentrationItem[],
  stressTests: [
    { scenario: "2020 COVID crash", portfolioPct: -31, benchmarkPct: -34, recoveryMonths: 9 },
    { scenario: "2022 rate shock", portfolioPct: -27, benchmarkPct: -25, recoveryMonths: 14 },
    { scenario: "2018 Q4", portfolioPct: -14, benchmarkPct: -14, recoveryMonths: 5 },
    { scenario: "2008 GFC", portfolioPct: -48, benchmarkPct: -51, recoveryMonths: 37, estLossAed: -198200 },
  ],
  note: "At 22 with a 25-yr horizon, these are survivable — the plan assumes 2 more crashes.",
};

/** Number that tweens whenever `value` changes. */
function Tween({
  value,
  decimals = 1,
  className,
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toFixed(decimals));
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration: 0.9, ease: EASE });
    return c.stop;
  }, [inView, value, mv]);
  return (
    <motion.span ref={ref} className={cn("tabular-nums", className)}>
      {text}
    </motion.span>
  );
}

interface MetricsView {
  riskScore: number;
  volatility1Y: number;
  sharpe: number;
  maxDrawdown: number;
  beta: number;
}

function StatCard({
  icon,
  label,
  value,
  suffix,
  note,
  noteTone,
  index,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  suffix?: string;
  note: string;
  noteTone: "amber" | "green" | "neutral";
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: EASE }}
      className="fm-card p-5"
    >
      <div className="flex items-center gap-2 text-ink-500">
        {icon}
        <p className="fm-eyebrow">{label}</p>
      </div>
      <p className="mt-3 font-mono text-[28px] leading-none text-ink-100">
        {value}
        {suffix && <span className="ml-1 text-[16px] text-ink-500">{suffix}</span>}
      </p>
      <p
        className={cn(
          "mt-2 text-[12px]",
          noteTone === "amber" && "text-amber",
          noteTone === "green" && "text-signal-up",
          noteTone === "neutral" && "text-ink-500"
        )}
      >
        {note}
      </p>
    </motion.div>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-44" />
      <Skeleton className="h-[160px] w-full" />
      <div className="grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-[300px] w-full" />
    </div>
  );
}

export default function Risk() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const query = trpc.risk.metrics.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const [preview, setPreview] = useState(false);

  const loading = authLoading || (isAuthenticated && query.isLoading);

  const d = query.data;
  const hasData = !!d;

  const base: MetricsView = {
    riskScore: d?.riskScore ?? FALLBACK.riskScore,
    volatility1Y: d?.volatility1Y ?? FALLBACK.volatility1Y,
    sharpe: d?.sharpe ?? FALLBACK.sharpe,
    maxDrawdown: d?.maxDrawdown ?? FALLBACK.maxDrawdown,
    beta: d?.beta ?? FALLBACK.beta,
  };
  // Preview values after trimming 4% US Tech → VWO (design: risk 6.3, vol 18.1)
  const m: MetricsView = preview
    ? { riskScore: 6.3, volatility1Y: 18.1, sharpe: base.sharpe + 0.04, maxDrawdown: -21.6, beta: 1.18 }
    : base;

  const policyBand: [number, number] = (d?.policyBand as [number, number]) ?? FALLBACK.policyBand;
  const betaBand = (d?.betaBand as [number, number]) ?? FALLBACK.betaBand;

  const concentration: ConcentrationItem[] = hasData
    ? (() => {
        const items: ConcentrationItem[] = [];
        const topSector = d.concentration.sector[0];
        if (topSector)
          items.push({
            label: topSector.key,
            pct: Math.round(topSector.pct * 10) / 10,
            limitPct: d.concentration.sectorLimitPct,
            note: topSector.pct > d.concentration.sectorLimitPct ? "Largest single risk" : undefined,
          });
        items.push({
          label: "Top-3 positions",
          pct: d.concentration.top3Pct,
          limitPct: d.concentration.top3LimitPct,
          note:
            d.concentration.top3Pct > d.concentration.top3LimitPct
              ? `${Math.round((d.concentration.top3Pct - d.concentration.top3LimitPct) * 10) / 10}% over limit`
              : undefined,
        });
        if (d.concentration.largestSingle)
          items.push({
            label: `Single stock max · ${d.concentration.largestSingle.ticker}`,
            pct: d.concentration.largestSingle.pct,
            limitPct: d.concentration.largestSingle.limitPct,
          });
        const usd = d.currencyExposure.find((c) => c.key === "USD");
        if (usd) items.push({ label: "Currency · USD", pct: usd.pct, limitPct: null });
        return items;
      })()
    : FALLBACK.concentration;



  if (loading) return <PageSkeleton />;

  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto mt-16 max-w-md p-8 text-center">
        <p className="fm-eyebrow">Risk</p>
        <p className="mt-3 text-[15px] text-ink-400">
          Sign in to load your portfolio risk metrics and stress tests.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-5 inline-block rounded-md bg-brass px-5 py-2 text-[14px] font-medium text-ink-950 transition-colors hover:bg-brass-soft"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Risk</h1>
          <p className="text-[14px] text-ink-400">
            Overall risk: {d?.riskBand ?? FALLBACK.riskBand} ·{" "}
            <span className="font-mono tabular-nums">{m.riskScore.toFixed(1)}/10</span> · within
            your policy band
          </p>
          <a
            href="#crisis"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            Crisis replay ↓
          </a>
        </div>
        {preview && (
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-full border border-confidence-blue/40 bg-confidence-blue/10 px-3 py-1 font-mono text-[12px] font-medium text-confidence-blue"
          >
            PREVIEW
          </motion.span>
        )}
      </div>

      {/* Gauge */}
      <RiskGauge value={m.riskScore} band={policyBand} />

      {/* Core metrics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          index={0}
          icon={<Activity className="h-3.5 w-3.5" />}
          label="Volatility (1Y)"
          value={<Tween value={m.volatility1Y} />}
          suffix="%"
          note={`vs S&P 500: ${FALLBACK.benchmarkVolatility}% — above benchmark`}
          noteTone="amber"
        />
        <StatCard
          index={1}
          icon={<Gauge className="h-3.5 w-3.5" />}
          label="Sharpe ratio"
          value={<Tween value={m.sharpe} decimals={2} />}
          note="Good — above 1.0 target"
          noteTone="green"
        />
        <StatCard
          index={2}
          icon={<TrendingDown className="h-3.5 w-3.5" />}
          label="Max drawdown"
          value={<Tween value={m.maxDrawdown} />}
          suffix="%"
          note={`${d?.maxDrawdownDate ?? FALLBACK.maxDrawdownDate} · recovered in ${d?.recoveryDays ?? FALLBACK.recoveryDays} days`}
          noteTone="neutral"
        />
        <StatCard
          index={3}
          icon={<ShieldAlert className="h-3.5 w-3.5" />}
          label="Beta"
          value={<Tween value={m.beta} decimals={2} />}
          note={`within your ${betaBand[0].toFixed(1)}–${betaBand[1].toFixed(1)} band`}
          noteTone="green"
        />
      </div>

      {/* Drawdown + concentration */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <DrawdownChart
            troughPct={d?.maxDrawdown ?? FALLBACK.maxDrawdown}
            troughDate={d?.maxDrawdownDate ?? FALLBACK.maxDrawdownDate}
          />
        </div>
        <ConcentrationPanel items={concentration} />
      </div>

      {/* Crisis stress testing (replaces Phase 1 stress-test preview) */}
      <CrisisSection />

      {/* Committee recommendations */}
      <div>
        <SectionHeader title="Committee risk recommendations" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fm-card border-l-2 border-l-brass p-5"
          >
            <p className="text-[15px] font-medium text-ink-100">
              Trim 4% US Tech (QQQ) → VWO
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-400">
              Lowers US Tech concentration to 30%, volatility to{" "}
              <span className="font-mono tabular-nums">18.1%</span>, risk score to{" "}
              <span className="font-mono tabular-nums">6.3</span>.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setPreview((p) => !p)}
                className={cn(
                  "rounded-md px-4 py-2 text-[13px] font-medium transition-colors",
                  preview
                    ? "bg-confidence-blue text-ink-950"
                    : "bg-brass text-ink-950 hover:bg-brass-soft"
                )}
              >
                {preview ? "Revert preview" : "Accept · preview impact"}
              </button>
              <button className="rounded-md border border-ink-700 px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:text-ink-100">
                Details
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
            className="fm-card p-5"
          >
            <p className="text-[15px] font-medium text-ink-100">
              Raise cash buffer to 12% ahead of CPI week
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-400">
              Optional defensive stance. Current cash 10.8% — a 1.2% top-up from next
              month's AED 3,000 contribution.
            </p>
            <div className="mt-4">
              <button className="rounded-md border border-ink-700 px-4 py-2 text-[13px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass">
                Accept
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
