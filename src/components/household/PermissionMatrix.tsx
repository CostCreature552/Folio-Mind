import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Lock, LockOpen, Minus, PenLine, Pencil } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { TEAL, VIOLET, type MatrixRow } from "./data";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export type ScopeKey = "view" | "goals" | "propose" | "execute" | "manageMembers";

const COLUMNS: Array<{ key: ScopeKey | "memoryTwin"; label: string }> = [
  { key: "view", label: "View balances" },
  { key: "goals", label: "View goals" },
  { key: "propose", label: "Propose trades" },
  { key: "execute", label: "Execute trades" },
  { key: "manageMembers", label: "Manage members" },
  { key: "memoryTwin", label: "Memory & Twin" },
];

const SCOPE_LABEL: Record<ScopeKey, string> = {
  view: "View balances",
  goals: "View goals",
  propose: "Propose trades",
  execute: "Execute trades",
  manageMembers: "Manage members",
};

function cellTooltip(first: string, key: ScopeKey | "memoryTwin", row: MatrixRow): string {
  if (key === "memoryTwin") {
    return row.memoryTwin === "self"
      ? `${first}'s Memory & Digital Twin — visible to themselves only`
      : `${first} cannot access Memory & Twin — never shared`;
  }
  const label = SCOPE_LABEL[key].toLowerCase();
  const val = row[key];
  if (key === "propose" && val) return `${first} can propose trades — execution requires admin approval`;
  return val ? `${first} can ${label}` : `${first} cannot ${label}`;
}

interface PermissionMatrixProps {
  rows: MatrixRow[];
  /** Toggle a scope (optimistic); page owns the mutation. */
  onToggle: (member: string, key: ScopeKey, value: boolean) => void;
}

/** Member × capability grid (design-p4 §3.2) with the violet Memory & Twin lock column. */
export default function PermissionMatrix({ rows, onToggle }: PermissionMatrixProps) {
  const [editRow, setEditRow] = useState<string | null>(null);
  const firstName = (m: string) => m.split(" ")[0];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr className="border-b border-hairline">
              <th className="sticky left-0 bg-ink-900 px-3 py-3 text-left text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500">
                Member
              </th>
              {COLUMNS.map((c, i) => (
                <th
                  key={c.key}
                  className="px-2 py-3 text-center text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500"
                >
                  <span className="inline-flex items-center gap-1">
                    {c.key === "memoryTwin" && (
                      <motion.span
                        initial={{ scale: 0.8 }}
                        whileInView={{ scale: [0.8, 1.15, 1] }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: 0.4 + rows.length * 0.12 }}
                        className="inline-flex"
                      >
                        <Lock className="h-3 w-3" style={{ color: VIOLET }} />
                      </motion.span>
                    )}
                    {c.label}
                    {c.key === "memoryTwin" && <span className="sr-only">column {i}</span>}
                  </span>
                </th>
              ))}
              <th className="w-10 px-2 py-3" aria-label="edit" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => {
              const isSelf = row.memoryTwin === "self";
              return (
                <tr key={row.member} className="group border-b border-hairline/60 last:border-0 hover:bg-ink-800/50">
                  <td className="sticky left-0 bg-ink-900 px-3 py-3 group-hover:bg-ink-800">
                    <p className="text-[13px] font-medium text-ink-100">{row.member}</p>
                    {row.note && <p className="mt-0.5 text-[11px] text-ink-500">{row.note}</p>}
                  </td>
                  {COLUMNS.map((c, ci) => (
                    <td key={c.key} className="px-2 py-3 text-center">
                      {c.key === "memoryTwin" ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <motion.span
                              initial={{ scale: 0.8, opacity: 0 }}
                              whileInView={{ scale: 1, opacity: 1 }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.2, delay: 0.3 + ri * 0.04 + COLUMNS.length * 0.04 }}
                              className="inline-flex h-[22px] items-center gap-1 rounded-full border px-2"
                              style={{
                                borderColor: `${VIOLET}55`,
                                backgroundColor: `${VIOLET}14`,
                                opacity: isSelf ? 1 : 0.85,
                              }}
                            >
                              {isSelf ? (
                                <>
                                  <LockOpen className="h-3 w-3" style={{ color: VIOLET }} />
                                  <span className="text-[10px] font-medium" style={{ color: VIOLET }}>self</span>
                                </>
                              ) : (
                                <Lock className="h-3 w-3" style={{ color: VIOLET, opacity: 0.6 }} />
                              )}
                            </motion.span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[240px] text-[12px]">
                            {cellTooltip(firstName(row.member), "memoryTwin", row)}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <ScopeChip
                          row={row}
                          k={c.key}
                          delay={ri * 0.04 + ci * 0.04}
                          tooltip={cellTooltip(firstName(row.member), c.key, row)}
                        />
                      )}
                    </td>
                  ))}
                  {/* admin edit affordance on row hover */}
                  <td className="px-2 py-3 text-center">
                    {!isSelf && (
                      <Popover
                        open={editRow === row.member}
                        onOpenChange={(o) => setEditRow(o ? row.member : null)}
                      >
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Edit permissions for ${row.member}`}
                            className="rounded-md p-1.5 text-ink-500 opacity-0 transition-opacity hover:bg-ink-800 hover:text-ink-100 focus:opacity-100 group-hover:opacity-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent align="end" className="w-[280px] border-hairline bg-ink-900 p-4">
                          <p className="text-[13px] font-semibold text-ink-100">Edit — {row.member}</p>
                          <p className="mt-0.5 text-[11px] text-ink-500">Toggle scopes. Memory & Twin stays locked.</p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(Object.keys(SCOPE_LABEL) as ScopeKey[]).map((k) => {
                              const on = row[k];
                              return (
                                <motion.button
                                  key={k}
                                  type="button"
                                  layout
                                  onClick={() => onToggle(row.member, k, !on)}
                                  className={cn(
                                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                                    on
                                      ? "border-[#4FB3A9]/50 bg-[#4FB3A9]/10 text-[#4FB3A9]"
                                      : "border-hairline bg-ink-800 text-ink-500 hover:text-ink-100"
                                  )}
                                >
                                  {SCOPE_LABEL[k]}
                                </motion.button>
                              );
                            })}
                            <span
                              className="inline-flex cursor-not-allowed items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                              style={{ borderColor: `${VIOLET}44`, color: VIOLET, opacity: 0.7 }}
                            >
                              <Lock className="h-3 w-3" /> Memory & Twin
                            </span>
                          </div>
                          {(row.execute || row.manageMembers) && (
                            <p className="mt-3 border-t border-hairline pt-2.5 text-[11px] leading-relaxed text-amber">
                              Requires Sara's approval to take effect.
                            </p>
                          )}
                        </PopoverContent>
                      </Popover>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}

function ScopeChip({ row, k, delay, tooltip }: { row: MatrixRow; k: ScopeKey; delay: number; tooltip: string }) {
  const val = row[k];
  const proposeOnly = k === "propose" && val && !row.execute;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.span
          initial={{ scale: 0.8, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.2, delay: 0.1 + delay, ease: EASE }}
          className={cn(
            "inline-flex h-[22px] w-[22px] items-center justify-center rounded-full",
            val && !proposeOnly && "bg-[#4FB3A9] text-ink-950",
            proposeOnly && "border border-[#4FB3A9] text-[#4FB3A9]",
            !val && "bg-ink-800 text-ink-500"
          )}
        >
          {val ? (proposeOnly ? <PenLine className="h-3 w-3" /> : <Check className="h-3.5 w-3.5" strokeWidth={2.5} />) : <Minus className="h-3 w-3" />}
        </motion.span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[240px] text-[12px]">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export function useMatrixRows(base: MatrixRow[], overrides: Record<string, Partial<Record<ScopeKey, boolean>>>): MatrixRow[] {
  return useMemo(
    () => base.map((r) => ({ ...r, ...(overrides[r.member] ?? {}) })),
    [base, overrides]
  );
}
