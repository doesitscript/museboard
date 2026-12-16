"""Compatibility imports for the generator now used by the teaching dashboard.

Runtime code owns the implementation in backend.analysis.signal_generator.
"""

from backend.analysis.signal_generator import (
    add_spikes,
    create_file,
    eval_data_fn,
    eval_spike_fn,
    fn_data,
    fn_spike,
    get_insertion_pts,
)

__all__ = [
    "add_spikes",
    "create_file",
    "eval_data_fn",
    "eval_spike_fn",
    "fn_data",
    "fn_spike",
    "get_insertion_pts",
]
