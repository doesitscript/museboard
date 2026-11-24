# Mac compatibility, local labs and Git workflow

The shared baseline contains Ed's `upstream/main`, Josh's Mac compatibility
settings, and the saved local lab adaptations:

- `.nvmrc` selects Node `24.21.0`, which satisfies the package engine requirement.
- `package.json` pins `@playwright/test` to exactly `1.61.0`.
- `package-lock.json` records the matching Playwright packages.

Playwright `1.63.0` cannot install Chromium on macOS 12. Keep the exact pin
when integrating upstream dependency updates; regenerate the lockfile with npm
if other dependencies change.

Upstream already scopes Pyright to `backend` and `agent` in `pyproject.toml`.
No additional Pyright configuration is needed for this baseline.

Local notebook adaptations are retained in `setup/setup.ipynb`,
`setup/setup copy.ipynb`, the Week 1 Day 2 notebooks, the non-free Week 1 Day 4
and Day 5 lab notebooks, and `community_contributions/hugo_volckaert/week1day2.ipynb`.
The setup's explicit IPython dependency and the local model setting in
`labs/week1day5_product_HARNESS.md` travel with them. Existing edits to
`labs/week1day2free.ipynb` are preserved; other free labs retain upstream content.

## Project conversion skill

The project skill [openai-to-homelab-litellm](.agents/skills/openai-to-homelab-litellm/SKILL.md)
converts requested Python clients or notebooks to the gateway configuration.
Its files are shared through the baseline; product conversions stay on working
branches. Example request:

```text
Use $openai-to-homelab-litellm to convert agent/harness.py to my LiteLLM setup.
```

For annotated captured errors, read the [LiteLLM connection-output walkthrough](.agents/skills/openai-to-homelab-litellm/references/connection-output-walkthrough.md).
For a short replacement-versus-conditional outline, read [OpenRouter to LiteLLM](docs/OPENROUTER_TO_LITELLM.md).

## Branch ownership

- `upstream`: Ed's repository; fetch course updates here.
- `origin`: Josh's private repository; default push destination.
- `compatability_baseline`: upstream `main` plus Mac fixes, local labs and this note.
- `main`: the baseline plus the merged pilot and Day 5 lab notes, ready to merge into working branches.
- `week1day3-end`: the preserved completed pilot plus the baseline.
- `week1day5-end`: Ed's completed Day 5 harness plus the local `main` adaptations; continue Day 5 work here.
- `pilot-work`: the preserved earlier custom pilot and notebook work.

On `week1day3-end` and `week1day5-end`, the product agent uses `OPENAI_BASE_URL` and
`OPENAI_API_KEY` from `.env`, defaulting to `gemini-2.5-flash-lite` with an
optional `MODEL_NAME` override. Preserve this routing when integrating Ed's
future product builds. On `week1day5-end`, its model factory is in
`agent/harness.py`; the earlier `agent/main.py` has been replaced.

Update direction: `upstream/main` -> `compatability_baseline` -> `main` -> working branch.
Commit shared lab/setup adaptations on `compatability_baseline` in separate
commits, then merge through `main`. Keep backend, agent, dashboard and product
test work on working branches. Resolve conflicts by preserving the Mac pins and
local lab routing while integrating the relevant course or product changes.
Avoid a blanket `ours` or `theirs` choice; merge dependency manifests carefully
and regenerate the lockfile with npm when needed.

## Before changing branches

Commit reviewed work, or stash tracked and untracked files:

```bash
git status
git stash push -u -m "Work before course update"
```

## Update the compatible baseline

```bash
git fetch upstream
git checkout compatability_baseline
git merge --no-ff --no-commit upstream/main
```

Resolve any conflicts and retain Node `24.21.0` and exact Playwright `1.61.0`.
Retain the lab environment-variable routing and integrate upstream notebook
improvements; avoid replacing a whole notebook merely to resolve one cell.
Run this verification block after each update or merge:

```bash
nvm use
uv sync
npm install
npm run check
git status
```

Stop if installation or checks fail. When a merge is pending, stage resolved
files by name and finish with `git commit`. If already up to date, no merge
commit is needed. `git merge --abort` cancels a pending merge.

## Bring the baseline into main and your work

```bash
git checkout main
git merge --no-edit compatability_baseline
git checkout week1day3-end
git merge --no-ff --no-commit main
```

Resolve conflicts, run the verification block, and finish a pending merge with
`git commit`. Keep your product implementation when integrating course updates.

For updates specific to Ed's completed lesson, merge that upstream branch while
on your local lesson branch, then verify and commit in the same way:

```bash
git fetch upstream
git merge --no-ff --no-commit upstream/week1day3-end
```

## Save privately or restore earlier work

First publication sets the current branch to track its private counterpart:

```bash
git push -u origin HEAD
# Subsequent publications:
git push
```

To return to the earlier custom pilot and its saved unfinished files:

```bash
git checkout pilot-work
git stash apply b0341c344be59e46d0fc78e11c7af1f6b3dc9ffe
```

For a new stash, return to its original branch, inspect `git stash list`, then
apply the matching stash. Applying keeps the stash as a backup.
The original compatibility commit `a6d6a17` is tagged
`mac-compatibility-baseline` and remains in `pilot-work` history.
