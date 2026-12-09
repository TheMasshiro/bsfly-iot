import { generatePDFReport, generateRawPDFReport } from "@/features/backup/pdf";
import type { DayReading } from "@/features/backup/types";

const fixture: DayReading[] = [
  {
    drawerId: "Drawer 1",
    date: "2026-12-07",
    readings: [
      { timestamp: "2026-12-07T08:00:00", temperature: 30.25, humidity: 66, moisture: 40, ammonia: 10 },
      { timestamp: "2026-12-07T09:30:00", temperature: 31.5, humidity: 64, moisture: 41, ammonia: 12 },
    ],
  },
  {
    drawerId: "Drawer 2",
    date: "2026-12-08",
    readings: [
      { timestamp: "2026-12-08T07:15:00", temperature: 29, humidity: 70, moisture: 44, ammonia: 9.5 },
    ],
  },
];

describe("PDF generators", () => {
  it("generatePDFReport returns base64 PDF content", () => {
    const base64 = generatePDFReport(fixture, new Date(2026, 11, 7));
    expect(base64.startsWith("JVBERi")).toBe(true);
    expect(base64).not.toContain("data:");
  });

  it("generateRawPDFReport returns base64 PDF content", () => {
    const base64 = generateRawPDFReport(fixture, new Date(2026, 11, 7));
    expect(base64.startsWith("JVBERi")).toBe(true);
    expect(base64).not.toContain("data:");
  });
});
