import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { useRef } from "react";
import { Pencil, Check, X, Target } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from "recharts";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import GoalRing from "@/components/GoalRing";
import Sparkline from "@/components/Sparkline";
import SectionHeader from "@/components/SectionHeader";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* ------------------------------ types ------------------------------ */
interface GoalRow {
  id: number;
  type: string;
  name: string;
  targetAed: number;
  currentAed: number;
  targetDate: string | null;
  monthlyContribution: number;
  progressPct: number;
  monthlyPlan: string;
}

const AED = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;

const STATUS_BY_TYPE: Record<string, { line: string; onTrack: boolean }> = {
  emergency_fund: { line: "On track · completes Oct 2025", onTrack: true },
  house: { line: "Est. Jun 2031 at current pace", onTrack: true },
  financial_independence: { line: "Est. 2049 · target 2044", onTrack: false },
};

const DETAIL_BY_TYPE: Record<string, string> = {
  emergency_fund: "6 months × AED 8,200",
  financial_independence: "25× annual expenses",
};

/* --------------------------- toast (local) -------------------------- */
function Toast({ message, onClose }: { message: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 3200);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-[12px] border border-brass/40 bg-ink-900 px-4 py-3 shadow-card"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brass/15">
            <Check className="h-3 w-3 text-brass" />
          </span>
          <p className="text-[13px] font-medium text-ink-100">{message}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------- skeletons ------------------------------ */
function CardSkeleton({ h = "h-[240px]" }: { h?: string }) {
  return <div className={cn("fm-card animate-pulse bg-ink-800/40", h)} />;
}

/* ------------------------- goal card (Section 1) -------------------- */
function GoalCard({
  goal,
  index,
  onEdit,
}: {
  goal: GoalRow;
  index: number;
  onEdit: (g: GoalRow) => void;
}) {
  const status = STATUS_BY_TYPE[goal.type] ?? {
    line: goal.targetDate ? `Target ${goal.targetDate}` : "No target date set",
    onTrack: true,
  };
  // mini projection: 8 months forward at current contribution
  const proj = useMemo(() => {
    const pts: number[] = [];
    let v = goal.currentAed;
    for (let i = 0; i < 8; i++) {
      v += goal.monthlyContribution;
      pts.push(Math.min(goal.targetAed, v));
    }
    return pts;
  }, [goal]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, delay: index * 0.12, ease: EASE }}
      className="fm-card group relative p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
    >
      <button
        onClick={() => onEdit(goal)}
        aria-label={`Edit ${goal.name}`}
        className="absolute right-4 top-4 rounded-md border border-transparent p-1.5 text-ink-500 opacity-0 transition-all hover:border-hairline hover:text-brass group-hover:opacity-100"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-center gap-4">
        <GoalRing percent={goal.progressPct} size={88} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink-100">{goal.name}</p>
          <p className="mt-1 font-mono text-[12.5px] tabular-nums text-ink-400">
            {AED(goal.currentAed)} / {goal.targetAed.toLocaleString("en-US")}
          </p>
          {DETAIL_BY_TYPE[goal.type] && (
            <p className="font-mono text-[11px] tabular-nums text-ink-500">{DETAIL_BY_TYPE[goal.type]}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium",
            status.onTrack
              ? "border-signal-up/25 bg-signal-up/10 text-signal-up"
              : "border-amber/30 bg-amber/10 text-amber"
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", status.onTrack ? "bg-signal-up" : "bg-amber")} />
          {status.onTrack ? "On track" : "Behind"}
        </span>
        <Sparkline data={proj} width={84} height={24} drawOnView />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-hairline pt-3">
        <p className="text-[12px] text-ink-500">{status.line}</p>
        <p className="font-mono text-[11.5px] tabular-nums text-brass">
          {AED(goal.monthlyContribution)}/mo
        </p>
      </div>
    </motion.div>
  );
}

/* ------------------- projection chart (Section 2) ------------------- */
interface ProjPoint {
  year: number;
  value: number;
  baseline: number;
}

const GOAL_MARKERS = [
  { year: 2025.75, label: "Emergency fund · Oct 2025" },
  { year: 2031.4, label: "House fund · Jun 2031" },
  { year: 2044.9, label: "FI target · 2044" },
];

function buildProjection(extra: number): ProjPoint[] {
  const startYear = 2025.37; // May 2025
  const endYear = 2046;
  const monthlyR = 0.07 / 12;
  const baseMonthly = 3000;
  let vAdj = 368200;
  let vBase = 368200;
  const pts: ProjPoint[] = [];
  const months = Math.round((endYear - startYear) * 12);
  for (let m = 0; m <= months; m++) {
    const yr = startYear + m / 12;
    const growth = Math.pow(1.03, m / 12); // 3% salary growth
    if (m % 6 === 0 || m === months) {
      pts.push({ year: Math.round(yr * 100) / 100, value: Math.round(vAdj), baseline: Math.round(vBase) });
    }
    vAdj = vAdj * (1 + monthlyR) + (baseMonthly + extra) * growth;
    vBase = vBase * (1 + monthlyR) + baseMonthly * growth;
  }
  return pts;
}

function DiamondDot(props: { cx?: number; cy?: number }) {
  const { cx = 0, cy = 0 } = props;
  return (
    <motion.path
      d={`M ${cx} ${cy - 6} L ${cx + 6} ${cy} L ${cx} ${cy + 6} L ${cx - 6} ${cy} Z`}
      fill="#C9A45C"
      stroke="#0B0E14"
      strokeWidth={1.5}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 15, delay: 1.2 }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    />
  );
}

function ProjectionChart({ extra, onExtra }: { extra: number; onExtra: (v: number) => void }) {
  const data = useMemo(() => buildProjection(extra), [extra]);
  const valueAt = (yr: number) => {
    let best = data[0];
    for (const p of data) if (Math.abs(p.year - yr) < Math.abs(best.year - yr)) best = p;
    return best.value;
  };
  const final = data[data.length - 1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
      className="fm-card p-5 lg:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-ink-100">Portfolio projection to 2045</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["7% annual return", "AED 3,000/mo", "3% salary growth"].map((c) => (
              <span
                key={c}
                className="rounded-full border border-hairline bg-ink-800 px-2.5 py-1 font-mono text-[10.5px] tabular-nums text-ink-400"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
        <div className="text-right">
          <p className="fm-eyebrow text-[11px]">Projected 2045</p>
          <p className="mt-1 font-mono text-[20px] font-medium tabular-nums text-brass">{AED(final.value)}</p>
          {extra > 0 && (
            <p className="font-mono text-[11px] tabular-nums text-signal-up">
              +{AED(final.value - final.baseline)} vs current pace
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
            <defs>
              <linearGradient id="projFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C9A45C" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#C9A45C" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1E2531" strokeDasharray="3 6" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
              tickLine={false}
              axisLine={{ stroke: "#1E2531" }}
              ticks={[2025, 2030, 2035, 2040, 2045]}
            />
            <YAxis
              tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(1)}M`}
              width={44}
            />
            <Tooltip
              contentStyle={{
                background: "#171C27",
                border: "1px solid #232A38",
                borderRadius: 10,
                fontFamily: "IBM Plex Mono",
                fontSize: 12,
              }}
              labelStyle={{ color: "#9AA3B2" }}
              formatter={(v: number | string) => [AED(Number(v)), "Projected"]}
              labelFormatter={(y) => `Year ${y}`}
            />
            {extra > 0 && (
              <Area
                type="monotone"
                dataKey="baseline"
                stroke="#8A744A"
                strokeDasharray="4 5"
                strokeWidth={1.25}
                fill="none"
                isAnimationActive={false}
              />
            )}
            <Area
              type="monotone"
              dataKey="value"
              stroke="#C9A45C"
              strokeWidth={2}
              fill="url(#projFill)"
              animationDuration={1400}
              animationEasing="ease-out"
            />
            {GOAL_MARKERS.map((m) => (
              <ReferenceDot key={m.label} x={m.year} y={valueAt(m.year)} shape={<DiamondDot />} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {GOAL_MARKERS.map((m) => (
          <span key={m.label} className="flex items-center gap-1.5 text-[11.5px] text-ink-500">
            <span className="inline-block h-2 w-2 rotate-45 bg-brass" aria-hidden />
            {m.label}
          </span>
        ))}
      </div>

      <div className="mt-5 rounded-[12px] border border-hairline bg-ink-800/50 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-ink-100">What if you invest more each month?</p>
          <p className="font-mono text-[13px] tabular-nums text-brass">+{AED(extra)}</p>
        </div>
        <Slider
          value={[extra]}
          onValueChange={([v]) => onExtra(v)}
          min={0}
          max={2000}
          step={250}
          className="mt-3"
          aria-label="Extra monthly investment"
        />
        <div className="mt-1.5 flex justify-between font-mono text-[10.5px] tabular-nums text-ink-500">
          <span>+AED 0</span>
          <span>+AED 2,000</span>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------- monthly plan (Section 3) ----------------------- */
function MonthlyPlan({ goals, onApply }: { goals: GoalRow[]; onApply: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const total = goals.reduce((s, g) => s + g.monthlyContribution, 0) || 1;
  const ordered = [...goals].sort((a, b) => b.monthlyContribution - a.monthlyContribution);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
      className="fm-card flex flex-col p-5 lg:p-6"
    >
      <p className="text-[15px] font-semibold text-ink-100">Monthly investment plan</p>
      <p className="mt-1 text-[12px] text-ink-500">Committee-suggested split of your budget</p>

      <div className="mt-5 space-y-4">
        {ordered.map((g, i) => {
          const pct = Math.round((g.monthlyContribution / total) * 100);
          return (
            <div key={g.id}>
              <div className="flex items-baseline justify-between">
                <p className="text-[13px] font-medium text-ink-100">{g.name}</p>
                <p className="font-mono text-[12px] tabular-nums text-ink-400">
                  {AED(g.monthlyContribution)} <span className="text-ink-500">· {pct}%</span>
                </p>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                <motion.div
                  className="h-full rounded-full bg-brass"
                  initial={{ width: 0 }}
                  animate={inView ? { width: `${pct}%` } : {}}
                  transition={{ duration: 0.8, delay: 0.15 + i * 0.06, ease: EASE }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ duration: 0.4, delay: 0.45, ease: EASE }}
        className="mt-5 rounded-[12px] border border-brass/25 bg-brass/5 p-4"
      >
        <p className="fm-eyebrow text-[10.5px] text-brass">Committee note</p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-400">
          Once your emergency fund hits 100% (Oct 2025), redirect its AED 800 to the House goal —
          pulling completion forward to Nov 2029.
        </p>
      </motion.div>

      <button
        onClick={onApply}
        className="mt-5 w-full rounded-[10px] border border-brass/50 bg-brass/10 py-2.5 text-[13.5px] font-semibold text-brass transition-colors hover:bg-brass/20"
      >
        Apply plan
      </button>
      <p className="mt-2 text-center font-mono text-[10.5px] tabular-nums text-ink-500">
        Total {AED(total)}/mo
      </p>
    </motion.div>
  );
}

/* -------------------- milestones (Section 4) ------------------------ */
const MILESTONES = [
  { label: "First AED 10k", date: "Mar 2023", done: true },
  { label: "AED 100k net worth", date: "Jan 2024", done: true },
  { label: "3-month fund", date: "Aug 2024", done: true },
  { label: "6-month fund", date: "Oct 2025", done: false },
  { label: "AED 250k house fund", date: "2031", done: false },
  { label: "Coast FI", date: "2038", done: false },
  { label: "Financial independence", date: "2044", done: false },
];

function CheckDraw() {
  return (
    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5">
      <motion.path
        d="M2 6.5 L4.8 9 L10 3"
        fill="none"
        stroke="#0B0E14"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.3, ease: EASE }}
      />
    </svg>
  );
}

function MilestonesStrip() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
      className="fm-card overflow-x-auto p-5 lg:p-6"
    >
      <div className="flex min-w-max items-center gap-3">
        {MILESTONES.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: i * 0.06, ease: EASE }}
            className="flex items-center gap-3"
          >
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-full border px-4 py-2",
                m.done ? "border-brass bg-brass text-ink-950" : "border-ink-700 text-ink-400"
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded-full",
                  m.done ? "bg-ink-950/15" : "border border-ink-500"
                )}
              >
                {m.done && <CheckDraw />}
              </span>
              <span className="whitespace-nowrap text-[12.5px] font-medium">{m.label}</span>
              <span className={cn("font-mono text-[10.5px] tabular-nums", m.done ? "text-ink-950/70" : "text-ink-500")}>
                {m.date}
              </span>
            </div>
            {i < MILESTONES.length - 1 && <span className="h-px w-6 bg-ink-700" aria-hidden />}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* ------------------------------- page ------------------------------- */
export default function Goals() {
  const query = trpc.goals.list.useQuery();
  const [overrides, setOverrides] = useState<Record<number, Partial<GoalRow>>>({});
  const [editing, setEditing] = useState<GoalRow | null>(null);
  const [form, setForm] = useState({ current: "", target: "", monthly: "" });
  const [extra, setExtra] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const goals: GoalRow[] = useMemo(
    () =>
      ((query.data ?? []) as GoalRow[]).map((g) => ({ ...g, ...(overrides[g.id] ?? {}) })).map((g) => ({
        ...g,
        progressPct: g.targetAed > 0 ? Math.round((g.currentAed / g.targetAed) * 1000) / 10 : 0,
      })),
    [query.data, overrides]
  );

  const monthlyTotal = goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const openEdit = (g: GoalRow) => {
    setEditing(g);
    setForm({
      current: String(g.currentAed),
      target: String(g.targetAed),
      monthly: String(g.monthlyContribution),
    });
  };

  const saveEdit = () => {
    if (!editing) return;
    const num = (s: string, fallback: number) => {
      const v = Number(s.replace(/,/g, ""));
      return Number.isFinite(v) && v >= 0 ? v : fallback;
    };
    setOverrides((o) => ({
      ...o,
      [editing.id]: {
        currentAed: num(form.current, editing.currentAed),
        targetAed: num(form.target, editing.targetAed),
        monthlyContribution: num(form.monthly, editing.monthlyContribution),
      },
    }));
    setEditing(null);
    setToast("Goal updated — projection recalculated");
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <p className="fm-eyebrow">FolioMind · Planning</p>
        <h1 className="mt-2 font-serif text-[34px] tracking-[-0.02em] text-ink-100">Goals</h1>
        <p className="mt-1.5 text-[14px] text-ink-400">
          {query.isLoading
            ? "Loading your goals…"
            : `${goals.length} active goal${goals.length === 1 ? "" : "s"} · ${AED(monthlyTotal)}/month allocated`}
        </p>
      </div>

      {/* Section 1 — goal cards */}
      <section>
        <SectionHeader title="Active goals" />
        {query.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : goals.length === 0 ? (
          <div className="fm-card flex flex-col items-center gap-3 py-14 text-center">
            <Target className="h-8 w-8 text-ink-500" strokeWidth={1.5} />
            <p className="text-[15px] font-medium text-ink-100">No goals yet</p>
            <p className="max-w-sm text-[13px] text-ink-400">
              Set a target — a house, an emergency fund, financial independence — and the committee
              will build a monthly plan around it.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {goals.map((g, i) => (
              <GoalCard key={g.id} goal={g} index={i} onEdit={openEdit} />
            ))}
          </div>
        )}
      </section>

      {/* Sections 2 + 3 — projection + monthly plan */}
      <section>
        <SectionHeader title="Projection & plan" />
        {query.isLoading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8"><CardSkeleton h="h-[440px]" /></div>
            <div className="lg:col-span-4"><CardSkeleton h="h-[440px]" /></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ProjectionChart extra={extra} onExtra={setExtra} />
            </div>
            <div className="lg:col-span-4">
              <MonthlyPlan goals={goals} onApply={() => setToast("Plan updated — takes effect 1 June")} />
            </div>
          </div>
        )}
      </section>

      {/* Section 4 — milestones */}
      <section>
        <SectionHeader title="Milestones" />
        <MilestonesStrip />
      </section>

      {/* Edit modal */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="border-hairline bg-ink-900 sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-[20px] text-ink-100">
              Edit {editing?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {(
              [
                { key: "current", label: "Saved so far (AED)" },
                { key: "target", label: "Target amount (AED)" },
                { key: "monthly", label: "Monthly contribution (AED)" },
              ] as const
            ).map((f) => (
              <label key={f.key} className="block">
                <span className="fm-eyebrow text-[11px]">{f.label}</span>
                <input
                  value={form[f.key]}
                  onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                  inputMode="numeric"
                  className="mt-1.5 w-full rounded-[10px] border border-hairline bg-ink-800 px-3.5 py-2.5 font-mono text-[14px] tabular-nums text-ink-100 outline-none transition-colors focus:border-brass/60"
                />
              </label>
            ))}
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setEditing(null)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-hairline py-2.5 text-[13px] font-medium text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
              <button
                onClick={saveEdit}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-brass/50 bg-brass/10 py-2.5 text-[13px] font-semibold text-brass transition-colors hover:bg-brass/20"
              >
                <Check className="h-3.5 w-3.5" /> Save goal
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
