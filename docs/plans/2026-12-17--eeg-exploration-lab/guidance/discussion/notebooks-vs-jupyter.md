# How Notebooks Help — and Where Classic Jupyter Hurts

Concise side-by-side rationale for why MuseBoard's offline EEG R&D workbench (`experiments/eeg-lab/`) uses **Marimo** (reactive `.py` notebooks) + **MNE-Python**, rather than classic `.ipynb` Jupyter or pushing signal discovery directly through the full-stack WebGL app.

## Side-by-side: Where notebooks help vs. where classic `.ipynb` hurts

| Where notebooks are a huge win | Where classic `.ipynb` hurts in this repo |
| --- | --- |
| **Fast feedback on real recordings:** Load a saved capture + markers from `data/museboard.sqlite` (`?mode=ro`) and `recordings/`, plot raw µV, inspect gaps/artifacts, and test Welch vs. Hann vs. bandpass features in seconds. | **Hidden out-of-order state:** Running cells out of order silently breaks reproducibility — the exact property MuseBoard's visualization contract (`VC-01`) cares most about. |
| **Validate feature → visual mappings *before* writing TypeScript/WebGL:** Plot the actual output range of candidate drivers (RMS, band power, L/R asymmetry, marker-locked deltas) so you know what is signal vs. noise before building UI. | **Noisy JSON diffs & lint friction:** `.ipynb` files embed JSON metadata and base64 images that clash with `git diff`, `ruff`, and `pyright`. |
| **Reuse your existing Python stack:** Python 3.12, `uv`, `numpy`, `scipy`, and MNE-Python give you battle-tested filtering, PSDs, spectrograms, epoching, and artifact checks without hand-rolling DSP math. | **Not for live streaming or 60fps shaders:** Notebooks are ideal for *offline* exploration and R&D, not live Bleak Bluetooth acquisition or real-time WebGL rendering. |

## Why Marimo fits MuseBoard best

- **Pure `.py` files:** Clean `git diff`, `ruff check .` compatible, and runnable directly as scripts or interactive apps (`marimo edit`).
- **Reactive & deterministic:** Dragging a slider (`window_sec`, `hop_sec`, `v_ref_uv`, `deadband_uv`, channel) automatically recomputes every downstream plot in topological order — zero stale-cell state.
- **Fallback if you ever want classic Jupyter:** Keep `.ipynb` isolated under `experiments/` with `nbstripout` or Jupytext `.py` pairing (tracked in [../../alternative_options.md](../../alternative_options.md)).

## Related
- [../approach_idea.md](../approach_idea.md) — Teaching overview & entry point
- [../slice_03_hand_on/README.md](../slice_03_hand_on/README.md) — Your hands-on MNE-Python + Marimo workbook (`DOE-118`)
