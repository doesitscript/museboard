# ruff: noqa: PLR0912, PLR0915, C901, S101, PLR2004
"""TODO N18: evaluate every trial against unchanged §6 gates, never a median trial.

Reports failures and invalid-rate baselines separately. Exits nonzero unless all
required trials and gates pass. This is author measurement evidence, not reviewer
acceptance. Timing sources and full distributions remain in the input receipt.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

MIB = 1024 * 1024


def evaluate(receipt: dict) -> dict[str, list[str]]:
    passed: list[str] = []
    failed: list[str] = []
    inconclusive: list[str] = []
    if not receipt.get("full_duration"):
        inconclusive.append("Short duration: smoke evidence only")
    rows = receipt["results"]
    if receipt.get("measurement_schema_version") != 2:
        inconclusive.append(
            "Legacy evidence lacks validated factory/harness/accounting provenance"
        )
        return {"passed": passed, "failed": failed, "inconclusive": inconclusive}
    if len(rows) != 27:
        inconclusive.append(f"Expected 27 trials; found {len(rows)}")
    expected_trials = {
        (kind, profile, readers, en, trial)
        for kind, profile, readers, en in (
            [("service", p, 8, en) for p in ("A", "B") for en in (0, 1)]
            + [("direct", "B", n, 1) for n in (0, 2, 8)]
            + [("memory", "B", 8, en) for en in (0, 1)]
        )
        for trial in range(3)
    }
    actual_trials = {
        (
            r["kind"],
            r["profile"],
            r.get("subscribers", 8),
            int(r.get("enabled", 1)),
            r["trial"],
        )
        for r in rows
    }
    if expected_trials != actual_trials:
        inconclusive.append("Missing or unexpected trial dimensions")
    for row in rows:
        label = (
            f"{row['kind']} {row['profile']} "
            f"{row.get('subscribers', 8)} readers "
            f"enabled={row.get('enabled')} trial={row['trial']}"
        )
        if row.get("exit", 0):
            failed.append(f"{label}: worker exit {row['exit']}")
            continue
        if not row.get("harness_sha256") or not row.get("factory_preflight"):
            inconclusive.append(
                f"{label}: missing harness/fixture provenance or schema preflight"
            )
        if row["kind"] == "direct":
            if row["counts"] != row["target_counts"] or row.get(
                "emitted_by_deadline"
            ) != row.get("scheduled_counts"):
                inconclusive.append(f"{label}: target input rates not sustained")
            timing = row["latency"]
            destination = (
                passed
                if timing.get("p99_us", float("inf")) <= 250
                and timing.get("p99.9_us", float("inf")) <= 1000
                else failed
            )
            destination.append(
                f"{label}: callback p99={timing.get('p99_us')} us "
                f"p99.9={timing.get('p99.9_us')} us"
            )
        if "close_sec" in row and row.get("enabled", True):
            (passed if row["close_sec"] <= 1 else failed).append(
                f"{label}: close={row['close_sec']} s"
            )
    for profile in ("A", "B"):
        for trial in range(3):
            pair = [
                next(
                    (
                        r
                        for r in rows
                        if r["kind"] == "service"
                        and r["profile"] == profile
                        and r["trial"] == trial
                        and r.get("enabled") == enabled
                        and not r.get("exit")
                    ),
                    None,
                )
                for enabled in (False, True)
            ]
            if any(r is None for r in pair):
                inconclusive.append(f"service {profile} trial {trial}: missing pair")
                continue
            base, enabled = pair
            assert base is not None
            assert enabled is not None
            label = f"service {profile} trial {trial}"
            expected = 256 * (base["warmup_sec"] + base["measure_sec"])
            disc_expected = (10128 if profile == "B" else 128) * (
                base["warmup_sec"] + base["measure_sec"]
            )
            for row in pair:
                assert row is not None
                if (
                    row["primary_count"] != expected
                    or row["stream_counts"].get("discontinuities") != disc_expected
                    or row.get("emitted_by_deadline") != row.get("scheduled_counts")
                    or row.get("service_processed_by_deadline")
                    != row.get("scheduled_counts")
                ):
                    inconclusive.append(
                        f"{label} enabled={row['enabled']}: overloaded schedule; "
                        f"primary={row['primary_count']}/{expected}, "
                        f"discontinuities={row['stream_counts'].get('discontinuities')}"
                        f"/{disc_expected}, lag={row['max_schedule_lag_sec']} s"
                    )
            same_input = base.get("stimulus_sha256") == enabled.get(
                "stimulus_sha256"
            ) and all(
                r.get("emitted_counts") == r.get("scheduled_counts")
                and r.get("service_processed_counts") == r.get("scheduled_counts")
                and r.get("persisted_counts") == r.get("scheduled_counts")
                and r.get("emitted_primary_sha256") == r.get("expected_primary_sha256")
                for r in (base, enabled)
            )
            if not same_input:
                failed.append(
                    f"{label}: deterministic input mismatch or unfinished input"
                )
            parity = all(
                base[k] == enabled[k]
                for k in (
                    "primary_count",
                    "primary_sha256",
                    "capture_status",
                    "capture_sample_count",
                    "incomplete",
                    "stream_counts",
                    "run_status",
                )
            )
            (passed if parity and same_input else failed).append(
                f"{label}: capture count/digest/completeness/stream parity={parity}"
            )
            for row in pair:
                assert row is not None
                errors = sum(row["analytics"].values()) + sum(
                    row["observer_errors"].values()
                )
                if errors or row["incomplete"] or row["run_status"] != "passed":
                    (inconclusive if not row["enabled"] else failed).append(
                        f"{label} enabled={row['enabled']}: "
                        "errors/drops or incomplete capture"
                    )
            delta = enabled["latency"]["p99_us"] - base["latency"]["p99_us"]
            rate_ok = all(
                r.get("emitted_by_deadline") == r.get("scheduled_counts")
                and r.get("service_processed_by_deadline") == r.get("scheduled_counts")
                for r in (base, enabled)
            )
            (
                inconclusive if not rate_ok else passed if delta <= 1000 else failed
            ).append(f"{label}: added service p99={delta} us")
            rss = enabled["rss_bytes"] - base["rss_bytes"]
            (passed if rss <= 128 * MIB else failed).append(
                f"{label}: process RSS delta={rss} B"
            )
    for trial in range(3):
        pair = [
            next(
                (
                    r
                    for r in rows
                    if r["kind"] == "memory"
                    and r["trial"] == trial
                    and r.get("enabled") == en
                    and not r.get("exit")
                ),
                None,
            )
            for en in (False, True)
        ]
        base, enabled = pair
        if base is None or enabled is None:
            inconclusive.append(f"memory trial {trial}: missing pair")
            continue
        metrics = {
            "retained_heap_bytes": (
                enabled["retained_heap_bytes"] - base["retained_heap_bytes"],
                64 * MIB,
            ),
            "rss_bytes": (enabled["rss_bytes"] - base["rss_bytes"], 128 * MIB),
            "tail_growth_bytes": (enabled["tail_growth_bytes"], MIB),
        }
        for name, (value, bound) in metrics.items():
            (passed if value is not None and value <= bound else failed).append(
                f"memory trial {trial}: {name}={value} B <= {bound} B"
            )
        churn = enabled["churn_heap_bytes"]
        growth = len(churn) != 10 or all(
            b > a for a, b in zip(churn, churn[1:], strict=False)
        )
        (failed if growth else passed).append(
            f"memory trial {trial}: monotonic churn growth={growth}; {churn}"
        )
    return {"passed": passed, "failed": failed, "inconclusive": inconclusive}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    args = parser.parse_args()
    result = evaluate(json.loads(args.input.read_text()))
    output = args.input.with_name("gate-results.json")
    output.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
    raise SystemExit(1 if result["failed"] or result["inconclusive"] else 0)


if __name__ == "__main__":
    main()
