import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain } from "lucide-react";
import { Link } from "react-router";

export interface Reflection {
  id: number;
  title: string;
  body: string | null;
}

interface Props {
  reflections: Reflection[];
  onDismiss?: () => void;
}

/** Featured reflection — cycles between reflections with crossfade, pauses on hover. */
export default function ReflectionSpotlight({ reflections, onDismiss }: Props) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reflections.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % reflections.length), 12000);
    return () => clearInterval(t);
  }, [paused, reflections.length]);

  if (reflections.length === 0) return null;
  const r = reflections[idx % reflections.length];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="fm-card relative overflow-hidden border-[#8B7FD4]/25 p-6 lg:p-8"
      style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.03), 0 0 60px -20px rgba(139,127,212,0.35)" }}
    >
      <motion.div
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(139,127,212,0.14), transparent 70%)" }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-[#8B7FD4]" />
          <p className="fm-eyebrow" style={{ color: "#8B7FD4" }}>
            Reflection spotlight
          </p>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={r.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="mt-4 block font-serif text-[40px] leading-none text-[#8B7FD4]/40">“</span>
            <h2 className="-mt-4 font-serif text-[24px] leading-snug tracking-[-0.01em] text-ink-100">
              {r.title.split(" ").map((w, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 + i * 0.01, duration: 0.3 }}
                  className="inline-block"
                >
                  {w}&nbsp;
                </motion.span>
              ))}
            </h2>
            {r.body && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.5 }}
                className="mt-4 max-w-2xl text-[14px] leading-relaxed text-ink-400"
              >
                {r.body}
              </motion.p>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/timeline"
            className="rounded-md bg-[#8B7FD4] px-4 py-2 text-[13px] font-medium text-ink-950 transition-colors hover:bg-[#9d92e0]"
          >
            Review the moment →
          </Link>
          <button
            onClick={onDismiss}
            className="rounded-md border border-ink-700 px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:text-ink-100"
          >
            Dismiss
          </button>
          {reflections.length > 1 && (
            <span className="ml-auto flex gap-1.5">
              {reflections.map((rr, i) => (
                <button
                  key={rr.id}
                  onClick={() => setIdx(i)}
                  className="h-1.5 w-1.5 rounded-full transition-colors"
                  style={{ backgroundColor: i === idx % reflections.length ? "#8B7FD4" : "#232A38" }}
                  aria-label={`Reflection ${i + 1}`}
                />
              ))}
            </span>
          )}
        </div>
      </div>
    </motion.section>
  );
}
