import { IonIcon } from "@ionic/react";
import { arrowForward, lockClosedOutline } from "ionicons/icons";
import { FC } from "react";
import { formatRelativeTime } from "../../utils/time";
import { Reading, readingsFor, scoreFor } from "./insights";
import { ControlName, DRAWERS, Drawer, Snapshot, controlsFor } from "./useFarmData";

const CONTROL_LABEL: Record<ControlName, string> = {
  Fan: "Fan",
  Heater: "Heater",
  Humidifier: "Humidifier",
  "Water Pump": "Water pump",
};

const fmt = (r: Reading) => (r.value === null ? "—" : r.value.toFixed(r.digits));

const rangeText = (r: Reading) => {
  if (!r.range) return "";
  if (r.value !== null && r.status === "crit") return r.value > r.range[1] ? `Above ${r.range[1]}` : `Below ${r.range[0]}`;
  return r.range[0] === 0 ? `Max ${r.range[1]}` : `${r.range[0]}–${r.range[1]}`;
};

const worst = (rs: Reading[]) =>
  rs.some((r) => r.status === "crit") ? "crit" : rs.some((r) => r.status === "warn") ? "warn" : rs.every((r) => r.status === "idle") ? "idle" : "ok";

interface RackSectionProps {
  readings: Record<Drawer, Snapshot>;
  controls: Record<Drawer, Partial<Record<ControlName, boolean>>>;
  canControl: boolean;
  lockReason: string | null;
  busy: ControlName | null;
  stale: boolean;
  light: { on: boolean; label: string; onOpen: () => void };
  onToggle: (drawer: Drawer, control: ControlName) => void;
}

const Probe: FC<{ r: Reading; soil?: boolean }> = ({ r, soil }) => (
  <div className={`probe ${soil ? "soil" : "air"}`} data-status={r.status}>
    <span className="lead" aria-hidden="true" />
    <span className="tag">
      <span className="tag-label">{soil ? r.label.replace("Substrate ", "") : r.label}</span>
      <span className="tag-value">
        {fmt(r)}
        <small>{r.unit}</small>
      </span>
      {!soil && <span className="tag-range">{rangeText(r)}</span>}
    </span>
  </div>
);

const RackSection: FC<RackSectionProps> = ({ readings, controls, canControl, lockReason, busy, stale, light, onToggle }) => (
  <section className="rack" aria-label="Rack cross-section" data-stale={stale ? "true" : undefined}>
    <button type="button" className="rack-light" data-on={light.on ? "true" : undefined} onClick={light.onOpen}>
      <span className="beam" aria-hidden="true" />
      <span className="what">{light.on ? "Light on" : "Light off"}</span>
      <span className="left num">{light.label}</span>
      <IonIcon icon={arrowForward} aria-hidden="true" />
    </button>
    {DRAWERS.map((drawer, i) => {
      const snap = readings[drawer];
      const rs = readingsFor(drawer, snap);
      const air = rs.filter((r) => !r.key.endsWith("Substrate"));
      const soil = rs.filter((r) => r.key.endsWith("Substrate"));
      const score = scoreFor(drawer, snap);
      const id = `slab-${i + 1}`;
      const names = controlsFor(drawer);
      return (
        <article key={drawer} className="slab" data-status={worst(rs)} aria-labelledby={id} style={{ ["--i" as string]: i }}>
          <header className="slab-head">
            <h2 id={id}>{drawer}</h2>
            <p>
              {snap.updatedAt ? `${stale ? "Last reading" : "Updated"} ${formatRelativeTime(new Date(snap.updatedAt))}` : "No readings yet"}
              {score !== null && <span className="num"> · Quality {score}%</span>}
            </p>
          </header>

          <div className="slab-body">
            <div className="headspace" style={{ ["--n" as string]: air.length }}>
              {air.map((r) => (
                <Probe key={r.key} r={r} />
              ))}
            </div>
            <div className="substrate" data-empty={soil.length === 0 ? "true" : undefined}>
              <span className="substrate-note">{soil.length ? "Substrate moisture · aim 60–75 %" : "Substrate · no moisture probes in this drawer"}</span>
              {soil.length > 0 && (
                <div className="soil-row">
                  {soil.map((r) => (
                    <Probe key={r.key} r={r} soil />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relays" role="group" aria-label={`${drawer} switches`} data-locked={canControl ? undefined : "true"} style={{ ["--count" as string]: names.length }}>
            {names.map((name) => {
              const known = controls[drawer][name] !== undefined;
              const on = Boolean(controls[drawer][name]);
              const working = busy === name;
              return (
                <button
                  key={name}
                  type="button"
                  className="relay"
                  aria-pressed={on}
                  data-unknown={known ? undefined : "true"}
                  disabled={!canControl || busy !== null}
                  onClick={() => onToggle(drawer, name)}
                >
                  <span className="relay-name">{CONTROL_LABEL[name]}</span>
                  <span className="relay-state">{working ? "…" : !known ? "—" : on ? "On" : "Off"}</span>
                </button>
              );
            })}
            {lockReason && (
              <p className="relay-lock">
                <IonIcon icon={lockClosedOutline} aria-hidden="true" />
                {lockReason}
              </p>
            )}
          </div>
        </article>
      );
    })}
  </section>
);

export default RackSection;
