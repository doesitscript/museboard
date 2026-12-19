import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium")


@app.cell
def _():
    import sys
    from pathlib import Path

    import marimo as mo
    import numpy as np
    import plotly.graph_objects as go

    lab_root = Path(__file__).resolve().parents[1]
    if str(lab_root) not in sys.path:
        sys.path.insert(0, str(lab_root))

    import loader

    return go, loader, mo, np


@app.cell
def _(loader, mo):
    data_root = loader.resolve_data_root()
    captures = loader.list_captures(data_root) if data_root is not None else []
    usable_captures = [c for c in captures if c.has_samples_file]

    source_options = {"Synthetic Ground-Truth (20 s, safe default)": "__synthetic__"}
    for c in usable_captures:
        label = (
            f"{c.id[:8]} | {c.started_at[:19]} | "
            f"{c.elapsed_seconds:.1f}s ({c.sample_count:,} samples, {c.status})"
        )
        source_options[label] = c.id

    source_selector = mo.ui.dropdown(
        options=source_options,
        value="Synthetic Ground-Truth (20 s, safe default)",
        label="EEG Capture Source (read-only)",
    )
    max_samples_slider = mo.ui.slider(
        start=2_560,
        stop=153_600,
        step=2_560,
        value=30_720,
        label="Max samples to load (256 Hz: 30,720 = 2 min)",
    )

    root_note = (
        f"Read-only data root detected: `{data_root}` ({len(usable_captures)} capture(s) found)."
        if data_root is not None
        else "No local `data/museboard.sqlite` detected yet — using synthetic ground-truth data. "
        "Set `MUSEBOARD_DATA_ROOT=/path/to/museboard` to browse saved captures read-only."
    )

    mo.vstack(
        [
            mo.md("# MuseBoard EEG Exploration Lab (Marimo)"),
            mo.md(
                "Reactive, deterministic offline workbench for inspecting EEG waveforms, "
                "markers, gaps, Welch PSDs, and candidate visual-mapping drivers **before** "
                "committing formulas to the frontend or WebGL."
            ),
            mo.callout(mo.md(root_note), kind="info"),
            mo.hstack([source_selector, max_samples_slider], justify="start"),
        ]
    )
    return data_root, max_samples_slider, source_selector


@app.cell
def _():
    return


@app.cell
def _(data_root, loader, max_samples_slider, source_selector):
    if source_selector.value == "Synthetic Ground-Truth (20 s, safe default)" or data_root is None:
        capture = loader.make_synthetic_capture()
    else:
        capture = loader.load_capture(
            data_root,
            source_selector.value,
            max_samples=int(max_samples_slider.value),
        )
    return (capture,)


@app.cell
def _(capture, mo):
    channel_picker = mo.ui.dropdown(
        options=list(capture.channels),
        value="AF7" if "AF7" in capture.channels else capture.channels[0],
        label="Channel",
    )
    bandpass_toggle = mo.ui.checkbox(value=True, label="Bandpass filter (1–45 Hz)")
    window_slider = mo.ui.slider(
        start=0.25,
        stop=4.0,
        step=0.25,
        value=2.0,
        label="Welch window (sec)",
    )
    hop_slider = mo.ui.slider(
        start=0.1,
        stop=1.0,
        step=0.05,
        value=0.25,
        label="Window hop (sec)",
    )
    vref_slider = mo.ui.slider(
        start=10.0,
        stop=250.0,
        step=5.0,
        value=50.0,
        label="Visual scale V_ref (µV)",
    )
    deadband_slider = mo.ui.slider(
        start=0.0,
        stop=10.0,
        step=0.25,
        value=0.5,
        label="Deadband (µV)",
    )

    mo.vstack(
        [
            mo.md(
                f"### Loaded: {capture.label}\n"
                f"- Samples: `{len(capture.samples):,}` "
                f"| Est. rate: `{capture.sample_rate_hz:.1f} Hz` "
                f"| Markers: `{len(capture.markers)}` | Detected gaps: `{len(capture.gaps)}`"
            ),
            mo.hstack([channel_picker, bandpass_toggle], justify="start"),
            mo.hstack([window_slider, hop_slider, vref_slider, deadband_slider], justify="start"),
        ]
    )
    return (
        bandpass_toggle,
        channel_picker,
        deadband_slider,
        hop_slider,
        vref_slider,
        window_slider,
    )


@app.cell
def _(
    bandpass_toggle,
    capture,
    channel_picker,
    deadband_slider,
    go,
    hop_slider,
    loader,
    mo,
    np,
    vref_slider,
    window_slider,
):
    ch = channel_picker.value
    t = capture.samples["elapsed_seconds"].to_numpy(dtype=np.float64)
    raw_uv = capture.samples[ch].to_numpy(dtype=np.float64)
    display_uv = (
        loader.bandpass_signal(raw_uv, sample_rate_hz=capture.sample_rate_hz)
        if bandpass_toggle.value
        else raw_uv - float(np.mean(raw_uv))
    )

    # 1. Waveform figure with explicit gaps and markers
    wave_fig = go.Figure()
    wave_fig.add_trace(
        go.Scatter(
            x=t,
            y=display_uv,
            mode="lines",
            name=f"{ch} ({'1–45 Hz' if bandpass_toggle.value else 'mean-centered'})",
            line={"width": 1.2},
        )
    )
    for _, gap in capture.gaps.iterrows():
        wave_fig.add_vrect(
            x0=gap["start_sec"],
            x1=gap["end_sec"],
            fillcolor="rgba(220, 38, 38, 0.18)",
            line_width=0,
            annotation_text=f"GAP ({gap['duration_sec']:.2f}s)",
            annotation_position="top left",
        )
    for _, m in capture.markers.iterrows():
        wave_fig.add_vline(
            x=m["at_seconds"],
            line_dash="dot",
            line_color="#2563eb",
            annotation_text=f"{m['kind']}: {m['label']}",
            annotation_position="top right",
        )
    wave_fig.update_layout(
        title=f"Waveform — {ch} (µV)",
        xaxis_title="Elapsed seconds",
        yaxis_title="Amplitude (µV)",
        height=320,
        margin={"l": 50, "r": 20, "t": 45, "b": 40},
    )

    # 2. Welch PSD figure showing actual bin spacing
    bin_hz = 1.0 / float(window_slider.value)
    freqs, psd = loader.compute_welch_psd(
        display_uv,
        sample_rate_hz=capture.sample_rate_hz,
        window_sec=float(window_slider.value),
    )
    mask_50 = freqs <= 50.0
    psd_fig = go.Figure()
    psd_fig.add_trace(
        go.Scatter(
            x=freqs[mask_50],
            y=psd[mask_50],
            mode="lines",
            name="Welch PSD",
            line={"width": 1.8},
        )
    )
    band_colors = {
        "delta": "rgba(99, 102, 241, 0.10)",
        "theta": "rgba(16, 185, 129, 0.10)",
        "alpha": "rgba(245, 158, 11, 0.16)",
        "beta": "rgba(239, 68, 68, 0.10)",
        "gamma": "rgba(168, 85, 247, 0.10)",
    }
    for band_name, (lo, hi) in loader.EEG_BANDS_HZ.items():
        psd_fig.add_vrect(
            x0=lo,
            x1=hi,
            fillcolor=band_colors[band_name],
            line_width=0,
            annotation_text=band_name,
            annotation_position="top",
        )
    psd_fig.update_layout(
        title=f"Welch PSD — {ch} (window={window_slider.value:.2f}s -> Δf = {bin_hz:.2f} Hz/bin)",
        xaxis_title="Frequency (Hz)",
        yaxis_title="Power (µV²/Hz)",
        height=300,
        margin={"l": 50, "r": 20, "t": 45, "b": 40},
    )

    # 3. Sliding-window candidate visual drivers (gap-honest)
    features = loader.compute_window_features(
        capture,
        ch,
        window_sec=float(window_slider.value),
        hop_sec=float(hop_slider.value),
        v_ref_uv=float(vref_slider.value),
        deadband_uv=float(deadband_slider.value),
    )
    drivers_fig = go.Figure()
    if not features.empty:
        drivers_fig.add_trace(
            go.Scatter(
                x=features["window_center_sec"],
                y=features["rms_driver"],
                mode="lines+markers",
                name="RMS driver [0..1]",
                marker={"size": 4},
            )
        )
        drivers_fig.add_trace(
            go.Scatter(
                x=features["window_center_sec"],
                y=features["alpha_rel"],
                mode="lines",
                name="Relative Alpha [0..1]",
            )
        )
        drivers_fig.add_trace(
            go.Scatter(
                x=features["window_center_sec"],
                y=features["beta_rel"],
                mode="lines",
                name="Relative Beta [0..1]",
            )
        )
    for _, gap in capture.gaps.iterrows():
        drivers_fig.add_vrect(
            x0=gap["start_sec"],
            x1=gap["end_sec"],
            fillcolor="rgba(220, 38, 38, 0.18)",
            line_width=0,
        )
    drivers_fig.update_layout(
        title=f"Candidate Bounded Visual Drivers — {ch} (windows spanning gaps omitted)",
        xaxis_title="Window center (sec)",
        yaxis_title="Normalized value [0..1]",
        yaxis={"range": [-0.05, 1.05]},
        height=300,
        margin={"l": 50, "r": 20, "t": 45, "b": 40},
    )

    mo.vstack(
        [
            mo.ui.plotly(wave_fig),
            mo.ui.plotly(psd_fig),
            mo.ui.plotly(drivers_fig),
        ]
    )
    return (features,)


@app.cell
def _(capture, features, loader, mo):
    mne_raw = loader.to_mne_raw(capture)
    mo.vstack(
        [
            mo.md("### MNE-Python & Table Inspection"),
            mo.md(
                f"MNE `RawArray` ready (`{len(mne_raw.ch_names)}` ch, "
                f"`{mne_raw.info['sfreq']:.1f} Hz`, `{len(mne_raw.annotations)}` annotation(s))."
            ),
            mo.accordion(
                {
                    f"Markers ({len(capture.markers)})": mo.ui.table(capture.markers)
                    if not capture.markers.empty
                    else mo.md("_No markers in this capture._"),
                    f"Detected Gaps ({len(capture.gaps)})": mo.ui.table(capture.gaps)
                    if not capture.gaps.empty
                    else mo.md("_No gaps detected._"),
                    f"Computed Window Features ({len(features)} rows)": mo.ui.table(
                        features.round(4)
                    )
                    if not features.empty
                    else mo.md("_No complete windows._"),
                }
            ),
        ]
    )


@app.cell
def _():
    return


if __name__ == "__main__":
    app.run()
