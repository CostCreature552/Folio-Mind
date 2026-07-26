import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface WhatIfSliderProps {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  format: (v: number) => string;
  caption?: string;
  onCommit: (v: number) => void; // debounce handled by parent (300ms)
  className?: string;
}

/** Labeled what-if slider row (design-p4 3.13). */
export default function WhatIfSlider({
  label,
  value,
  defaultValue,
  min,
  max,
  step = 0.1,
  format,
  caption,
  onCommit,
  className,
}: WhatIfSliderProps) {
  const [spin, setSpin] = useState(false);
  const dirty = value !== defaultValue;

  return (
    <div className={cn("flex min-h-[48px] flex-col justify-center gap-1.5", className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-ink-100">{label}</span>
        <span className="flex items-center gap-2">
          <span className="fm-mono text-[14px] text-brass">{format(value)}</span>
          {dirty && (
            <button
              aria-label={`Reset ${label}`}
              onClick={() => {
                setSpin(true);
                onCommit(defaultValue);
                setTimeout(() => setSpin(false), 500);
              }}
              className={cn(
                "text-ink-500 transition-transform duration-500 hover:text-brass",
                spin && "rotate-180",
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </span>
      </div>
      <div className="relative">
        <Slider
          value={[value]}
          min={min}
          max={max}
          step={step}
          onValueChange={([v]) => onCommit(v)}
          className="[&_[data-slot=slider-range]]:bg-brass [&_[data-slot=slider-thumb]]:border-brass [&_[data-slot=slider-track]]:bg-ink-700"
        />
        <div className="mt-1 flex justify-between">
          <span className="fm-mono text-[10px] text-ink-500">{format(min)}</span>
          <span className="fm-mono text-[10px] text-ink-500">{format(max)}</span>
        </div>
      </div>
      {caption && <p className="text-[11px] leading-snug text-ink-500">{caption}</p>}
    </div>
  );
}
