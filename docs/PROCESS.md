# Development process

## Install the foundation

```bash
nvm use
uv sync --locked
npm ci
npm run check
```

`npm ci` has no prepare hook that downloads browsers or changes Git hooks.
`npm run hooks:install` installs Lefthook explicitly for this checkout.
Run `npm run browsers:install` only when approved browser tests are ready.

## Plan before product code

Read AGENTS.md and its required docs. Write a reviewable design with module
boundaries, native SDK integration, data handling and testable acceptance criteria.
Stop for approval before implementing product features. `docs/PLAN.md` currently
records the foundation boundary; it is not permission to build the app.

## Build approved work

Implement one coherent phase, run its checks, review the diff against the code
standards, fix findings and update STATUS. Use an independent reviewer when
available and appropriate; a reviewer failure is not a passing review. Commit
and push only on explicit request. Preserve unrelated user changes.

## Checks

- `npm run check`: Ruff formatting/lint, Pyright, TypeScript formatting/lint/types.
  These cover the current scaffold/config only.
- `npm run test:python`: pytest with the inherited 80% coverage requirement.
- `npm run test:frontend`: Vitest with the inherited 80% statement target.
- `npm run check:all`: checks plus both unit-test suites.
- `npm run e2e`: reserved browser suite; add approved app servers/config first.

No tests or app exist yet. Test commands intentionally report missing tests
rather than pretending an empty suite passes. Before a product handoff, run the
applicable suites and real behavior checks; record skips and limitations.
Never weaken checks or use `git commit --no-verify` to hide a failure.

Automated tests must not call real models or hardware. Keep test databases
separate and disposable. Keep implementation commands portable across Windows
and macOS; use Python/Node scripts instead of shell-specific package scripts.
