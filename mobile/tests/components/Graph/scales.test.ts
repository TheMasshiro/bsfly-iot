import { buildScales, nearestIndex } from "@/components/Graph/scales";

const limits = { lower: 10, upper: 30, warning: 25 };
const size = { width: 300, height: 200, padLeft: 30, padBottom: 20, padTop: 10, padRight: 10 };
const pts = (values: number[]) => values.map((value, i) => ({ time: `${String(i).padStart(2, "0")}:00`, value }));

describe("buildScales", () => {
  it("domain includes the limits when the data is inside them", () => {
    const { yDomain } = buildScales(pts([15, 20]), limits, size);
    expect(yDomain[0]).toBeLessThanOrEqual(10);
    expect(yDomain[1]).toBeGreaterThanOrEqual(30);
  });

  it("domain includes the data when it leaves the limits", () => {
    const { yDomain } = buildScales(pts([5, 40]), limits, size);
    expect(yDomain[0]).toBeLessThanOrEqual(5);
    expect(yDomain[1]).toBeGreaterThanOrEqual(40);
  });

  it("flat input still gets a usable domain", () => {
    const { yDomain } = buildScales(pts([20]), { lower: 20, upper: 20, warning: 20 }, size);
    expect(yDomain[1]).toBeGreaterThan(yDomain[0]);
  });

  it("spreads hours evenly across the plot", () => {
    const { x, y, yDomain } = buildScales(pts([15, 16, 20]), limits, size);
    expect(x(0)).toBeCloseTo(30);
    expect(x(2)).toBeCloseTo(290);
    expect(y(yDomain[0])).toBeCloseTo(180);
    expect(y(yDomain[1])).toBeCloseTo(10);
  });

  it("skips hour labels when they would collide", () => {
    const { xTicks } = buildScales(pts(Array.from({ length: 24 }, () => 20)), limits, size);
    expect(xTicks[0]).toBe(0);
    expect(xTicks.length).toBeLessThan(24);
    expect(xTicks.length * 44).toBeLessThanOrEqual(260 + 44);
  });

  it("nearestIndex snaps a touch to the closest hour", () => {
    const s = buildScales(pts([1, 2, 3]), limits, size);
    expect(nearestIndex(s, 3, 0)).toBe(0);
    expect(nearestIndex(s, 3, 170)).toBe(1);
    expect(nearestIndex(s, 3, 999)).toBe(2);
    expect(nearestIndex(s, 0, 50)).toBeNull();
  });
});
