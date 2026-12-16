"""First-party synthetic generator, promoted from the learner's test support.

Capability: teaching spike demo; see spike_demo.py and docs/CAPABILITY-MAP.md.
The historical synthetic amplitude scale is arbitrary, not calibrated Muse units.
No acquisition, file creation or random-state mutation occurs on import.
"""

import csv
import math
import random

MAX_DURATION_MS = 10_000
PADDING_MS = 500


def create_file() -> None:
    """
    Creates a csv file meant to represent one channel of simplified sample data from
    a single sensor from the muse device.
    The data itself is a dictionary of (time : output) where time is the time
    elapsed since start of file in ms
    and output is the output of the sensor on the device in mV.

    This file should be modified to fit the actual data such as storing a file which
    would have more than one sensor
    since the device measures from more than one sensor at a time.

    This file was written to have the customization of the following hardcoded in,
    but should be manipulated to
    access them externally:
    \n\t-file duration
    \n\t-number of spikes
    \n\t-mathematical baseline data function
    \n\t-mathematical spike function
    \n\t-base spike amplitude
    \n\t-max spike amplitude deviation
    \n\t-base spike duration
    \n\t-max spike duration deviation

    \n\nThis file also makes some assumptions for simplicity, including:
    \n\t-sample rate = 1000 Hz
    \n\t-spikes cannot overlap or be closer than 50ms to another spike
    \n\t-spikes are simple with one peak and have linear slope and all of the same type
    \n\t-the file does not start or end in a spike
    \n\t-the baseline sensor readings can be modeled by a mathematical function such
    as sin(t)
    """
    file_duration = 10_000
    num_spikes = 1
    vals = eval_data_fn(file_duration)
    add_spikes(num_spikes, vals)

    # TODO add correct path and naming for seed files
    with open(
        "seed files/first spike test.csv", "w", newline="", encoding="utf-8"
    ) as file:
        writer = csv.writer(file)
        writer.writerow(("time", "output"))
        writer.writerows(vals.items())


def eval_data_fn(duration: int) -> dict[int, float]:
    """Sample the baseline once per millisecond; duration excludes its endpoint."""
    if not 0 <= duration <= MAX_DURATION_MS:
        raise ValueError("duration must be between 0 and 10000 milliseconds.")

    vals = dict()
    for t in range(0, duration):
        output = round(fn_data(t), 1)
        vals[t] = output

    return vals


def eval_spike_fn(duration: int, peak: float) -> dict[int, float]:
    """
    Evaluate manually written function over time and return outputs.

    \nparam:  duration - duration of the spike in ms
    \nparam:  peak - peak of the spike in millivolts(mV)

    \nreturn: dict of each time and corresponding output
    """
    vals = dict()
    for t in range(0, duration):
        slope = 2 * peak / duration
        output = round(fn_spike((t - int(0.5 * duration)), slope, peak), 1)
        vals[t] = output

    return vals


def fn_data(t: int) -> float:
    """
    Helper method to evaluate fn at a given t.
    The desired fn should be written here manually in python.
    This is for the general data fn.

    This method does returns the float of the value, and does not check if the
    values fit in it,
    so the specified function should be determined to have acceptable outputs for
    all values of t
    prior to using them here.
    """
    return (70 * math.sin(0.07 * t) ** 3) + (3 * math.cos(3 * t))


def fn_spike(t: int, slope: float, peak: float) -> float:
    """
    Helper method to evaluate fn at a given t.
    The desired fn should be written here manually in python.
    This is for the spike fn.

    This method does returns the float of the value, and does not check if the
    values fit in it,
    so the specified function should be determined to have acceptable outputs for
    all values of t
    prior to using them here.

    \nparam: t -input value of fn. In this context, it represents time.
    \nparam: duration - duration of the spike. In this context, in milliseconds(ms)
    \nparam: peak - highest value of the spike. in this context, its in millivolts(mV)
    """
    return (-1 * slope) * abs(t) + peak


# TODO add a way to return to graph values at a random point near the end
# of a spike instead of always waiting for it to finish.
def add_spikes(
    num_spikes: int,
    data: dict[int, float],
    *,
    random_source: random.Random | None = None,
) -> None:
    """
    Inserts randomly placed simple spikes(very noticeable and mathematically modeled
    with absolute value fn)
    with small variations which can be tweaked manually in the funciton meant to
    represent blinks.
    """
    rng = random_source if random_source is not None else random
    if num_spikes == 0:
        return
    if len(data) < PADDING_MS:
        raise ValueError("File duration is too short; it should be larger than 500 ms.")

    BASE_DURATION = 40
    MAX_DURATION_DEVIATION = 5
    BASE_PEAK = 250
    MAX_PEAK_DEVIATION = 50

    insertion_pts = get_insertion_pts(
        data,
        num_spikes,
        BASE_DURATION,
        MAX_DURATION_DEVIATION,
        random_source=random_source,
    )
    spike_values: dict[int, float] = {}
    for insertion_pt in insertion_pts:
        spike = eval_spike_fn(
            rng.randint(  # noqa: S311 -- Synthetic test data, not security.
                BASE_DURATION - MAX_DURATION_DEVIATION,
                BASE_DURATION + MAX_DURATION_DEVIATION,
            ),
            rng.uniform(  # noqa: S311 -- Synthetic test data, not security.
                BASE_PEAK - MAX_PEAK_DEVIATION,
                BASE_PEAK + MAX_PEAK_DEVIATION,
            ),
        )
        for offset, value in spike.items():
            time = insertion_pt + offset
            if time not in data:
                raise ValueError(
                    "Data must have consecutive integer timestamps "
                    "across spike intervals."
                )
            spike_values[time] = value

    updated_data = {
        time: spike_values.get(time, value) for time, value in sorted(data.items())
    }
    data.clear()
    data.update(updated_data)


def get_insertion_pts(
    data: dict[int, float],
    num_spikes: int,
    base_duration: int,
    max_duration_deviation: int,
    *,
    random_source: random.Random | None = None,
) -> list[int]:
    """
    Helper function for add_spikes() to get the points to insert non-colliding
    spikes according to
    the specified spike parameters, and adds a 500ms padding to the start and end of
    the data.
    """

    if num_spikes < 0:
        raise ValueError("num_spikes cannot be negative.")
    if num_spikes == 0:
        return []
    if not data:
        raise ValueError("Cannot insert spikes into empty data.")
    if base_duration <= 0 or max_duration_deviation < 0:
        raise ValueError("Spike duration must be positive and deviation non-negative.")

    padding = PADDING_MS
    min_time = min(data)
    max_time = max(data)
    first_possible = min_time + padding
    # Reserve the longest entire pulse, not just its starting point.
    last_possible = max_time - padding - (base_duration + max_duration_deviation) + 1
    safe_distance = base_duration + max_duration_deviation + 50
    window_size = last_possible - first_possible + 1
    compressed_size = window_size - (safe_distance - 1) * (num_spikes - 1)

    if compressed_size < num_spikes:
        raise ValueError(
            f"Not enough room for {num_spikes} non-colliding spikes in the data. "
            "Try reducing num_spikes."
        )

    rng = random_source if random_source is not None else random
    compressed_pts = sorted(rng.sample(range(compressed_size), num_spikes))
    return [
        first_possible + point + index * (safe_distance - 1)
        for index, point in enumerate(compressed_pts)
    ]
