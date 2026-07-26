/**
 * NodeEvidencePanel — inline right panel opened by clicking a node (design-p3 §3.9).
 * About, edges with signed arrows + 3-segment strength meters, evidence links,
 * your-exposure line, and "Run impact from here →" for macro nodes.
 */
import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, ExternalLink, FileText, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EDGE_NEGATIVE,
  EDGE_POSITIVE,
  NODE_ABOUT,
  NODE_EXPOSURE,
  NODE_EXTRA_EVIDENCE,
  TYPE_COLORS,
} from "./graphData";
import type { GraphEdgeDef, GraphNodeDef } from "./graphData";

type Props = {
  node: GraphNodeDef;
  neighborhood: { nodes: GraphNodeDef[]; edges: GraphEdgeDef[] };
  onClose: () => void;
  onFocusNode: (key: string) => void;
  onRunImpactFrom: (key: string) => void;
};

function strengthSegments(s: number): number {
  const a = Math.abs(s);
  return a >= 0.75 ? 3 : a >= 0.5 ? 2 : 1;
}

export default function NodeEvidencePanel({
  node,
  neighborhood,
  onClose,
  onFocusNode,
  onRunImpactFrom,
}: Props) {
  const color = TYPE_COLORS[node.type];
  const nodeByKey = new Map(neighborhood.nodes.map((n) => [n.key, n]));
  const about =
    NODE_ABOUT[node.key] ??
    (node.metadata?.about as string | undefined) ??
    `${node.name}. A ${node.type} entity in your financial knowledge graph with ${neighborhood.edges.length} relationship${neighborhood.edges.length === 1 ? "" : "s"}.`;
  const exposure =
    NODE_EXPOSURE[node.key] ?? (node.metadata?.exposure as string | undefined);
  const extraEvidence = NODE_EXTRA_EVIDENCE[node.key] ?? [];
  const edgeEvidence = neighborhood.edges
    .map((e) => e.evidence)
    .filter((v): v is string => Boolean(v));
  const showExposure = node.type === "asset" || node.type === "portfolio" || node.type === "goal";
  const isPortfolio = node.key === "your_portfolio";

  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full w-[360px] shrink-0 flex-col overflow-y-auto border-l border-hairline bg-ink-900"
    >
      {/* header */}
      <div className="flex items-start gap-3 border-b border-hairline px-5 pb-4 pt-5">
        <span
          className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: color }}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-[24px] leading-tight tracking-[-0.01em] text-ink-100">
            {node.name}
          </h2>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em]"
              style={{ borderColor: `${color}55`, color }}
            >
              {node.type}
            </span>
            <span className="font-mono text-[11px] text-ink-500">
              {neighborhood.edges.length} edges
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close evidence panel"
          className="rounded-md p-1.5 text-ink-500 transition-colors hover:bg-ink-800 hover:text-ink-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 px-5 py-5">
        {/* about */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04, duration: 0.25 }}
        >
          <h3 className="fm-eyebrow mb-2 text-[11px]">About</h3>
          <p className="text-[13px] leading-relaxed text-ink-400">{about}</p>
        </motion.section>

        {/* exposure */}
        {showExposure && exposure ? (
          <motion.section
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.25 }}
          >
            <h3 className="fm-eyebrow mb-2 text-[11px]">Your exposure</h3>
            <p className="font-mono text-[12.5px] tabular-nums text-ink-100">{exposure}</p>
          </motion.section>
        ) : null}

        {/* edges */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.25 }}
        >
          <h3 className="fm-eyebrow mb-2 text-[11px]">Edges</h3>
          <ul className="divide-y divide-hairline">
            {neighborhood.edges.map((e) => {
              const outbound = e.from === node.key;
              const otherKey = outbound ? e.to : e.from;
              const other = nodeByKey.get(otherKey);
              const positive = e.strength >= 0;
              const segs = strengthSegments(e.strength);
              return (
                <li key={`${e.from}|${e.to}|${e.relationship}`}>
                  <button
                    onClick={() => onFocusNode(otherKey)}
                    className="flex w-full items-center gap-2.5 py-2.5 text-left transition-colors hover:bg-ink-800/60"
                    title="Pan canvas to this entity"
                  >
                    {positive ? (
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" style={{ color: EDGE_POSITIVE }} />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0" style={{ color: EDGE_NEGATIVE }} />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-ink-100">
                        {outbound ? "→" : "←"} {other?.name ?? otherKey}
                      </span>
                      <span className="block truncate text-[12px] text-ink-500">{e.relationship}</span>
                    </span>
                    {/* 3-segment strength meter */}
                    <span className="flex items-center gap-[3px]" aria-hidden>
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className={cn("h-3 w-[4px] rounded-[1px]")}
                          style={{
                            background: i < segs ? (positive ? EDGE_POSITIVE : EDGE_NEGATIVE) : "#232A38",
                          }}
                        />
                      ))}
                    </span>
                    <span className="w-9 text-right font-mono text-[11px] tabular-nums text-ink-500">
                      {Math.abs(e.strength).toFixed(2)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </motion.section>

        {/* evidence */}
        {edgeEvidence.length + extraEvidence.length > 0 ? (
          <motion.section
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.25 }}
          >
            <h3 className="fm-eyebrow mb-2 text-[11px]">Evidence</h3>
            <ul className="space-y-2">
              {[...new Set(edgeEvidence)].map((ev) => (
                <li key={ev} className="flex items-start gap-2 text-[13px] text-confidence-blue">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="leading-snug">{ev}</span>
                </li>
              ))}
              {extraEvidence.map((ev) => (
                <li key={ev.label} className="flex items-start gap-2 text-[13px] text-confidence-blue">
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {ev.href ? (
                    <Link to={ev.href} className="leading-snug underline-offset-2 hover:underline">
                      {ev.label}
                    </Link>
                  ) : (
                    <span className="leading-snug">{ev.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </motion.section>
        ) : null}
      </div>

      {/* footer — macro nodes only (design-p3 §3.9) */}
      {node.type === "macro" || isPortfolio ? (
        <div className="border-t border-hairline px-5 py-4">
          {isPortfolio ? (
            <span
              className="block cursor-not-allowed text-center text-[13px] font-medium text-ink-500"
              title="All queries already terminate at this node."
            >
              Run impact from here →
            </span>
          ) : (
            <button
              onClick={() => onRunImpactFrom(node.key)}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-hairline px-4 py-2 text-[13px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass"
            >
              <Play className="h-3.5 w-3.5" />
              Run impact from here →
            </button>
          )}
        </div>
      ) : null}
    </motion.aside>
  );
}
