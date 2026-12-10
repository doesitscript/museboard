---
name: feature-hrl-study-pack
description: "Use when an unfamiliar feature or implementation guide needs its required libraries, language/framework constructs, worked examples, CLI inspection commands, and clickable online documentation persisted as a grouped study pack in homelab-reference-library (and optionally copied into a project HRL_excerpt folder). Use for create an HRL study pack for this feature, build a grouped study guide in homelab-reference-library, persist feature study pack to HRL, or recreate the HRL study guide and Context7 packs for a feature. Do not use for quick chat-only walkthroughs without HRL writes (use feature-implementation-guide-draft) or for live infrastructure changes."
license: MIT
metadata:
  org.doesitscript.compatibility: "Global reusable skills for Codex, Cursor, and Antigravity workflows"
  org.doesitscript.version: "0.1.0"
  org.doesitscript.author: "doesitscript/global-skills"
  org.doesitscript.modes: "agent,ask,plan"
  org.doesitscript.depends-on-skills: "conversation-research-to-library"
  org.doesitscript.requires-summary: "Reachable homelab-reference-library repo (catalog.yaml + bin/hrl-env); target project manifests; Context7 MCP or Docker ctx7 CLI"
  org.doesitscript.integration-targets: "homelab-reference-library"
  org.doesitscript.title: "Feature HRL Study Pack"
  org.doesitscript.document-type: "skill"
  org.doesitscript.status: "reviewed"
  org.doesitscript.authority: "internal"
  org.doesitscript.source-type: "internal"
  org.doesitscript.skill-scope: "global"
  org.doesitscript.last-reviewed-at: "2026-12-09"
  org.doesitscript.based-on-library: "global-skills"
  org.doesitscript.based-on-library-version: "1.0.0"
  org.doesitscript.library-contract-version: "2"
  org.doesitscript.applies-to: "documentation,research,study-guide,multi-repo"
  org.doesitscript.related: "skills/CONVENTION.md,skills/documentation/conversation-research-to-library/SKILL.md,/Users/joshc/develop/homelab-reference-library/frameworks/shared/technology-registration.md"
  org.doesitscript.tags: "skill,documentation,hrl,study-guide,context7,cli-reference,onboarding"
---

# Skill: Feature HRL Study Pack

Build a grouped, durable study pack in `homelab-reference-library` (`HRL`) for any unfamiliar feature or codebase seam — pairing Context7 research, pinned runtime inspection, worked examples, clickable online documentation links, and copy-pasteable terminal study commands, then registering everything in `catalog.yaml` and rebuilding HRL indexes.

This skill complements `feature-implementation-guide-draft`: that skill produces a fast chat walkthrough of a feature; `feature-hrl-study-pack` persists the full, reusable study pack in HRL (and optionally mirrors a project-local `HRL_excerpt/` snapshot).

## When to use / not use

Use when:

- a user wants to understand and review all key libraries, algorithms, and language/framework constructs behind a feature and keep those study docs in `homelab-reference-library`
- an implementation guide (`feature-implementation-guide-draft`) identified unfamiliar dependencies, runtime contracts, or idioms that deserve durable Context7 packs + a unified study guide
- the output must combine worked examples, exact pinned-version signatures, CLI doc-lookup commands, and official online doc URLs in one place

Do not use when:

- the user only wants a short conversational code map without writing to HRL (`feature-implementation-guide-draft`)
- `homelab-reference-library` is unreachable on disk
- the request is live infrastructure deployment or mutating production state

## Inputs

- Target repository path and the feature, module, or plan packet to study
- Target HRL repository path (default `/Users/joshc/develop/homelab-reference-library`)
- Technology key in HRL `catalog.yaml` (existing or new kebab-case `<tech-key>`, e.g. `python-eeg-signal-analysis` or `<stack>-<domain>`)
- Optional: project-local packet path when an `HRL_excerpt/` copy should also be exported into the target project

## Workflow

1. **Inventory the feature seam and pinned runtime**
   - Inspect the target feature's entry points, callers, tests/fixtures, and dependency manifests (`pyproject.toml`, `package.json`, `go.mod`, `Cargo.toml`, lockfiles).
   - Record exact installed/pinned versions from the project's environment (never guess versions).
   - Split what to study into two tracks, separating **required/installed** items from **optional/reference-only** items:
     - **Track 1 — Feature / Domain APIs:** third-party libraries, SDKs, DSP/data routines, or protocols used in the seam.
     - **Track 2 — Language, Framework & Contract Constructs:** the core syntax, types, decorators, interfaces/protocols, immutable models, iterators/streams, or validation rules a reviewer needs to understand the code safely.

2. **Run the HRL thin/zero check (mandatory)**
   - Read `homelab-reference-library/catalog.yaml` and check `implementation-guides/` and `generated/context7/` for existing coverage.
   - Emit an explicit `Exists / Missing / Research Needed` check before authoring (never claim HRL already covers a topic from memory).
   - Inspect `git -C <HRL> status -s` and preserve any unrelated uncommitted work.

3. **Retrieve current documentation matched to pinned versions**
   - **Preferred channel:** Context7 MCP (`resolve-library-id` + topic-scoped `query-docs` with exact version when available).
   - **Fallback when Context7 MCP is unavailable or has zero enabled tools:** Use the Docker-wrapped `ctx7` CLI (`node:22-alpine` + `ctx7 library` / `ctx7 docs` / `ctx7 code`) per `conversation-research-to-library-docker-context7-cli`, and record the transport used in `receipt.yaml` and `decision.yaml`.
   - **Local runtime supplement:** Verify exact parameter signatures and docstrings directly against the project's pinned environment (e.g., `python -m pydoc`, `inspect.signature`, `go doc`, `cargo doc`, `--help`) and resolve exact official online documentation URLs.

4. **Write the grouped HRL artifacts (following Technology Registration Gate)**
   - **Provenance & README** (`vendor/<tech-key>/SOURCE.md` and `README.md`):
     - Record Context7 library IDs, pinned project versions, official online doc URLs, refresh commands, and links to both packs and the study guide.
   - **Topic Context7 packs** (`generated/context7/<tech-key>/<topic>/` — typically one pack for Track 1 domain/algorithm APIs and one pack for Track 2 language/framework/contract patterns):
     - Write `README.md`, `result.md` (with HRL frontmatter, worked snippets, caveats, and a CLI + online doc lookup table), `receipt.yaml` (tool, queries, limitations, `source_refs`, `local_evidence`), and `decision.yaml` (`schema_version: 1`, selection rationale, confidence, `negative_results`, `future_recheck`).
   - **Unified Study & Command Guide** (`implementation-guides/<stack>/<feature>-study-guide.md`):
     - Include HRL frontmatter, `## Library topic check`, and `## Source Decisions` table.
     - Include:
       1. **How project files fit together** (file-to-role map + link to any architecture/Mermaid doc in the target repo);
       2. **Grouped worked examples & conceptual distinctions** (Track 1 APIs + caveats/limits, then Track 2 language/contract patterns);
       3. **Side-by-side CLI & online documentation lookup table** (every key symbol/concept paired with its terminal lookup command and direct official URL);
       4. **Copy-pasteable `Quick study commands` block** scoped to the target repo root (inspect project modules, inspect installed library/language symbols, launch local doc browser if supported like `pydoc -b`, run targeted existing tests with any needed subset flags like `--no-cov` — verify every command actually works).

5. **Register in HRL `catalog.yaml` and rebuild indexes**
   - Add or update `technologies.<tech-key>` in `homelab-reference-library/catalog.yaml` with `vendor_path`, `source_document`, `generated_context7_path`, `implementation_path`, `context7_library_ids`, `status`, and concise `notes` (preserving all unrelated entries).
   - Run `bin/hrl-env scripts/build_indexes.py` from HRL and confirm `indexes/technologies.md`, `indexes/sources.md`, and `indexes/tasks.md` list the new technology and documents.

6. **Optional project-local excerpt (`HRL_excerpt/`)**
   - When requested by the user (or when pairing with a self-contained project plan/draft packet), copy the newly created HRL artifacts (`implementation-guides/...`, `vendor/<tech-key>/...`, `generated/context7/<tech-key>/...`, and a `catalog-entry.yaml` snippet) into `<target-packet>/HRL_excerpt/` with a clear `HRL_excerpt/README.md` preserving internal relative links.
   - Keep `HRL_excerpt/` clearly labeled as an exported copy whose canonical source of truth for multi-repo reuse lives in `homelab-reference-library`.

## Handoffs

- `feature-implementation-guide-draft` — upstream conversational feature map that links to this skill for durable HRL study packs
- `conversation-research-to-library` / `conversation-research-to-library-docker-context7-cli` — underlying Context7-to-HRL provenance patterns
- `documentation-provenance-chain` — when linking multi-document lineage

## Outputs

- `vendor/<tech-key>/SOURCE.md` + `README.md`
- `generated/context7/<tech-key>/<topic>/{README.md,result.md,receipt.yaml,decision.yaml}`
- `implementation-guides/<stack>/<feature>-study-guide.md`
- Updated `catalog.yaml` + rebuilt `indexes/*.md`
- Optional `<target-packet>/HRL_excerpt/` snapshot
- HRL Registration Gate + Persist Receipt in the final response

## Documentation Provenance

When this skill creates or materially updates durable documents, include source provenance (`SOURCE.md`, `receipt.yaml`, `decision.yaml`) naming Context7 library IDs, pinned runtime versions, and official online URLs.

## Validation

- Parse all created/edited YAML files cleanly (`catalog.yaml`, `receipt.yaml`, `decision.yaml`)
- Confirm `bin/hrl-env scripts/build_indexes.py` succeeds and indexes list `<tech-key>`
- Run at least two documented study CLI commands (e.g., module doc lookup and targeted unit test command) against the target repo and report exact observed output
- If `HRL_excerpt/` was created, verify all relative Markdown links inside `HRL_excerpt/` resolve to existing files

## Failure boundaries

- Stop if `homelab-reference-library` or `bin/hrl-env` is missing/unreadable
- Stop if neither Context7 MCP nor Docker `ctx7` CLI nor authoritative official documentation can verify version-sensitive APIs (do not invent parameters from memory)
- Never commit or push HRL or target-repo changes unless explicitly asked

## Prohibited behavior

- Guessing library versions, parameters, or test results without running checks
- Marking optional/reference-only libraries as installed project dependencies
- Overwriting or reverting unrelated uncommitted entries in `homelab-reference-library/catalog.yaml`
- Skipping `bin/hrl-env scripts/build_indexes.py` after catalog updates

## Progressive disclosure

- Operator escalation: `skills/_shared/human-escalation.md`
- Companion runtime metadata belongs in `agents/openai.yaml`.
- Load `references/sources-and-precedence.md` when authority ranking matters.
- Load `references/related-artifacts.md` for HRL registration and adjacent skill paths.
- Load `references/sensitive-environment.md` if authenticated doc sources are needed (never embed tokens in HRL).
- File templates (when any): `assets/` — see `assets/README.md`.
