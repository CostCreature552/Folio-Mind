import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import SectionHeader from "@/components/SectionHeader";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export interface ExposureItem {
  ticker: string;
  stories: number;
}

export interface TrendingItem {
  word: string;
  mentions: number;
}

/* ---------- sentiment gauge ---------- */
function SentimentGauge({ pct }: { pct: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${Math.round(v)}%`);
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, pct, { duration: 1, ease: EASE });
    return c.stop;
  }, [inView, mv, pct]);

  const size = 120;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = Math.PI * r; // half circle
  return (
    <div ref={ref} className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + stroke }}>
        <svg width={size} height={size / 2 + stroke}>
          <path
            d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
            fill="none"
            stroke="#232A38"
            strokeWidth={stroke}
            strokeLinecap="round"
          />
          <motion.path
            d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
            fill="none"
            stroke="#3DDC97"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={inView ? { strokeDashoffset: c * (1 - pct / 100) } : {}}
            transition={{ duration: 1, ease: EASE }}
          />
        </svg>
        <motion.span className="absolute inset-x-0 bottom-0 text-center font-mono text-[18px] font-semibold tabular-nums text-signal-up">
          {text}
        </motion.span>
      </div>
      <p className="mt-2 text-[12px] text-ink-500">Today's tone: positive</p>
    </div>
  );
}

interface Props {
  positivePct: number;
  perMarket: { market: string; pct: number }[];
  exposure: ExposureItem[];
  trending: TrendingItem[];
}

/** Right rail: sentiment gauge, portfolio exposure, trending tickers cloud. */
export default function NewsRail({ positivePct, perMarket, exposure, trending }: Props) {
  const maxMentions = Math.max(...trending.map((t) => t.mentions), 1);
  return (
    <div className="space-y-6">
      <section className="fm-card p-5">
        <SectionHeader title="Sentiment summary" />
        <SentimentGauge pct={positivePct} />
        <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
          {perMarket.map((m, i) => (
            <div key={m.market} className="flex items-center gap-3">
              <span className="w-12 text-[12px] text-ink-500">{m.market}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                <motion.div
                  className="h-full rounded-full bg-confidence-blue"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${m.pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: i * 0.08, ease: EASE }}
                />
              </div>
              <span className="w-9 text-right font-mono text-[12px] tabular-nums text-ink-400">{m.pct}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="fm-card p-5">
        <SectionHeader title="Portfolio exposure" />
        <p className="mb-3 text-[13px] text-ink-400">
          Stories touching your holdings:{" "}
          <span className="font-mono tabular-nums text-brass">{exposure.reduce((s, e) => s + e.stories, 0)} today</span>
        </p>
        <div className="space-y-2">
          {exposure.map((e) => (
            <div key={e.ticker} className="flex items-center justify-between rounded-lg border border-hairline bg-ink-800/50 px-3 py-2">
              <span className="font-mono text-[13px] font-medium text-ink-100">{e.ticker}</span>
              <span className="text-[12px] text-ink-500">
                {e.stories} {e.stories === 1 ? "story" : "stories"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="fm-card p-5">
        <SectionHeader title="Trending tickers" />
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
          {trending.map((t, i) => (
            <motion.span
              key={t.word}
              title={`${t.mentions} mentions`}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              className="cursor-default font-mono text-brass transition-colors hover:text-brass-soft"
              style={{ fontSize: 12 + (t.mentions / maxMentions) * 10 }}
            >
              {t.word}
            </motion.span>
          ))}
        </div>
      </section>
    </div>
  );
}
