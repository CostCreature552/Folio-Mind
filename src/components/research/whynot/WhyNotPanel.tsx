import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { Shuffle } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import SectionHeader from "@/components/SectionHeader";
import ScoreDial from "@/components/ScoreDial";
import CommitteePipeline, { type CommitteeStage } from "@/components/CommitteePipeline";
import ReasonRow from "./ReasonRow";
import { FALLBACK_TSLA, type WhyNotAnswer } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const SUGGESTIONS = ["TSLA", "AMZN", "BTC"];
const COVERAGE_HINT = "Not in coverage — try a covered ticker like NVDA, MSFT, VWO…";

/** "Why Not?" panel — ask the committee to defend an omission (blue = verifiable). */
export default function WhyNotPanel() {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  const q = trpc.whynot.query.useQuery(
    { ticker: submitted ?? "" },
    { enabled: submitted != null, retry: false }
  );

  const answer: WhyNotAnswer | null = useMemo(() => {
    if (!submitted) return null;
    if (q.data) return q.data as WhyNotAnswer;
    if (q.isError && submitted === "TSLA") return FALLBACK_TSLA;
    return null;
  }, [submitted, q.data, q.isError]);

  const errorNote: string | null = useMemo(() => {
    if (!submitted || !q.isError || submitted === "TSLA") return null;
    const msg = q.error?.message ?? "";
    if (msg.includes("coverage")) return COVERAGE_HINT;
    return "Live committee query requires sign-in — try TSLA for the demo answer.";
  }, [submitted, q.isError, q.error]);

  const submit = (raw?: string) => {
    const t = (raw ?? input).trim().toUpperCase();
    if (!t) return;
    setInput(t);
    setThinking(true);
    setHovered(null);
    window.setTimeout(() => {
      setSubmitted(t);
      setThinking(false);
    }, 300);
  };

  const shuffle = () => {
    const pool = ["TSLA", "AMZN", "BTC", "NVDA", "AMD"].filter((t) => t !== submitted);
    submit(pool[Math.floor(Math.random() * pool.length)]);
  };

  /* `/` refocuses the ticker field */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const recommended = answer != null && (answer.score >= 70 || answer.reasons.length === 0);

  return (
    <motion.section
      id="why-not-panel"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="fm-card relative overflow-hidden p-6"
    >
      {/* blue top rail — draws left→right on arrival */}
      <motion.span
        className="absolute inset-x-0 top-0 h-[2px] bg-confidence-blue"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: EASE }}
        style={{ transformOrigin: "left" }}
        aria-hidden
      />

      <div className="flex items-baseline justify-between">
        <SectionHeader title="Why not? · Ask the committee to defend an omission" className="flex-1" />
        <span className="hidden text-[12px] text-ink-500 sm:block">Every reason links to its underlying metric.</span>
      </div>

      {/* Query box */}
      <div className="flex h-[52px] items-center gap-2 rounded-[10px] border border-hairline bg-ink-800 px-4 transition-colors focus-within:border-confidence-blue/60">
        <span className="hidden whitespace-nowrap text-[15px] text-ink-500 sm:inline">Why didn't you recommend</span>
        <input
          id="why-not-ticker-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z0-9.]/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="TSLA"
          className="w-24 min-w-0 flex-1 bg-transparent font-mono text-[15px] tabular-nums text-ink-100 placeholder:text-ink-500 focus:outline-none"
        />
        <span className="text-[15px] text-ink-500">?</span>
        <button
          type="button"
          onClick={() => submit()}
          className="flex items-center gap-1.5 rounded-lg bg-brass px-3.5 py-1.5 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
        >
          Ask
          <kbd className="rounded border border-ink-950/30 px-1 font-mono text-[10px]">⌘↵</kbd>
        </button>
        <button
          type="button"
          onClick={shuffle}
          title="Random omission"
          className="rounded-lg border border-hairline p-2 text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
        >
          <Shuffle size={14} />
        </button>
      </div>

      {/* Suggestion chips */}
      <div className="mt-3 flex items-center gap-2">
        <span className="text-[12px] text-ink-500">Recently asked:</span>
        {SUGGESTIONS.map((s, i) => (
          <motion.button
            key={s}
            type="button"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, delay: i * 0.06 }}
            onClick={() => submit(s)}
            className="rounded-full border border-[#8B7FD4]/50 px-3 py-1 font-mono text-[12px] tabular-nums text-[#8B7FD4] transition-colors hover:bg-[#8B7FD4]/10"
          >
            {s}
          </motion.button>
        ))}
      </div>

      {/* Thinking state (also while the live query is in flight) */}
      {(thinking || (submitted != null && q.isLoading)) && (
        <div className="flex items-center gap-1.5 py-10">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-brass"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </div>
      )}

      {/* Coverage / auth note */}
      {!thinking && errorNote && (
        <p className="mt-6 rounded-lg border border-amber/40 bg-amber/5 px-3 py-2 text-[13px] text-amber">
          {errorNote}
        </p>
      )}

      {/* Answer state */}
      {!thinking && answer && (
        <div className="mt-6">
          {answer.heldPct != null && answer.heldPct > 0 && (
            <p className="mb-4 rounded-lg border border-confidence-blue/30 bg-confidence-blue/5 px-3 py-2 text-[13px] text-confidence-blue">
              You already hold {answer.ticker} ({answer.heldPct}% of portfolio) — reasons below explain why the
              committee won't add more.
            </p>
          )}

          {recommended ? (
            /* Positive state — ticker WAS recommended */
            <div className="flex items-center gap-4 rounded-xl border border-signal-up/30 bg-signal-up/5 p-5">
              <ScoreDial value={answer.score} size={48} tone="blue" />
              <div>
                <p className="text-[15px] font-semibold text-signal-up">
                  It was recommended — score {answer.score}.
                </p>
                <Link to="/" className="text-[13px] font-medium text-brass transition-colors hover:text-brass-soft">
                  See today's recommendations →
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Answer header strip */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[20px] font-medium tabular-nums text-ink-100">{answer.ticker}</span>
                <span className="flex items-center gap-2 rounded-full border border-signal-down/40 bg-signal-down/5 py-1 pl-1 pr-3">
                  <ScoreDial value={answer.score} size={28} tone="red" />
                  <span className="font-mono text-[11px] tabular-nums text-signal-down">{answer.score} / 100 · AVOID</span>
                </span>
                <span className="text-[14px] text-ink-400">
                  Not recommended. Here are the {answer.reasons.length} verifiable reasons — strongest first.
                </span>
              </div>

              {/* Weighted contribution bar */}
              <div className="mt-4 flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-ink-700">
                {answer.reasons.map((r, i) => (
                  <motion.button
                    key={r.reason_code}
                    type="button"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}
                    style={{ width: `${r.weightPct}%`, transformOrigin: "left" }}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => rowRefs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })}
                    className={cn(
                      "h-full bg-confidence-blue transition-opacity",
                      hovered != null && hovered !== i ? "opacity-30" : "opacity-100"
                    )}
                    title={`${r.reason_code} — ${r.weightPct}%`}
                  />
                ))}
              </div>

              {/* Reason rows */}
              <div className="mt-2">
                {answer.reasons.map((r, i) => (
                  <ReasonRow
                    key={r.reason_code}
                    ref={(el) => {
                      rowRefs.current[i] = el;
                    }}
                    reason={r}
                    index={i}
                    highlighted={hovered === i}
                    onHover={setHovered}
                  />
                ))}
              </div>

              {/* Recommended instead */}
              {answer.recommendedInstead && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.25 + answer.reasons.length * 0.07, ease: EASE }}
                  className="mt-6 grid gap-4 border-t border-hairline pt-5 lg:grid-cols-12"
                >
                  <div className="rounded-xl border border-brass/50 p-5 lg:col-span-8">
                    <p className="text-[14px] text-ink-100">
                      The committee recommended instead:{" "}
                      <span className="font-semibold text-brass">
                        {answer.recommendedInstead.name} ({answer.recommendedInstead.ticker})
                      </span>{" "}
                      · score <span className="font-mono tabular-nums text-brass">{answer.recommendedInstead.score}</span>
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{answer.recommendedInstead.thesis}</p>
                    {answer.pipeline.length > 0 && (
                      <CommitteePipeline
                        className="mt-4"
                        stages={answer.pipeline.map(
                          (p): CommitteeStage => ({
                            label: p.stage,
                            state: p.verdict === "flag" ? "flag" : p.verdict === "veto" ? "veto" : "pass",
                          })
                        )}
                      />
                    )}
                  </div>
                  <div className="flex flex-col justify-center gap-3 lg:col-span-4">
                    <Link
                      to="/research"
                      className="rounded-lg bg-brass px-4 py-2.5 text-center text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
                    >
                      View {answer.recommendedInstead.ticker} research
                    </Link>
                    <Link
                      to="/research"
                      className="rounded-lg border border-hairline px-4 py-2.5 text-center text-[13px] text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
                    >
                      Compare {answer.ticker} vs {answer.recommendedInstead.ticker}
                    </Link>
                  </div>
                </motion.div>
              )}

              {/* Twin attribution footnote */}
              <p className="mt-5 text-[12px] text-[#8B7FD4]">
                Reasons 1 and 5 are weighted by your Digital Twin ('panics during corrections', tech concentration
                history).{" "}
                <Link to="/twin" className="font-medium underline decoration-[#8B7FD4]/40 hover:decoration-[#8B7FD4]">
                  Inspect →
                </Link>
              </p>
            </>
          )}
        </div>
      )}

      {/* Idle hint */}
      {!thinking && !submitted && !answer && !errorNote && (
        <p className="mt-6 text-[13px] text-ink-500">
          Ask about any ticker the committee left out — each answer is falsifiable against live metrics.
        </p>
      )}
    </motion.section>
  );
}
