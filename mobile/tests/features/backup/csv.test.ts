import { generateCSV } from "@/features/backup/csv";
import type { DayReading } from "@/features/backup/types";

const fixture: DayReading[] = [
  {
    drawerId: "Drawer 1",
    date: "2026-12-07",
    readings: [
      { timestamp: "2026-12-07T09:30:00", temperature: 31.5, humidity: 64, moisture: 41, ammonia: 12 },
      { timestamp: "2026-12-07T08:00:00", temperature: 30.25, humidity: 66, moisture: 40 },
    ],
  },
  {
    drawerId: "Drawer 2",
    date: "2026-12-08",
    readings: [
      { timestamp: "2026-12-08T07:15:00", temperature: 29, humidity: 70, moisture: 44, ammonia: 9.5 },
    ],
  },
  {
    drawerId: "Drawer 1",
    date: "2026-12-08",
    readings: [
      { timestamp: "2026-12-08T06:45:00", temperature: 28.75, humidity: 68, moisture: 39, ammonia: 11 },
    ],
  },
];

const expected = [
  "Drawer,Timestamp,Temperature (°C),Humidity (%),Moisture (%),Ammonia (ppm)",
  '"Drawer 1 Raw Readings"',
  "Drawer 1,2026-12-07 08:00:00,30.25,66,40,",
  "Drawer 1,2026-12-07 09:30:00,31.5,64,41,12",
  "Drawer 1,2026-12-08 06:45:00,28.75,68,39,11",
  '"Drawer 2 Raw Readings"',
  "Drawer 2,2026-12-08 07:15:00,29,70,44,9.5",
].join("\n");

describe("generateCSV", () => {
  it("matches the output of the original Backup page", () => {
    expect(generateCSV(fixture)).toBe(expected);
  });

  it("omits drawers without readings", () => {
    expect(generateCSV([])).toBe("Drawer,Timestamp,Temperature (°C),Humidity (%),Moisture (%),Ammonia (ppm)");
  });

  it("quotes values containing commas or quotes", () => {
    const csv = generateCSV([
      { drawerId: "Drawer 1", date: "2026-12-07", readings: [{ timestamp: "2026-12-07T08:00:00", temperature: 1, humidity: 2, moisture: 3, ammonia: undefined }] },
    ]);
    expect(csv.split("\n")[2]).toBe("Drawer 1,2026-12-07 08:00:00,1,2,3,");
  });
});
