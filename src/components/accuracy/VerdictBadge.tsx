import { cn } from "@/lib/utils";

export type VerdictKind = "CORRECT" | "INCORRECT" | "PENDING" | "AVOIDED-LOSS" | "MISSED-CALL";

const styles: Record<VerdictKind, string> = {
  CORRECT: "border-signal-up/40 bg-signal-up/10 text-signal-up",
  INCORRECT: "border-signal-down/40 bg-signal-down/10 text-signal-down",
  PENDING: "border-hairline bg-ink-800 text-ink-500",
  "AVOIDED-LOSS": "border-brass/50 bg-transparent text-brass",
  "MISSED-CALL": "border-signal-down/50 bg-transparent text-signal-down",
};

/** Small verdict badge — green/red only for resolved verdicts; grey for pending. */
export default function VerdictBadge({ verdict, className }: { verdict: VerdictKind; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md border px-2 py-[3px] text-[10px] font-semibold uppercase tracking-[0.12em]",
        styles[verdict],
        className
      )}
    >
      {verdict}
    </span>
  );
}
