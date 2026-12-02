import { IonButton, IonIcon, useIonToast } from "@ionic/react";
import { alertCircle, checkmarkCircleOutline, cloudOfflineOutline, hardwareChipOutline } from "ionicons/icons";
import { FC, useMemo, useState } from "react";
import { useHistory } from "react-router-dom";
import EmptyState from "../../components/ui/EmptyState";
import Page from "../../components/ui/Page";
import Segmented from "../../components/ui/Segmented";
import { useDevice } from "../../context/DeviceContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { api, withToken } from "../../utils/api";
import { formatRelativeTime } from "../../utils/time";
import { readingsFor } from "./insights";
import RackSection from "./RackSection";
import { ControlName, DRAWERS, Drawer, useActuators, useDrawerReadings } from "./useFarmData";
import { useReadingAlerts } from "./useReadingAlerts";
import "./Dashboard.css";

const hm = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
};

const Dashboard: FC = () => {
  const history = useHistory();
  const [present] = useIonToast();
  const online = useOnlineStatus();
  const { currentDevice, setCurrentDevice, getToken, refreshDevices, loading: devicesLoading, failed: devicesFailed } = useDevice();
  const deviceId = currentDevice?._id;
  const deviceOnline = currentDevice?.status === "online";
  const mode = currentDevice?.controlMode ?? "auto";

  const { readings, loading, refresh } = useDrawerReadings(deviceId, getToken);
  const { states, lightSeconds, toggle } = useActuators(deviceId);
  const [busy, setBusy] = useState<ControlName | null>(null);
  const [modeBusy, setModeBusy] = useState(false);
  useReadingAlerts(readings, deviceOnline);

  const problems = useMemo(
    () =>
      DRAWERS.flatMap((drawer) =>
        readingsFor(drawer, readings[drawer])
          .filter((r) => r.status === "crit" || r.status === "warn")
          .map((r) => ({ drawer, r })),
      ),
    [readings],
  );
  const hasReadings = DRAWERS.some((d) => readings[d].updatedAt !== null && (readings[d].temperature !== null || readings[d].humidity !== null));
  const stale = Boolean(currentDevice) && !deviceOnline;
  const lightOn = Boolean(lightSeconds && lightSeconds > 0);

  const lockReason = !currentDevice
    ? null
    : !online
      ? "No internet. Switches are locked."
      : !deviceOnline
        ? "The device is offline. Switches are locked."
        : mode === "auto"
          ? "Automatic is switching these. Choose Manual to take over."
          : null;

  const setMode = async (next: "auto" | "manual") => {
    if (!currentDevice) return;
    setModeBusy(true);
    try {
      const token = await getToken();
      await api.patch(`/api/devices/${currentDevice._id}/control-mode`, { mode: next }, withToken(token));
      setCurrentDevice({ ...currentDevice, controlMode: next });
      void present({ message: next === "auto" ? "Automatic is switching now" : "You're switching now", duration: 1600, position: "top" });
    } catch {
      void present({ message: "Couldn't change who's switching. Try again.", duration: 2200, position: "top", color: "danger" });
    } finally {
      setModeBusy(false);
    }
  };

  const onToggle = async (drawer: Drawer, control: ControlName) => {
    setBusy(control);
    try {
      const next = await toggle(drawer, control);
      void present({ message: `${drawer} ${control.toLowerCase()} ${next ? "on" : "off"}`, duration: 1400, position: "top" });
    } catch {
      void present({ message: `Couldn't switch the ${control.toLowerCase()}. Try again.`, duration: 2200, position: "top", color: "danger" });
    } finally {
      setBusy(null);
    }
  };

  if (!devicesLoading && !currentDevice && devicesFailed) {
    return (
      <Page title="Rack" onRefresh={refreshDevices}>
        <EmptyState
          icon={cloudOfflineOutline}
          title="Can't reach the server"
          action={<IonButton fill="outline" onClick={() => void refreshDevices()}>Try again</IonButton>}
        >
          Your drawers will show here once the connection is back.
        </EmptyState>
      </Page>
    );
  }

  if (!devicesLoading && !currentDevice) {
    return (
      <Page title="Rack">
        <EmptyState
          icon={hardwareChipOutline}
          title="No device yet"
          action={<IonButton onClick={() => history.push("/devices")}>Add a device</IonButton>}
        >
          Add your ESP32 controller and both drawers will be drawn here, live.
        </EmptyState>
      </Page>
    );
  }

  const status = loading || devicesLoading ? "idle" : stale ? "crit" : !hasReadings ? "idle" : problems.some((p) => p.r.status === "crit") ? "crit" : problems.length ? "warn" : "ok";
  const headline =
    loading || devicesLoading
      ? "Reading the drawers…"
      : stale
        ? `${currentDevice?.name} is offline${currentDevice?.lastSeen ? ` · last seen ${formatRelativeTime(currentDevice.lastSeen)}` : ""}`
        : !hasReadings
          ? "Waiting for the first readings"
          : problems.length === 0
            ? "All readings in range"
            : problems.length === 1
              ? "1 reading out of range"
              : `${problems.length} readings out of range`;

  return (
    <Page title="Rack" hideTitle className="home-page" onRefresh={() => Promise.all([refresh(), refreshDevices()])}>
      <div className="home">
        <div className="home-side">
          <div className="home-status" data-status={status} role="status" key={status}>
            <p className="headline">
              {(status === "ok" || status === "crit" || status === "warn") && <IonIcon icon={status === "ok" ? checkmarkCircleOutline : alertCircle} aria-hidden="true" />}
              {headline}
            </p>
            {stale && <p className="detail">Check its power and Wi-Fi. The drawing shows the last readings.</p>}
            {!stale && problems.length > 0 && (
              <ul>
                {problems.map(({ drawer, r }) => (
                  <li key={drawer + r.key}>
                    <span>{drawer}</span>
                    <strong>
                      {r.label} <span className="num">{r.value?.toFixed(r.digits)}</span> {r.unit}
                    </strong>
                    <span>
                      {r.range && r.value !== null && r.value > r.range[1] ? `above ${r.range[1]}` : `below ${r.range?.[0]}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="home-mode">
            <span id="mode-label">Who's switching</span>
            <Segmented<"auto" | "manual">
              block
              label="Who's switching"
              value={mode}
              disabled={modeBusy || !currentDevice || !online}
              onChange={(v) => void setMode(v)}
              options={[
                { value: "auto", label: "Automatic" },
                { value: "manual", label: "Me (manual)" },
              ]}
            />
          </div>

        </div>

        <RackSection
          readings={readings}
          controls={states}
          canControl={lockReason === null}
          lockReason={lockReason}
          busy={busy}
          stale={stale}
          light={{ on: lightOn, label: lightOn ? `${hm(lightSeconds as number)} left` : "Set a timer", onOpen: () => history.push("/light") }}
          onToggle={(d, c) => void onToggle(d, c)}
        />
      </div>
    </Page>
  );
};

export default Dashboard;
