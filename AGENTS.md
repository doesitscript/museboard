# MuseBoard — agent instructions

## Read before work

Read these MuseBoard documents in full before planning, implementing or advising
on the product: [SPEC](docs/SPEC.md), [TECH_STACK](docs/TECH_STACK.md),
[CODE_STANDARDS](docs/CODE_STANDARDS.md), [PROCESS](docs/PROCESS.md),
[BRAND](docs/BRAND.md), [STATUS](docs/STATUS.md) and [PLAN](docs/PLAN.md).
Read [UPCOMING_FIXES](UPCOMING_FIXES.md) for the required UnderCover import cleanup
before treating this scaffold as an accepted baseline.
Use [RESOURCE-INDEX](RESOURCE-INDEX.md) to locate SDK resources.

## Current authorization

This is a foundation scaffold. The user has authorized project standards,
dependencies and frontend/backend folders, not application implementation.
Before building the product, propose a concrete design and wait for approval.
Do not infer a database schema, features or headband compatibility from examples.

## Source and authority

These instructions adapt UnderCover's standards to MuseBoard.
`docs/reference/undercover/` is an inert source snapshot, not MuseBoard policy.
Its insurance requirements, course-day instructions, completed checklists,
model defaults, deployments and Git branches do not apply here.
[Foundation import report](docs/FOUNDATION-IMPORT.md) records the mapping.

## Boundaries

- `frontend/` is the future React interface; `backend/` is the future FastAPI service.
- `lab/` contains vendor examples, not first-party application code. Preserve it.
- `docs/from-drive/` and `docs/from-sdk-archives/` are vendor references. Read only
  the version/platform needed for the task; never mass-load vendor API pages.
- Original PDFs and downloaded SDK binary packages belong on the public share.
- Do not read or copy `.env` values, recordings or personal biosignal data into
  prompts, logs or commits. Do not copy source-project databases or eval data.
- Do not install SDK runtimes, connect to hardware, seed a database, call a paid
  model or deploy infrastructure without a request that includes that work.
- Do not commit or push unless asked. Inspect actual Git state before Git work;
  never import UnderCover's course branch policy into MuseBoard.
- Explain changes clearly for a learner, with practical comments where helpful.
- Report what was checked and what remains untested; never claim skipped checks passed.

## Optional future AI integration

If an approved feature needs model calls, use
[the project routing guide](docs/OPENROUTER_TO_LITELLM.md) and
[conversion skill](.agents/skills/openai-to-homelab-litellm/SKILL.md).
These do not authorize model calls or select a default model.
