import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import NewsRail from "@/components/news/NewsRail";
import { FILTERS, STORIES, type FilterKey, type Sentiment, type Story } from "@/components/news/newsData";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const SENTIMENT_DOT: Record<Sentiment, string> = {
  positive: "#3DDC97",
  neutral: "#9AA3B2",
  negative: "#F0655A",
};

const IMPACT_STYLE: Record<Story["impact"], string> = {
  high: "border-brass/40 bg-brass/10 text-brass",
  med: "border-hairline bg-ink-800 text-ink-400",
  low: "border-hairline bg-transparent text-ink-500",
};

/* ---------- story card ---------- */
function StoryCard({ story, index }: { story: Story; index: number }) {
  const [open, setOpen] = useState(false);
  const isHolding = story.tags.includes("Your holding");
  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: EASE }}
      className="group relative overflow-hidden"
    >
      {/* brass left border slide-in on hover */}
      <span className="absolute inset-y-0 left-0 w-0.5 origin-top scale-y-0 bg-brass transition-transform duration-200 group-hover:scale-y-100" aria-hidden />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fm-card w-full p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
      >
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-full border border-hairline bg-ink-800 px-2 py-0.5 font-medium text-ink-400">
            {story.source}
          </span>
          <span className="text-ink-500">{story.time}</span>
          <span className={cn("rounded-full border px-2 py-0.5", IMPACT_STYLE[story.impact])}>
            {story.impact} impact
          </span>
          <span className="ml-auto flex items-center gap-1.5 font-mono tabular-nums" style={{ color: SENTIMENT_DOT[story.sentiment] }}>
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: SENTIMENT_DOT[story.sentiment] }} />
            {story.sentimentScore > 0 ? "+" : ""}
            {story.sentimentScore.toFixed(1)}
          </span>
        </div>
        <h3 className="text-[16px] font-semibold leading-snug text-ink-100">{story.headline}</h3>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-400">{story.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {story.tags.map((t) => (
            <span
              key={t}
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px]",
                t === "Your holding"
                  ? "border border-brass/40 bg-brass/10 font-medium text-brass"
                  : "border border-hairline font-mono text-ink-500"
              )}
            >
              {t}
            </span>
          ))}
          <ChevronDown size={13} className={cn("ml-auto text-ink-500 transition-transform duration-300", open && "rotate-180")} />
        </div>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="overflow-hidden"
            >
              <p className="mt-4 border-t border-hairline pt-4 text-[13px] leading-relaxed text-ink-400">{story.full}</p>
              {story.whyItMatters && (
                <div className="mt-3 rounded-lg border border-brass/25 bg-brass/5 p-3">
                  <p className="fm-eyebrow mb-1 !text-[10px]">Why this matters to you</p>
                  <p className="text-[13px] leading-relaxed text-ink-100">{story.whyItMatters}</p>
                </div>
              )}
              {story.researchTicker && (
                <Link
                  to="/research"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
                >
                  Open {story.researchTicker} in Research <ArrowRight size={13} />
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </button>
      {isHolding && <span className="sr-only">Related to your holding</span>}
    </motion.article>
  );
}

export default function News() {
  const [filter, setFilter] = useState<FilterKey>("All");

  const filtered = useMemo(
    () => (filter === "All" ? STORIES : STORIES.filter((s) => s.categories.includes(filter))),
    [filter]
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="fm-eyebrow">FolioMind</p>
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">News</h1>
        <p className="mt-1 text-[14px] text-ink-400">Filtered for your portfolio — not the noise.</p>
      </div>

      {/* filter tabs + sentiment legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-200",
                filter === f
                  ? "border-brass/50 bg-brass/10 text-brass"
                  : "border-hairline text-ink-400 hover:border-ink-700 hover:text-ink-100"
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[11px] text-ink-500">
          {(["positive", "neutral", "negative"] as Sentiment[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5 capitalize">
              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: SENTIMENT_DOT[s] }} />
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* feed */}
        <div className="space-y-4 lg:col-span-8">
          <AnimatePresence mode="popLayout">
            {filtered.map((s, i) => (
              <StoryCard key={`${filter}-${s.id}`} story={s} index={i} />
            ))}
          </AnimatePresence>
          {filtered.length === 0 && (
            <div className="fm-card p-10 text-center">
              <p className="text-[14px] text-ink-400">No stories under “{filter}” right now.</p>
              <p className="mt-1 text-[12px] text-ink-500">The desk only surfaces what touches your plan.</p>
            </div>
          )}
        </div>

        {/* right rail */}
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
          className="lg:col-span-4"
        >
          <NewsRail
            positivePct={62}
            perMarket={[
              { market: "US", pct: 58 },
              { market: "India", pct: 44 },
              { market: "UAE", pct: 71 },
            ]}
            exposure={[
              { ticker: "NVDA", stories: 2 },
              { ticker: "EMAAR", stories: 1 },
              { ticker: "VWO", stories: 1 },
            ]}
            trending={[
              { word: "NVDA", mentions: 14 },
              { word: "TSLA", mentions: 11 },
              { word: "FED", mentions: 9 },
              { word: "RELIANCE", mentions: 7 },
              { word: "EMAAR", mentions: 6 },
              { word: "OPEC", mentions: 5 },
              { word: "VWO", mentions: 4 },
            ]}
          />
        </motion.aside>
      </div>
    </div>
  );
}
