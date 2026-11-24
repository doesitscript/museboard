# Original live loop

[Stage sources and decisions](../STAGES.md) · [All workflows](../WORKFLOWS.md).

```mermaid
flowchart LR
  A[Muse 2] --> B[Mind Monitor OSC]
  B --> C[Three-second processed band-feature batch]
  C --> D[Signal-processing feature calculations]
  D --> E[Trained random-forest classifier: historical]
  E --> F[Predicted class moves dot or leaves still]
  F --> G[User observes feedback]
  G --> A
```

This demonstrated a connected pipeline; biased predictions showed that connection
and inference execution were not the same as useful control. Source: original part 5.

[Naming and representation guide](../TERMINOLOGY-AND-NAMING.md) explains where
event markers, labels, tags, features and classifier outputs differ.
