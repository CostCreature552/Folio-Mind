import { cn } from "@/lib/utils";

interface ChangePillProps {
  value: number; // percent, e.g. 1.24 or -0.8
  suffix?: string; // extra text, e.g. "+5,060 today"
  className?: string;
}

/** +1.24% green / −0.8% red pill, Plex Mono. */
export default function ChangePill({ value, suffix, className }: ChangePillProps) {
  const up = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-medium tabular-nums",
        up
          ? "border-signal-up/25 bg-signal-up/10 text-signal-up"
          : "border-signal-down/25 bg-signal-down/10 text-signal-down",
        className
      )}
    >
      {up ? "+" : "−"}
      {Math.abs(value).toFixed(2)}%{suffix ? ` · ${suffix}` : ""}
    </span>
  );
}
