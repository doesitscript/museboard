# Label and signal-processing lineage

These are existing MuseBoard names. A label's meaning stays separate from the
calculation performed on the signal. [Naming guide](../TERMINOLOGY-AND-NAMING.md).

![Current label and signal-processing workflow](media/05-lineage-current.svg)

<details>
<summary>Editable Mermaid source: current workflow</summary>

```mermaid
graph TD
  P["Activity preset: invisible_light_manipulation"] --> D["Draft activity label"]
  T["Additional context tag: incantation_observation"] --> D
  D --> C{"Explicit save action"}
  C --> M["Mark point saves event marker: kind point"]
  C --> S["Start range saves event marker: kind range_start"]
  S --> E["End range saves event marker: kind range_end with same range_id"]
  M --> DB["SQLite marker metadata"]
  S --> DB
  E --> DB
  DB --> H["Original time and revision history"]
  E --> R["Completed time range"]
  RAW["Recorded raw sample frames and channels"] --> F["Separate signal-processing calculations"]
  R --> F
  F --> PSD["Welch power spectral density"]
  PSD --> A["Relative alpha: 8-13 Hz divided by 1-40 Hz"]
  F --> W["Waveform preview"]
  H --> SNAP["Saved marker snapshot"]
  A --> REPORT["Private derived review report"]
  W --> REPORT
  SNAP --> REPORT
  REPORT --> UI["Reopen review: saved labels, signals and calculations"]
  DB --> CSV["Marker CSV: label, tags, time and history"]
```

</details>

`label` and `tags` survive API storage, export and the marker snapshot. Report
`labels` combines the selected markers' primary labels and tags for discovery;
it does not rename the source metadata or turn it into predictions. Editing a
marker later preserves its old report snapshot; generating again creates a new
review identity. A point marker alone does not select a surrounding analysis window.

![Current review and proposed future modeling](media/05-lineage-future.svg)

<details>
<summary>Editable Mermaid source: proposed modeling</summary>

```mermaid
graph TD
  X["Current: signal-processing features"] --> R["Exploratory review"]
  X -.-> T["Future proposal only: session-separated training examples"]
  T -.-> M["Trained classifier or model"]
  M -.-> P["Predicted class with uncertainty and abstention"]
```

</details>

The lower path is not installed. The article's historical random-forest classifier
belongs to that kind of path; it was inspected, never copied into our runtime.
Current relative-alpha calculations do not predict `invisible_light_manipulation`
or `incantation_observation`.

Static SVGs are the primary views above; Mermaid source remains editable. SVGs
must be regenerated when the source changes. Both blocks parse with Mermaid
8.14.0 and 11.12.0; SVGs were rendered and visually checked using 11.12.0.
Quoted labels and ASCII ranges avoid the older parser's Unicode lexical error.
[Concrete input examples and near-term experiments](../../../brain-model-research/INPUT-CONTRACT-EXAMPLES.md).
