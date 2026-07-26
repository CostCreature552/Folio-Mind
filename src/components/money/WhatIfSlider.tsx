import { RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

/**
 * WhatIfSlider (design-p4 §3.13) — labeled slider row with brass value,
 * min/max captions, detent tick and a reset ghost icon.
 */
export default function WhatIfSlider({
  label,
  value,
  min,
  max,
  step = 1,
  detent,
  format = (v: number) => `+${v}%`,
  onChange,
  onRelease,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  detent?: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
  onRelease?: (v: number) => void;
}) {
  return (
    <div className="min-h-[48px]">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-ink-100">{label}</span>
        <span className="flex items-center gap-2">
          <span className="fm-mono text-[14px] text-brass">{format(value)}</span>
          {value !== 0 && (
            <button
              onClick={() => {
                onChange(0);
                onRelease?.(0);
              }}
              className="text-ink-500 transition-colors hover:text-ink-400"
              aria-label={`Reset ${label}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </span>
      </div>
      <div className="relative mt-1.5">
        <Slider
          value={[value]}
          min={min}
          max={max}
          step={step}
          onValueChange={(v) => onChange(v[0])}
          onValueCommit={(v) => onRelease?.(v[0])}
          className={cn("[&_[data-slot=slider-track]]:bg-ink-700 [&_[data-slot=slider-range]]:bg-brass [&_[data-slot=slider-thumb]]:border-brass [&_[data-slot=slider-thumb]]:bg-ink-100")}
        />
        {detent !== undefined && (
          <span
            className="pointer-events-none absolute -top-1 h-3 w-px bg-brass/50"
            style={{ left: `${((detent - min) / (max - min)) * 100}%` }}
          />
        )}
      </div>
      <div className="mt-1 flex justify-between fm-mono text-[10px] text-ink-500">
        <span>+{min}%</span>
        {detent !== undefined && <span className="text-brass/60">detent +{detent}%</span>}
        <span>+{max}%</span>
      </div>
    </div>
  );
}
