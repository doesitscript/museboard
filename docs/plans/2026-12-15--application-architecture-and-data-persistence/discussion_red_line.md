# Follow-up: participants, databases and Python tools

December 15, 2026. Discussion only; no database or application changes are implemented here.

## Your synopsis, clarified

You explained that you, Josh, have collected your own recordings so far, and
that another person, **helaman**, is ready to participate. Your developer advised
that introducing other users is a key point at which database design becomes
important.

**I agree with that milestone, with one correction: a database can be useful
before other people join, and MuseBoard already uses one.** Adding another
participant makes explicit ownership and separation of recordings more important.
It does not mark the first need for SQL or automatically require a new framework.

A more precise version of the takeaway is:

> “MuseBoard already uses SQLite and SQL to store recording metadata. Before
> collecting another person's recordings, we should design how each recording
> identifies its participant, how existing recordings are handled, and how the
> records can be retrieved without mixing people up. We can then decide whether
> our current Python database code is sufficient or an additional library helps.”

## A participant and a user account are different things

There are three roles to distinguish:

- **Operator:** the person using the dashboard; currently that may remain you.
- **Participant:** the person whose signals are being recorded; you or helaman.
- **Account holder:** someone who signs in and receives access permissions.

One operator can record multiple participants without giving each participant
a login. If helaman also needs to sign in or see recordings independently, that
adds authentication and access-control requirements. Participant tracking alone
does not imply those features, and they are not implemented by this discussion.

## The concrete gap in this checkout

The inspected [Capture model](../../../backend/capture/models.py) identifies the
recording and acquisition run, but has no explicit participant identifier.
[CaptureStore](../../../backend/capture/store.py) already saves metadata with SQL
through Python's `sqlite3`. Consequently, the issue is **how to associate records
with people reliably**, rather than how to begin using a database.

A candidate relationship to review is:

```text
Participant → multiple recordings → each recording's markers and signal files
```

This is a proposed relationship, not an approved schema. Use a stable internal
participant ID rather than a name as the permanent link. A display name such as
`helaman` can change without changing that identity. Keep any identifying details
in private local storage, and use invented people in tests.

Do not automatically assign every historical recording to Josh. Your account of
past collection is useful context, but an explicit review should establish which
records can be attributed and leave uncertain records unassigned. Merely adding
a participant field would not verify who was wearing the headband.

## What the Python tools actually do

| Tool or term          | Role                                                                     | Decision for now                                                |
| --------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| SQL                   | Language used to query and update relational databases                   | Already used                                                    |
| SQLite                | The database engine                                                      | Keep it as the starting point for this local workflow           |
| `sqlite3`             | Python's built-in database access library                                | Already used; can support participant relationships             |
| SQLAlchemy / SQLModel | Optional database libraries that help express queries and mapped records | Evaluate if the actual requirements justify them                |
| FastAPI               | The backend web framework                                                | Already used; adding participants does not require replacing it |
| Muse SDK              | Tools for communicating with the headband                                | Separate from participant storage                               |

“Database library” or “ORM” is the more useful term here than “SDK.” FastAPI does
not mandate an ORM; its database tutorial demonstrates SQLModel as one option.
[Official FastAPI database guide](https://fastapi.tiangolo.com/tutorial/sql-databases/).

## My suggested next step

Before collecting another participant's recordings in MuseBoard, review a small
participant-association design: selecting the person before recording, displaying
the saved association during review/export, correcting mistakes with history,
and upgrading old records safely. Clarify what the participant agrees to have
recorded and who may access it. Keep account/login work separate unless needed.

Then test with invented participants that recordings remain separate, survive
reopening, and preserve existing timestamps, marker revisions and signal files.
Choose database tooling against those requirements. Two participants alone do
not establish a need for a database server or an ORM rewrite.

That makes your developer's advice actionable: **this is a good moment to improve
the data model deliberately, using the database and framework already present.**
