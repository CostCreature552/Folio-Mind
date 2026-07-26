import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  AlertTriangle,
  Lightbulb,
  Stamp,
  Newspaper,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import ChangePill from "@/components/ChangePill";
import SectionHeader from "@/components/SectionHeader";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* ------------------------------ types ------------------------------ */
interface WatchItem { ticker: string; text: string; changePct: number }
interface EconItem { date: string; event: string; timeGst: string; impact: number }
interface EarningsItem { date: string; ticker: string; event: string }
interface ActionItem { text: string; done: boolean }
interface BriefRow {
  id: number;
  briefDate: string;
  marketSummary: string;
  portfolioSummary: string;
  watchlistUpdates: WatchItem[];
  economicCalendar: EconItem[];
  earningsCalendar: EarningsItem[];
  risks: string[];
  opportunities: string[];
  actionItems: ActionItem[];
}

function dateStr(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function prettyDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function shortNav(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const impactDots = (n: number) => (
  <span className="inline-flex gap-1">
    {[1, 2, 3].map((i) => (
      <motion.span
        key={i}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2 + i * 0.08, type: "spring", stiffness: 400, damping: 14 }}
        className={cn("h-1.5 w-1.5 rounded-full", i <= n ? "bg-brass" : "bg-ink-700")}
      />
    ))}
  </span>
);

/* ------------------------- skeleton / empty ------------------------- */
function BriefSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-[220px] animate-pulse rounded-[18px] border border-hairline bg-ink-800/40" />
      <div className="h-[200px] animate-pulse rounded-[14px] border border-hairline bg-ink-800/40" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-[220px] animate-pulse rounded-[14px] border border-hairline bg-ink-800/40" />
        <div className="h-[220px] animate-pulse rounded-[14px] border border-hairline bg-ink-800/40" />
      </div>
    </div>
  );
}

function EmptyBrief({ iso, onToday }: { iso: string; onToday: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="fm-card flex flex-col items-center gap-3 py-16 text-center"
    >
      <Newspaper className="h-8 w-8 text-ink-500" strokeWidth={1.5} />
      <p className="text-[15px] font-medium text-ink-100">No brief for {prettyDate(iso)}</p>
      <p className="max-w-sm text-[13px] text-ink-400">
        The committee didn't publish a morning brief on this date. Try a more recent day.
      </p>
      <button
        onClick={onToday}
        className="mt-1 rounded-[10px] border border-brass/50 bg-brass/10 px-4 py-2 text-[13px] font-semibold text-brass transition-colors hover:bg-brass/20"
      >
        Back to today's brief
      </button>
    </motion.div>
  );
}

/* ----------------------------- header ------------------------------ */
function BriefHeader({
  iso,
  offset,
  onOffset,
  read,
  onMarkRead,
}: {
  iso: string;
  offset: number;
  onOffset: (n: number) => void;
  read: boolean;
  onMarkRead: () => void;
}) {
  const headline = "The Morning Brief";
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="relative overflow-hidden rounded-[18px] border border-hairline"
    >
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/brief-hero.png)" }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-ink-950/72" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink-950/90 to-transparent" aria-hidden />

      {/* date switcher */}
      <div className="absolute right-4 top-4 flex items-center gap-1.5">
        <button
          onClick={() => onOffset(offset + 1)}
          aria-label="Previous brief"
          className="flex items-center gap-1 rounded-[8px] border border-hairline bg-ink-950/70 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-ink-400 backdrop-blur transition-colors hover:border-brass/50 hover:text-brass"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> {shortNav(dateStr(offset + 1))}
        </button>
        <button
          onClick={() => onOffset(Math.max(0, offset - 1))}
          disabled={offset === 0}
          aria-label="Next brief"
          className="flex items-center gap-1 rounded-[8px] border border-hairline bg-ink-950/70 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-ink-400 backdrop-blur transition-colors hover:border-brass/50 hover:text-brass disabled:opacity-40"
        >
          {offset > 0 ? shortNav(dateStr(offset - 1)) : "Today"} <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative flex min-h-[220px] flex-col justify-end p-7 lg:p-9">
        <p className="fm-eyebrow text-[11px] text-brass">FolioMind Intelligence Desk</p>
        <h1 className="mt-2 font-serif text-[34px] leading-[1.05] tracking-[-0.02em] text-ink-100 lg:text-[40px]">
          {headline.split(" ").map((w, i) => (
            <motion.span
              key={w + i}
              className="inline-block"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 + i * 0.008 * 10, ease: EASE }}
            >
              {w}&nbsp;
            </motion.span>
          ))}
        </h1>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-400">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-ink-500" />
            {prettyDate(iso)}
          </span>
          <span className="text-ink-700">·</span>
          <span>Prepared at 6:30 AM GST</span>
          <span className="text-ink-700">·</span>
          <span>4 min read</span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={onMarkRead}
            disabled={read}
            className={cn(
              "flex items-center gap-1.5 rounded-[9px] border px-3.5 py-2 text-[12.5px] font-medium transition-colors",
              read
                ? "border-brass/30 text-brass/70"
                : "border-brass/50 bg-brass/10 text-brass hover:bg-brass/20"
            )}
          >
            <Stamp className="h-3.5 w-3.5" />
            {read ? "Read" : "Mark as read"}
          </button>
        </div>
      </div>

      {/* read seal stamp */}
      <AnimatePresence>
        {read && (
          <motion.div
            initial={{ opacity: 0, scale: 2.2, rotate: -24 }}
            animate={{ opacity: 1, scale: 1, rotate: -12 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="pointer-events-none absolute bottom-6 right-7 flex h-16 w-16 items-center justify-center rounded-full border-2 border-brass/70 font-serif text-[11px] uppercase tracking-[0.18em] text-brass/80"
          >
            Read
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

/* ------------------------- portfolio mini chart --------------------- */
function MiniArea() {
  const data = [361.2, 358.9, 363.4, 360.1, 366.8, 368.2];
  const w = 560;
  const h = 90;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / (max - min || 1)) * (h - 14) - 4;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 w-full" preserveAspectRatio="none" style={{ height: 90 }}>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill="#C9A45C" opacity={0.12} />
      <motion.path
        d={line}
        fill="none"
        stroke="#C9A45C"
        strokeWidth={1.75}
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
      />
    </svg>
  );
}

/* ------------------------------ page -------------------------------- */
export default function DailyBrief() {
  const [offset, setOffset] = useState(0);
  const iso = dateStr(offset);
  const query = trpc.brief.byDate.useQuery({ date: iso });
  const brief = (query.data ?? null) as BriefRow | null;
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [readMap, setReadMap] = useState<Record<string, boolean>>({});
  const read = !!readMap[iso];

  useEffect(() => setChecked({}), [iso]);

  const doneCount = useMemo(
    () => (brief ? brief.actionItems.filter((_, i) => checked[i]).length : 0),
    [brief, checked]
  );

  return (
    <div className="space-y-8">
      <BriefHeader
        iso={iso}
        offset={offset}
        onOffset={setOffset}
        read={read}
        onMarkRead={() => setReadMap((m) => ({ ...m, [iso]: true }))}
      />

      {query.isLoading ? (
        <BriefSkeleton />
      ) : !brief ? (
        <EmptyBrief iso={iso} onToday={() => setOffset(0)} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={iso}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-8"
          >
            {/* Section 1 — overnight summary (paper panel) */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="rounded-[14px] border border-[#DDD6C4] bg-paper p-6 shadow-card lg:p-8"
            >
              <p className="font-sans text-[13px] uppercase tracking-[0.14em] text-[#8A744A]">
                Overnight summary
              </p>
              <h2 className="mt-3 font-serif text-[24px] leading-snug text-[#1A1A24]">
                A cooler inflation print steadies the tape into the Gulf open.
              </h2>
              <div className="mt-4 space-y-3">
                {brief.marketSummary.split(/(?<=\.)\s+(?=[A-Z])/).reduce<string[]>((acc, s, i) => {
                  const bucket = Math.floor(i / 2);
                  acc[bucket] = acc[bucket] ? `${acc[bucket]} ${s}` : s;
                  return acc;
                }, []).map((para, i) => (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.15 + i * 0.15, ease: EASE }}
                    className="max-w-3xl text-[14.5px] leading-[1.7] text-[#3C4150]"
                  >
                    {para}
                  </motion.p>
                ))}
              </div>
            </motion.section>

            {/* Sections 2 + 3 */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Portfolio overnight */}
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.5, ease: EASE }}
                className="fm-card p-5 lg:p-6"
              >
                <SectionHeader title="Your portfolio overnight" />
                <div className="flex items-center gap-3">
                  <p className="font-mono text-[24px] font-medium tabular-nums text-ink-100">368,200</p>
                  <ChangePill value={1.24} suffix="+5,060" />
                </div>
                <ul className="mt-4 space-y-2.5">
                  {[
                    { k: "Best", v: "NVDA position rebounded +3.1% overnight", tone: "text-signal-up" },
                    { k: "Worst", v: "INDY −0.4%", tone: "text-signal-down" },
                    { k: "Dividends", v: "MSFT AED 148 incoming 21 May", tone: "text-ink-400" },
                  ].map((r, i) => (
                    <motion.li
                      key={r.k}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: i * 0.08, ease: EASE }}
                      className="flex items-baseline gap-3 text-[13px]"
                    >
                      <span className="w-16 shrink-0 font-mono text-[11px] uppercase tracking-wider text-ink-500">
                        {r.k}
                      </span>
                      <span className={r.tone}>{r.v}</span>
                    </motion.li>
                  ))}
                </ul>
                <p className="mt-4 font-mono text-[10.5px] uppercase tracking-wider text-ink-500">
                  Last 5 sessions · AED '000
                </p>
                <MiniArea />
              </motion.section>

              {/* Watchlist updates */}
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
                className="fm-card p-5 lg:p-6"
              >
                <SectionHeader title="Watchlist updates" />
                <ul className="space-y-1">
                  {brief.watchlistUpdates.map((w, i) => (
                    <motion.li
                      key={w.ticker + i}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: i * 0.07, ease: EASE }}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-[10px] border-l-2 py-2.5 pl-3 pr-2 transition-colors hover:bg-ink-800",
                        w.changePct >= 3 ? "border-signal-up" : "border-transparent"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[12px] font-medium tabular-nums text-brass">{w.ticker}</p>
                        <p className="mt-0.5 truncate text-[13px] text-ink-400">{w.text}</p>
                      </div>
                      <ChangePill value={w.changePct} className="shrink-0" />
                    </motion.li>
                  ))}
                </ul>
              </motion.section>
            </div>

            {/* Section 4 — economic + earnings calendar */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="fm-card overflow-hidden"
            >
              <div className="p-5 pb-0 lg:p-6 lg:pb-0">
                <SectionHeader title="Economic & earnings calendar" />
              </div>
              <div className="overflow-x-auto px-2 pb-3">
                <table className="w-full min-w-[560px]">
                  <thead>
                    <tr className="border-b border-hairline text-left">
                      {["Day", "Event", "Time (GST)", "Impact"].map((h) => (
                        <th key={h} className="px-4 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {brief.economicCalendar.map((e, i) => (
                      <motion.tr
                        key={`econ-${i}`}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.35, delay: i * 0.04, ease: EASE }}
                        className="h-11 border-b border-hairline/60 transition-colors last:border-0 hover:bg-ink-800"
                      >
                        <td className="px-4 font-mono text-[12px] tabular-nums text-ink-500">{e.date}</td>
                        <td className="px-4 text-[13.5px] font-medium text-ink-100">{e.event}</td>
                        <td className="px-4 font-mono text-[12px] tabular-nums text-ink-400">{e.timeGst || "—"}</td>
                        <td className="px-4">{impactDots(e.impact)}</td>
                      </motion.tr>
                    ))}
                    {brief.earningsCalendar.map((e, i) => (
                      <motion.tr
                        key={`earn-${i}`}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.35, delay: (brief.economicCalendar.length + i) * 0.04, ease: EASE }}
                        className="h-11 transition-colors hover:bg-ink-800"
                      >
                        <td className="px-4 font-mono text-[12px] tabular-nums text-ink-500">{e.date}</td>
                        <td className="px-4 text-[13.5px] font-medium text-ink-100">
                          {e.event}
                          <span className="ml-2 rounded border border-brass/30 bg-brass/10 px-1.5 py-0.5 font-mono text-[10px] text-brass">
                            EARNINGS
                          </span>
                        </td>
                        <td className="px-4 font-mono text-[12px] tabular-nums text-brass">{e.ticker}</td>
                        <td className="px-4">{impactDots(2)}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.section>

            {/* Section 5 — risks & opportunities */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.5, ease: EASE }}
                className="fm-card border-t-2 border-t-signal-down p-5 lg:p-6"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-signal-down" />
                  <p className="fm-eyebrow text-signal-down/90">Risks on the radar</p>
                </div>
                <ul className="mt-4 space-y-3">
                  {brief.risks.map((r, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.1 + i * 0.1, ease: EASE }}
                      className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-400"
                    >
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-signal-down" />
                      {r}
                    </motion.li>
                  ))}
                </ul>
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
                className="fm-card border-t-2 border-t-signal-up p-5 lg:p-6"
              >
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-signal-up" />
                  <p className="fm-eyebrow text-signal-up/90">Opportunities</p>
                </div>
                <ul className="mt-4 space-y-3">
                  {brief.opportunities.map((o, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.1 + i * 0.1, ease: EASE }}
                      className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-400"
                    >
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-signal-up" />
                      {o}
                    </motion.li>
                  ))}
                </ul>
              </motion.section>
            </div>

            {/* Section 6 — action items */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="rounded-[14px] border border-brass/40 bg-ink-900 p-5 shadow-card lg:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="fm-eyebrow text-brass">Action items for today</p>
                <p className="font-mono text-[12px] tabular-nums text-ink-400">
                  {doneCount}/{brief.actionItems.length} done
                </p>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-ink-700">
                <motion.div
                  className="h-full rounded-full bg-brass"
                  animate={{ width: `${brief.actionItems.length ? (doneCount / brief.actionItems.length) * 100 : 0}%` }}
                  transition={{ duration: 0.4, ease: EASE }}
                />
              </div>
              <ol className="mt-5 space-y-2.5">
                {brief.actionItems.map((a, i) => {
                  const done = !!checked[i];
                  return (
                    <li key={i}>
                      <button
                        onClick={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
                        className="group flex w-full items-center gap-3.5 rounded-[10px] border border-hairline/60 px-4 py-3 text-left transition-colors hover:border-ink-700 hover:bg-ink-800/60"
                      >
                        <span className="font-mono text-[12px] tabular-nums text-ink-500">{i + 1}.</span>
                        <motion.span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border",
                            done ? "border-brass bg-brass" : "border-ink-500 group-hover:border-brass/60"
                          )}
                          animate={done ? { scale: [1, 1.25, 1] } : {}}
                          transition={{ duration: 0.3 }}
                        >
                          {done && (
                            <svg viewBox="0 0 12 12" className="h-3 w-3">
                              <motion.path
                                d="M2 6.5 L4.8 9 L10 3"
                                fill="none"
                                stroke="#0B0E14"
                                strokeWidth={2}
                                strokeLinecap="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.25 }}
                              />
                            </svg>
                          )}
                        </motion.span>
                        <span
                          className={cn(
                            "relative text-[14px] transition-colors",
                            done ? "text-ink-500" : "text-ink-100"
                          )}
                        >
                          {a.text}
                          <motion.span
                            className="absolute left-0 top-1/2 h-px w-full origin-left bg-ink-500"
                            animate={{ scaleX: done ? 1 : 0 }}
                            transition={{ duration: 0.3, ease: EASE }}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </motion.section>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
