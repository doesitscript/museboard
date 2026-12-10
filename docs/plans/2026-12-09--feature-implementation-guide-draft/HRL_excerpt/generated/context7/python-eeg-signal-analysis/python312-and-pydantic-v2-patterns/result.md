---
title: "Python 3.12 & Pydantic v2 Patterns Used in MuseBoard Analysis"
technology: python-eeg-signal-analysis
document_type: generated-context7
status: reviewed
authority: generated
source_type: context7
context7_library_id: "/python/cpython/v3.12.16"
source_version: "python 3.12.12 / pydantic 2.14.4"
retrieved_at: "2026-12-09"
last_reviewed_at: "2026-12-09"
topic: "Python 3.12 classes, decorators, Protocol, frozen dataclasses, generators, pydoc, and Pydantic v2 strict models"
tags:
  - python
  - python312
  - pydantic
  - protocol
  - dataclass
  - generators
  - pydoc
  - context7
---

# Retrieval Objective

Document the core Python 3.12 and Pydantic v2 language constructs used in MuseBoard's blink-sync and stored-session analysis modules (`backend/analysis/spike_candidates.py`, `backend/analysis/algorithms.py`, `backend/analysis/source.py`, `backend/visualization/sync_anchors.py`) so learners can inspect and review every piece cleanly.

# Selected Libraries

- `/python/cpython/v3.12.16` (MuseBoard runs Python `3.12.12`, pinned `>=3.12,<3.13`)
- `/pydantic/pydantic/v2.14.1` (MuseBoard runs Pydantic `2.14.4`)

# Retrieved Documentation

## 1. Classes, Instance Methods, and Dot Notation (`BlinkSpikeCandidates.run`)

From `/python/cpython/v3.12.16` (`Doc/tutorial/classes.rst`, `Doc/howto/descriptor.rst`, `Doc/library/functions.rst`):

- **Why `ClassName.method` is NOT a file extension:** In Python, `BlinkSpikeCandidates` is a class and `.run` is the method defined inside it.
- **Class access vs. instance access:**
  - `BlinkSpikeCandidates.run` returns the plain function object (`<function BlinkSpikeCandidates.run>`).
  - `algo = BlinkSpikeCandidates(); algo.run` invokes descriptor `__get__` and returns a **bound method** (`<bound method BlinkSpikeCandidates.run of ...>`) that automatically passes `algo` as `self` when you call `algo.run(source)`.
- **`@classmethod`:** Receives the class (`cls`) instead of an instance (`self`) as its first implicit argument — used in MuseBoard's `AcquisitionService.from_environment(...)`.

```python
class BlinkSpikeCandidates:
    def run(self, source):
        return f"analyzing {source}"

algo = BlinkSpikeCandidates()
print(BlinkSpikeCandidates.run)  # function object
print(algo.run)                  # bound method
print(algo.run("capture-1"))     # calls run(algo, "capture-1")
```

## 2. Function/Class Decorators (`@register_algorithm`)

From `/python/cpython/v3.12.16` (`Doc/library/functions.rst`):

- `@decorator` syntax wraps or registers the class/function immediately when Python executes its definition at module import time.
- In MuseBoard:
  - `backend/analysis/spike_candidates.py` decorates `class BlinkSpikeCandidates:` with `@register_algorithm`.
  - `backend/analysis/api.py` runs `from backend.analysis import spike_candidates as _spike_candidates` so importing the router triggers registration into `_registry` in `backend/analysis/algorithms.py`.

## 3. Structural Subtyping with `typing.Protocol`

From `/python/cpython/v3.12.16` (`Doc/library/typing.rst`):

- `Protocol` enables **static duck-typing** (PEP 544): a class satisfies a `Protocol` purely by implementing the expected attributes and methods, without needing to inherit from a base class.
- Used in MuseBoard (`backend/analysis/algorithms.py`):
  ```python
  class StoredSessionAlgorithm(Protocol):
      descriptor: AlgorithmDescriptor
      def run(self, source: AnalysisSource) -> BaseModel: ...
  ```
- **`@runtime_checkable` caveats (Python 3.12):**
  - `isinstance(obj, Proto)` only checks attribute/method **presence**, not type signatures, and is slower than normal `isinstance()`.
  - Changed in Python 3.12: `runtime_checkable` uses `inspect.getattr_static()` and freezes protocol members at class creation time.

## 4. Immutable Data Holders (`@dataclass(frozen=True)`)

From `/python/cpython/v3.12.16` (`Doc/library/dataclasses.rst`):

- `@dataclass(frozen=True)` generates `__init__`, `__repr__`, `__eq__`, and raises `FrozenInstanceError` if code attempts to reassign or delete fields (`__setattr__` / `__delattr__`).
- Used in MuseBoard's `AnalysisSource` (`backend/analysis/source.py`) so the validated source metadata and SHA-256 fingerprints cannot be accidentally mutated mid-run.
- When `eq=True` (default) and `frozen=True`, `@dataclass` also generates `__hash__()`.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class WindowSpec:
    sample_rate_hz: float
    window_sec: float = 2.5

spec = WindowSpec(256.0)
# spec.window_sec = 3.0 -> raises dataclasses.FrozenInstanceError
```

## 5. Generators, `yield`, and `Iterator[T]`

From `/python/cpython/v3.12.16` (`Doc/library/typing.rst`, `Doc/howto/functional.rst`, `Doc/tutorial/classes.rst`, `Doc/whatsnew/3.3.rst`):

- A function containing `yield` is a **generator function**. Calling it returns a lazy generator iterator rather than computing all items upfront.
- Each `next()` (or `for row in source.samples():` iteration) resumes from the last `yield` until `StopIteration`.
- `yield from iterable` delegates iteration to an inner iterable (`for item in iterable: yield item`).
- Used in MuseBoard (`backend/analysis/source.py`): `def samples(self) -> Iterator[SampleRow]:` streams `samples.ndjson` row-by-row instead of loading up to `1,000,000` sample dicts into memory at once.

```python
from collections.abc import Iterator

def stream_values(items: list[float]) -> Iterator[float]:
    for val in items:
        yield val
```

## 6. Pydantic v2 Strict Frozen Models (`BaseModel`, `ConfigDict`, `FiniteFloat`)

From `/pydantic/pydantic/v2.14.1` (`docs/errors/validation_errors.md`, `docs/concepts/json.md`, `docs/concepts/serialization.md`, `docs/api/standard_library_types.md`, `docs/concepts/fields.md`):

- **`model_config = ConfigDict(frozen=True, extra="forbid")`** (used in `StrictFrozenModel` in `backend/visualization/contracts.py` and models in `backend/analysis/algorithms.py`):
  - `frozen=True`: mutating/deleting fields raises `ValidationError` (`'frozen_instance'`).
  - `extra="forbid"`: passing undeclared keys raises `ValidationError` (`'extra_forbidden'`).
- **Numeric & enum constraints:**
  - `Field(ge=0)` / `Field(gt=0)`: raises `'greater_than'` / `'greater_than_equal'` when out of bounds.
  - `FiniteFloat`: Pydantic alias (`Annotated[float, AllowInfNan(allow_inf_nan=False)]`) rejecting `NaN` and `±inf` (critical so JSON serialization never emits invalid `NaN`/`Infinity`).
  - `Literal[False]` / `Literal["implementation_pending", "complete"]`: restricts a field to exact constant values (enforcing `confirmed: Literal[False] = False` on `BlinkCandidate`).
- **JSON round-tripping:**
  - `model.model_dump_json()` serializes validated models to JSON strings (used in `algorithm_reports.py` to hash canonical report content and write atomic JSON files).
  - `Model.model_validate_json(raw)` parses & validates JSON bytes/strings directly.

## 7. Built-In Command-Line Help (`pydoc`)

From `/python/cpython/v3.12.16` (`Doc/library/pydoc.rst`):

- `python -m pydoc <dotted.name>` prints man-page style documentation for any module, class, method, or function (or pass a filesystem path containing `/`).
- `python -m pydoc -k <keyword>` searches module synopsis lines.
- `python -m pydoc -b` starts a local web browser documentation server covering every installed package in the active environment (Python stdlib, NumPy, SciPy, Pydantic, and MuseBoard's own `backend.*`).

## 8. CLI & Online Documentation Lookup Table

Run CLI commands from `/Users/joshc/develop/museboard-doe-83`:

| Topic | CLI Command | Official Online Documentation |
| --- | --- | --- |
| Classes & methods | `uv run python -m pydoc backend.analysis.spike_candidates.BlinkSpikeCandidates` | https://docs.python.org/3.12/tutorial/classes.html |
| `typing.Protocol` | `uv run python -m pydoc typing.Protocol` | https://docs.python.org/3.12/library/typing.html#typing.Protocol |
| `dataclasses.dataclass` | `uv run python -m pydoc dataclasses.dataclass` | https://docs.python.org/3.12/library/dataclasses.html#dataclasses.dataclass |
| Generators & iterators | `uv run python -m pydoc collections.abc.Iterator` | https://docs.python.org/3.12/howto/functional.html#generators |
| `pydoc` tool | `uv run python -m pydoc pydoc` | https://docs.python.org/3.12/library/pydoc.html |
| Pydantic `BaseModel` & `ConfigDict` | `uv run python -m pydoc pydantic.ConfigDict` | https://docs.pydantic.dev/latest/api/config/ |
| Pydantic `Field` & `FiniteFloat` | `uv run python -m pydoc pydantic.FiniteFloat` | https://docs.pydantic.dev/latest/api/types/#pydantic.types.FiniteFloat |
| Pydantic JSON methods | `uv run python -m pydoc pydantic.BaseModel.model_dump_json` | https://docs.pydantic.dev/latest/concepts/json/ |
