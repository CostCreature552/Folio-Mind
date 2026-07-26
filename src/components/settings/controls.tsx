import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

/** Labeled form field wrapper. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="fm-eyebrow !text-[11px]">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-9 w-full rounded-md border border-hairline bg-ink-800 px-3 text-[14px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/50",
        props.type === "number" && "font-mono tabular-nums",
        props.className,
      )}
    />
  );
}

/** Toggle row with optional violet accent (Memory privacy). */
export function ToggleRow({
  label,
  detail,
  checked,
  onChange,
  violet,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  violet?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-[14px] text-ink-100">{label}</p>
        {detail && <p className="mt-0.5 text-[12px] text-ink-500">{detail}</p>}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className={cn(
          "shrink-0",
          violet
            ? "data-[state=checked]:bg-[#8B7FD4]"
            : "data-[state=checked]:bg-brass",
        )}
      />
    </div>
  );
}

/** Segmented control (investment style etc.). */
export function Segmented({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-hairline bg-ink-800 p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={cn(
            "rounded-md px-3 py-1.5 text-[13px] font-medium transition-all duration-200",
            value === o ? "bg-brass text-ink-950" : "text-ink-400 hover:text-ink-100",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/** Chip multi-select (industries). */
export function ChipSelect({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o}
            type="button"
            onClick={() => onToggle(o)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all duration-200",
              on
                ? "scale-100 border-brass/40 bg-brass/10 text-brass"
                : "scale-95 border-hairline bg-ink-900 text-ink-400 hover:text-ink-100",
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

/** Policy limit editor — number input + mini bar vs a 40% scale. */
export function LimitEditor({
  label,
  value,
  min = 0,
  max = 40,
  unit = "%",
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const pct = Math.min(100, ((value - min) / (max - min || 1)) * 100);
  return (
    <div className="fm-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-100">{label}</p>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            value={value}
            min={min}
            max={max}
            onChange={(e) => onChange(Number(e.target.value) || 0)}
            className="h-8 w-20 rounded-md border border-hairline bg-ink-800 px-2 text-right font-mono text-[13px] tabular-nums text-ink-100 outline-none focus:border-brass/50"
          />
          <span className="text-[12px] text-ink-500">{unit}</span>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700">
        <div
          className="h-full rounded-full bg-brass transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
