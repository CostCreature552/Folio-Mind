import { useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { AMBER, BRASS, TEAL, TEAL_SOFT, fmtAed, type HouseholdTree } from "./data";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

type NodeKey = "parents" | "education" | "emergency" | "retirement" | "club";

interface TreeNode {
  key: NodeKey;
  label: string;
  value: string;
  caption: string;
  rail: string;
  tooltip: string;
}

interface FamilyTreeChartProps {
  tree: HouseholdTree;
  /** Pause flow-pulse dots while a drawer/popover is open. */
  paused?: boolean;
}

const NW = 190;
const NH = 84;
const PARENT = { x: 405, y: 16 };
const CHILD_Y = 268;
const CHILD_X = [40, 290, 540, 790]; // education, emergency, retirement, club
const CHILD_CX = CHILD_X.map((x) => x + NW / 2);
const HUB_Y = 180;

/** The Family Portfolio tree (design-p4 §3.3) — SVG, root at top, flow-pulse connectors. */
export default function FamilyTreeChart({ tree, paused = false }: FamilyTreeChartProps) {
  const [expanded, setExpanded] = useState<NodeKey | null>(null);
  const [hover, setHover] = useState<NodeKey | null>(null);

  const nodes: Record<NodeKey, TreeNode> = {
    parents: {
      key: "parents", label: "Parents Portfolio", value: `AED ${fmtAed(tree.parentsPortfolioAed)}`,
      caption: "Ashwin + Sara · 2 owners", rail: TEAL,
      tooltip: "Ashwin AED 412,850 + Sara AED 244,450 − shared EF 22,500 · owners: Ashwin, Sara",
    },
    education: {
      key: "education", label: "Ayaan Education Fund",
      value: `AED ${fmtAed(tree.educationFund.currentAed)} / ${fmtAed(tree.educationFund.targetAed)}`,
      caption: `35% · ${tree.educationFund.note}`, rail: BRASS,
      tooltip: "60% global equity / 40% bonds · +AED 1,500/mo · funded ~2033",
    },
    emergency: {
      key: "emergency", label: "Shared Emergency Fund",
      value: `AED ${fmtAed(tree.sharedEmergencyFund.currentAed)} / ${fmtAed(tree.sharedEmergencyFund.targetAed)}`,
      caption: tree.sharedEmergencyFund.note, rail: AMBER,
      tooltip: "6 months of AED 8,200 core expenses · +AED 2,000/mo",
    },
    retirement: {
      key: "retirement", label: "Retirement (joint FI)",
      value: `AED ${fmtAed(tree.retirementJointFi.earmarkedAed)}`,
      caption: "target AED 2.6M · see Life Simulator →", rail: BRASS,
      tooltip: "Earmarked within both portfolios toward the FI goal",
    },
    club: {
      key: "club", label: "Thursday Club",
      value: `AED ${fmtAed(tree.thursdayClub.totalAed)}`,
      caption: `Ashwin stake ${fmtAed(tree.thursdayClub.ashwinStakeAed)} · 4 members · view-only`, rail: "#9AA3B2",
      tooltip: "Investment club sleeve — positions mirrored, votes off-platform",
    },
  };

  const connectors: Array<{ key: NodeKey; d: string; label?: string; lx: number; ly: number }> = [
    {
      key: "education",
      d: `M ${PARENT.x + NW / 2} ${PARENT.y + NH} V ${HUB_Y} H ${CHILD_CX[0]} V ${CHILD_Y}`,
      label: "+AED 1,500/mo", lx: CHILD_CX[0] + 8, ly: HUB_Y + 44,
    },
    {
      key: "emergency",
      d: `M ${PARENT.x + NW / 2} ${PARENT.y + NH} V ${HUB_Y} H ${CHILD_CX[1]} V ${CHILD_Y}`,
      label: "+AED 2,000/mo", lx: CHILD_CX[1] + 8, ly: HUB_Y + 44,
    },
    {
      key: "retirement",
      d: `M ${PARENT.x + NW / 2} ${PARENT.y + NH} V ${HUB_Y} H ${CHILD_CX[2]} V ${CHILD_Y}`,
      lx: CHILD_CX[2] + 8, ly: HUB_Y + 44,
    },
    {
      key: "club",
      d: `M ${PARENT.x + NW} ${PARENT.y + NH / 2} H ${CHILD_CX[3]} V ${CHILD_Y}`,
      lx: CHILD_CX[3] + 6, ly: HUB_Y - 40,
    },
  ];

  const toggle = (k: NodeKey) => setExpanded((cur) => (cur === k ? null : k));

  return (
    <div>
      {/* desktop SVG tree */}
      <div className="hidden md:block">
        <svg viewBox="0 0 1020 380" className="w-full" role="img" aria-label="Family portfolio tree">
          {/* connectors draw first */}
          {connectors.map((c, i) => (
            <g key={c.key}>
              <motion.path
                d={c.d}
                fill="none"
                stroke={TEAL_SOFT}
                strokeWidth="1.5"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.4, delay: 0.35 + i * 0.1, ease: "easeOut" }}
              />
              {/* flow pulse — 4px teal dot, loops 2.4s/hop, staggered by depth */}
              {!paused && (
                <circle r="4" fill={TEAL} opacity="0.9">
                  <animateMotion dur="2.4s" begin={`${0.4 + i * 0.4}s`} repeatCount="indefinite" path={c.d} />
                </circle>
              )}
              {c.label && (
                <text x={c.lx} y={c.ly} fontSize="10" className="fill-ink-500" fontFamily="'IBM Plex Mono', monospace">
                  {c.label}
                </text>
              )}
            </g>
          ))}

          {/* parent node */}
          <SvgNode node={nodes.parents} x={PARENT.x} y={PARENT.y} depth={0} hover={hover === "parents"} onHover={(h) => setHover(h ? "parents" : null)} onClick={() => toggle("parents")} />
          {/* children */}
          {(["education", "emergency", "retirement", "club"] as NodeKey[]).map((k, i) => (
            <SvgNode key={k} node={nodes[k]} x={CHILD_X[i]} y={CHILD_Y} depth={1 + i} hover={hover === k} onHover={(h) => setHover(h ? k : null)} onClick={() => toggle(k)} />
          ))}
        </svg>
      </div>

      {/* mobile — vertical list tree with indented rails */}
      <div className="space-y-0 md:hidden">
        <MobileNode node={nodes.parents} onClick={() => toggle("parents")} paused={paused} />
        <div className="ml-4 border-l-2 pl-4" style={{ borderColor: TEAL_SOFT }}>
          {(["education", "emergency", "retirement", "club"] as NodeKey[]).map((k) => (
            <MobileNode key={k} node={nodes[k]} onClick={() => toggle(k)} paused={paused} indent />
          ))}
        </div>
      </div>

      {/* inline detail strip (accordion) */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key={expanded}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-xl border border-hairline bg-ink-800/60 p-4">
              {expanded === "education" && (
                <div>
                  <p className="text-[13px] font-semibold text-ink-100">Contribution split — AED 1,500/mo</p>
                  <div className="mt-3 space-y-2">
                    {[
                      { label: "Ashwin", v: tree.educationFund.split.ashwin, color: TEAL },
                      { label: "Sara", v: tree.educationFund.split.sara, color: BRASS },
                    ].map((s) => (
                      <div key={s.label} className="flex items-center gap-3">
                        <span className="w-14 text-[12px] text-ink-400">{s.label}</span>
                        <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-ink-700">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: s.color }}
                            initial={{ width: 0 }}
                            animate={{ width: `${(s.v / tree.educationFund.monthlyAed) * 100}%` }}
                            transition={{ duration: 0.6, ease: EASE }}
                          />
                        </div>
                        <span className="w-24 text-right font-mono text-[12px] tabular-nums text-ink-100">
                          AED {fmtAed(s.v)}/mo
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-ink-500">
                      <span>AED {fmtAed(tree.educationFund.currentAed)}</span>
                      <span>target AED {fmtAed(tree.educationFund.targetAed)}</span>
                    </div>
                    <div className="mt-1 h-[4px] overflow-hidden rounded-full bg-ink-700">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: BRASS }}
                        initial={{ width: 0 }}
                        animate={{ width: "35%" }}
                        transition={{ duration: 0.8, ease: EASE }}
                      />
                    </div>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-400">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal-up" />
                    Committee note: on track — rebalanced 6 days ago.
                  </p>
                </div>
              )}
              {expanded === "club" && (
                <div className="flex items-start gap-3">
                  <Eye className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink-100">View-only sleeve</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-ink-400">
                      Club votes happen off-platform; FolioMind mirrors positions. Ashwin's stake AED{" "}
                      {fmtAed(tree.thursdayClub.ashwinStakeAed)} of AED {fmtAed(tree.thursdayClub.totalAed)} ·{" "}
                      {tree.thursdayClub.members} members.
                    </p>
                  </div>
                </div>
              )}
              {expanded === "parents" && (
                <p className="text-[12px] leading-relaxed text-ink-400">{nodes.parents.tooltip}. Combined portfolios flow down into the shared sleeves below.</p>
              )}
              {expanded === "emergency" && (
                <p className="text-[12px] leading-relaxed text-ink-400">{nodes.emergency.tooltip}. Target is 6 months of AED 8,200 household core expenses (currently 4.2 months on Ashwin's personal view).</p>
              )}
              {expanded === "retirement" && (
                <p className="text-[12px] leading-relaxed text-ink-400">
                  Earmarked toward the joint FI target of AED 2.6M.{" "}
                  <Link to="/life" className="font-medium text-brass hover:text-brass-soft">
                    See Life Simulator →
                  </Link>
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-500">
        <Lock className="h-3 w-3" style={{ color: "#8B7FD4" }} />
        Teal pulse = monthly contributions flowing to shared sleeves. Members see balances — never Memory or Twin data.
      </p>
    </div>
  );
}

/* ----------------------------- sub pieces ----------------------------- */

function SvgNode({
  node, x, y, depth, hover, onHover, onClick,
}: {
  node: TreeNode; x: number; y: number; depth: number; hover: boolean;
  onHover: (h: boolean) => void; onClick: () => void;
}) {
  return (
    <motion.g
      initial={{ scale: 0.9, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.35, delay: 0.15 + depth * 0.08, ease: EASE }}
      style={{ transformOrigin: `${x + NW / 2}px ${y + NH / 2}px`, cursor: "pointer" }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onClick={onClick}
    >
      <title>{node.tooltip}</title>
      {hover && (
        <rect x={x - 4} y={y - 4} width={NW + 8} height={NH + 8} rx="16" fill="none" stroke={node.rail} strokeOpacity="0.5" strokeWidth="1.5" />
      )}
      <rect x={x} y={y} width={NW} height={NH} rx="12" fill="#171C27" stroke="#1E2531" />
      <rect x={x} y={y + 10} width="3" height={NH - 20} rx="1.5" fill={node.rail} />
      <text x={x + 14} y={y + 26} fontSize="13" fontWeight="600" fill="#EDEFF4" fontFamily="Inter, sans-serif">
        {node.label}
      </text>
      <text x={x + 14} y={y + 50} fontSize="15" fontWeight="500" fill="#EDEFF4" fontFamily="'IBM Plex Mono', monospace">
        {node.value.length > 22 ? `${node.value.slice(0, 22)}…` : node.value}
      </text>
      <text x={x + 14} y={y + 70} fontSize="10" fill="#6B7484" fontFamily="Inter, sans-serif">
        {node.caption.length > 34 ? `${node.caption.slice(0, 34)}…` : node.caption}
      </text>
    </motion.g>
  );
}

function MobileNode({ node, onClick, paused, indent }: { node: TreeNode; onClick: () => void; paused?: boolean; indent?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative my-2 block w-full rounded-xl border border-hairline bg-ink-800 p-4 text-left"
    >
      <span className="absolute inset-y-3 left-0 w-[3px] rounded-full" style={{ backgroundColor: node.rail }} />
      {indent && !paused && (
        <motion.span
          className="absolute -left-[26px] top-1/2 h-[6px] w-[6px] rounded-full"
          style={{ backgroundColor: TEAL }}
          animate={{ opacity: [0, 1, 0], scale: [0.6, 1, 0.6] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <p className={cn("text-[13px] font-semibold text-ink-100")}>{node.label}</p>
      <p className="mt-1 font-mono text-[14px] tabular-nums text-ink-100">{node.value}</p>
      <p className="mt-1 text-[11px] text-ink-500">{node.caption}</p>
    </button>
  );
}
