import { scaleLinear, type ScaleLinear } from "d3-scale";

export interface ChartPoint {
  time: string;
  value: number;
}

export interface ChartLimits {
  lower: number;
  upper: number;
  warning: number;
}

export interface ChartSize {
  width: number;
  height: number;
  padLeft: number;
  padBottom: number;
  padTop: number;
  padRight: number;
}

export interface ChartScales {
  x: ScaleLinear<number, number>;
  y: ScaleLinear<number, number>;
  yDomain: [number, number];
  yTicks: number[];
  xTicks: number[];
}

const LABEL_SLOT = 44;

export const buildScales = (points: ChartPoint[], limits: ChartLimits, size: ChartSize): ChartScales => {
  const values = [...points.map((p) => p.value), limits.lower, limits.upper, limits.warning];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const y = scaleLinear<number, number>().domain([min, max]).nice(5).range([size.height - size.padBottom, size.padTop]);
  const x = scaleLinear<number, number>()
    .domain([0, Math.max(points.length - 1, 1)])
    .range([size.padLeft, size.width - size.padRight]);
  const plot = Math.max(size.width - size.padLeft - size.padRight, 1);
  const step = Math.max(1, Math.ceil((points.length * LABEL_SLOT) / plot));
  const xTicks = points.map((_, i) => i).filter((i) => i % step === 0);
  return { x, y, yDomain: y.domain() as [number, number], yTicks: y.ticks(5), xTicks };
};

export const nearestIndex = (scales: ChartScales, count: number, px: number) => {
  if (count === 0) return null;
  return Math.min(count - 1, Math.max(0, Math.round(scales.x.invert(px))));
};
