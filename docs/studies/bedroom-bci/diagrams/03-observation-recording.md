# Recommended MuseBoard observation workflow

[Stage sources and decisions](../STAGES.md) · [All workflows](../WORKFLOWS.md).

```mermaid
flowchart TD
  A[MS-03 via pinned OpenMuse] --> B[Decoded raw samples and actual clock metadata]
  P[Choose activity preset / activity label / context tags] --> C[Explicit Start range or Start recording]
  B --> C
  C --> D[Private sample frames plus SQLite event markers / label / tags / revisions]
  D --> E[End range or Stop recording]
  E --> F[Choose saved capture / interval]
  F --> G[Signal-processing calculations: waveform / PSD / relative alpha review]
  G --> H[Inspect exclusions, contact uncertainty and observations]
  H --> I[Repeat activity plus comparison condition on another session]
  I --> J[Future: session-held-out comparison]
```

Selecting/checking a label is a draft change: it does not start recording or
retroactively label existing data. Mark point needs an existing capture; it adds
an event, not an automatic surrounding snippet. Start range can start a new capture.

[Naming and representation guide](../TERMINOLOGY-AND-NAMING.md) explains where
event markers, labels, tags, features and classifier outputs differ.
