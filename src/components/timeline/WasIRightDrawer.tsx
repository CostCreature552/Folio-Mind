import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from "@/components/ui/drawer";
import { X } from "lucide-react";
import type { TimelineEvent } from "@/components/timeline/TimelineEventCard";

interface Props {
  event: TimelineEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Simple descending price-since-decision chart (deterministic path). */
function OutcomeChart() {
  const points = [100, 102, 99, 97, 95, 93, 96, 91, 89, 87, 85, 82];
  const w = 560;
  const h = 160;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const path = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - ((p - min) / (max - min || 1)) * (h - 16) - 8;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full">
      <line x1="0" y1="8" x2={w} y2="8" stroke="#1E2531" strokeDasharray="4 4" />
      <path d={path} fill="none" stroke="#F0655A" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="0" cy="8" r="4" fill="#5B8DEF" />
      <text x="10" y="4" fill="#6B7484" fontSize="10" fontFamily="IBM Plex Mono">
        decision day
      </text>
      <circle cx={w} cy={h - ((82 - min) / (max - min)) * (h - 16) - 8} r="4" fill="#F0655A" />
      <text x={w - 40} y={h - 6} fill="#F0655A" fontSize="11" fontFamily="IBM Plex Mono">
        −18%
      </text>
    </svg>
  );
}

/** "Was I right?" drawer — declined recommendation + reason + outcome chart. */
export default function WasIRightDrawer({ event, open, onOpenChange }: Props) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-hairline bg-ink-900">
        <div className="mx-auto w-full max-w-2xl px-6 pb-8">
          <DrawerHeader className="px-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="fm-eyebrow">Was I right?</p>
                <DrawerTitle className="mt-2 font-serif text-[24px] tracking-[-0.01em] text-ink-100">
                  {event?.title ?? ""}
                </DrawerTitle>
                <DrawerDescription className="mt-1 text-[13px] text-ink-400">
                  {event
                    ? new Date(event.occurredAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : ""}
                  {event?.ticker ? ` · ${event.ticker}` : ""}
                </DrawerDescription>
              </div>
              <DrawerClose className="rounded-md border border-ink-700 p-1.5 text-ink-400 transition-colors hover:text-ink-100">
                <X className="h-4 w-4" />
              </DrawerClose>
            </div>
          </DrawerHeader>

          <div className="space-y-4">
            <div className="fm-card p-4">
              <p className="fm-eyebrow">Original recommendation</p>
              <p className="mt-2 text-[14px] text-ink-100">
                {event?.body ?? "Committee recommended reducing exposure."}
              </p>
            </div>
            <div className="fm-card p-4">
              <p className="fm-eyebrow">Your stated reason</p>
              <p className="mt-2 text-[14px] italic text-ink-100">
                “AI thesis intact, holding through earnings.”
              </p>
            </div>
            <div className="fm-card p-4">
              <div className="flex items-baseline justify-between">
                <p className="fm-eyebrow">Outcome — price since decision</p>
                <span className="font-mono text-[13px] font-medium tabular-nums text-signal-down">
                  −18.0%
                </span>
              </div>
              <div className="mt-3">
                <OutcomeChart />
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-400">
                Verdict: <span className="font-medium text-signal-down">Costly.</span> Both things
                were true — the thesis held, but position size was the committee's concern. Learning
                recorded in Memory: trim ≠ exit.
              </p>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
