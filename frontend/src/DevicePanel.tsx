/**
 * Readiness report / Athena acquisition: first-party connection and vendor-target controls.
 * Related: App, LabResults, api.ts catalog and backend/labs/runtime.py.
 * Selection semantics/source map: docs/CAPABILITY-MAP.md#readiness-report.
 */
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
          Vendor SDK comparison target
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
      <p className="muted">
        With OpenMuse, this selects vendor example checks, not the connection
        library. In LibMuse mode it also selects the vendor library version.
      </p>
      <AcquisitionSummary acquisition={selected?.acquisition} />
      {selected?.acquisition.status === "blocked" && (
        <div className="blocker">
          <strong>Acquisition prerequisites needed</strong>
          <ul>
            {selected.acquisition.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="row">
        <button
          disabled={
            props.busy ||
            props.active ||
            selected?.acquisition.status !== "ready"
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

function AcquisitionSummary({
  acquisition,
}: Readonly<{ acquisition: LabCaseView["acquisition"] | undefined }>) {
  return (
    <div className="acquisition-summary">
      <strong>{acquisitionLabel(acquisition?.transport)}</strong>
      {acquisition?.notes && (
        <ul className="muted">
          {acquisition.notes.map((note) => (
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
