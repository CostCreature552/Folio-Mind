import { useState } from "react";
import { motion } from "framer-motion";
import { GitCompareArrows } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export interface TwinVersionEntry {
  version: string;
  when: string;
  summary: string;
  diff?: { field: string; before: string; after: string; delta: string; up: boolean }[];
}

export const CANONICAL_HISTORY: TwinVersionEntry[] = [
  {
    version: "v7",
    when: "12 days ago",
    summary: "Cash comfort band widened after rebalancing behavior",
    diff: [{ field: "Cash comfort band", before: "12–16%", after: "10–18%", delta: "+4pp band", up: true }],
  },
  {
    version: "v6",
    when: "6 weeks ago",
    summary: "Recency-bias confidence 78→86%",
    diff: [{ field: "Recency bias confidence", before: "78%", after: "86%", delta: "+8pp", up: true }],
  },
  {
    version: "v5",
    when: "3 months ago",
    summary: "Added India financials to preferred industries",
    diff: [{ field: "Preferred industries", before: "Semis, Cloud/SaaS", after: "+ India financials", delta: "+1 sector", up: true }],
  },
  {
    version: "v4",
    when: "5 months ago",
    summary: "Panic-sell tendency lowered (14 clean months)",
    diff: [{ field: "Panic-sell tendency", before: "0.17", after: "0.08", delta: "−0.09", up: false }],
  },
  {
    version: "v3",
    when: "7 months ago",
    summary: "Hype-chase penalty introduced (−8pts)",
    diff: [{ field: "Hype-chase score penalty", before: "0 pts", after: "−8 pts", delta: "−8 pts", up: false }],
  },
  {
    version: "v2",
    when: "9 months ago",
    summary: "Holding period revised 2.1→2.8 yrs",
    diff: [{ field: "Avg holding period", before: "2.1 yrs", after: "2.8 yrs", delta: "+0.7 yrs", up: true }],
  },
  { version: "v1", when: "12 months ago", summary: "Initial model from onboarding interview" },
];

interface VersionHistoryProps {
  /** Locally-added entries (from live corrections), newest first. */
  extraEntries?: TwinVersionEntry[];
}

/** Compact vertical rail of model versions, collapsible to 4 with "Show all". */
export default function VersionHistory({ extraEntries = [] }: VersionHistoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [diffEntry, setDiffEntry] = useState<TwinVersionEntry | null>(null);
  const entries = [...extraEntries, ...CANONICAL_HISTORY];
  const visible = expanded ? entries : entries.slice(0, 4);

  return (
    <div className="relative">
      {/* rail */}
      <motion.span
        className="absolute bottom-2 left-[7px] top-2 w-px origin-top bg-[#5A5187]"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, margin: "-10% 0px" }}
        transition={{ duration: 0.6, ease: EASE }}
        aria-hidden
      />

      <ul className="space-y-1">
        {visible.map((e, i) => (
          <motion.li
            key={`${e.version}-${i}`}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-5% 0px" }}
            transition={{ duration: 0.35, delay: 0.15 + i * 0.06, ease: EASE }}
            className="relative flex items-baseline gap-4 rounded-md py-2 pl-7 pr-2 transition-colors hover:bg-ink-800/60"
          >
            <span
              className="absolute left-[3.5px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border border-[#8B7FD4] bg-ink-900"
              aria-hidden
            />
            <span className="w-8 shrink-0 rounded border border-[#8B7FD4]/40 px-1 py-0.5 text-center font-mono text-[11px] tabular-nums text-[#8B7FD4]">
              {e.version}
            </span>
            <span className="w-24 shrink-0 font-mono text-[11px] tabular-nums text-ink-500">{e.when}</span>
            <span className="min-w-0 flex-1 text-[13px] leading-snug text-ink-400">{e.summary}</span>
            {e.diff && (
              <button
                onClick={() => setDiffEntry(e)}
                className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-ink-500 transition-colors hover:bg-ink-800 hover:text-[#8B7FD4]"
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                Diff
              </button>
            )}
          </motion.li>
        ))}
      </ul>

      {entries.length > 4 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 pl-7 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
        >
          {expanded ? "Show fewer" : `Show all ${entries.length} versions`}
        </button>
      )}

      {/* diff modal */}
      <Dialog open={diffEntry !== null} onOpenChange={(o) => !o && setDiffEntry(null)}>
        <DialogContent className="border-hairline bg-ink-900 sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-[20px] text-ink-100">
              {diffEntry?.version} — what changed
            </DialogTitle>
          </DialogHeader>
          {diffEntry?.diff && (
            <div className="space-y-3 pt-1">
              {diffEntry.diff.map((d) => (
                <div key={d.field} className="rounded-lg border border-hairline bg-ink-800/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-ink-500">{d.field}</p>
                  <div className="mt-2 flex items-center gap-3 font-mono text-[14px] tabular-nums">
                    <span className="text-signal-down">{d.before}</span>
                    <span className="text-ink-500">→</span>
                    <span className="text-signal-up">{d.after}</span>
                    <span
                      className={
                        d.up
                          ? "ml-auto rounded border border-signal-up/30 bg-signal-up/10 px-1.5 py-0.5 text-[11px] text-signal-up"
                          : "ml-auto rounded border border-signal-down/30 bg-signal-down/10 px-1.5 py-0.5 text-[11px] text-signal-down"
                      }
                    >
                      {d.delta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
