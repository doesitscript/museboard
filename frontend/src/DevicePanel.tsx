import type { Device, LabCaseView } from "./api";

interface Props {
  cases: LabCaseView[];
  selected: string;
  devices: Device[];
  device: string;
  busy: boolean;
  active: boolean;
  onCase: (id: string) => void;
  onDevice: (id: string) => void;
  onScan: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

export default function DevicePanel(props: Readonly<Props>) {
  const selected = props.cases.find((item) => item.id === props.selected);
  return (
    <section aria-label="Device controls" className="panel controls">
      <div className="section-title">
        <h2>Device controls</h2>
        <label>
          SDK release
          <select
            value={props.selected}
            disabled={props.active || props.busy}
            onChange={(event) => {
              props.onCase(event.target.value);
            }}
          >
            {props.cases.map((item) => (
              <option key={item.id} value={item.id}>
                SDK {item.sdk_version}
              </option>
            ))}
          </select>
        </label>
      </div>
      {selected?.preflight.status === "blocked" && (
        <div className="blocker">
          <strong>Native prerequisites needed</strong>
          <ul>
            {selected.preflight.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="row">
        <button
          disabled={
            props.busy || props.active || selected?.preflight.status !== "ready"
          }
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
