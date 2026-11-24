# Code standards

These standards govern first-party MuseBoard code. Source provenance is recorded
in [the foundation report](FOUNDATION-IMPORT.md).

1. Keep modules small, concrete and easy to explain. Each module/function has one job.
2. Use `uv run` for Python commands. TypeScript uses strict mode and no `any`.
3. Prefer precise types and validated models over untyped dictionaries, casts
   or suppressed type errors. Explain unfamiliar logic with useful nearby comments.
4. Use framework-supported patterns before custom machinery. Check documentation
   for the installed version before relying on its API.
5. Centralize frontend API calls in `frontend/src/api.ts` when implemented;
   define each base URL/path once. Other modules must not create parallel clients.
6. Backend owns validation, persistence and invariants. UI checks do not replace
   server validation. Isolate native SDK acquisition from HTTP and database code.
7. Put shared helpers in their own module. Do not import helpers from test files
   or reach into another module's implementation. Avoid circular imports.
8. Configuration comes from documented environment settings. Never hard-code
   secrets, lab-only hostnames or model aliases in application logic.
9. Add meaningful tests with application behavior; tests use simulated hardware,
   HTTP transports and model stubs. No real headband or paid model in automated tests.
10. Keep the inherited 80% Python/TypeScript coverage targets for application code.
    An empty scaffold has no coverage claim. Do not lower targets to get a green run.
11. Keep vendor code and reference snapshots separate from first-party code.
12. Future AI tools and orchestration have distinct modules; instructions describe
    goals and constraints. Required order and invariants belong in ordinary code.
13. Give implemented API operations stable `operation_id` values and short
    docstrings. Model optional inputs when domain semantics require them.

User-deferred live checks may keep a per-comment `sonarjs/todo-tag` exception
referencing TODO N18, following the existing EegPanel precedent. Keep all other
checks enabled; a TODO records missing live evidence rather than a test pass.

14. Keep related capability files recognizably grouped. Name related work and
    provenance in nearby comments/docstrings, and link one short run/verification
    guide; external work needs its URL/revision and a clear adaptation status.

Use [the capability map](CAPABILITY-MAP.md) for cross-folder relationships,
origin classifications and replacement boundaries. Update the map with the code;
do not imply research-only resources supplied an implemented feature.
