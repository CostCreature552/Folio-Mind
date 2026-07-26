/**
 * GraphCanvas — the Knowledge Graph rendering surface (design-p3 §3.6).
 * SVG, deterministic force-lite layout, pan/zoom/drag, minimap, legend.
 * No WebGL — zero GPU budget (design.md).
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Maximize, Minus, Plus } from "lucide-react";
import {
  EDGE_NEGATIVE,
  EDGE_POSITIVE,
  LABELED_EDGES,
  TYPE_COLORS,
  TYPE_LABELS,
  edgePairKey,
} from "./graphData";
import type { GraphEdgeDef, GraphNodeDef, GraphNodeType, ImpactHop } from "./graphData";
import EdgePath from "./EdgePath";
import type { XY } from "./EdgePath";

const VW = 1200; // virtual canvas width
const VH = 680; // virtual canvas height

const ZONE_X: Record<GraphNodeType, number> = {
  macro: 150,
  sector: 430,
  asset: 690,
  portfolio: 960,
  goal: 1150,
};

/** Deterministic hash jitter. */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h % 1000) / 1000;
}

type LayoutNode = { key: string; x: number; y: number; r: number; degree: number; dist: number };

/** Deterministic force-lite layout: zone gravity + springs + repulsion. */
function computeLayout(nodes: GraphNodeDef[], edges: GraphEdgeDef[]): LayoutNode[] {
  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
  }
  // BFS distance from your_portfolio (for assembly bloom stagger)
  const dist = new Map<string, number>([["your_portfolio", 0]]);
  const queue = ["your_portfolio"];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const e of edges) {
      const other = e.from === cur ? e.to : e.to === cur ? e.from : null;
      if (other && !dist.has(other)) {
        dist.set(other, (dist.get(cur) ?? 0) + 1);
        queue.push(other);
      }
    }
  }
  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((n, i) => {
    const jx = (hash(n.key + "x") - 0.5) * 120;
    const jy = (hash(n.key + "y") - 0.5) * 420;
    pos.set(n.key, {
      x: ZONE_X[n.type] + jx,
      y: VH / 2 + jy + ((i % 5) - 2) * 40,
    });
  });
  // pinned anchors keep the composition legible
  pos.set("your_portfolio", { x: 940, y: VH / 2 - 20 });
  pos.set("fed_rate", { x: 130, y: 170 });

  for (let iter = 0; iter < 260; iter++) {
    const disp = new Map<string, { dx: number; dy: number }>();
    for (const n of nodes) disp.set(n.key, { dx: 0, dy: 0 });
    // repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = pos.get(nodes[i].key)!;
        const b = pos.get(nodes[j].key)!;
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          dx = 0.5;
          dy = 0.5;
          d2 = 0.5;
        }
        const d = Math.sqrt(d2);
        const f = Math.min(5200 / d2, 12);
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        disp.get(nodes[i].key)!.dx += fx;
        disp.get(nodes[i].key)!.dy += fy;
        disp.get(nodes[j].key)!.dx -= fx;
        disp.get(nodes[j].key)!.dy -= fy;
      }
    }
    // springs
    for (const e of edges) {
      const a = pos.get(e.from);
      const b = pos.get(e.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const f = (d - 95) * 0.02;
      disp.get(e.from)!.dx += (dx / d) * f * d * 0.05;
      disp.get(e.from)!.dy += (dy / d) * f * d * 0.05;
      disp.get(e.to)!.dx -= (dx / d) * f * d * 0.05;
      disp.get(e.to)!.dy -= (dy / d) * f * d * 0.05;
    }
    // zone gravity + integrate
    for (const n of nodes) {
      if (n.key === "your_portfolio" || n.key === "fed_rate") continue;
      const p = pos.get(n.key)!;
      const d = disp.get(n.key)!;
      d.dx += (ZONE_X[n.type] - p.x) * 0.012;
      d.dy += (VH / 2 - p.y) * 0.004;
      p.x = Math.min(Math.max(p.x + d.dx, 50), VW - 50);
      p.y = Math.min(Math.max(p.y + d.dy, 56), VH - 40);
    }
  }
  return nodes.map((n) => {
    const deg = degree.get(n.key) ?? 1;
    let r = Math.min(9 + deg * 1.5, 26);
    if (n.key === "your_portfolio") r = 26;
    if (n.key === "fed_rate") r = 22;
    if (n.key === "shadow_portfolio") r = 16;
    return { key: n.key, x: pos.get(n.key)!.x, y: pos.get(n.key)!.y, r, degree: deg, dist: dist.get(n.key) ?? 6 };
  });
}

type View = { x: number; y: number; k: number };

export type Playback = { hops: ImpactHop[]; step: number; done: boolean } | null;

type Props = {
  nodes: GraphNodeDef[];
  edges: GraphEdgeDef[];
  selectedKey: string | null;
  onSelectNode: (key: string | null) => void;
  previewPath: string[] | null;
  playback: Playback;
  focusRequest: { key: string; nonce: number } | null;
  driftPaused: boolean;
  reducedMotion: boolean;
};

function GraphCanvas({
  nodes,
  edges,
  selectedKey,
  onSelectNode,
  previewPath,
  playback,
  focusRequest,
  driftPaused,
  reducedMotion,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 620 });
  const layout = useMemo(() => computeLayout(nodes, edges), [nodes, edges]);
  const nodeByKey = useMemo(() => new Map(nodes.map((n) => [n.key, n])), [nodes]);
  const [overrides, setOverrides] = useState<Record<string, XY>>({});
  const positions = useMemo(() => {
    const out: Record<string, XY> = {};
    for (const l of layout) out[l.key] = overrides[l.key] ?? { x: l.x, y: l.y };
    return out;
  }, [layout, overrides]);
  const layoutByKey = useMemo(() => new Map(layout.map((l) => [l.key, l])), [layout]);

  const initialView = useCallback(
    (): View => ({ x: 0, y: 0, k: Math.min(size.w / VW, size.h / VH) * 1.02 }),
    [size.w, size.h],
  );
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.9 });
  useEffect(() => {
    setView(initialView());
  }, [initialView]);

  // container sizing
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* camera tween on focus request */
  const tweenRef = useRef<number>(0);
  useEffect(() => {
    if (!focusRequest) return;
    const p = positions[focusRequest.key];
    if (!p) return;
    const from = view;
    const k = Math.max(from.k, initialView().k * 1.6);
    const to: View = { k, x: size.w / 2 - p.x * k, y: size.h / 2 - p.y * k };
    const t0 = performance.now();
    cancelAnimationFrame(tweenRef.current);
    const tick = (t: number) => {
      const u = Math.min((t - t0) / 500, 1);
      const e = 1 - Math.pow(1 - u, 3);
      setView({
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e,
        k: from.k + (to.k - from.k) * e,
      });
      if (u < 1) tweenRef.current = requestAnimationFrame(tick);
    };
    tweenRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(tweenRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest?.nonce]);

  /* ------------------------- pointer interactions ------------------------ */
  const dragState = useRef<
    | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
    | { kind: "node"; key: string; moved: boolean }
    | null
  >(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);
  const [cursor, setCursor] = useState("default");
  // entrance-bloom delays apply only until the assembly completes
  const [bloomed, setBloomed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBloomed(true), 1800);
    return () => clearTimeout(t);
  }, []);

  const toWorld = useCallback(
    (clientX: number, clientY: number): XY => {
      const rect = svgRef.current!.getBoundingClientRect();
      return {
        x: (clientX - rect.left - view.x) / view.k,
        y: (clientY - rect.top - view.y) / view.k,
      };
    },
    [view],
  );

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const rect = svgRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      setView((v) => {
        const k = Math.min(2, Math.max(0.5, v.k * (e.deltaY < 0 ? 1.12 : 0.89)));
        const wx = (mx - v.x) / v.k;
        const wy = (my - v.y) / v.k;
        return { k, x: mx - wx * k, y: my - wy * k };
      });
    },
    [],
  );

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => e.preventDefault();
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const onBackgroundDown = (e: React.PointerEvent) => {
    dragState.current = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onNodeDown = (key: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    dragState.current = { kind: "node", key, moved: false };
    svgRef.current?.setPointerCapture?.(e.pointerId);
    setCursor("grabbing");
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const ds = dragState.current;
    if (!ds) return;
    if (ds.kind === "pan") {
      setView((v) => ({ ...v, x: ds.vx + (e.clientX - ds.sx), y: ds.vy + (e.clientY - ds.sy) }));
    } else {
      ds.moved = true;
      const w = toWorld(e.clientX, e.clientY);
      setOverrides((o) => ({ ...o, [ds.key]: w }));
    }
  };
  const onPointerUp = () => {
    const ds = dragState.current;
    dragState.current = null;
    setCursor("default");
    if (ds?.kind === "node" && !ds.moved) {
      onSelectNode(ds.key === selectedKey ? null : ds.key);
    }
  };

  const zoomBy = (f: number) =>
    setView((v) => {
      const k = Math.min(2, Math.max(0.5, v.k * f));
      const cx = size.w / 2;
      const cy = size.h / 2;
      const wx = (cx - v.x) / v.k;
      const wy = (cy - v.y) / v.k;
      return { k, x: cx - wx * k, y: cy - wy * k };
    });

  /* ------------------------------ dimming ------------------------------- */
  const neighbors = useMemo(() => {
    if (!selectedKey) return null;
    const set = new Set<string>([selectedKey]);
    for (const e of edges) {
      if (e.from === selectedKey) set.add(e.to);
      if (e.to === selectedKey) set.add(e.from);
    }
    return set;
  }, [selectedKey, edges]);

  const pathKeys = useMemo(() => {
    if (!playback) return null;
    return new Set(playback.hops.map((h) => h.entityKey));
  }, [playback]);

  const nodeOpacity = (key: string): number => {
    if (pathKeys) return pathKeys.has(key) ? 1 : 0.25;
    if (neighbors) return neighbors.has(key) ? 1 : 0.3;
    return 1;
  };
  const edgeOpacity = (e: GraphEdgeDef): number => {
    if (pathKeys) return 0.25;
    if (neighbors) return e.from === selectedKey || e.to === selectedKey ? 1 : 0.3;
    return 1;
  };

  const previewPairs = useMemo(() => {
    if (!previewPath) return null;
    const s = new Set<string>();
    for (let i = 1; i < previewPath.length; i++) s.add(`${previewPath[i - 1]}|${previewPath[i]}`);
    return s;
  }, [previewPath]);

  const hoverNode = hoverKey ? nodeByKey.get(hoverKey) : null;
  const hoverScreen = hoverKey
    ? { x: positions[hoverKey].x * view.k + view.x, y: positions[hoverKey].y * view.k + view.y }
    : null;

  /* -------------------------------- render ------------------------------- */
  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* idle drift keyframes (whole-scene breath, <2px) */}
      <style>{`@keyframes graphDrift{0%{transform:translate(0,0)}50%{transform:translate(1.4px,-1.6px)}100%{transform:translate(0,0)}}`}</style>
      <svg
        ref={svgRef}
        className="block h-full w-full touch-none select-none"
        style={{ cursor }}
        onPointerDown={onBackgroundDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
      >
        <defs>
          <radialGradient id="graph-vignette" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#10141D" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#0B0E14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="#0B0E14" />
        <rect width="100%" height="100%" fill="url(#graph-vignette)" />
        <g
          transform={`translate(${view.x},${view.y}) scale(${view.k})`}
          style={
            driftPaused || reducedMotion
              ? undefined
              : { animation: "graphDrift 11s ease-in-out infinite" }
          }
        >
          {/* edges */}
          <g>
            {edges.map((e, i) => {
              const a = positions[e.from];
              const b = positions[e.to];
              if (!a || !b) return null;
              const pairKey = edgePairKey(e);
              const revKey = `${e.to}|${e.from}`;
              const inPreview = previewPairs?.has(pairKey) || previewPairs?.has(revKey);
              const isSelectedEdge = neighbors && (e.from === selectedKey || e.to === selectedKey);
              const color = inPreview
                ? "#C9A45C"
                : isSelectedEdge
                  ? e.strength >= 0
                    ? EDGE_POSITIVE
                    : EDGE_NEGATIVE
                  : "#232A38";
              const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
              const showLabel = LABELED_EDGES.has(pairKey) || hoverEdge === pairKey;
              const ticks = Math.abs(e.strength) >= 0.75 ? 3 : Math.abs(e.strength) >= 0.5 ? 2 : 1;
              const dxn = (b.x - a.x) / Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1);
              const dyn = (b.y - a.y) / Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1);
              return (
                <motion.g
                  key={pairKey + i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: edgeOpacity(e) * (inPreview ? 0.4 : 1) }}
                  transition={{
                    duration: 0.4,
                    delay: reducedMotion || bloomed ? 0 : 0.8 + i * 0.004,
                  }}
                  onPointerEnter={() => setHoverEdge(pairKey)}
                  onPointerLeave={() => setHoverEdge(null)}
                >
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={color}
                    strokeWidth={isSelectedEdge || inPreview ? 1.6 : 1}
                    strokeOpacity={hoverEdge === pairKey ? 0.9 : 0.8}
                  />
                  {/* strength ticks at midpoint */}
                  {Array.from({ length: ticks }).map((_, t) => {
                    const off = (t - (ticks - 1) / 2) * 5;
                    return (
                      <line
                        key={t}
                        x1={mid.x + dxn * off - dyn * 3.4}
                        y1={mid.y + dyn * off + dxn * 3.4}
                        x2={mid.x + dxn * off + dyn * 3.4}
                        y2={mid.y + dyn * off - dxn * 3.4}
                        stroke={color}
                        strokeWidth={1}
                        strokeOpacity={0.7}
                      />
                    );
                  })}
                  {showLabel && (
                    <text
                      x={mid.x}
                      y={mid.y - 7}
                      textAnchor="middle"
                      fontFamily="'IBM Plex Mono', ui-monospace, monospace"
                      fontSize={10}
                      fill="#6B7484"
                    >
                      {e.relationship}
                    </text>
                  )}
                  {/* fat invisible hit area */}
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="transparent"
                    strokeWidth={10}
                  />
                </motion.g>
              );
            })}
          </g>

          {/* nodes */}
          <g>
            {nodes.map((n) => {
              const l = layoutByKey.get(n.key);
              const p = positions[n.key];
              if (!l || !p) return null;
              const color = TYPE_COLORS[n.type];
              const isSelected = selectedKey === n.key;
              const isHovered = hoverKey === n.key;
              const isNeighbor = neighbors?.has(n.key) && !isSelected;
              const isTexture = l.degree <= 2 && n.type !== "goal" && n.type !== "portfolio";
              const label =
                n.type === "asset" && n.name.includes(" · ")
                  ? n.name.split(" · ")[0]
                  : n.name;
              const isTicker = n.type === "asset";
              return (
                <motion.g
                  key={n.key}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{
                    scale: isHovered ? 1.0 : isNeighbor && hoverKey ? 1.1 : 1,
                    opacity: nodeOpacity(n.key) * (isTexture ? 0.6 : 1),
                  }}
                  transition={{
                    duration: 0.3,
                    delay: reducedMotion || bloomed ? 0 : Math.min(l.dist * 0.08, 0.8),
                    ease: "easeOut",
                  }}
                  style={{ transformBox: "fill-box", transformOrigin: "center", cursor: "grab" }}
                  onPointerDown={onNodeDown(n.key)}
                  onPointerEnter={() => setHoverKey(n.key)}
                  onPointerLeave={() => setHoverKey(null)}
                >
                  {/* halo for selected */}
                  {isSelected ? (
                    <circle cx={p.x} cy={p.y} r={l.r + 9} fill={color} fillOpacity={0.12} />
                  ) : null}
                  {isHovered || isSelected ? (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={l.r + 4}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? 2 : 1.2}
                      strokeOpacity={0.9}
                    />
                  ) : null}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={l.r}
                    fill={color}
                    fillOpacity={0.18}
                    stroke={color}
                    strokeWidth={1.5}
                    strokeDasharray={n.subtype === "shadow" ? "4 3" : undefined}
                  />
                  <text
                    x={p.x}
                    y={p.y + l.r + 14}
                    textAnchor="middle"
                    fontFamily={
                      isTicker ? "'IBM Plex Mono', ui-monospace, monospace" : "Inter, system-ui, sans-serif"
                    }
                    fontSize={isTicker ? 11 : 12}
                    fill="#EDEFF4"
                    style={{ pointerEvents: "none" }}
                  >
                    {label}
                  </text>
                </motion.g>
              );
            })}
          </g>

          {/* active propagation path */}
          {playback ? (
            <EdgePath
              hops={playback.hops}
              step={playback.step}
              positions={positions}
              reducedMotion={reducedMotion}
              hoverKey={hoverKey}
            />
          ) : null}
        </g>
      </svg>

      {/* hover tooltip (HTML) */}
      {hoverNode && hoverScreen && !dragState.current ? (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-hairline bg-ink-900/95 px-3 py-2 shadow-card"
          style={{
            left: Math.min(hoverScreen.x + 14, size.w - 200),
            top: Math.max(hoverScreen.y - 54, 8),
          }}
        >
          <p className="text-[12.5px] font-medium text-ink-100">{hoverNode.name}</p>
          <p className="font-mono text-[10.5px] text-ink-500">
            {TYPE_LABELS[hoverNode.type]} · {layoutByKey.get(hoverNode.key)?.degree ?? 0} connections · Click
            for evidence
          </p>
        </div>
      ) : null}

      {/* legend (top-left, collapsible) */}
      <Legend />

      {/* minimap (bottom-left) */}
      <Minimap layout={layout} positions={positions} view={view} size={size} pathKeys={pathKeys} />

      {/* zoom controls (bottom-right) */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-hairline bg-ink-900/90 p-1">
        <button
          aria-label="Zoom out"
          onClick={() => zoomBy(0.8)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => zoomBy(1.25)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => setView(initialView())}
          className="flex h-7 items-center gap-1.5 rounded-md px-2 font-mono text-[10.5px] text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100"
        >
          <Maximize className="h-3.5 w-3.5" />
          Reset view
        </button>
      </div>
    </div>
  );
}

/* --------------------------------- legend -------------------------------- */
function Legend() {
  const [open, setOpen] = useState(true);
  return (
    <div className="absolute left-3 top-3 z-10 rounded-lg border border-hairline bg-ink-900/90 px-2.5 py-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-500"
      >
        Legend
        <span className="text-ink-400">{open ? "−" : "+"}</span>
      </button>
      {open ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {(Object.keys(TYPE_LABELS) as GraphNodeType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5 text-[11px] text-ink-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: TYPE_COLORS[t] }}
                aria-hidden
              />
              {TYPE_LABELS[t]}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------- minimap -------------------------------- */
const Minimap = memo(function Minimap({
  layout,
  positions,
  view,
  size,
  pathKeys,
}: {
  layout: LayoutNode[];
  positions: Record<string, XY>;
  view: View;
  size: { w: number; h: number };
  pathKeys: Set<string> | null;
}) {
  const W = 140;
  const H = 90;
  const s = Math.min(W / VW, H / VH);
  const vx = (-view.x / view.k) * s;
  const vy = (-view.y / view.k) * s;
  const vw = (size.w / view.k) * s;
  const vh = (size.h / view.k) * s;
  return (
    <svg
      width={W}
      height={H}
      className="absolute bottom-3 left-3 z-10 rounded-lg border border-hairline bg-ink-900/90"
      aria-hidden
    >
      {layout.map((l) => {
        const p = positions[l.key];
        if (!p) return null;
        return (
          <circle
            key={l.key}
            cx={p.x * s}
            cy={p.y * s}
            r={pathKeys?.has(l.key) ? 2.4 : 1.4}
            fill={pathKeys?.has(l.key) ? "#C9A45C" : "#6B7484"}
            fillOpacity={pathKeys && !pathKeys.has(l.key) ? 0.35 : 0.9}
          />
        );
      })}
      <rect
        x={Math.max(vx, 0)}
        y={Math.max(vy, 0)}
        width={Math.min(vw, W)}
        height={Math.min(vh, H)}
        fill="none"
        stroke="#6B7484"
        strokeWidth={1}
        strokeOpacity={0.8}
      />
    </svg>
  );
});

export default memo(GraphCanvas);
