# Understanding MuseBoard's architecture and database choices

## The concise answer

MuseBoard already has a web framework: **FastAPI**, with **React** for the screen.
It stores metadata in **SQLite**, using Python's built-in `sqlite3` library.
You do not need to choose Flask to start storing data; storage already exists.

Your developer's advice raises a useful question: **where do the screen, application
rules, and storage responsibilities belong as the project grows?** MVC is relevant
to Python as well as Java. The next step is to review those responsibilities and
storage requirements before choosing another tool.

## Translate the vocabulary

| Term                       | Plain meaning                                                                    | MuseBoard today                                                                      |
| -------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Framework                  | A structure and tools for building an application                                | FastAPI handles backend web requests; React builds the interface                     |
| MVC: Model–View–Controller | Separate data/rules, presentation, and request handling                          | Useful comparison for our existing layers; not an exact description of the whole app |
| MVVM: Model–View–ViewModel | Separate data/rules, presentation, and presentation state/actions                | Possibly the other term your developer meant; their exact wording is unknown         |
| Database engine            | Software that stores and retrieves records                                       | SQLite, pronounced “S-Q-L-ite”                                                       |
| Schema                     | The structure of stored data: tables, fields and constraints                     | SQL tables plus structured JSON metadata                                             |
| ORM                        | Object-relational mapper: translates between Python objects and database records | No SQLAlchemy/SQLModel ORM is declared or used in the inspected stores               |
| Migration                  | A repeatable upgrade from one stored-data structure to another                   | Table initialization exists; a versioned schema migration system was not found       |

MVC and MVVM are design patterns, not frameworks you must install. A “model” in
this conversation means application data and rules; it does not mean an AI model.
Pydantic models validate and describe data, but do not save it automatically.

## Where those responsibilities already live

The existing structure is best described as a **React frontend and layered FastAPI
backend**, grouped by capability. Here is a rough MVC comparison:

| Responsibility           | Existing example                                           | What it does                                                              |
| ------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| View                     | [CapturePanel.tsx](../../../frontend/src/CapturePanel.tsx) | Displays capture controls and saved observations                          |
| Controller-like boundary | [capture/api.py](../../../backend/capture/api.py)          | Accepts HTTP requests and passes validated inputs to backend operations   |
| Application rules        | [capture/manager.py](../../../backend/capture/manager.py)  | Coordinates recording, marker edits and recovery                          |
| Data contracts           | [capture/models.py](../../../backend/capture/models.py)    | Defines captures, marker inputs, original timestamps and revision history |
| Storage access           | [capture/store.py](../../../backend/capture/store.py)      | Reads and writes SQLite records through parameterized SQL                 |
| Signal-file writing      | [capture/writer.py](../../../backend/capture/writer.py)    | Saves EEG through a bounded queue and dedicated writer thread             |

For example, editing a saved marker follows this path:

```text
React screen → PATCH /api/captures/{capture_id}/markers/{marker_id}
             → CaptureManager.edit_marker → CaptureStore → SQLite
             ← saved marker returned to the screen
```

The manager handles the edit and preservation rules; the store handles SQL.
This is a useful separation already. Calling it MVC does not by itself prove
the implementation is correct, and renaming folders would not improve it.

## What is stored, and what deserves review

[CaptureStore](../../../backend/capture/store.py) creates `captures`, `markers`
and `sample_blocks` tables. Capture and marker records contain JSON metadata;
selected identifiers and sample-file offsets have separate SQL columns/indexes.
[RunStore](../../../backend/acquisition/store.py) persists run summaries, and
[ExperimentStore](../../../backend/visualization/experiment_store.py) persists
visualization experiment records. Raw EEG goes into local `samples.ndjson` files,
not the capture metadata tables. Default locations are documented in
[PROCESS.md](../../PROCESS.md): `data/museboard.sqlite` and ignored `recordings/`.

This design is workable for local capture and reopening records. Questions to
research before extending it include:

- **Searching:** which labels, dates or other fields must be filtered across recordings?
  JSON storage is not inherently wrong, but frequently queried fields may need
  dedicated columns or appropriate indexes, justified by actual queries.
- **Changing existing data:** `CREATE TABLE IF NOT EXISTS` creates missing tables;
  it does not upgrade an existing table when its definition changes. The existing
  `Capture.schema_version` describes a record format, not a database migration history.
  Moving the database from a legacy path is also a different operation.
- **Consistency and recovery:** SQLite transactions protect database operations;
  they do not make a database write and an EEG-file write one atomic operation.
  Preserve existing recovery behavior and investigate failure cases.

These are review needs, not evidence that current recordings are broken. This
discussion inspected source only; it did not exercise the application or benchmark queries.

## Do we need another framework?

**Recommendation: keep FastAPI, React and SQLite while researching the persistence
layer.** Do not add Flask alongside FastAPI for this purpose. Flask is another web
framework; it does not include a database abstraction layer by default.
[Flask's design documentation](https://flask.palletsprojects.com/en/stable/design/)
explains that boundary. FastAPI also lets us choose our database library freely.
[FastAPI's database guide](https://fastapi.tiangolo.com/tutorial/sql-databases/)
uses SQLModel as an example, not a requirement.

| Option to evaluate              | When it could help                                                  | Cost to consider                                                                       |
| ------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Keep `sqlite3` and explicit SQL | Queries and relationships stay small and understandable             | We own migration discipline and SQL maintenance                                        |
| SQLAlchemy Core or ORM          | Query composition or relationships become difficult to maintain     | New concepts and conversion work; an ORM is optional within SQLAlchemy                 |
| SQLModel                        | A Pydantic-style table-model API is useful                          | New dependency; existing API contracts still need careful separation and compatibility |
| Alembic                         | We choose the SQLAlchemy ecosystem and need ordered schema upgrades | Migration setup and reviewed scripts; not a replacement for application rules          |

[SQLAlchemy's overview](https://docs.sqlalchemy.org/intro.html) distinguishes Core
from the ORM. [Alembic's tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)
explains its migration environment. None of these tools is selected by this document.
An ORM would not automatically fix schema design, data history or file recovery.

## A reply you can use with your developer

> “I checked: MuseBoard uses React and FastAPI, with SQLite accessed through Python's
> sqlite3. We already separate the screen, API routes, application logic and storage.
> I understand your MVC question as asking whether those responsibilities are clear.
> I'm reviewing our data structure, queries and schema upgrades before deciding
> whether SQLAlchemy or SQLModel would help. Were you mainly concerned about that
> separation, database relationships, or safely changing existing stored data?”

Your developer's experience is useful here. Asking them to walk through one
existing operation with you will make their advice concrete, even if the tools
they last used differ from this project's stack.

Next: use [PLAN.md](PLAN.md) to turn that conversation into a bounded decision.
New context-note requirements belong to the existing
[recording and daily context notes design](../2026-12-08--recording-and-daily-context-notes/PLAN.md),
which remains a proposal rather than an implemented database feature.
