import { useMemo } from "react";
import { motion } from "framer-motion";
import { trpc } from "@/providers/trpc";
import SectionHeader from "@/components/SectionHeader";
import StatsHeader from "@/components/accuracy/StatsHeader";
import CalibrationChart from "@/components/accuracy/CalibrationChart";
import CaseStudyNvda from "@/components/accuracy/CaseStudyNvda";
import TrackRecordTable from "@/components/accuracy/TrackRecordTable";
import { FALLBACK_STATS, FALLBACK_ROWS, type AccuracyStatsLike, type TrackRow } from "@/components/accuracy/fallback";
import type { Checkpoint } from "@/components/accuracy/CheckpointPills";
import type { VerdictKind } from "@/components/accuracy/VerdictBadge";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const TICKER_ASSET_CLASS: Record<string, string> = {
  NVDA: "US equities", AAPL: "US equities", MSFT: "US equities", TSLA: "US equities",
  SMCI: "US equities", AMZN: "US equities", GOOGL: "US equities",
  "ASMPT.HK": "Intl/EM", ASMPT: "Intl/EM", "RELIANCE.NS": "Intl/EM", "HDFCBANK.NS": "Intl/EM",
  VWO: "Intl/EM", INDY: "Intl/EM", INDA: "Intl/EM", "EMAAR.AE": "Intl/EM",
  VOO: "ETFs", QQQ: "ETFs", SPY: "ETFs", GLD: "ETFs",
};

interface ApiOutcome {
  checkpoint: "3m" | "6m" | "12m";
  correct: boolean | null;
  outcomePct: number | null;
  why: string | null;
}

interface ApiRec {
  id: number;
  ticker: string | null;
  action: string;
  title: string;
  compositeScore: number;
  confidenceBreakdown: unknown;
  status: "pending" | "accepted" | "declined";
  createdAt: string | Date;
  outcomes: ApiOutcome[];
}

function assetClassOf(ticker: string | null, action: string): string {
  if (!ticker) return action === "debt" ? "Fixed income/cash" : "Other";
  return TICKER_ASSET_CLASS[ticker] ?? "US equities";
}

function issuedLabel(createdAt: string | Date): string {
  const d = new Date(createdAt);
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "1 wk ago";
  if (days < 45) return `${Math.round(days / 7)} wk ago`;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function mapApiRows(recs: ApiRec[]): TrackRow[] {
  return recs.map((r) => {
    const checkpoints = (["3m", "6m", "12m"] as const).map((cp): Checkpoint => {
      const o = r.outcomes.find((x) => x.checkpoint === cp);
      if (!o || o.correct == null) return { state: "pending" };
      const pct = o.outcomePct != null ? ` (${o.outcomePct > 0 ? "+" : ""}${o.outcomePct.toFixed(1)}%)` : "";
      return {
        state: o.correct ? "correct" : "incorrect",
        note: `${cp.toUpperCase()}: ${o.why ?? (o.correct ? "thesis confirmed" : "thesis failed")}${pct}`,
      };
    });
    const resolved = r.outcomes.filter((o) => o.correct != null);
    const last = resolved[resolved.length - 1];
    const avoidAction = /avoid|reduce|trim|delay|sell|debt/i.test(r.action);
    let verdict: VerdictKind = "PENDING";
    if (last) {
      verdict = last.correct
        ? r.status === "declined"
          ? "MISSED-CALL"
          : avoidAction
            ? "AVOIDED-LOSS"
            : "CORRECT"
        : "INCORRECT";
    }
    const conf = (r.confidenceBreakdown as { final?: number } | null)?.final ?? 70;
    return {
      id: String(r.id),
      ticker: r.ticker ?? "Cash",
      actionLabel: r.title,
      assetClass: assetClassOf(r.ticker, r.action),
      issued: issuedLabel(r.createdAt),
      score: r.compositeScore,
      confidence: Math.round(conf),
      decision: r.status === "declined" ? "declined" : "accepted",
      checks: checkpoints as [Checkpoint, Checkpoint, Checkpoint],
      verdict,
      why:
        resolved.length === 0
          ? "Checks pending — thesis tracked at each checkpoint."
          : (last?.why ?? (verdict === "INCORRECT" ? "INCORRECT — thesis failed its checkpoint." : "Thesis confirmed at its checkpoints.")),
      twinLink: false,
    };
  });
}

function AccuracySkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-56 rounded-[14px] border border-hairline bg-ink-900" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-96 rounded-[14px] border border-hairline bg-ink-900 lg:col-span-7" />
        <div className="h-96 rounded-[14px] border border-hairline bg-ink-900 lg:col-span-5" />
      </div>
      <div className="h-72 rounded-[14px] border border-hairline bg-ink-900" />
      <div className="h-96 rounded-[14px] border border-hairline bg-ink-900" />
    </div>
  );
}

/** Committee Accuracy page (/accuracy) — radical accountability ledger. */
export default function Accuracy() {
  const statsQ = trpc.evaluation.stats.useQuery(undefined, { retry: false });
  const trackQ = trpc.evaluation.trackRecord.useQuery(undefined, { retry: false });

  const loading = statsQ.isLoading && trackQ.isLoading;

  const stats: AccuracyStatsLike = useMemo(() => {
    const d = statsQ.data;
    if (!d || d.total === 0) return FALLBACK_STATS;
    return {
      ...d,
      byAssetClass: d.byAssetClass.map((c) =>
        c.assetClass === "Crypto" && c.n === 0 ? { ...c, accuracy: null } : c
      ),
    };
  }, [statsQ.data]);

  const rows: TrackRow[] = useMemo(() => {
    const d = trackQ.data;
    if (!d || d.length === 0) return FALLBACK_ROWS;
    return mapApiRows(d as unknown as ApiRec[]);
  }, [trackQ.data]);

  if (loading) return <AccuracySkeleton />;

  return (
    <div className="space-y-8">
      <StatsHeader stats={stats} />

      {/* Calibration + how to read */}
      <div className="grid gap-6 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card p-6 lg:col-span-7"
        >
          <SectionHeader title="Calibration · Does 78% confidence mean 78% right?" />
          <div className="mb-4 flex justify-end">
            <span className="rounded-full border border-amber/40 px-3 py-1 text-[11px] font-medium text-amber">
              slightly over-confident
            </span>
          </div>
          <CalibrationChart buckets={stats.calibration} />
          <p className="mt-4 text-[12px] text-ink-500">
            Since June, confidence scores are auto-discounted 2pp in the 70–80 band until calibration closes.
          </p>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
          className="fm-card p-6 lg:col-span-5"
        >
          <SectionHeader title="How to read this" />
          <ul className="space-y-3 text-[13px] leading-relaxed text-ink-400">
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-up" />
              Dots <span className="font-medium text-ink-100">above</span> the dashed line mean the committee was
              under-confident — it did better than it claimed.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-signal-down" />
              Dots <span className="font-medium text-ink-100">below</span> the line mean over-confident — claims
              outran outcomes.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
              Dot size is the sample size — small buckets (n=3) move fast, large ones (n=19) are the real signal.
            </li>
          </ul>
          <div className="mt-6 border-t border-hairline pt-4">
            <p className="mb-2 text-[11px] uppercase tracking-[0.12em] text-ink-500">Confidence meter</p>
            <div className="flex items-center gap-2">
              <span className="relative h-1 w-12 overflow-hidden rounded-full bg-ink-700">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-confidence-blue"
                  initial={{ width: 0 }}
                  whileInView={{ width: "76%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                />
              </span>
              <span className="font-mono text-[11px] tabular-nums text-confidence-blue">76% predicted</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="relative h-1 w-12 overflow-hidden rounded-full bg-ink-700">
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-brass"
                  initial={{ width: 0 }}
                  whileInView={{ width: "74%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                />
              </span>
              <span className="font-mono text-[11px] tabular-nums text-brass">74% realized</span>
            </div>
          </div>
        </motion.section>
      </div>

      <CaseStudyNvda />

      <TrackRecordTable rows={rows} />

      {/* Methodology footnote */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: "-20%" }}
        transition={{ duration: 0.3 }}
        className="grid gap-6 border-t border-hairline pt-6 text-[12px] leading-relaxed text-ink-500 md:grid-cols-3"
      >
        <p>
          <span className="font-medium text-ink-400">Scoring:</span> a recommendation is correct if its stated
          thesis outperforms its benchmark by the check date; avoid-recommendations are correct if the asset
          underperforms.
        </p>
        <p>
          <span className="font-medium text-ink-400">Pending:</span> checks younger than their horizon are grey;
          verdicts finalize at 12M.
        </p>
        <p>
          <span className="font-medium text-ink-400">Honesty rule:</span> declined recommendations are tracked
          identically — ignoring the committee does not hide the outcome.
        </p>
      </motion.footer>
    </div>
  );
}
