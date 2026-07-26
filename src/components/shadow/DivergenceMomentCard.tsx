import { motion } from "framer-motion";
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import type { DivergenceLike } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface Props {
  d: DivergenceLike;
  index?: number;
}

/**
 * Fork-motif divergence card: split top border (ink-100 you / brass AI),
 * two mini rows, diverging sparkline that splits at the fork x — except
 * agreement cards, whose single line deliberately never splits.
 */
export default function DivergenceMomentCard({ d, index = 0 }: Props) {
  const agreement = d.direction === "agreement";

  // Fork sparkline: shared stem then two splitting strokes
  const forkX = 46;
  const W2 = 150;
  const H2 = 44;
  const stem = `M0,${H2 / 2} L${forkX},${H2 / 2}`;
  const youPath = agreement
    ? `M0,${H2 / 2} L${W2},${H2 / 2}` // one unsplit line — agreement tell
    : `M${forkX},${H2 / 2} L${W2},${H2 / 2 - 10}`;
  const aiPath = `M${forkX},${H2 / 2} L${W2},${H2 / 2 + 10}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: EASE }}
      className={cn(
        "fm-card relative w-[232px] shrink-0 snap-start p-4",
        agreement && "opacity-70"
      )}
    >
      {/* 2px split top border — fork motif */}
      <div className="absolute inset-x-0 top-0 flex h-[2px] overflow-hidden rounded-t-[14px]">
        {agreement ? (
          <div className="w-full bg-ink-500" />
        ) : (
          <>
            <div className="w-1/2 bg-ink-100" />
            <div className="w-1/2 bg-brass-soft" />
          </>
        )}
      </div>

      <h3 className="mt-1 text-[15px] font-semibold leading-snug text-ink-100">{d.title}</h3>

      <div className="mt-3 space-y-1.5">
        <p className="flex items-center gap-2 font-mono text-[13px] tabular-nums text-ink-400">
          <span className="h-1.5 w-1.5 rounded-full bg-ink-100" />
          You: {d.you}
        </p>
        <p className="flex items-center gap-2 font-mono text-[13px] tabular-nums text-ink-400">
          <span className="h-1.5 w-1.5 rounded-full bg-brass" />
          AI: {d.ai}
        </p>
      </div>

      {/* outcome strip */}
      <div className="mt-3 flex items-end justify-between gap-2">
        <svg width={W2} height={H2} viewBox={`0 0 ${W2} ${H2}`} className="overflow-visible" aria-hidden>
          {agreement ? (
            <motion.path
              d={youPath}
              fill="none"
              stroke="#6B7484"
              strokeWidth="1.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 + index * 0.06 }}
            />
          ) : (
            <>
              <motion.path
                d={stem}
                fill="none"
                stroke="#6B7484"
                strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: 0.2 + index * 0.06 }}
              />
              <motion.path
                d={youPath}
                fill="none"
                stroke="#EDEFF4"
                strokeWidth="1.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: 0.5 + index * 0.06 }}
              />
              <motion.path
                d={aiPath}
                fill="none"
                stroke="#C9A45C"
                strokeWidth="1.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: 0.5 + index * 0.06 }}
              />
            </>
          )}
        </svg>
        {d.deltaPp != null ? (
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 font-mono text-[11px] tabular-nums",
              d.direction === "user_ahead"
                ? "border-signal-up/25 bg-signal-up/10 text-signal-up"
                : "border-brass/30 bg-brass/10 text-brass"
            )}
          >
            +{d.deltaPp.toFixed(1)}pp {d.direction === "user_ahead" ? "your favor" : "gap"}
          </span>
        ) : (
          <span className="rounded-full border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-500">
            no divergence
          </span>
        )}
      </div>

      {d.link && (
        <Link
          to="/accuracy"
          className="mt-3 inline-block text-[12px] font-medium text-brass transition-colors hover:text-brass-soft"
        >
          Full case study →
        </Link>
      )}
    </motion.article>
  );
}
