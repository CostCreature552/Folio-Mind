/**
 * ImpactQueryBox — the query composer pinned above the GraphCanvas (design-p3 §3.8).
 * Preset event chips (with pre-glow preview on hover/select), free-text input
 * with ⌘K-style focus ring, Run impact button, chain selector pills.
 */
import { useState } from "react";
import { motion } from "framer-motion";
import { Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PresetEventMeta } from "./graphData";

type Props = {
  presets: PresetEventMeta[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onPreview: (key: string | null) => void;
  onRun: (key: string) => void;
  onRunText: (text: string) => void;
  onClear: () => void;
  running: boolean;
  hasResult: boolean;
  chainsFound: number;
  chainLabels: string[];
  activeChain: number;
  onChainSelect: (i: number) => void;
};

export default function ImpactQueryBox({
  presets,
  selectedKey,
  onSelect,
  onPreview,
  onRun,
  onRunText,
  onClear,
  running,
  hasResult,
  chainsFound,
  chainLabels,
  activeChain,
  onChainSelect,
}: Props) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const textReady = text.trim().length >= 8;
  const canRun = !running && (selectedKey !== null || textReady);

  const handleRun = () => {
    if (selectedKey) onRun(selectedKey);
    else if (textReady) onRunText(text.trim());
  };

  return (
    <div className="relative rounded-xl border border-hairline bg-ink-900 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-sans text-[11px] uppercase tracking-[0.14em] text-ink-500">
          Impact query
        </span>

        {/* preset chips */}
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => {
            const active = selectedKey === p.key;
            return (
              <motion.button
                key={p.key}
                whileTap={{ scale: 0.95 }}
                transition={{ duration: 0.2 }}
                onClick={() => onSelect(p.key)}
                onPointerEnter={() => onPreview(p.key)}
                onPointerLeave={() => onPreview(null)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[13px] transition-colors duration-200",
                  active
                    ? "border-brass text-brass"
                    : "border-hairline bg-ink-800 text-ink-400 hover:border-ink-700 hover:text-ink-100",
                )}
              >
                {p.label}
              </motion.button>
            );
          })}
        </div>

        {/* free text */}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canRun) handleRun();
          }}
          placeholder="Or describe an event… e.g. 'If the Fed cuts rates twice, what happens to me?'"
          className={cn(
            "min-w-[220px] flex-1 rounded-md border bg-ink-950 px-3 py-2 text-[14px] text-ink-100 placeholder:text-ink-500 focus:outline-none",
            focused ? "border-brass" : "border-hairline",
          )}
          aria-label="Describe an impact event"
        />

        {/* run / clear */}
        {hasResult && !running ? (
          <button
            onClick={onClear}
            className="flex items-center gap-1.5 rounded-md border border-hairline bg-ink-800 px-4 py-2 text-[13px] font-semibold text-ink-100 transition-colors hover:border-ink-700"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        ) : (
          <button
            onClick={handleRun}
            disabled={!canRun}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors",
              canRun
                ? "bg-brass text-ink-950 hover:bg-brass-soft"
                : "cursor-not-allowed bg-ink-800 text-ink-500",
            )}
          >
            <Play className="h-3.5 w-3.5" />
            {running ? "Propagating…" : "Run impact"}
          </button>
        )}
      </div>

      {/* microcopy + chain pills */}
      {hasResult ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-ink-500">chains found: {chainsFound}</span>
          {chainLabels.map((label, i) => (
            <button
              key={label}
              onClick={() => onChainSelect(i)}
              className={cn(
                "rounded-full border px-2.5 py-1 font-mono text-[10.5px] transition-colors",
                i === activeChain
                  ? "border-brass text-brass"
                  : "border-hairline text-ink-500 hover:text-ink-100",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {/* brass bottom-border sweep on run (600ms, synced with first hop) */}
      {running ? (
        <motion.div
          key={`sweep-${selectedKey}-${activeChain}`}
          className="absolute bottom-0 left-0 h-[2px] w-full origin-left rounded-b-xl bg-brass"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      ) : null}
    </div>
  );
}
