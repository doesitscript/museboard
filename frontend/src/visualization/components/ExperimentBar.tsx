/**
 * Saved Logical Experiments toolbar: Save / Load / Duplicate & Vary / Export / Import / Delete (C2-G).
 */

import { useState } from "react";
import type { ExperimentRecord, ExperimentSummary } from "../contracts";

interface ExperimentBarProps {
  readonly experiments: readonly ExperimentSummary[];
  readonly activeRecord: ExperimentRecord | null;
  readonly busy: boolean;
  readonly exportUrl: (id: string) => string;
  readonly onSave: (name: string) => void;
  readonly onLoad: (id: string) => void;
  readonly onDuplicate: (id: string) => void;
  readonly onDelete: (id: string) => void;
  readonly onImportJson: (rawJson: string) => Promise<boolean>;
}

function ExperimentBanners({
  activeRecord,
}: Readonly<{ activeRecord: ExperimentRecord | null }>) {
  if (!activeRecord) return null;
  return (
    <>
      {activeRecord.unsupportedSchemaVersion && (
        <p
          role="alert"
          className="viz-caveat"
          data-testid="unsupported-schema-banner"
        >
          Unsupported experiment schema version: opened read-only; saving or
          duplicating is disabled to preserve original data.
        </p>
      )}
      {activeRecord.missingCaptureIds.length > 0 && (
        <p
          role="status"
          className="viz-caveat"
          data-testid="missing-capture-banner"
        >
          Missing saved capture(s): {activeRecord.missingCaptureIds.join(", ")}.
          Affected panes show recoverable placeholders.
        </p>
      )}
      {activeRecord.markerDriftWarnings.length > 0 && (
        <p role="status" className="viz-caveat">
          Marker range revision drift detected on{" "}
          {String(activeRecord.markerDriftWarnings.length)} source(s).
        </p>
      )}
    </>
  );
}

function ExperimentImportBox({
  busy,
  onImportJson,
  onDone,
}: Readonly<{
  busy: boolean;
  onImportJson: (rawJson: string) => Promise<boolean>;
  onDone: () => void;
}>) {
  const [importText, setImportText] = useState("");
  return (
    <div className="viz-import-box">
      <textarea
        aria-label="Experiment JSON manifest"
        rows={4}
        value={importText}
        onChange={(ev) => {
          setImportText(ev.target.value);
        }}
        placeholder="Paste exported ExperimentSpec JSON..."
      />
      <button
        type="button"
        disabled={busy || importText.trim().length === 0}
        data-testid="experiment-import-submit"
        onClick={() => {
          void onImportJson(importText).then((ok) => {
            if (ok) {
              setImportText("");
              onDone();
            }
          });
        }}
      >
        Import Manifest
      </button>
    </div>
  );
}

export function ExperimentBar({
  experiments,
  activeRecord,
  busy,
  exportUrl,
  onSave,
  onLoad,
  onDuplicate,
  onDelete,
  onImportJson,
}: Readonly<ExperimentBarProps>) {
  const [name, setName] = useState("Workspace Experiment");
  const [selectedId, setSelectedId] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  const selectedExists = experiments.some((e) => e.id === selectedId);
  const effectiveId = selectedExists
    ? selectedId
    : (activeRecord?.id ?? experiments.at(0)?.id ?? "");
  const isUnsupported = Boolean(activeRecord?.unsupportedSchemaVersion);

  return (
    <section
      className="viz-experiment-bar"
      aria-label="Saved visualization experiments"
      data-testid="experiment-bar"
    >
      <div className="viz-inline-actions">
        <input
          type="text"
          aria-label="Experiment name"
          data-testid="experiment-name-input"
          value={name}
          onChange={(ev) => {
            setName(ev.target.value);
          }}
        />
        <button
          type="button"
          disabled={busy || isUnsupported || name.trim().length === 0}
          data-testid="experiment-save-btn"
          onClick={() => {
            onSave(name.trim());
          }}
        >
          Save Experiment
        </button>

        <select
          aria-label="Saved experiments"
          data-testid="experiment-select"
          value={effectiveId}
          onChange={(ev) => {
            setSelectedId(ev.target.value);
          }}
        >
          <option value="">Select saved experiment...</option>
          {experiments.map((exp) => (
            <option key={exp.id} value={exp.id}>
              {exp.name} ({String(exp.paneCount)} panes, v
              {String(exp.experimentSchemaVersion)})
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={busy || !effectiveId}
          data-testid="experiment-load-btn"
          onClick={() => {
            if (effectiveId) onLoad(effectiveId);
          }}
        >
          Load
        </button>

        <button
          type="button"
          disabled={busy || !effectiveId || isUnsupported}
          data-testid="experiment-duplicate-btn"
          onClick={() => {
            if (effectiveId) onDuplicate(effectiveId);
          }}
        >
          Duplicate &amp; Vary
        </button>

        {effectiveId && (
          <a
            className="viz-link-btn"
            href={exportUrl(effectiveId)}
            download
            data-testid="experiment-export-link"
          >
            Export JSON
          </a>
        )}

        <button
          type="button"
          disabled={busy}
          data-testid="experiment-import-toggle"
          onClick={() => {
            setImportOpen((prev) => !prev);
          }}
        >
          Import JSON
        </button>

        <button
          type="button"
          disabled={busy || !effectiveId}
          data-testid="experiment-delete-btn"
          onClick={() => {
            if (effectiveId) {
              setSelectedId("");
              onDelete(effectiveId);
            }
          }}
        >
          Delete
        </button>
      </div>

      {importOpen && (
        <ExperimentImportBox
          busy={busy}
          onImportJson={onImportJson}
          onDone={() => {
            setImportOpen(false);
          }}
        />
      )}

      <ExperimentBanners activeRecord={activeRecord} />
    </section>
  );
}
