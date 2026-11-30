/**
 * Athena acquisition: first-party headband discovery and connection controls.
 * Related: App, RuntimeStatus, api.ts and backend/acquisition/runtime.py.
 */
import type { Device, RuntimeView } from "./api";

interface Props {
  runtime: RuntimeView | null;
  devices: Device[];
  device: string;
  busy: boolean;
  active: boolean;
  onDevice: (id: string) => void;
  onScan: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

export default function DevicePanel(props: Readonly<Props>) {
  const runtime = props.runtime;
  return (
    <section aria-label="Device controls" className="panel controls">
      <div className="section-title">
        <h2>Device controls</h2>
      </div>
      <AcquisitionSummary runtime={runtime} />
      {runtime?.status === "blocked" && (
        <div className="blocker">
          <strong>Acquisition prerequisites needed</strong>
          <ul>
            {runtime.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="row">
        <button
          disabled={props.busy || props.active || runtime?.status !== "ready"}
          onClick={props.onScan}
        >
          Scan
        </button>
        <label>
          Headband
          <select
            value={props.device}
            disabled={props.active || props.busy}
            onChange={(event) => {
              props.onDevice(event.target.value);
            }}
          >
            <option value="">Select a discovered device</option>
            {props.devices.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={props.busy || props.active || !props.device}
          onClick={props.onConnect}
        >
          Connect
        </button>
        <button
          disabled={!props.active || props.busy}
          onClick={props.onDisconnect}
        >
          Disconnect
        </button>
      </div>
    </section>
  );
}

function AcquisitionSummary({
  runtime,
}: Readonly<{ runtime: RuntimeView | null }>) {
  return (
    <div className="acquisition-summary">
      <strong>{acquisitionLabel(runtime?.transport)}</strong>
      {runtime?.notes && (
        <ul className="muted">
          {runtime.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function acquisitionLabel(transport: string | undefined): string {
  switch (transport) {
    case "openmuse":
      return "Acquisition: OpenMuse / Bleak — MS-03";
    case "libmuse":
      return "Acquisition: vendor LibMuse SDK";
    case "scripted":
      return "Acquisition: synthetic test fixture";
    default:
      return "Acquisition: transport not identified";
  }
}
