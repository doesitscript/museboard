import marimo

__generated_with = "0.26.1"
app = marimo.App(width="medium")


@app.cell
def _():
    import sys
    from pathlib import Path

    import marimo as mo
    import plotly.graph_objects as go

    lab_root = Path(__file__).resolve().parents[1]
    if str(lab_root) not in sys.path:
        sys.path.insert(0, str(lab_root))

    import loader

    return go, loader, mo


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
        value="__synthetic__",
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
            mo.md("# MuseBoard Channel Comparison — L/R Asymmetry & Marker-Grouped PSD"),
            mo.md(
                "Compare left vs. right frontal activity (`AF7` vs. `AF8`) with strict gap "
                "omission, and overlay gap-free mean Welch PSD curves across two marker labels "
                "(e.g., `alpha_burst` vs. `baseline (unmarked)`)."
            ),
            mo.callout(mo.md(root_note), kind="info"),
            mo.hstack([source_selector, max_samples_slider], justify="start"),
        ]
    )
    return data_root, max_samples_slider, source_selector


@app.cell
def _(data_root, loader, max_samples_slider, source_selector):
    if source_selector.value == "__synthetic__" or data_root is None:
        capture = loader.make_synthetic_capture()
    else:
        capture = loader.load_capture(
            data_root,
            source_selector.value,
            max_samples=int(max_samples_slider.value),
        )
    return (capture,)


@app.cell
def _(capture, loader, mo):
    bandpass_toggle = mo.ui.checkbox(value=True, label="Bandpass filter (1–45 Hz)")
    window_slider = mo.ui.slider(
        start=0.5,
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
    asym_metric = mo.ui.dropdown(
        options={
            "Log ratio: ln(AF8) - ln(AF7)": "log",
            "Normalized diff: (AF8 - AF7) / (AF8 + AF7)": "norm",
        },
        value="log",
        label="Asymmetry metric",
    )

    group_labels = loader.list_marker_group_labels(capture)
    default_a = group_labels[0]
    default_b = (
        loader.BASELINE_LABEL
        if loader.BASELINE_LABEL in group_labels and default_a != loader.BASELINE_LABEL
        else group_labels[-1]
    )
    psd_channel_picker = mo.ui.dropdown(
        options=list(capture.channels),
        value="AF7" if "AF7" in capture.channels else capture.channels[0],
        label="PSD Channel",
    )
    group_a_picker = mo.ui.dropdown(
        options=group_labels,
        value=default_a,
        label="PSD Group A",
    )
    group_b_picker = mo.ui.dropdown(
        options=group_labels,
        value=default_b,
        label="PSD Group B",
    )
    log_psd_toggle = mo.ui.checkbox(value=False, label="Log Y-axis on PSD")

    mo.vstack(
        [
            mo.md(
                f"### Loaded: {capture.label}\n"
                f"- Samples: `{len(capture.samples):,}` "
                f"| Est. rate: `{capture.sample_rate_hz:.1f} Hz` "
                f"| Markers: `{len(capture.markers)}` | Detected gaps: `{len(capture.gaps)}`"
            ),
            mo.hstack([bandpass_toggle, asym_metric, window_slider, hop_slider], justify="start"),
            mo.hstack(
                [psd_channel_picker, group_a_picker, group_b_picker, log_psd_toggle],
                justify="start",
            ),
        ]
    )
    return (
        asym_metric,
        bandpass_toggle,
        group_a_picker,
        group_b_picker,
        hop_slider,
        log_psd_toggle,
        psd_channel_picker,
        window_slider,
    )


@app.cell
def _(
    asym_metric,
    bandpass_toggle,
    capture,
    go,
    group_a_picker,
    group_b_picker,
    hop_slider,
    loader,
    log_psd_toggle,
    mo,
    psd_channel_picker,
    window_slider,
):
    # 1. Left vs. Right frontal asymmetry (AF7 vs. AF8) with gap omission
    asym_df = loader.compute_lr_asymmetry(
        capture,
        left_channel="AF7",
        right_channel="AF8",
        window_sec=float(window_slider.value),
        hop_sec=float(hop_slider.value),
        apply_bandpass=bool(bandpass_toggle.value),
    )

    alpha_col = "alpha_log_asym" if asym_metric.value == "log" else "alpha_norm_diff"
    beta_col = "beta_log_asym" if asym_metric.value == "log" else "beta_norm_diff"
    y_label = (
        "ln(AF8) - ln(AF7)  [+ = Right > Left]"
        if asym_metric.value == "log"
        else "(AF8 - AF7) / (AF8 + AF7)  [+ = Right > Left]"
    )

    asym_fig = go.Figure()
    if not asym_df.empty:
        asym_fig.add_trace(
            go.Scatter(
                x=asym_df["window_center_sec"],
                y=asym_df[alpha_col],
                mode="lines+markers",
                name="Alpha (8–12 Hz) asymmetry",
                marker={"size": 4},
            )
        )
        asym_fig.add_trace(
            go.Scatter(
                x=asym_df["window_center_sec"],
                y=asym_df[beta_col],
                mode="lines+markers",
                name="Beta (13–30 Hz) asymmetry",
                marker={"size": 4},
            )
        )
    asym_fig.add_hline(y=0.0, line_dash="dash", line_color="#64748b", line_width=1)
    for _, gap in capture.gaps.iterrows():
        asym_fig.add_vrect(
            x0=gap["start_sec"],
            x1=gap["end_sec"],
            fillcolor="rgba(220, 38, 38, 0.18)",
            line_width=0,
            annotation_text=f"GAP ({gap['duration_sec']:.2f}s)",
            annotation_position="top left",
        )
    for _, m in capture.markers.iterrows():
        asym_fig.add_vline(
            x=m["at_seconds"],
            line_dash="dot",
            line_color="#2563eb",
            annotation_text=f"{m['kind']}: {m['label']}",
            annotation_position="top right",
        )
    asym_fig.update_layout(
        title="Frontal L/R Asymmetry — AF7 (Left) vs. AF8 (Right) (gap-spanning windows omitted)",
        xaxis_title="Window center (sec)",
        yaxis_title=y_label,
        height=340,
        margin={"l": 60, "r": 20, "t": 45, "b": 40},
    )

    # 2. Marker-grouped Welch PSD overlay
    ch = psd_channel_picker.value
    win_sec = float(window_slider.value)
    bin_hz = 1.0 / win_sec

    freqs_a, psd_a, n_a = loader.compute_marker_grouped_psd(
        capture,
        ch,
        group_a_picker.value,
        window_sec=win_sec,
        apply_bandpass=bool(bandpass_toggle.value),
    )
    freqs_b, psd_b, n_b = loader.compute_marker_grouped_psd(
        capture,
        ch,
        group_b_picker.value,
        window_sec=win_sec,
        apply_bandpass=bool(bandpass_toggle.value),
    )

    psd_fig = go.Figure()
    if len(freqs_a) > 0:
        mask_a = freqs_a <= 50.0
        psd_fig.add_trace(
            go.Scatter(
                x=freqs_a[mask_a],
                y=psd_a[mask_a],
                mode="lines",
                name=f"A: {group_a_picker.value} ({n_a} seg)",
                line={"width": 2.2},
            )
        )
    if len(freqs_b) > 0:
        mask_b = freqs_b <= 50.0
        psd_fig.add_trace(
            go.Scatter(
                x=freqs_b[mask_b],
                y=psd_b[mask_b],
                mode="lines",
                name=f"B: {group_b_picker.value} ({n_b} seg)",
                line={"width": 2.2, "dash": "dash"},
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
        title=(
            f"Marker-Grouped Mean Welch PSD — {ch} "
            f"(window={win_sec:.2f}s -> Δf = {bin_hz:.2f} Hz/bin)"
        ),
        xaxis_title="Frequency (Hz)",
        yaxis_title="Power (µV²/Hz)",
        yaxis_type="log" if log_psd_toggle.value else "linear",
        height=340,
        margin={"l": 60, "r": 20, "t": 45, "b": 40},
    )

    mo.vstack([mo.ui.plotly(asym_fig), mo.ui.plotly(psd_fig)])
    return (asym_df,)


@app.cell
def _(asym_df, capture, loader, mo):
    intervals_df = loader.extract_marker_intervals(capture)
    mo.vstack(
        [
            mo.md("### Inspection Tables"),
            mo.accordion(
                {
                    f"L/R Asymmetry Windows ({len(asym_df)} rows)": mo.ui.table(asym_df.round(4))
                    if not asym_df.empty
                    else mo.md("_No complete windows (or AF7/AF8 unavailable)._"),
                    f"Resolved Marker Intervals ({len(intervals_df)})": mo.ui.table(
                        intervals_df.round(3)
                    )
                    if not intervals_df.empty
                    else mo.md("_No markers in this capture._"),
                    f"Detected Gaps ({len(capture.gaps)})": mo.ui.table(capture.gaps.round(4))
                    if not capture.gaps.empty
                    else mo.md("_No gaps detected._"),
                }
            ),
        ]
    )
    return


if __name__ == "__main__":
    app.run()
