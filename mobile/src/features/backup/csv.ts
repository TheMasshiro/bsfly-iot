import type { DayReading } from "./types";

export const formatTimestamp24 = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const h = String(date.getHours()).padStart(2, "0");
    const min = String(date.getMinutes()).padStart(2, "0");
    const s = String(date.getSeconds()).padStart(2, "0");
    return `${y}-${m}-${d} ${h}:${min}:${s}`;
};

export const generateCSV = (data: DayReading[]): string => {
    const headers = ["Drawer", "Timestamp", "Temperature (°C)", "Humidity (%)", "Moisture (%)", "Ammonia (ppm)"];
    const csvEscape = (value: string | number): string => {
        const text = String(value);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };

    const groups = new Map<string, string[]>();
    data.forEach((day) => {
        const drawer = day.drawerId;
        if (!groups.has(drawer)) groups.set(drawer, []);
        day.readings.forEach((reading) => {
            const date = new Date(reading.timestamp);
            const row = [
                drawer,
                formatTimestamp24(date),
                reading.temperature ?? "",
                reading.humidity ?? "",
                reading.moisture ?? "",
                reading.ammonia ?? "",
            ];
            groups.get(drawer)!.push(row.map(csvEscape).join(","));
        });
    });

    const drawerOrder: ("Drawer 1" | "Drawer 2")[] = ["Drawer 1", "Drawer 2"];
    const outRows: string[] = [headers.join(",")];

    drawerOrder.forEach((drawer) => {
        const group = groups.get(drawer) || [];
        group.sort((a, b) => {
            const ta = a.split(",")[1];
            const tb = b.split(",")[1];
            return ta.localeCompare(tb);
        });

        if (group.length > 0) {
            outRows.push(`"${drawer} Raw Readings"`);
            outRows.push(...group);
        }
    });

    return outRows.join("\n");
};
