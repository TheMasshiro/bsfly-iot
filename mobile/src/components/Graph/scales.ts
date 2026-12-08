import { scaleLinear, scaleTime, type ScaleLinear, type ScaleTime } from "d3-scale";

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
  x: ScaleTime<number, number>;
  y: ScaleLinear<number, number>;
  yDomain: [number, number];
}

export const buildScales = (points: ChartPoint[], limits: ChartLimits, size: ChartSize): ChartScales => {
  const values = [...points.map((point) => point.value), limits.lower, limits.upper, limits.warning];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const pad = span > 0 ? span * 0.05 : Math.max(Math.abs(max) * 0.05, 1);
  const yDomain: [number, number] = [min - pad, max + pad];

  const times = points.map((point) => new Date(point.time).getTime());
  const xDomain: [number, number] = times.length > 0 ? [Math.min(...times), Math.max(...times)] : [0, 1];

  const x = scaleTime<number, number>()
    .domain(xDomain)
    .range([size.padLeft, size.width - size.padRight]);
  const y = scaleLinear<number, number>()
    .domain(yDomain)
    .range([size.height - size.padBottom, size.padTop]);

  return { x, y, yDomain };
};
