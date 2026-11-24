# Label and signal-processing lineage

These are existing MuseBoard names. A label's meaning stays separate from the
calculation performed on the signal. [Naming guide](../TERMINOLOGY-AND-NAMING.md).

```mermaid
flowchart TD
  P[Activity preset: invisible_light_manipulation] --> D[Draft activity label]
  T[Additional context tag: incantation_observation] --> D
  D --> C{Explicit save action}
  C -->|Mark point in capture| M[Event marker: kind point]
  C -->|Start range| S[Event marker: kind range_start]
  S -->|End range / same range_id| E[Event marker: kind range_end]
  M --> DB[(SQLite marker metadata)]
  S --> DB
  E --> DB
  DB --> H[Original time and revision history]
  E --> R[Completed time range]
  RAW[Recorded raw sample frames / channels] --> F[Separate signal-processing calculations]
  R --> F
  F --> PSD[Welch power spectral density]
  PSD --> A[Relative alpha: 8–13 Hz / 1–40 Hz]
  F --> W[Waveform preview]
  H --> SNAP[Saved marker snapshot]
  A --> REPORT[Private derived review report]
  W --> REPORT
  SNAP --> REPORT
  REPORT --> UI[Reopen review: saved labels, signals and calculations]
  DB --> CSV[Marker CSV: label, tags, time and history]
```

`label` and `tags` survive API storage, export and the marker snapshot. Report
`labels` combines the selected markers' primary labels and tags for discovery;
it does not rename the source metadata or turn it into predictions. Editing a
marker later preserves its old report snapshot; generating again creates a new
review identity. A point marker alone does not select a surrounding analysis window.

```mermaid
flowchart LR
  X[Current: signal-processing features] --> R[Exploratory review]
  X -. Future proposal only .-> T[Session-separated training examples]
  T -.-> M[Trained classifier / model]
  M -.-> P[Predicted class with uncertainty / abstention]
```

The lower path is not installed. The article's historical random-forest classifier
belongs to that kind of path; it was inspected, never copied into our runtime.
Current relative-alpha calculations do not predict `invisible_light_manipulation`
or `incantation_observation`.
