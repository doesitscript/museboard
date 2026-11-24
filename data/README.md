# Local application metadata

`museboard.sqlite` contains runs, recordings, markers, correction history and
sample-block indexes. This directory's contents are private local state and
ignored by Git except this README. Do not delete it as a disposable build cache.

The default replaces `.work/museboard.sqlite`: on first upgrade, the application
uses SQLite backup to copy the old database if the new destination does not
exist. It leaves the old file intact and never overwrites an existing destination.
Explicit `MUSEBOARD_DB` settings are honored, including an older custom path.

Decoded signal files live separately under `../recordings/` by default. Stop
the application before a simple filesystem backup and retain both the database
and recordings tree. Source-code/public-share mirrors exclude these private files.
See [capture usage and format](../docs/ACTIVITY-CAPTURE.md).
