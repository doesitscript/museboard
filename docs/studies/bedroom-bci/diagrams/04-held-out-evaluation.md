# Future analysis workflow — not implemented by this study

[Stage sources and decisions](../STAGES.md) · [All workflows](../WORKFLOWS.md).

```mermaid
flowchart LR
  A[Closed captures with provenance] --> B[Split by session / day before fitting]
  B --> C[Training-only signal-processing transforms]
  C --> D[Signal summaries / optional trained classifier baseline]
  D --> E[Untouched held-out sessions]
  E --> F[Replay and compare offline / online outputs]
  F --> G{Evidence sufficient?}
  G -->|No| H[Improve protocol or collect more data]
  G -->|Yes| I[Explicit optional feedback experiment]
```

Splits must prevent overlapping windows or fitted transforms from sharing
information across training and evaluation. Preserve unavailable intervals rather
than interpolating them into apparently observed EEG. This is our proposed design,
not a result demonstrated by the articles.

[Naming and representation guide](../TERMINOLOGY-AND-NAMING.md) explains where
event markers, labels, tags, features and classifier outputs differ.
