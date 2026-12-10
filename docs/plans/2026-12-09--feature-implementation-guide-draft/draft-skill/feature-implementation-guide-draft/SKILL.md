---
name: feature-implementation-guide-draft
description: Produce a concise implementation walkthrough for a specific feature or problem, locating its code, tests and test-data builders, key functions and types, core workflow, and focused reading examples with practical onboarding explanations. Use when a user wants to understand where and how to implement something in an existing project.
metadata:
  status: draft
  version: 0.1.0-draft
---

# Feature implementation guide — draft

Give the reader an actionable map of a feature's implementation design and what
to study first. Default to an answer in the conversation. This skill explains
the feature; changes to its implementation, tests, data, or environment need
their own task authorization.

## Gather just enough evidence

1. Identify the feature/problem and target repository from the request and
   current context. Read its instructions, relevant plan, actual entry points,
   callers, and dependency manifests. Preserve the user's terminology and scope.
2. Locate the implementation seam, a useful existing example, the relevant test
   functions, and where their data is built or loaded. Follow fixture helpers
   and fixture files rather than naming only a test directory. If an example is
   only the closest match, say so. If tests/data or implementation do not exist,
   state that and label suggested locations as proposed.
3. Trace the smallest useful input-to-output path, including the types and
   boundaries the user must preserve. Separate the code the user changes from
   orchestration already provided. Check actual dependency/runtime versions and
   identify both the **required third-party APIs** and the **required language,
   framework, or schema/contract constructs** used in the seam (for example:
   classes/methods, decorators, interfaces/protocols, immutable models,
   iterators/generators, or validation constraints). Verify unfamiliar or
   version-sensitive APIs and examples using Context7 (MCP or CLI) or
   authoritative official documentation before explaining them.

Do not load private data to explain a fixture's design. Synthetic builders,
schemas, and assertions usually supply the evidence needed. Running tests is
optional when locating and explaining them is sufficient; inspect side effects
before execution and report only results actually obtained.

## Shape the response

Lead with the exact implementation location and its current status. Then use
these compact, clearly labeled blocks, combining closely related material when
that improves readability. Usually aim for 350–550 words (a compact clickable
study/CLI reference table may add lines when needed so required documentation
links are never omitted); honor requests for more or less detail without
dropping a required input/output distinction.

1. **Implementation and example.** Link the function/module the user should
   work in. Identify a useful toy/reference implementation, explain its steps
   briefly, and say whether it is already used, illustrative, or needs adaptation.
2. **Tests and test data.** Link the specific test and its data builder, fixture,
   or sample file separately when they live in different places. Explain what
   data is generated/loaded, how it reaches the implementation, and what the
   assertions demonstrate. Identify synthetic versus real inputs. If these are
   missing, name the gap and, when useful, the proposed home for each.
3. **Key project functions and types.** Use a short table in reading order:
   symbol and code link; role and important input/output. Select the few symbols
   needed to implement the feature rather than inventorying the repository.
4. **Core workflow.** Show one short input → processing → output chain using
   the actual symbol names. Include an important caller or persistence boundary
   only when it helps explain how the feature fits into the application.
5. **Reading path.** Provide a scannable, clickable study list or compact
   reference table covering every element the reader must understand to work in
   the seam, ordered **required before optional**:
   - **Required library/SDK APIs** (installed/declared dependencies needed for
     the feature) — direct clickable links to exact symbol/API reference pages
     **and** at least one targeted worked example, tutorial, or
     implementation-documentation section.
   - **Required language, framework, and contract constructs** appearing in the
     seam (for example, class/method syntax, registration decorators,
     structural protocols/interfaces, immutable dataclasses/records, lazy
     iterators/generators, or schema validation models — whatever the target
     stack uses) — direct clickable links to authoritative language/framework
     docs and examples.
   - **Optional extensions** (clearly separated from required/installed items,
     such as optional preprocessing, visualization, or reference-only tools).
   - **Pair local CLI inspection commands with online docs whenever both are
     available** (for example: `python -m pydoc <symbol>` or `pydoc -b`,
     `go doc`, `cargo doc --open`, `man` / `--help`, or the project's local
     test runner), so the reader can either click directly to online docs or
     inspect the exact installed version in the terminal.
   - **Include a copy-pasteable `Quick study commands` block** (labeled with the
     target repository path and using its actual runner/environment, such as
     `uv run ...`, `go ...`, `cargo ...`, or `npm ...`), grouped into short
     commented steps:
     1. Inspect the project's own feature modules/classes/types from the
        terminal;
     2. Inspect the required installed library and language symbols from the
        terminal;
     3. Launch a local doc browser when the toolchain supports one (e.g.,
        `pydoc -b`, `cargo doc --open`); and
     4. Run the targeted existing tests (including any required subset flags
        such as `--no-cov` when the project enforces a global coverage gate).
     Only include commands that match the repo's actual toolchain and config,
     and state clearly if a command was not executed.
   State what to learn from each item. A repository landing page or generic
   library homepage is insufficient when a precise symbol or section link
   exists. If no suitable example can be verified, state the gap honestly and
   supply the closest authoritative reference without pretending it is an
   example.
6. **Helpful onboarding.** Explain the one or two distinctions most likely to
   trip up someone new to this feature. Use concrete meanings and small numbers:
   parameter semantics, units, indexing, array shape, clocks, or return values.
   Connect each distinction to the code the person will write. Avoid a generic
   glossary or unexplained API-name list.
7. **Pay attention to.** Call out the few feature-specific implementation
   decisions or contract mismatches that materially affect correctness. Explain
   the consequence and what needs preserving or deciding. Keep these separate
   from the teaching note and avoid unrelated hypothetical warnings.

Use clickable links to actual local files with current symbol locations, and
direct external documentation links near the claims they support. Close with a
brief verification statement only when checks ran or a material limit remains.
Do not turn the response into a broad dependency survey or an implementation
plan unless requested.

## Calibrate the teaching

Read [the worked example](references/museboard-example.md) when calibrating
specificity and brevity. It is an illustration from MuseBoard, not a required
stack or a source of fixed paths for another repository. The defining teaching
move is explaining a practical distinction such as `find_peaks` amplitude
versus neighboring-sample threshold, then linking it back to the user's task.
Find the corresponding useful distinction for the actual feature.

Before sending, check that the reader can find the implementation, tests and
data construction; follow the workflow; choose what to read first; verify every
required library API and language/contract construct has a clickable doc link
(and CLI lookup command when available); verify the copy-pasteable quick study
commands block uses the project's real runner and flags; and see which important
decisions remain. Preserve observed-versus-proposed status and never describe a
pending implementation as completed or an unrun test as passed.

## Optional next step: persist a grouped HRL study pack

At the end of the response, when the feature involves unfamiliar libraries,
algorithms, or language/contract patterns worth keeping long-term, offer the
companion skill [`feature-hrl-study-pack`](../feature-hrl-study-pack/SKILL.md)
(also installed globally as `$feature-hrl-study-pack`) as an optional follow-up
command:

```text
Use $feature-hrl-study-pack (or read ../feature-hrl-study-pack/SKILL.md) to
persist a grouped study guide, Context7 packs, provenance, CLI lookup commands,
and official online doc links for this feature into homelab-reference-library
(and optionally copy the snapshot into HRL_excerpt/).
```

## Provenance

First-party draft extracted from the user's 2026-12-09 MuseBoard implementation
walkthrough and follow-up requirements. The plan packet owns draft status and
trial criteria. The linked example supplies calibration; no project-specific
code or external algorithm is embedded in these instructions.
