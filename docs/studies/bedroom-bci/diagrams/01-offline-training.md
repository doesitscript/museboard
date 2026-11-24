# Original offline experiment

[Stage sources and decisions](../STAGES.md) · [All workflows](../WORKFLOWS.md).

```mermaid
flowchart TD
  A[Choose left/right imagined movement] --> B[Muse 2 and Mind Monitor]
  B --> C[CSV processed band features plus event markers and activity labels]
  C --> D[Inspect and discard poor recordings]
  D --> E[Outliers and interpolation]
  E --> F[Signal-processing feature engineering and overlapping windows]
  F --> G[Random training / validation / test split]
  G --> H[Train classifiers and tune random forest]
  H --> I[Save trained classifier]
```

The rest/undefined condition was initially lost and restored later. Keep it visible
when assessing the reported offline score. Sources: original parts 2–4.

[Naming and representation guide](../TERMINOLOGY-AND-NAMING.md) explains where
event markers, labels, tags, features and classifier outputs differ.
