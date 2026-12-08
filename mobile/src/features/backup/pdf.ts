import { jsPDF } from "jspdf";
import { formatTimestamp24 } from "./csv";
import type { DayReading } from "./types";

interface RawReadingRow {
  drawerId: string;
  timestamp: string;
  temperature?: number;
  humidity?: number;
  moisture?: number;
  ammonia?: number;
}

const toBase64 = (doc: jsPDF): string => {
  const uri = doc.output("datauristring");
  return uri.slice(uri.indexOf(",") + 1);
};


const formatDate = (date: Date): string => {
    return date.toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const formatDateISO = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
};

interface MetricStats {
    avg: number | null;
    min: number | null;
    max: number | null;
    count: number;
}

interface DailyAverage {
    date: string;
    drawer: string;
    readings: number;
    temperature: MetricStats;
    humidity: MetricStats;
    moisture: MetricStats;
    ammonia: MetricStats;
}

interface HourlyAverage extends DailyAverage {
    hour: string;
}

const formatStatValue = (value: number | null, forceInteger = false): string => {
    if (value === null) return "-";
    if (forceInteger) return Math.round(value).toString();
    return Number.isInteger(value) ? value.toString() : value.toFixed(2);
};

const calculateStats = (arr: number[]): MetricStats => {
    if (arr.length === 0) return { avg: null, min: null, max: null, count: 0 };
    const sum = arr.reduce((a, b) => a + b, 0);
        return {
        avg: Math.round((sum / arr.length) * 100) / 100,
        min: Math.round(Math.min(...arr) * 100) / 100,
        max: Math.round(Math.max(...arr) * 100) / 100,
        count: arr.length,
    };
};

const calculateDailyAverages = (data: DayReading[]): DailyAverage[] => {
    const dailyMap = new Map<string, {
        temp: number[]; hum: number[]; moist: number[]; amm: number[]; readings: number;
    }>();

    data.forEach((day) => {
        day.readings.forEach((reading) => {
            const dateKey = formatDateISO(new Date(reading.timestamp));
            const key = `${day.drawerId}|${dateKey}`;
            if (!dailyMap.has(key)) {
                dailyMap.set(key, { temp: [], hum: [], moist: [], amm: [], readings: 0 });
            }
            const entry = dailyMap.get(key)!;
            entry.readings += 1;
            if (reading.temperature !== undefined) entry.temp.push(reading.temperature);
            if (reading.humidity !== undefined) entry.hum.push(reading.humidity);
            if (reading.moisture !== undefined) entry.moist.push(reading.moisture);
            if (reading.ammonia !== undefined) entry.amm.push(reading.ammonia);
        });
    });

    return Array.from(dailyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, values]) => {
            const [drawer, date] = key.split('|');
            return {
                date,
                drawer,
                readings: values.readings,
                temperature: calculateStats(values.temp),
                humidity: calculateStats(values.hum),
                moisture: calculateStats(values.moist),
                ammonia: calculateStats(values.amm),
            };
        });
};

const calculateHourlyAverages = (data: DayReading[]): HourlyAverage[] => {
    const hourlyMap = new Map<string, {
        temp: number[]; hum: number[]; moist: number[]; amm: number[]; readings: number;
    }>();

    data.forEach((day) => {
        day.readings.forEach((reading) => {
            const timestamp = new Date(reading.timestamp);
            const dateKey = formatDateISO(timestamp);
            const hourKey = `${String(timestamp.getHours()).padStart(2, "0")}:00`;
            const key = `${day.drawerId}|${dateKey}|${hourKey}`;

            if (!hourlyMap.has(key)) {
                hourlyMap.set(key, { temp: [], hum: [], moist: [], amm: [], readings: 0 });
            }

            const entry = hourlyMap.get(key)!;
            entry.readings += 1;
            if (reading.temperature !== undefined) entry.temp.push(reading.temperature);
            if (reading.humidity !== undefined) entry.hum.push(reading.humidity);
            if (reading.moisture !== undefined) entry.moist.push(reading.moisture);
            if (reading.ammonia !== undefined) entry.amm.push(reading.ammonia);
        });
    });

    return Array.from(hourlyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, values]) => {
            const [drawer, date, hour] = key.split('|');
            return {
                drawer,
                date,
                hour,
                readings: values.readings,
                temperature: calculateStats(values.temp),
                humidity: calculateStats(values.hum),
                moisture: calculateStats(values.moist),
                ammonia: calculateStats(values.amm),
            };
        });
};

export const generatePDFReport = (data: DayReading[], startDate: Date, deviceName = "Unknown"): string => {
    const today = new Date();
    const doc = new jsPDF();
    const dailyAverages = calculateDailyAverages(data);
    const hourlyAverages = calculateHourlyAverages(data);
    const uniqueDays = new Set(dailyAverages.map((entry) => entry.date)).size;
    const drawersPresent = Array.from(new Set(dailyAverages.map((entry) => entry.drawer))).sort();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 16;
    let y = 20;

    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("BSF Sensor Report", pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Device: ${deviceName}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.text(`Period: ${formatDate(startDate)} - ${formatDate(today)}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.text(`Generated: ${new Date().toLocaleString("en-US", { hour12: false })}`, pageWidth / 2, y, { align: "center" });
    y += 15;

    doc.setDrawColor(200);
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Report Overview", 20, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60);
    const overviewLines = [
        `Drawers included: ${drawersPresent.length > 0 ? drawersPresent.join(", ") : "None"}`,
        `Days covered: ${uniqueDays}`,
        `Tables are separated by drawer for easier reading; hourly detail is added only for a single-day export.`,
    ];

    overviewLines.forEach((line) => {
        doc.text(line, 20, y);
        y += 5.5;
    });

    y += 4;
    doc.setDrawColor(200);
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Daily Summary", 20, y);
    y += 10;

    const startX = margin;
    const dailyHeaders = ["Date", "Temperature (°C)", "Humidity (%)", "Substrate Moisture (%)", "Ammonia (ppm)"];
    const dailyWidths = [30, 34, 30, 44, 30];

    const drawSectionTitle = (title: string) => {
        if (y > pageHeight - 25) {
            doc.addPage();
            y = 20;
        }
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30);
        doc.text(title, startX, y);
        y += 7;
        doc.setTextColor(0);
    };

    const drawTableHeader = (headers: string[], widths: number[]) => {
        if (y > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }
        let headerX = startX;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setFillColor(240, 240, 240);
        doc.rect(startX - 2, y - 4, widths.reduce((a, b) => a + b, 0), 7, "F");
        headers.forEach((header, i) => {
            doc.text(header, headerX, y);
            headerX += widths[i];
        });
        y += 8;
        doc.setFont("helvetica", "normal");
    };

    const drawTableRow = (row: string[], widths: number[], rowHeight = 7) => {
        if (y > pageHeight - 20) {
            doc.addPage();
            y = 20;
            drawTableHeader(dailyHeaders, dailyWidths);
        }
        let x = startX;
        doc.setFontSize(8.5);
        row.forEach((cell, index) => {
            doc.text(String(cell), x, y);
            x += widths[index];
        });
        y += rowHeight;
    };

    const drawerOrder: ("Drawer 1" | "Drawer 2")[] = ["Drawer 1", "Drawer 2"];

    drawerOrder.forEach((drawerName) => {
        const drawerRows = dailyAverages.filter((entry) => entry.drawer === drawerName);
        if (drawerRows.length === 0) return;

        drawSectionTitle(drawerName);
        drawTableHeader(dailyHeaders, dailyWidths);

        drawerRows.forEach((entry) => {
            drawTableRow([
                entry.date,
                formatStatValue(entry.temperature.avg),
                formatStatValue(entry.humidity.avg),
                formatStatValue(entry.moisture.avg, true),
                formatStatValue(entry.ammonia.avg),
            ], dailyWidths);
        });

        y += 5;
    });

    if (uniqueDays === 1 && hourlyAverages.length > 0) {
        y += 8;
        doc.setDrawColor(200);
        doc.line(20, y, pageWidth - 20, y);
        y += 10;

        doc.setTextColor(0);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("Hourly Detail", 20, y);
        y += 8;

        doc.setFontSize(9);
        doc.setTextColor(60);
        doc.setFont("helvetica", "normal");
        doc.text("Hourly detail is shown only for a single-day export so the report stays readable.", 20, y);
        y += 8;

        const hourlyHeaders = ["Hour", "Temperature (°C)", "Humidity (%)", "Substrate Moisture (%)", "Ammonia (ppm)"];
        const hourlyWidths = [20, 34, 30, 44, 30];

        drawerOrder.forEach((drawerName) => {
            const drawerRows = hourlyAverages.filter((entry) => entry.drawer === drawerName);
            if (drawerRows.length === 0) return;

            drawSectionTitle(`${drawerName} - Hourly Detail`);
            drawTableHeader(hourlyHeaders, hourlyWidths);

            drawerRows.forEach((entry) => {
                drawTableRow([
                    entry.hour,
                    formatStatValue(entry.temperature.avg),
                    formatStatValue(entry.humidity.avg),
                    formatStatValue(entry.moisture.avg, true),
                    formatStatValue(entry.ammonia.avg),
                ], hourlyWidths, 6.5);
            });

            y += 5;
        });
    }

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Black Soldier Fly IoT Monitoring System", pageWidth / 2, pageHeight - 10, { align: "center" });

    return toBase64(doc);
};

export const generateRawPDFReport = (data: DayReading[], startDate: Date, deviceName = "Unknown"): string => {
    const today = new Date();
    const doc = new jsPDF();
    const rows: RawReadingRow[] = [];

    data.forEach((day) => {
        day.readings.forEach((reading) => {
            rows.push({
                drawerId: day.drawerId,
                timestamp: reading.timestamp,
                temperature: reading.temperature,
                humidity: reading.humidity,
                moisture: reading.moisture,
                ammonia: reading.ammonia,
            });
        });
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 16;
    const startX = margin;
    const headers = ["Timestamp", "Temp (°C)", "Humidity (%)", "Moisture (%)", "Ammonia (ppm)"];
    const widths = [48, 28, 28, 28, 28];
    let y = 20;

    const drawHeader = () => {
        if (y > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }

        let headerX = startX;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setFillColor(240, 240, 240);
        doc.rect(startX - 2, y - 4, widths.reduce((a, b) => a + b, 0), 7, "F");
        headers.forEach((header, index) => {
            doc.text(header, headerX, y);
            headerX += widths[index];
        });
        y += 8;
        doc.setFont("helvetica", "normal");
    };

    const drawRow = (row: string[]) => {
        if (y > pageHeight - 20) {
            doc.addPage();
            y = 20;
            drawHeader();
        }

        let x = startX;
        doc.setFontSize(7.5);
        row.forEach((cell, index) => {
            doc.text(String(cell), x, y);
            x += widths[index];
        });
        y += 6;
    };

    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("BSF Sensor Raw Data", pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100);
    doc.text(`Device: ${deviceName}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.text(`Period: ${formatDate(startDate)} - ${formatDate(today)}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.text(`Generated: ${new Date().toLocaleString("en-US", { hour12: false })}`, pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setTextColor(0);
    doc.setFontSize(9);
    doc.text("Raw sensor readings are grouped by drawer and listed in timestamp order.", startX, y, { maxWidth: pageWidth - margin * 2 });
    y += 10;

    const drawerOrder: ("Drawer 1" | "Drawer 2")[] = ["Drawer 1", "Drawer 2"];

    drawerOrder.forEach((drawerName) => {
        const drawerRows = rows.filter((r) => r.drawerId === drawerName);
        if (drawerRows.length === 0) return;

        drawerRows.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        if (y > pageHeight - 30) {
            doc.addPage();
            y = 20;
        }
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text(drawerName, startX, y);
        y += 8;

        drawHeader();

        drawerRows.forEach((row) => {
            drawRow([
                formatTimestamp24(new Date(row.timestamp)),
                row.temperature !== undefined && row.temperature !== null ? String(row.temperature) : "",
                row.humidity !== undefined && row.humidity !== null ? String(row.humidity) : "",
                row.moisture !== undefined && row.moisture !== null ? String(row.moisture) : "",
                row.ammonia !== undefined && row.ammonia !== null ? String(row.ammonia) : "",
            ]);
        });

        y += 6;
    });

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Black Soldier Fly IoT Monitoring System", pageWidth / 2, pageHeight - 10, { align: "center" });

    return toBase64(doc);
};
