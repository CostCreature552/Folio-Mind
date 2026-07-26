import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
  className?: string;
  drawOnView?: boolean;
}

/** Inline SVG sparkline, brass stroke by default. */
export default function Sparkline({
  data,
  width = 60,
  height = 20,
  stroke = "#C9A45C",
  className,
  drawOnView = false,
}: SparklineProps) {
  const path = useMemo(() => {
    if (data.length < 2) return "";
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    return data
      .map((v, i) => {
        const x = i * stepX;
        const y = height - 2 - ((v - min) / range) * (height - 4);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [data, width, height]);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("overflow-visible", className)}
      aria-hidden
    >
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={
          drawOnView
            ? { strokeDasharray: 300, strokeDashoffset: 0, animation: "fm-draw 1.2s ease-out forwards" }
            : undefined
        }
      />
    </svg>
  );
}
