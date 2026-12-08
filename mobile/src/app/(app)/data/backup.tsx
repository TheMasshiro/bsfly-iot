import { useMemo, useState } from "react";
import { Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Buffer } from "buffer";
import { useTheme } from "@/theme";
import { Button, Card, Dialog, Metric, Page, Slider, StatusPill, Text, TextField, useToast } from "@/components/ui";
import { useDevice } from "@/context/DeviceContext";
import { generateCSV } from "@/features/backup/csv";
import { generatePDFReport, generateRawPDFReport } from "@/features/backup/pdf";
import type { DayReading } from "@/features/backup/types";
import { saveFile } from "@/platform/saveFile";
import { api, withToken } from "@/utils/api";

interface AdminCreds {
  username: string;
  password: string;
}

type SdStatus = { storedCount: number; sdAvailable: boolean };

const stamp = () => Date.now();
const errorText = (e: unknown, fallback: string) => {
  const err = e as { response?: { data?: { message?: string } }; message?: string };
  return err.response?.data?.message || err.message || fallback;
};
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const longDate = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" });
const safeName = (name: string) => name.replace(/[^a-z0-9]/gi, "_");
export const basicAuth = (c: AdminCreds) => "Basic " + Buffer.from(`${c.username}:${c.password}`, "utf8").toString("base64");

export default function Backup() {
  const { c } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { currentDevice, getToken } = useDevice();
  const [daysAgo, setDaysAgo] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [sdBusy, setSdBusy] = useState(false);
  const [sdStatus, setSdStatus] = useState<SdStatus | null>(null);
  const [fetchedIp, setFetchedIp] = useState<{ id: string; ip: string } | null>(null);
  const [adminCreds, setAdminCreds] = useState<AdminCreds | null>(null);
  const [askLogin, setAskLogin] = useState(false);
  const [login, setLogin] = useState({ username: "", password: "" });
  const native = Platform.OS !== "web";
  const offline = currentDevice?.status === "offline";
  const ip = currentDevice?.ipAddress || (fetchedIp && fetchedIp.id === currentDevice?._id ? fetchedIp.ip : "");

  const [today] = useState(() => new Date(stamp()));
  const from = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    return d;
  }, [today, daysAgo]);
  const rangeLabel = daysAgo === 0 ? "Today only" : `Last ${daysAgo} day${daysAgo > 1 ? "s" : ""}`;

  const history = async (): Promise<DayReading[]> => {
    if (!currentDevice) throw new Error("No device selected");
    const token = await getToken();
    const { data } = await api.get(`/api/sensors/device/${currentDevice._id}/history?from=${isoDate(from)}&to=${isoDate(today)}`, withToken(token));
    return Array.isArray(data) ? data : [];
  };

  const exportWith = async (id: string, work: (name: string) => Promise<string | null>, fallback: string) => {
    if (!currentDevice) return toast.show("Please select a device first");
    setBusy(id);
    try {
      const done = await work(safeName(currentDevice.name));
      if (done) toast.show(done);
    } catch (e) {
      toast.show(errorText(e, fallback), "crit");
    } finally {
      setBusy(null);
    }
  };

  const csv = () =>
    exportWith(
      "csv",
      async (name) => {
        const data = await history();
        if (data.length === 0) {
          toast.show("No sensor data found for the selected period");
          return null;
        }
        await saveFile(generateCSV(data), `${name}_backup_${isoDate(from)}.csv`, "text/csv");
        return "Backup exported as CSV";
      },
      "Failed to create backup",
    );

  const pdf = (raw: boolean) =>
    exportWith(
      raw ? "raw" : "pdf",
      async (name) => {
        const data = await history();
        if (data.length === 0) {
          toast.show("No sensor data found for the selected range");
          return null;
        }
        const b64 = (raw ? generateRawPDFReport : generatePDFReport)(data, from, currentDevice?.name);
        await saveFile(b64, `${name}_${raw ? "raw" : "report"}_${isoDate(from)}_to_${isoDate(today)}.pdf`, "application/pdf", "base64");
        return raw ? "Raw PDF generated" : "PDF report generated";
      },
      raw ? "Failed to generate raw PDF" : "Failed to generate report",
    );

  const actuators = () =>
    exportWith(
      "actuators",
      async (name) => {
        const token = await getToken();
        const resp = await api.get(`/api/reports/actuators?deviceId=${currentDevice?._id}&from=${isoDate(from)}&to=${isoDate(today)}`, { ...withToken(token), responseType: "arraybuffer" });
        await saveFile(Buffer.from(resp.data as ArrayBuffer).toString("base64"), `${name}_actuator_report_${isoDate(from)}.pdf`, "application/pdf", "base64");
        return "Actuator PDF downloaded";
      },
      "Failed to download actuator report",
    );

  const resolveIp = async () => {
    if (ip) return ip;
    if (!currentDevice) return null;
    const token = await getToken();
    const { data } = await api.get(`/api/devices/${currentDevice._id}`, withToken(token));
    if (data?.ipAddress) {
      setFetchedIp({ id: currentDevice._id, ip: data.ipAddress });
      return data.ipAddress as string;
    }
    return null;
  };

  const sd = async (verb: string, work: (deviceIp: string) => Promise<void>) => {
    if (offline) return toast.show(`Device is offline - cannot ${verb}`);
    setSdBusy(true);
    try {
      const deviceIp = await resolveIp();
      if (!deviceIp) {
        toast.show("This device has no cached IP yet. Wait for a heartbeat or reconnect it first.");
        return;
      }
      await work(deviceIp);
    } catch (e) {
      toast.show(errorText(e, "Cannot connect to ESP32. Check you're on the same network."), "crit");
    } finally {
      setSdBusy(false);
    }
  };

  const checkSd = () =>
    sd("access SD card", async (deviceIp) => {
      const res = await fetch(`http://${deviceIp}/status`);
      if (!res.ok) throw new Error(`ESP32 status request failed (${res.status})`);
      const data = await res.json();
      setSdStatus({ storedCount: data.storedCount, sdAvailable: data.sdAvailable });
      toast.show(`Found ${data.storedCount} stored readings`);
    });

  const syncSd = () =>
    sd("sync SD data", async (deviceIp) => {
      const res = await fetch(`http://${deviceIp}/sdcard/sync`, { method: "POST" });
      if (!res.ok) throw new Error(`SD sync failed (${res.status})`);
      const data = await res.json();
      toast.show(`Uploaded ${data.uploaded} readings to cloud`);
      setSdStatus((p) => (p ? { ...p, storedCount: data.remaining } : null));
    });

  const downloadSd = () =>
    sd("download SD data", async (deviceIp) => {
      const res = await fetch(`http://${deviceIp}/sdcard/data`);
      if (!res.ok) throw new Error(`SD data download failed (${res.status})`);
      const data = await res.json();
      if (!data.readings?.length) {
        toast.show("No offline data stored");
        return;
      }
      await saveFile(JSON.stringify(data, null, 2), `esp32_offline_data_${isoDate(new Date(stamp()))}.json`, "application/json");
      toast.show(`Downloaded ${data.readings.length} readings`);
    });

  const clearSd = (creds: AdminCreds) =>
    sd("clear SD data", async (deviceIp) => {
      const res = await fetch(`http://${deviceIp}/sdcard/clear`, { method: "POST", headers: { Authorization: basicAuth(creds) } });
      if (res.status === 401) {
        setAdminCreds(null);
        throw new Error("Wrong device login");
      }
      if (!res.ok) throw new Error(`SD clear failed (${res.status})`);
      await res.json();
      toast.show("SD card data cleared");
      setSdStatus((p) => (p ? { ...p, storedCount: 0 } : null));
    });

  const wide = width >= 1200;
  const pair = width >= 820;
  const noDevice = !currentDevice;
  const anyBusy = busy !== null;
  const sdOff = sdBusy || !ip || !sdStatus?.sdAvailable || offline;

  const deviceCard = (
    <Card title="Device">
      {currentDevice ? (
        <View style={styles.deviceBody}>
          <View>
            <Text style={styles.deviceName}>{currentDevice.name || "Selected device"}</Text>
            <Text tabular variant="caption" color="text2" style={styles.mac}>
              {currentDevice.macAddress || currentDevice._id}
            </Text>
          </View>
          <StatusPill status={offline ? "crit" : "ok"}>{offline ? "Offline" : "Online"}</StatusPill>
          <Text variant="caption" color="text2">
            {ip ? `Cached IP ${ip}` : "No cached IP yet. The ESP32 must report its IP before offline data can be extracted."}
          </Text>
        </View>
      ) : (
        <View style={styles.deviceBody}>
          <Text variant="caption" color="text2">
            No device selected.
          </Text>
          <Button block kind="outline" label="Choose a device" onPress={() => router.navigate("/devices")} />
        </View>
      )}
    </Card>
  );

  const storage = native ? (
    <Card title="Device storage">
      <View style={styles.storage}>
        <Text variant="caption" color="text2">
          Connect to your ESP32 directly to extract data stored while offline. Make sure your phone is on the same Wi-Fi network as the ESP32.
        </Text>
        {sdStatus && (
          <View style={styles.sdStatus}>
            <StatusPill status={sdStatus.sdAvailable ? "ok" : "crit"}>{sdStatus.sdAvailable ? "SD card available" : "SD card not found"}</StatusPill>
            <StatusPill status={sdStatus.storedCount > 0 ? "warn" : "idle"}>{`${sdStatus.storedCount} stored ${sdStatus.storedCount === 1 ? "reading" : "readings"}`}</StatusPill>
          </View>
        )}
        <View style={[styles.actions, pair && styles.actionsPair]}>
          <View style={pair ? styles.action : undefined}>
            <Button block kind="outline" icon="search-outline" label="Check SD card" busy={sdBusy && !sdStatus} disabled={sdBusy || offline || noDevice} onPress={() => void checkSd()} />
          </View>
          <View style={pair ? styles.action : undefined}>
            <Button block icon="sync-outline" label="Sync to cloud" disabled={sdOff} onPress={() => void syncSd()} />
          </View>
          <View style={pair ? styles.action : undefined}>
            <Button block kind="outline" icon="cloud-download-outline" label="Download JSON" disabled={sdOff} onPress={() => void downloadSd()} />
          </View>
          <View style={pair ? styles.action : undefined}>
            <Button block kind="outline" icon="trash-outline" label="Clear SD data" disabled={sdOff} onPress={() => (adminCreds ? void clearSd(adminCreds) : setAskLogin(true))} />
          </View>
        </View>
      </View>
    </Card>
  ) : (
    <Text variant="caption" color="text2" style={[styles.hint, { borderTopColor: c.border }]}>
      Device storage tools are available in the Android app.
    </Text>
  );

  const exportCard = (
    <Card title="Export">
      <View style={styles.rangeHead}>
        <Text style={styles.rangeTitle}>{`From ${longDate(from)} to today`}</Text>
        <StatusPill status="idle" plain>
          {rangeLabel}
        </StatusPill>
      </View>
      <Slider value={daysAgo} min={0} max={30} label="Days to export" valueText={rangeLabel} onChange={setDaysAgo} />
      <View style={styles.rangeEnds}>
        <Text variant="caption" color="text2">
          Today
        </Text>
        <Text variant="caption" color="text2">
          30 days
        </Text>
      </View>
      <View style={styles.metrics}>
        <View style={styles.action}>
          <Metric label="Days selected" icon="calendar-outline" value={daysAgo + 1} digits={0} unit={daysAgo === 0 ? "day" : "days"} hint={`From ${longDate(from)}`} />
        </View>
        <View style={styles.action}>
          <Metric label="Sample interval" icon="time-outline" value={5} digits={0} unit="s" hint="Raw CSV keeps every sample" />
        </View>
      </View>
      <View style={[styles.exportSection, { borderTopColor: c.wall }]}>
        <Text variant="caption" color="text2">
          CSV has every raw reading with its timestamp. PDF reports summarize each day.
        </Text>
        <View style={[styles.actions, pair && styles.actionsPair]}>
          <View style={pair ? styles.action : undefined}>
            <Button block icon="download-outline" label="Export CSV" busy={busy === "csv"} disabled={anyBusy || noDevice} onPress={() => void csv()} />
          </View>
          <View style={pair ? styles.action : undefined}>
            <Button block kind="outline" icon="document-text-outline" label="PDF report" busy={busy === "pdf"} disabled={anyBusy || noDevice} onPress={() => void pdf(false)} />
          </View>
        </View>
        <View style={[styles.more, { borderTopColor: c.border }]}>
          <Text style={styles.moreLabel}>More reports</Text>
          <View style={[styles.actions, pair && styles.actionsPair]}>
            <View style={pair ? styles.action : undefined}>
              <Button block kind="outline" icon="document-outline" label="Raw PDF" busy={busy === "raw"} disabled={anyBusy || noDevice} onPress={() => void pdf(true)} />
            </View>
            <View style={pair ? styles.action : undefined}>
              <Button block kind="outline" icon="hardware-chip-outline" label="Actuator PDF" busy={busy === "actuators"} disabled={anyBusy || noDevice} onPress={() => void actuators()} />
            </View>
          </View>
        </View>
        {noDevice && <Text style={[styles.warn, { backgroundColor: c.warnSoft, color: c.warn }]}>Please select a device in Devices to export data.</Text>}
      </View>
    </Card>
  );

  return (
    <Page title="Export data" subtitle="Download sensor history and reports for the selected device.">
      {wide ? (
        <View style={styles.wide}>
          <View style={styles.wideSide}>
            {deviceCard}
            {storage}
          </View>
          <View style={styles.wideMain}>{exportCard}</View>
        </View>
      ) : (
        <View style={styles.stack}>
          {deviceCard}
          {exportCard}
          {storage}
        </View>
      )}
      <Dialog open={askLogin} onClose={() => setAskLogin(false)} title="Device admin login">
        <Text color="text2">Required to clear the SD card. Forgotten when you leave this page.</Text>
        <TextField label="Username" autoCapitalize="none" autoCorrect={false} value={login.username} onChangeText={(v) => setLogin((l) => ({ ...l, username: v }))} />
        <TextField label="Password" secureTextEntry value={login.password} onChangeText={(v) => setLogin((l) => ({ ...l, password: v }))} />
        <View style={styles.dialogActions}>
          <Button kind="outline" label="Cancel" onPress={() => setAskLogin(false)} />
          <Button
            label="Continue"
            disabled={!login.username || !login.password}
            onPress={() => {
              setAdminCreds(login);
              setAskLogin(false);
              void clearSd(login);
            }}
          />
        </View>
      </Dialog>
    </Page>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 32 },
  wide: { flexDirection: "row", alignItems: "flex-start", gap: 48 },
  wideSide: { width: 300, gap: 32 },
  wideMain: { flex: 1, minWidth: 0 },
  deviceBody: { gap: 10, alignItems: "flex-start" },
  deviceName: { fontFamily: "ArchivoCond-800", fontSize: 28, lineHeight: 28 },
  mac: { marginTop: 6 },
  rangeHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 8 },
  rangeTitle: { fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 23 },
  rangeEnds: { flexDirection: "row", justifyContent: "space-between", marginTop: -6 },
  metrics: { flexDirection: "row", gap: 20, marginTop: 12 },
  exportSection: { gap: 16, marginTop: 8, paddingTop: 16, borderTopWidth: 1 },
  actions: { gap: 8 },
  actionsPair: { flexDirection: "row", flexWrap: "wrap" },
  action: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  more: { gap: 10, paddingTop: 14, borderTopWidth: 1 },
  moreLabel: { fontFamily: "ArchivoCond-800", fontSize: 17, lineHeight: 20 },
  warn: { paddingVertical: 8, paddingHorizontal: 10, fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
  storage: { gap: 12 },
  sdStatus: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { paddingTop: 12, borderTopWidth: 1 },
  dialogActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 6 },
});
