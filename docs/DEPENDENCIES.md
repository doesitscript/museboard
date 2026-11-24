# Dependency mapping

The source of every version constraint is the inspected UnderCover manifests,
not a new latest-version selection. Root locks record MuseBoard's resolution.

- Default Python runtime: FastAPI, Uvicorn, HTTPX, python-dotenv.
- Default Python development: pytest, pytest-cov, Ruff; Pyright comes from npm.
- Optional `undercover-reference` Python group: every remaining dependency in
  UnderCover's runtime and server groups, including its AI/model SDKs, notebook,
  plotting, PostgreSQL and AWS packages. Install only for a justified feature:
  `uv sync --locked --group undercover-reference`. It is not needed for this scaffold.
- npm dependencies/devDependencies: source React/router, Vite/TypeScript,
  lint/format/type/test tools and Lefthook, retained at source constraints.
- SQLite: Python standard library; no extra package or existing database copied.
- Native Muse SDK: vendor archives/frameworks remain referenced through
  [the resource index](../RESOURCE-INDEX.md); no pip/npm replacement was inferred.

Original manifests and lockfiles:
[Python](reference/undercover/pyproject.toml),
[uv lock](reference/undercover/uv.lock),
[npm](reference/undercover/package.json),
[npm lock](reference/undercover/package-lock.json).
Default setup does not install the optional Python group, download Playwright
browsers, activate Git hooks, create databases or start services.
