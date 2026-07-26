/**
 * EdgePath — the animated impact-propagation path (design-p3 §3.7).
 * Renders highlighted signed edges, the brass pulse packet, arrival ripples
 * and per-hop attenuated impact chips for the active impact chain.
 */
import { motion } from "framer-motion";
import { EDGE_NEGATIVE, EDGE_POSITIVE, TYPE_COLORS } from "./graphData";
import type { ImpactHop } from "./graphData";

export type XY = { x: number; y: number };

type Props = {
  hops: ImpactHop[];
  /** playback head: index of the last reached hop (−1 = none yet) */
  step: number;
  /** total hops — playback considered done when step >= hops.length - 1 */
  positions: Record<string, XY>;
  /** reduced motion: no packet, chips simply stagger in */
  reducedMotion: boolean;
  /** show hop-math tooltip for this node key (hover) */
  hoverKey: string | null;
};

function hopOpacity(i: number, total: number): number {
  // stroke opacity fades 100% → 55% along the chain
  if (total <= 2) return 1;
  return 1 - (i / (total - 2)) * 0.45;
}

/** Floating impact chip beside a node. */
function Chip({
  x,
  y,
  text,
  negative,
  goal,
  index,
  reducedMotion,
  hopMath,
  showMath,
}: {
  x: number;
  y: number;
  text: string;
  negative: boolean;
  goal: boolean;
  index: number;
  reducedMotion: boolean;
  hopMath?: string;
  showMath: boolean;
}) {
  const width = Math.max(46, text.length * 6.4 + 16);
  const color = goal ? "#E8B64C" : negative ? EDGE_NEGATIVE : EDGE_POSITIVE;
  const cy = y - 34 - (index % 2) * 4;
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: 0.2,
        delay: reducedMotion ? index * 0.1 : 0,
        ease: "easeOut",
      }}
      style={{ transformBox: "fill-box", transformOrigin: "center" }}
    >
      <rect
        x={x - width / 2}
        y={cy - 11}
        width={width}
        height={22}
        rx={11}
        fill="#10141D"
        stroke={color}
        strokeOpacity={0.55}
        strokeWidth={1}
      />
      <text
        x={x}
        y={cy + 4}
        textAnchor="middle"
        fontFamily="'IBM Plex Mono', ui-monospace, monospace"
        fontSize={11}
        fill={color}
      >
        {text}
      </text>
      {showMath && hopMath ? (
        <>
          <rect
            x={x - hopMath.length * 3.1 - 8}
            y={cy + 14}
            width={hopMath.length * 6.2 + 16}
            height={18}
            rx={6}
            fill="#0B0E14"
            stroke="#1E2531"
          />
          <text
            x={x}
            y={cy + 27}
            textAnchor="middle"
            fontFamily="'IBM Plex Mono', ui-monospace, monospace"
            fontSize={9.5}
            fill="#6B7484"
          >
            {hopMath}
          </text>
        </>
      ) : null}
    </motion.g>
  );
}

export default function EdgePath({ hops, step, positions, reducedMotion, hoverKey }: Props) {
  const total = hops.length;
  const reached = Math.min(step, total - 1);
  const litEdges: { x1: number; y1: number; x2: number; y2: number; sign: number; idx: number }[] = [];
  for (let i = 1; i <= reached; i++) {
    const a = positions[hops[i - 1].entityKey];
    const b = positions[hops[i].entityKey];
    if (!a || !b) continue;
    const sign = hops[i].impactPct != null ? hops[i].impactPct! : (hops[i].edgeStrength ?? 1);
    litEdges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, sign, idx: i });
  }
  // packet travels from reached → reached+1 while step advances
  const packetTarget =
    reached >= 0 && positions[hops[reached].entityKey] ? positions[hops[reached].entityKey] : null;
  const done = step >= total - 1;

  return (
    <g>
      {/* lit path edges */}
      {litEdges.map((e) => (
        <line
          key={`path-${e.idx}`}
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke={e.sign >= 0 ? EDGE_POSITIVE : EDGE_NEGATIVE}
          strokeWidth={2.5}
          strokeOpacity={done ? 0.6 * hopOpacity(e.idx - 1, total) + 0.24 : hopOpacity(e.idx - 1, total)}
          strokeLinecap="round"
        />
      ))}

      {/* source flash */}
      {reached >= 0 && positions[hops[0].entityKey] ? (
        <motion.circle
          cx={positions[hops[0].entityKey].x}
          cy={positions[hops[0].entityKey].y}
          r={30}
          fill="none"
          stroke={TYPE_COLORS[hops[0].type]}
          strokeWidth={1.5}
          initial={{ opacity: 0.9, scale: 0.7 }}
          animate={{ opacity: 0, scale: 1.25 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ) : null}

      {/* ripple on latest reached hop */}
      {!reducedMotion && reached >= 1 && !done && packetTarget ? (
        <motion.circle
          key={`ripple-${reached}`}
          cx={packetTarget.x}
          cy={packetTarget.y}
          r={26}
          fill="none"
          stroke="#C9A45C"
          strokeWidth={1.5}
          initial={{ opacity: 0.8, scale: 0.5 }}
          animate={{ opacity: 0, scale: 1.3 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ) : null}

      {/* brass packet */}
      {!reducedMotion && packetTarget ? (
        <motion.circle
          r={3}
          fill="#C9A45C"
          initial={false}
          animate={{ cx: packetTarget.x, cy: packetTarget.y }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          style={{ filter: "drop-shadow(0 0 6px rgba(201,164,92,0.9))" }}
        />
      ) : null}

      {/* impact chips on reached hops */}
      {hops.map((hop, i) => {
        if (i > reached || !hop.chip) return null;
        const p = positions[hop.entityKey];
        if (!p) return null;
        const negative =
          hop.impactPct != null ? hop.impactPct < 0 : /−|-/.test(hop.chip) && !hop.chip.includes("months");
        const goal = hop.type === "goal";
        return (
          <Chip
            key={`chip-${hop.entityKey}-${i}`}
            x={p.x}
            y={p.y}
            text={hop.chip}
            negative={negative}
            goal={goal}
            index={i}
            reducedMotion={reducedMotion}
            hopMath={hop.hopMath}
            showMath={hoverKey === hop.entityKey}
          />
        );
      })}
    </g>
  );
}
