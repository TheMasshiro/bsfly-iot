import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type PressableStateCallbackType } from "react-native";
import { useTheme } from "@/theme";
import { Button, Card, Confirm, Dialog, EmptyState, KeyValue, Page, Skeleton, StatusPill, Text, TextField, TextLink, focusRing, useToast, type WebPressState } from "@/components/ui";
import { useAuth } from "@/auth";
import { useDevice } from "@/context/DeviceContext";
import { useKeyboardFocusMode } from "@/platform/focusVisible";
import { copyText } from "@/platform/clipboard";
import { actuatorService } from "@/services/socket/socket";
import { api, withToken } from "@/utils/api";
import { formatUptime } from "@/utils/time";
import { formatMacAddress, validateDeviceName, validateJoinCode, validateMacAddress } from "@/utils/validation";
import type { Device, DeviceMember } from "@/types/device";

const MAC_HELP = "https://github.com/TheMasshiro/bsfly-iot/blob/main/README.md#how-to-get-esp32-mac-address";

const errorText = (e: unknown) => {
  const err = e as { response?: { data?: { error?: string } }; message?: string };
  return err.response?.data?.error || err.message || "Something went wrong. Try again.";
};

const memberCount = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;

type Ask = { title: string; message: string; confirm: string; run(): void } | null;

function DeviceCard({ device, owner, active, onPress }: { device: Device; owner: boolean; active: boolean; onPress(): void }) {
  const { c } = useTheme();
  const keyboard = useKeyboardFocusMode();
  const online = device.status === "online";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${online ? "online" : "offline"}, ${owner ? "owner" : "member"}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={(s: PressableStateCallbackType) => {
        const { hovered, focused } = s as WebPressState;
        return [styles.deviceCard, { borderBottomColor: c.border }, active ? { backgroundColor: c.accentSoft } : hovered && { backgroundColor: c.surface2 }, focused && keyboard && focusRing(c)];
      }}
    >
      <View style={styles.cardLine}>
        <Text style={[styles.deviceName, { color: active ? c.accent : c.text }]}>{device.name}</Text>
        <StatusPill status="idle" plain>
          {owner ? "Owner" : "Member"}
        </StatusPill>
      </View>
      <Text tabular variant="caption" color="text2">
        {device.macAddress}
      </Text>
      <View style={styles.cardLine}>
        <StatusPill status={online ? "ok" : "idle"}>{online ? "Online" : "Offline"}</StatusPill>
        <Text variant="caption" color="text2">
          {memberCount(device.members.length)}
        </Text>
      </View>
      {active && <View style={[styles.activeBar, { backgroundColor: c.accent }]} />}
    </Pressable>
  );
}

export default function Devices() {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const { userId, getToken, isLoaded } = useAuth();
  const { refreshDevices } = useDevice();
  const wide = width >= 768;

  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [deviceName, setDeviceName] = useState("");
  const [macAddress, setMacAddress] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [macError, setMacError] = useState<string>();
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);

  const [ask, setAsk] = useState<Ask>(null);
  const [membersFor, setMembersFor] = useState<Device | null>(null);
  const [members, setMembers] = useState<DeviceMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [keyFor, setKeyFor] = useState<Device | null>(null);
  const [maskedKey, setMaskedKey] = useState("");
  const [keyLoading, setKeyLoading] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const fetchDevices = useCallback(async () => {
    if (!isLoaded || !userId) return;
    try {
      const token = await getToken();
      const { data } = await api.get("/api/devices/user/me", withToken(token));
      setDevices(Array.isArray(data) ? data : []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [isLoaded, userId, getToken]);

  useEffect(() => {
    if (!isLoaded) return;
    const first = setTimeout(() => void fetchDevices(), 0);
    return () => clearTimeout(first);
  }, [isLoaded, fetchDevices]);

  const run = async (id: string, work: () => Promise<void>) => {
    setBusy(id);
    try {
      await work();
    } catch (e) {
      toast.show(errorText(e), "crit");
    } finally {
      setBusy(null);
    }
  };

  const onName = (v: string) => {
    setDeviceName(v);
    const r = validateDeviceName(v);
    setNameError(v && !r.valid ? r.error : undefined);
  };
  const onMac = (v: string) => {
    const f = formatMacAddress(v);
    setMacAddress(f);
    const r = validateMacAddress(f);
    setMacError(f && !r.valid ? r.error : undefined);
  };
  const onJoin = (v: string) => {
    const f = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    setJoinCode(f);
    const r = validateJoinCode(f);
    setJoinError(f && !r.valid ? r.error : undefined);
  };

  const register = () => {
    const mac = validateMacAddress(macAddress);
    const name = validateDeviceName(deviceName);
    setMacError(mac.valid ? undefined : mac.error);
    setNameError(name.valid ? undefined : name.error);
    if (!mac.valid || !name.valid) return toast.show("Fix the errors above and try again.");
    if (!userId) return toast.show("Sign in to continue.");
    void run("register", async () => {
      const token = await getToken();
      const { data } = await api.post("/api/devices/register", { macAddress: macAddress.toUpperCase(), name: deviceName }, withToken(token));
      toast.show("Device registered.");
      if (data?.apiKey) setNewKey(data.apiKey);
      setMacAddress("");
      setDeviceName("");
      await Promise.all([fetchDevices(), refreshDevices()]);
    });
  };

  const join = () => {
    const r = validateJoinCode(joinCode);
    setJoinError(r.valid ? undefined : r.error);
    if (!r.valid) return toast.show("Fix the errors above and try again.");
    if (!userId) return toast.show("Sign in to continue.");
    void run("join", async () => {
      const token = await getToken();
      await api.post("/api/devices/join", { joinCode }, withToken(token));
      toast.show("Joined device.");
      setJoinCode("");
      await Promise.all([fetchDevices(), refreshDevices()]);
    });
  };

  const copy = async (text: string) => {
    try {
      await copyText(text);
      toast.show("Copied to clipboard.");
    } catch {
      toast.show("Couldn't copy. Select the text instead.", "crit");
    }
  };

  const leave = (device: Device) =>
    void run("leave", async () => {
      const token = await getToken();
      await api.delete(`/api/devices/${device._id}/leave`, withToken(token));
      toast.show(device.ownerId === userId ? "Device deleted" : "Left device");
      setSelectedId(null);
      await Promise.all([fetchDevices(), refreshDevices()]);
    });

  const newCode = (device: Device) =>
    void run("code", async () => {
      const token = await getToken();
      await api.post(`/api/devices/${device._id}/regenerate-code`, {}, withToken(token));
      toast.show("Join code regenerated.");
      await fetchDevices();
    });

  const openMembers = async (device: Device) => {
    setMembersFor(device);
    setMembersLoading(true);
    try {
      const token = await getToken();
      const { data } = await api.get(`/api/devices/${device._id}/members`, withToken(token));
      setMembers(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.show(errorText(e), "crit");
    } finally {
      setMembersLoading(false);
    }
  };

  const removeMember = (device: Device, member: DeviceMember) =>
    void run("member", async () => {
      const token = await getToken();
      await api.delete(`/api/devices/${device._id}/members/${member.userId}`, withToken(token));
      toast.show("Member removed");
      setMembers((m) => m.filter((x) => x.userId !== member.userId));
      await fetchDevices();
    });

  const transfer = (device: Device, member: DeviceMember) =>
    void run("member", async () => {
      const token = await getToken();
      await api.patch(`/api/devices/${device._id}/members/${member.userId}/role`, { role: "owner" }, withToken(token));
      toast.show("Ownership transferred");
      setMembersFor(null);
      await fetchDevices();
    });

  const openKey = async (device: Device) => {
    setKeyFor(device);
    setMaskedKey("");
    setKeyLoading(true);
    try {
      const token = await getToken();
      const { data } = await api.get(`/api/devices/${device._id}/api-key`, withToken(token));
      setMaskedKey(data?.apiKey ?? "");
    } catch {
      toast.show("Couldn't load the API key. Try again.", "crit");
    } finally {
      setKeyLoading(false);
    }
  };

  const regenerateKey = (device: Device) =>
    void run("key", async () => {
      try {
        const token = await getToken();
        const { data } = await api.post(`/api/devices/${device._id}/regenerate-api-key`, {}, withToken(token));
        setKeyFor(null);
        setNewKey(data.apiKey);
      } catch {
        toast.show("Couldn't regenerate the key. Try again.", "crit");
      }
    });

  const selected = devices.find((d) => d._id === selectedId) ?? devices[0] ?? null;
  const owner = selected?.ownerId === userId;
  const online = selected?.status === "online";
  const health = useSyncExternalStore(actuatorService.subscribeHealth, () => (selected ? actuatorService.healthOf(selected._id) : null));
  const rows: Device[][] = wide ? devices.reduce<Device[][]>((acc, d, i) => (i % 2 ? acc[acc.length - 1].push(d) : acc.push([d]), acc), []) : devices.map((d) => [d]);

  return (
    <Page title="Devices" subtitle="Add controllers, join a device, and manage who can use it." onRefresh={() => Promise.all([fetchDevices(), refreshDevices()])}>
      <View style={[styles.forms, wide && styles.row28]}>
        <View style={wide ? styles.flex : undefined}>
          <Card title="Add device">
            <View style={styles.stack}>
              <TextField label="Device name" placeholder="My BSF Farm" value={deviceName} onChangeText={onName} error={nameError} />
              <TextField label="MAC address" placeholder="AA:BB:CC:DD:EE:FF" autoCapitalize="characters" autoCorrect={false} value={macAddress} onChangeText={onMac} error={macError} />
              <Button block label="Register device" onPress={register} busy={busy === "register"} disabled={!!macError || !!nameError} />
              <TextLink href={MAC_HELP} label="How to find the ESP32 MAC address" />
            </View>
          </Card>
        </View>
        <View style={wide ? styles.flex : undefined}>
          <Card title="Join with code">
            <View style={styles.stack}>
              <Text variant="caption" color="text2">
                Ask the device owner for the 8-character join code.
              </Text>
              <TextField label="Join code" placeholder="Enter 8-character code" autoCapitalize="characters" autoCorrect={false} maxLength={8} value={joinCode} onChangeText={onJoin} error={joinError} />
              <Button block label="Join device" onPress={join} busy={busy === "join"} disabled={!!joinError} />
            </View>
          </Card>
        </View>
      </View>

      <View style={[styles.sectionHead, { borderBottomColor: c.wall }]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          My devices
        </Text>
        <Text tabular variant="caption" color="text2" style={styles.count}>
          {devices.length}
        </Text>
      </View>

      {loading ? (
        <Skeleton variant="list" count={2} />
      ) : failed && devices.length === 0 ? (
        <EmptyState icon="cloud-offline-outline" title="Can't load your devices" action={<Button kind="outline" label="Try again" onPress={() => void fetchDevices()} />}>
          Check your connection and try again.
        </EmptyState>
      ) : devices.length === 0 ? (
        <EmptyState icon="hardware-chip-outline" title="No devices yet">
          Register or join one above.
        </EmptyState>
      ) : (
        <View>
          {rows.map((row) => (
            <View key={row[0]._id} style={wide && styles.row28}>
              {row.map((d) => (
                <View key={d._id} style={wide ? styles.flex : undefined}>
                  <DeviceCard device={d} owner={d.ownerId === userId} active={selected?._id === d._id} onPress={() => setSelectedId(d._id)} />
                </View>
              ))}
              {wide && row.length === 1 && <View style={styles.flex} />}
            </View>
          ))}
        </View>
      )}

      {selected && (
        <View accessibilityLabel={`${selected.name} details`} style={styles.detail}>
          <View style={[styles.grid, wide && styles.gridWide]}>
            <View style={[styles.gridItem, wide && styles.gridHalf]}>
              <Card title="Device">
                <KeyValue
                  rows={[
                    ["Status", <StatusPill key="s" status={online ? "ok" : "idle"}>{online ? "Online" : "Offline"}</StatusPill>],
                    ["Your role", owner ? "Owner" : "Member"],
                    ["MAC address", selected.macAddress],
                    ...(health
                      ? ([
                          ["Uptime", formatUptime(health.uptime)],
                          ["Wi-Fi signal", `${health.rssi} dBm`],
                          ["Free memory", `${Math.round(health.heap / 1024)} KB`],
                          ["Offline backlog", `${health.sdBacklog} readings`],
                          ["Last restart", health.resetReason],
                        ] as [string, string][])
                      : []),
                  ]}
                />
                {owner && (
                  <View style={[styles.joinCode, { borderTopColor: c.border }]}>
                    <Text variant="caption" color="text2">
                      Join code
                    </Text>
                    <Text tabular selectable style={styles.joinCodeValue}>
                      {selected.joinCode}
                    </Text>
                    <View style={styles.inline}>
                      <Button kind="outline" icon="copy-outline" label="Copy" onPress={() => void copy(selected.joinCode)} />
                      <Button kind="outline" icon="refresh-outline" label="New code" busy={busy === "code"} onPress={() => newCode(selected)} />
                    </View>
                  </View>
                )}
              </Card>
            </View>
            {owner && (
              <View style={[styles.gridItem, wide && styles.gridHalf]}>
                <Card title="Members">
                  <View style={styles.bigNumber}>
                    <Text tabular style={styles.bigValue}>
                      {selected.members.length}
                    </Text>
                    <Text variant="caption" color="text2">
                      {selected.members.length === 1 ? "member" : "members"}
                    </Text>
                  </View>
                  <Text variant="caption" color="text2">
                    Remove members or hand over ownership.
                  </Text>
                  <View style={styles.cardAction}>
                    <Button block kind="outline" icon="people-outline" label="Manage members" onPress={() => void openMembers(selected)} />
                  </View>
                </Card>
              </View>
            )}
            {owner && (
              <View style={[styles.gridItem, wide && styles.gridHalf]}>
                <Card title="API key">
                  <Text variant="caption" color="text2">
                    The ESP32 uses this key to send readings.
                  </Text>
                  <View style={styles.cardAction}>
                    <Button block kind="outline" icon="key-outline" label="View API key" onPress={() => void openKey(selected)} />
                  </View>
                </Card>
              </View>
            )}
          </View>
          <View style={[styles.danger, { borderColor: c.crit }]}>
            <View style={styles.dangerText}>
              <Text style={styles.dangerTitle}>{owner ? "Delete device" : "Leave device"}</Text>
              <Text variant="caption" color="text2">
                {owner ? "Removes the device for all members." : "You can rejoin later with a join code."}
              </Text>
            </View>
            <Button
              kind="outline"
              icon="log-out-outline"
              label={owner ? "Delete device" : "Leave device"}
              busy={busy === "leave"}
              onPress={() =>
                setAsk({
                  title: owner ? "Delete device?" : "Leave device?",
                  message: owner ? "This will remove the device for all members." : "You can rejoin later with a join code.",
                  confirm: owner ? "Delete" : "Leave",
                  run: () => leave(selected),
                })
              }
            />
          </View>
        </View>
      )}

      <Dialog open={membersFor !== null} onClose={() => setMembersFor(null)} title="Members">
        {membersLoading ? (
          <Skeleton variant="list" count={3} />
        ) : members.length === 0 ? (
          <Text color="text2">No members found</Text>
        ) : (
          members.map((m) => {
            const me = m.userId === userId;
            const isOwner = m.role === "owner";
            return (
              <View key={m.userId} style={[styles.member, { borderBottomColor: c.border }]}>
                <View style={styles.memberText}>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {m.name || "Unknown user"}
                  </Text>
                  {m.email && (
                    <Text variant="caption" color="text2" numberOfLines={1}>
                      {m.email}
                    </Text>
                  )}
                </View>
                <StatusPill status={isOwner ? "ok" : "idle"} plain>
                  {isOwner ? "Owner" : "Member"}
                </StatusPill>
                {!me && !isOwner && membersFor && (
                  <View style={styles.inline}>
                    <Button
                      small
                      kind="quiet"
                      icon="swap-horizontal-outline"
                      label="Make owner"
                      accessibilityLabel={`Make ${m.name || "this member"} the owner`}
                      onPress={() =>
                        setAsk({ title: `Transfer ownership to ${m.name || "this member"}?`, message: "You will become a regular member.", confirm: "Transfer ownership", run: () => transfer(membersFor, m) })
                      }
                    />
                    <Button
                      small
                      kind="quiet"
                      icon="person-remove-outline"
                      label="Remove"
                      accessibilityLabel={`Remove ${m.name || "this member"}`}
                      onPress={() => setAsk({ title: "Remove member?", message: `Remove ${m.name || "this member"} from the device?`, confirm: "Remove", run: () => removeMember(membersFor, m) })}
                    />
                  </View>
                )}
              </View>
            );
          })
        )}
      </Dialog>

      <Dialog open={keyFor !== null} onClose={() => setKeyFor(null)} title="API key">
        <Text style={styles.keyName}>{keyFor?.name}</Text>
        {keyLoading ? (
          <Skeleton variant="text" />
        ) : (
          <Text tabular selectable style={[styles.keyValue, { borderColor: c.wall, backgroundColor: c.surface2 }]}>
            {maskedKey || "No key"}
          </Text>
        )}
        <Button
          block
          kind="outline"
          label="Regenerate key"
          disabled={keyLoading}
          busy={busy === "key"}
          onPress={() => {
            const device = keyFor;
            if (device) setAsk({ title: "Regenerate API key?", message: "The current key stops working right away. Flash the new key to the ESP32.", confirm: "Regenerate", run: () => regenerateKey(device) });
          }}
        />
      </Dialog>

      <Dialog open={newKey !== null} onClose={() => setNewKey(null)} title="New API key">
        <Text tabular selectable style={[styles.keyValue, { borderColor: c.wall, backgroundColor: c.surface2 }]}>
          {newKey}
        </Text>
        <Button block icon="copy-outline" label="Copy" onPress={() => void copy(newKey ?? "")} />
        <Text style={[styles.keyNote, { backgroundColor: c.warnSoft, color: c.warn }]}>
          {"Copy this now. It won't be shown again. Paste it into DEVICE_API_KEY in credentials.h."}
        </Text>
      </Dialog>

      <Confirm open={ask !== null} title={ask?.title ?? ""} message={ask?.message} confirm={ask?.confirm ?? "OK"} danger onClose={() => setAsk(null)} onConfirm={() => ask?.run()} />
    </Page>
  );
}

const styles = StyleSheet.create({
  forms: { gap: 28 },
  row28: { flexDirection: "row", columnGap: 28 },
  flex: { flex: 1, minWidth: 0 },
  stack: { gap: 14 },
  sectionHead: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 40, paddingBottom: 10, borderBottomWidth: 3 },
  sectionTitle: { fontFamily: "ArchivoCond-800", fontSize: 28, lineHeight: 28 },
  count: { fontFamily: "Archivo-700" },
  deviceCard: { gap: 6, minHeight: 44, paddingVertical: 14, paddingHorizontal: 12, borderBottomWidth: 1 },
  cardLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 12, rowGap: 4 },
  deviceName: { flexShrink: 1, fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 23 },
  activeBar: { position: "absolute", left: 0, right: 0, bottom: -1, height: 3 },
  detail: { marginTop: 28 },
  grid: { gap: 28 },
  gridWide: { flexDirection: "row", flexWrap: "wrap", columnGap: 28, rowGap: 32 },
  gridItem: { minWidth: 0 },
  gridHalf: { flexGrow: 1, flexBasis: 300 },
  joinCode: { gap: 12, marginTop: 18, paddingTop: 16, borderTopWidth: 1 },
  joinCodeValue: { marginTop: -8, fontFamily: "ArchivoCond-800", fontSize: 34, lineHeight: 38, letterSpacing: 4.8 },
  inline: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bigNumber: { flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 8 },
  bigValue: { fontFamily: "Archivo-800", fontSize: 40, lineHeight: 40 },
  cardAction: { marginTop: 14 },
  danger: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, rowGap: 12, marginTop: 28, padding: 16, borderWidth: 1, borderStyle: "dashed" },
  dangerText: { flexShrink: 1, gap: 4 },
  dangerTitle: { fontFamily: "Archivo-800", fontSize: 17, lineHeight: 21 },
  member: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  memberText: { flex: 1, minWidth: 160 },
  memberName: { fontFamily: "Archivo-700", fontSize: 15, lineHeight: 19 },
  keyName: { fontFamily: "ArchivoCond-800", fontSize: 20, lineHeight: 23 },
  keyValue: { paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, fontFamily: "Archivo-600", fontSize: 13, lineHeight: 18, letterSpacing: 0.26 },
  keyNote: { paddingVertical: 10, paddingHorizontal: 12, fontFamily: "Archivo-700", fontSize: 13, lineHeight: 17 },
});
