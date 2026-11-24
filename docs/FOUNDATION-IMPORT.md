# UnderCover → MuseBoard foundation import

Imported 2026-11-23. Immediate source: `/Users/joshc/develop/undercover`,
commit `70ced494539293f41793b6e22b06d61252a6a581` (clean working tree at inspection).
User authority: import project standards, AI-facing documents and dependencies
into MuseBoard, creating base frontend/backend folders before application work.

## Analysis and decisions

| Source surface | MuseBoard treatment | Reason |
| --- | --- | --- |
| AGENTS.md and required docs | Active root AGENTS plus SPEC/TECH_STACK/CODE_STANDARDS/PROCESS/BRAND/STATUS/PLAN | Preserve the read-before-work contract; replace insurance/course requirements |
| Code standards and engineering review | Adapted module boundaries, shared clients, strict types, framework idioms | Reusable engineering rules |
| Plan/build/review process | Plan approval before product implementation; scoped checks and explicit Git authorization | Foundation is authorized, product build is not |
| Source status, plans, runtime prompts, context documents and output logs | Preserved as inert references | Completed UnderCover work proves nothing about MuseBoard |
| Brand | Preserved reference, MuseBoard identity undecided | Avoid silently adopting another product's identity |
| Course/Git agent guides and setup notes | Preserved reference only | Course branches and AWS lifecycle are source-specific |
| Source model-routing skill and guide | Adapted optional MuseBoard skill and guide | Preserve gateway pattern, remove source keys/branch/model assumptions |
| pyproject/package manifests and locks | Original snapshots plus active manifests/locks | Full dependency inventory remains available; heavyweight Python items opt-in |
| dashboard folder | frontend skeleton with Vite config | User requested frontend naming; no UI copied |
| backend folder | Empty namespace and test area | No insurer models, API or database copied |
| Hooks and browser setup | Explicit install commands | Avoid source prepare script's automatic browser download/hook changes |
| Source tests/coverage | Same 80% targets reserved for product code | No fabricated scaffold tests or empty-suite coverage claim |

The source README/setup scripts are not copied as active instructions.
The source AGENTS text is stored as `AGENTS.source.md` to avoid an automatic
instruction entry point inside the reference tree. The 45-file snapshot also
includes setup guidance and the original runtime prompts/context, kept inert.

No source `.env`, databases, `data/evals/`, node_modules, virtualenv, notebooks
or product code was read/copied into the foundation.

## Layout

```text
museboard/
  AGENTS.md                 active AI entry point
  README.md                 project introduction
  RESOURCE-INDEX.md         SDK and foundation navigation
  frontend/                 future React interface + tooling config
  backend/                  future FastAPI/persistence package
  e2e/                      future browser checks
  docs/                     active standards and existing SDK references
    reference/undercover/   inert source snapshot
  .agents/skills/           adapted optional model-routing workflow
  .cursor/                  thin entry rule and skill discovery symlink
  pyproject.toml / uv.lock  Python environment
  package.json / package-lock.json  JS/type/test tools
```

## Verification and limits

See [verification receipt](FOUNDATION-VERIFICATION.md) for actual command results.
No app, database, native SDK bridge, hardware session, model calls or deployment
is part of this import. Optional Python group and browser binaries need separate
validation when selected. Existing vendor docs/examples stay unchanged.

## Sources checked

- UnderCover root AGENTS, required docs, manifests, quality configs and agent guides.
- [uv dependency documentation](https://docs.astral.sh/uv/concepts/projects/dependencies/).
- Vite official repository docs through Context7 `/vitejs/vite`.
- Existing MuseBoard README, resource index and SDK catalog structure.

## Undo

The [import manifest](foundation-import-manifest.json) lists introduced files.
Remove only these files when reverting; do not remove existing docs/lab resources.
Restore README and RESOURCE-INDEX from the one-off record's `foundation-bootstrap`
backups. Delete only MuseBoard's generated `.venv` and `node_modules` if discarding
this environment. No source project changes or remote deployments were made.
