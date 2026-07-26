import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Target, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import SectionHeader from "@/components/SectionHeader";
import CheckpointPills from "./CheckpointPills";
import VerdictBadge from "./VerdictBadge";
import type { TrackRow } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

type TabKey = "all" | "accepted" | "declined" | "incorrect" | "pending";

const TABS: { key: TabKey; label: string; count: number }[] = [
  { key: "all", label: "All", count: 64 },
  { key: "accepted", label: "Accepted", count: 41 },
  { key: "declined", label: "Declined", count: 23 },
  { key: "incorrect", label: "Incorrect", count: 9 },
  { key: "pending", label: "Pending", count: 12 },
];

const ASSET_CLASSES = ["All asset classes", "US equities", "ETFs", "Intl/EM", "Fixed income/cash"];

function matchesTab(r: TrackRow, tab: TabKey): boolean {
  switch (tab) {
    case "all":
      return true;
    case "accepted":
      return r.decision === "accepted";
    case "declined":
      return r.decision === "declined";
    case "incorrect":
      return r.verdict === "INCORRECT";
    case "pending":
      return r.verdict === "PENDING";
  }
}

/** Full track-record table with filter tabs, search, CheckpointPills and expandable why rows. */
export default function TrackRecordTable({ rows }: { rows: TrackRow[] }) {
  const [tab, setTab] = useState<TabKey>("all");
  const [assetClass, setAssetClass] = useState(ASSET_CLASSES[0]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          matchesTab(r, tab) &&
          (assetClass === ASSET_CLASSES[0] || r.assetClass === assetClass) &&
          (search.trim() === "" || r.ticker.toLowerCase().includes(search.trim().toLowerCase()))
      ),
    [rows, tab, assetClass, search]
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="fm-card p-6"
    >
      <SectionHeader title="Track record — every recommendation, every checkpoint" />

      {/* Filter bar */}
      <div className="sticky top-14 z-10 -mx-6 mb-2 flex flex-wrap items-center gap-3 border-b border-hairline bg-ink-900 px-6 pb-3 pt-1">
        <div className="flex flex-wrap items-center gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "relative rounded-md px-3 py-1.5 text-[13px] transition-colors",
                tab === t.key ? "text-ink-100" : "text-ink-500 hover:text-ink-400"
              )}
            >
              {t.label} <span className="font-mono text-[11px] tabular-nums text-ink-500">{t.count}</span>
              {tab === t.key && (
                <motion.span
                  layoutId="accuracy-tab-underline"
                  className="absolute inset-x-2 -bottom-[13px] h-[2px] rounded-full bg-brass"
                  transition={{ duration: 0.2 }}
                />
              )}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <select
            value={assetClass}
            onChange={(e) => setAssetClass(e.target.value)}
            className="rounded-md border border-hairline bg-ink-800 px-2 py-1.5 text-[12px] text-ink-400 focus:border-brass/50 focus:outline-none"
          >
            {ASSET_CLASSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="filter by ticker…"
            className="w-40 rounded-md border border-hairline bg-ink-800 px-2.5 py-1.5 font-mono text-[12px] text-ink-100 placeholder:text-ink-500 focus:border-brass/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Pending-heavy banner */}
      {tab === "pending" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-confidence-blue/30 bg-confidence-blue/5 px-3 py-2 text-[12px] text-confidence-blue">
          <Info size={14} />
          12 recommendations are still within their outcome window. Check back at each checkpoint.
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Target size={28} className="text-ink-500" strokeWidth={1.5} />
          <p className="text-[14px] text-ink-400">No recommendations match — widen the window.</p>
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline text-[11px] uppercase tracking-[0.12em] text-ink-500">
                <th className="py-2 pr-4 font-medium">Recommendation</th>
                <th className="py-2 pr-4 font-medium">Issued</th>
                <th className="py-2 pr-4 text-right font-medium">Score</th>
                <th className="py-2 pr-4 text-right font-medium">Conf</th>
                <th className="py-2 pr-4 font-medium">Decision</th>
                <th className="py-2 pr-4 font-medium">Outcome checks</th>
                <th className="py-2 pr-4 font-medium">Verdict</th>
                <th className="py-2 text-right font-medium">Why</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="popLayout">
                {filtered.map((r, i) => (
                  <Row
                    key={`${tab}-${r.id}`}
                    row={r}
                    index={i}
                    open={open === r.id}
                    onToggle={() => setOpen(open === r.id ? null : r.id)}
                  />
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  );
}

function Row({ row, index, open, onToggle }: { row: TrackRow; index: number; open: boolean; onToggle: () => void }) {
  return (
    <>
      <motion.tr
        layout="position"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, delay: index * 0.04 }}
        onClick={onToggle}
        className={cn(
          "cursor-pointer border-b border-hairline transition-colors",
          open ? "bg-ink-800" : "hover:bg-ink-800"
        )}
        style={{ height: 52 }}
      >
        <td className="py-2 pr-4">
          <span className="font-mono text-[13px] font-medium text-ink-100">{row.ticker}</span>
          <span className="ml-2 text-[13px] text-ink-400">· {row.actionLabel}</span>
        </td>
        <td className="py-2 pr-4 font-mono text-[12px] tabular-nums text-ink-500">{row.issued}</td>
        <td className="py-2 pr-4 text-right font-mono text-[13px] tabular-nums text-brass">
          {row.score}
          {row.scoreNote && <span title={row.scoreNote} className="ml-0.5 text-ink-500">*</span>}
        </td>
        <td className="py-2 pr-4 text-right font-mono text-[13px] tabular-nums text-ink-400">{row.confidence}%</td>
        <td className="py-2 pr-4">
          <span
            className={cn(
              "rounded-md border px-2 py-[3px] text-[10px] font-semibold uppercase tracking-[0.12em]",
              row.decision === "accepted"
                ? "border-signal-up/40 text-signal-up"
                : "border-hairline bg-ink-800 text-ink-500"
            )}
          >
            {row.decision}
          </span>
        </td>
        <td className="py-2 pr-4">
          <CheckpointPills checks={row.checks} />
        </td>
        <td className="py-2 pr-4">
          <VerdictBadge verdict={row.verdict} />
        </td>
        <td className="py-2 text-right">
          {open ? (
            <ChevronUp size={15} className="inline text-ink-100" />
          ) : (
            <ChevronDown size={15} className="inline text-ink-500 transition-colors group-hover:text-ink-100" />
          )}
        </td>
      </motion.tr>
      <AnimatePresence>
        {open && (
          <motion.tr
            key={`${row.id}-why`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-b border-hairline"
          >
            <td colSpan={8} className="p-0">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                exit={{ height: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="m-3 rounded-lg border border-hairline bg-ink-800 p-4">
                  <p className="max-w-3xl text-[13px] leading-relaxed text-ink-400">{row.why}</p>
                  <div className="mt-2 flex gap-4 text-[12px] font-medium">
                    <Link to="/research" className="text-brass transition-colors hover:text-brass-soft">
                      View original research →
                    </Link>
                    {row.twinLink && (
                      <Link to="/twin" className="text-[#8B7FD4] transition-colors hover:text-[#A79BE3]">
                        Twin adjustment applied →
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  );
}
