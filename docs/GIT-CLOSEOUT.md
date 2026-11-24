# Initial Git closeout — 2026-11-23

Private repository: <https://github.com/doesitscript/museboard>.
The user authorized committing and pushing all MuseBoard work, and explicitly
selected creation of a private GitHub repository. No version bump/tag requested.

## Included and excluded

Documentation, converted manuals/media, catalogs, vendor example text/source,
UnderCover reference snapshots and the MuseBoard foundation are versioned.
Local environments, exact bundled binary paths listed in `lab/.gitignore`,
OS/cache files and the generated staging transport manifest remain ignored.
Original PDFs and SDK packages are on the public share. Vendor/reference bytes
are preserved by `.gitattributes` so recorded checksums stay meaningful.

## Pre-commit verification

- `npm run check`: exit 0 (Ruff, Pyright, Prettier, ESLint and TypeScript).
- Authored-file staged whitespace check: exit 0.
- All 45 archived UnderCover source blobs match their recorded SHA-256 hashes.
- All 13,849 vendor documentation files match their provenance hashes.
- Offline `detect-secrets scan`: exit 0, all configured detectors enabled.
  Reviewed 23,958 entropy candidates: 8,489 provenance hashes/source commit IDs;
  8,814 generated Doxygen/Unity identifiers; 18 search-index identifiers;
  48 SDK API symbols; 6,583 HTML identifiers; 6 Windows public assembly tokens.
  No credential findings remained after review. No scanner baseline or rule
  suppressions were added. The initial online-capable scan was interrupted;
  its termination produced worker BrokenPipeError output and was not a pass.
- Lefthook was installed locally and runs `npm run check` on each commit.

The app is still a scaffold. Application tests, hardware, SDK loading, database
behavior, browser tests and deployment remain untested because no product code
has been implemented. Unrelated lab repository changes are outside this closeout.
