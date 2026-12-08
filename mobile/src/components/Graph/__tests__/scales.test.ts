import { buildScales } from "../scales";

const limits = { lower: 10, upper: 30, warning: 25 };
const size = { width: 300, height: 200, padLeft: 30, padBottom: 20, padTop: 10, padRight: 10 };

describe("buildScales", () => {
  it("domain includes the limits when the data is inside them", () => {
    const points = [
      { time: "2026-12-07T08:00:00", value: 15 },
      { time: "2026-12-07T09:00:00", value: 20 },
    ];
    const { yDomain } = buildScales(points, limits, size);
    expect(yDomain[0]).toBeLessThanOrEqual(limits.lower);
    expect(yDomain[1]).toBeGreaterThanOrEqual(limits.upper);
  });

  it("domain includes the data when the data exceeds the limits", () => {
    const points = [
      { time: "2026-12-07T08:00:00", value: 5 },
      { time: "2026-12-07T09:00:00", value: 40 },
    ];
    const { yDomain } = buildScales(points, limits, size);
    expect(yDomain[0]).toBeLessThanOrEqual(5);
    expect(yDomain[1]).toBeGreaterThanOrEqual(40);
  });

  it("empty points return a domain from the limits only, padded by 5 percent", () => {
    const { yDomain } = buildScales([], limits, size);
    expect(yDomain[0]).toBeCloseTo(9);
    expect(yDomain[1]).toBeCloseTo(31);
  });

  it("maps the y domain to the plot area and the times to the x range", () => {
    const points = [
      { time: "2026-12-07T08:00:00", value: 15 },
      { time: "2026-12-07T10:00:00", value: 20 },
    ];
    const { x, y, yDomain } = buildScales(points, limits, size);
    expect(y(yDomain[0])).toBeCloseTo(size.height - size.padBottom);
    expect(y(yDomain[1])).toBeCloseTo(size.padTop);
    expect(x(new Date(points[0].time))).toBeCloseTo(size.padLeft);
    expect(x(new Date(points[1].time))).toBeCloseTo(size.width - size.padRight);
  });
});
