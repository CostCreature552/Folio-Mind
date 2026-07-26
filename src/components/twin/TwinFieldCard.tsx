import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flag, History, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import ConfidenceMeter from "@/components/twin/ConfidenceMeter";
import ProvenanceDrawer, { type TwinEvidence } from "@/components/twin/ProvenanceDrawer";
import { Textarea } from "@/components/ui/textarea";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export type TwinFieldKey =
  | "riskAppetite"
  | "behaviorTag"
  | "preferredIndustries"
  | "avgHoldingYears"
  | "cashComfortPct"
  | "emotionalBias"
  | "commonMistake";

interface TwinFieldCardProps {
  fieldKey: TwinFieldKey;
  label: string;
  confidence: number;
  index: number;
  /** Value renderers (one of the three) */
  numericValue?: number;
  numericDecimals?: number;
  numericSuffix?: string;
  textValue?: string;
  chips?: string[];
  /** Optional mini series + recalibration dots */
  spark?: number[];
  calibrationDots?: number[];
  sparkCaption?: string;
  /** Optional 3-bar mini distribution (used when no sparkline) */
  distribution?: { label: string; value: number }[];
  /** Provenance line: "pre [link] post" — link opens the drawer */
  provenance: { pre: string; link: string; post?: string };
  evidence: TwinEvidence[];
  footerNote?: React.ReactNode;
  /** Initial "That's not me" flagged state */
  flagged?: boolean;
  reviewNote?: string;
  correcting?: boolean;
  onCorrect: (field: TwinFieldKey, reason: string) => void;
  onShowHistory: () => void;
}

/** One modeled behavioral attribute: value, confidence, drift sparkline, provenance, correction control. */
export default function TwinFieldCard({
  fieldKey,
  label,
  confidence,
  index,
  numericValue,
  numericDecimals = 0,
  numericSuffix,
  textValue,
  chips,
  spark,
  calibrationDots,
  sparkCaption,
  distribution,
  provenance,
  evidence,
  footerNote,
  flagged: initialFlagged = false,
  reviewNote,
  correcting = false,
  onCorrect,
  onShowHistory,
}: TwinFieldCardProps) {
  const [flagged, setFlagged] = useState(initialFlagged);
  const [formOpen, setFormOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sparkGeom = useMemo(() => {
    if (!spark || spark.length < 2) return null;
    const w = 240;
    const h = 60;
    const min = Math.min(...spark);
    const max = Math.max(...spark);
    const range = max - min || 1;
    const stepX = w / (spark.length - 1);
    const pts = spark.map((v, i) => {
      const x = i * stepX;
      const y = h - 4 - ((v - min) / range) * (h - 10);
      return { x, y };
    });
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const area = `${line} L${w},${h} L0,${h} Z`;
    return { w, h, line, area, pts, stepX };
  }, [spark]);

  const submit = () => {
    setFormOpen(false);
    setFlagged(true);
    onCorrect(fieldKey, reason.trim());
    setReason("");
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.5, delay: index * 0.06, ease: EASE }}
        className={cn(
          "relative flex flex-col rounded-[14px] border bg-ink-900 p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5",
          flagged
            ? "border-amber/60 before:absolute before:inset-y-3 before:left-0 before:w-[2px] before:rounded-full before:bg-amber"
            : "border-hairline hover:border-ink-700"
        )}
        style={{ borderTopWidth: 2, borderTopColor: flagged ? "#E8B64C" : "#8B7FD4" }}
      >
        {/* 1 — label row */}
        <div className="flex items-center justify-between gap-2">
          <p className="font-sans text-[13px] uppercase tracking-[0.14em] text-ink-500">{label}</p>
          <AnimatePresence>
            {flagged && (
              <motion.span
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.2 }}
                className="rounded-md border border-amber/40 bg-amber/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber"
              >
                Under review
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* 2 — value row */}
        <div className="mt-3 flex items-end justify-between gap-3">
          <div className={cn("min-w-0", flagged && "opacity-60")}>
            {numericValue !== undefined && (
              <p className={cn("font-mono text-[28px] font-semibold tabular-nums", flagged ? "text-ink-400" : "text-ink-100")}>
                {numericValue.toFixed(numericDecimals)}
                {numericSuffix && <span className="ml-1.5 text-[15px] text-ink-500">{numericSuffix}</span>}
              </p>
            )}
            {textValue && (
              <p className={cn("font-serif text-[20px] italic leading-snug", flagged ? "text-ink-400" : "text-ink-100")}>
                “{textValue}”
              </p>
            )}
            {chips && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {chips.map((c) => (
                  <span
                    key={c}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[12px] font-medium",
                      flagged ? "border-ink-700 text-ink-400" : "border-[#8B7FD4]/50 text-[#8B7FD4]"
                    )}
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
          <ConfidenceMeter value={confidence} tone={flagged ? "amber" : "violet"} className="shrink-0 pb-1" />
        </div>

        {/* 3 — drift sparkline / distribution */}
        {sparkGeom && (
          <div className="mt-4">
            <svg
              viewBox={`0 0 ${sparkGeom.w} ${sparkGeom.h}`}
              className="h-[60px] w-full overflow-visible"
              aria-hidden
            >
              <motion.path
                d={sparkGeom.area}
                fill="#8B7FD4"
                fillOpacity={0.08}
                stroke="none"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.3 + index * 0.06 }}
              />
              <motion.path
                d={sparkGeom.line}
                fill="none"
                stroke="#8B7FD4"
                strokeWidth={1.75}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.25 + index * 0.06, ease: "easeOut" }}
              />
              {calibrationDots?.map((ci) => {
                const p = sparkGeom.pts[Math.min(ci, sparkGeom.pts.length - 1)];
                return (
                  <motion.circle
                    key={ci}
                    cx={p.x}
                    cy={p.y}
                    r={3}
                    fill="#C9A45C"
                    initial={{ scale: 0, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.25, delay: 0.8 + index * 0.06 }}
                  />
                );
              })}
            </svg>
            {sparkCaption && <p className="mt-1.5 text-[11px] leading-snug text-ink-500">{sparkCaption}</p>}
          </div>
        )}
        {distribution && (
          <div className="mt-4 space-y-2">
            {distribution.map((d, i) => (
              <div key={d.label} className="flex items-center gap-2.5">
                <span className="w-28 shrink-0 truncate text-[11px] text-ink-500">{d.label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
                  <motion.div
                    className="h-full rounded-full bg-[#8B7FD4]"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(d.value / Math.max(...distribution.map((x) => x.value))) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.3 + i * 0.08, ease: EASE }}
                  />
                </div>
                <span className="w-4 text-right font-mono text-[11px] tabular-nums text-ink-400">{d.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* 4 — provenance line */}
        <p className="mt-4 text-[12px] leading-relaxed text-ink-400">
          {provenance.pre}
          <button
            onClick={() => setDrawerOpen(true)}
            className="group relative mx-0.5 font-medium text-[#5B8DEF] transition-colors hover:text-[#7FA6F5]"
          >
            {provenance.link}
            <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-100 bg-current transition-transform duration-200 group-hover:scale-x-110" />
          </button>
          {provenance.post}
        </p>

        {/* flagged review note */}
        {flagged && reviewNote && (
          <p className="mt-2 text-[12px] leading-relaxed text-amber/80">{reviewNote}</p>
        )}

        {/* 5 — footer actions + correction form */}
        <div className="mt-auto pt-4">
          <AnimatePresence initial={false}>
            {formOpen && !flagged && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="overflow-hidden"
              >
                <Textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="What should it be instead?"
                  rows={2}
                  className="mb-2 resize-none border-ink-700 bg-ink-800 text-[13px] text-ink-100 placeholder:text-ink-500 focus-visible:ring-[#8B7FD4]"
                  autoFocus
                />
                <div className="mb-2 flex justify-end gap-2">
                  <button
                    onClick={() => setFormOpen(false)}
                    className="rounded-md px-2.5 py-1 text-[12px] text-ink-500 transition-colors hover:text-ink-400"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submit}
                    disabled={correcting}
                    className="flex items-center gap-1.5 rounded-md border border-amber/50 bg-amber/10 px-2.5 py-1 text-[12px] font-medium text-amber transition-colors hover:bg-amber/20 disabled:opacity-50"
                  >
                    <Send className="h-3 w-3" />
                    {correcting ? "Sending…" : "Flag for review"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2 border-t border-hairline pt-3">
            {!flagged ? (
              <button
                onClick={() => setFormOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-ink-500 transition-colors hover:bg-amber/10 hover:text-amber"
              >
                <Flag className="h-3.5 w-3.5" />
                That's not me
              </button>
            ) : (
              <span className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-medium text-amber/70">
                <Flag className="h-3.5 w-3.5" />
                Flagged — awaiting re-derivation
              </span>
            )}
            <button
              onClick={onShowHistory}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-ink-500 transition-colors hover:bg-ink-800 hover:text-ink-100"
            >
              <History className="h-3.5 w-3.5" />
              History
            </button>
          </div>
        </div>

        {footerNote && <div className="mt-3">{footerNote}</div>}
      </motion.div>

      <ProvenanceDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        fieldLabel={label}
        confidence={confidence}
        evidence={evidence}
      />
    </>
  );
}
