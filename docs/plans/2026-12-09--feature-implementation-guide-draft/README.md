# Feature implementation guide — draft skill

**Status:** draft skill captured, 2026-12-09; companion global skill
`feature-hrl-study-pack` added and synced on 2026-12-09. `feature-implementation-guide-draft`
remains a draft in this packet (not installed globally); `feature-hrl-study-pack`
is grouped here and installed in `global-skills` (`skills/documentation/feature-hrl-study-pack/`).

- [Plan and acceptance criteria](PLAN.md)
- [Draft skill: `feature-implementation-guide-draft`](draft-skill/feature-implementation-guide-draft/SKILL.md)
- [Worked MuseBoard example](draft-skill/feature-implementation-guide-draft/references/museboard-example.md)
- [Grouped companion global skill: `feature-hrl-study-pack`](draft-skill/feature-hrl-study-pack/SKILL.md)
- [HRL Excerpt (MuseBoard blink/spike study pack copy)](HRL_excerpt/README.md)

## Use the draft

Give an agent with access to this checkout the following instruction, followed
by the feature, problem, plan path, or example you want explained:

```text
Read and follow:
/Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-09--feature-implementation-guide-draft/draft-skill/feature-implementation-guide-draft/SKILL.md

Give me a concise implementation guide for the feature I describe: where the
implementation belongs, where its tests and test data come from, the key
functions and types, the core workflow, clickable API/example and
language-construct documentation links paired with CLI lookup commands, a
copy-pasteable quick study commands block, helpful onboarding explanations, and
the specific details that need my attention.
```

Output goes in the conversation unless the user requests a document. The guide
explains the inspected implementation and design; creating the guide does not
implement the feature or create its tests/data.

## Use the companion global skill (`feature-hrl-study-pack`)

After running `feature-implementation-guide-draft`, use the companion global
skill [`feature-hrl-study-pack`](draft-skill/feature-hrl-study-pack/SKILL.md)
(installed globally as `$feature-hrl-study-pack`) to recreate the full grouped
HRL study pack for any unfamiliar feature:

```text
Use $feature-hrl-study-pack (or read
/Users/joshc/develop/museboard-doe-83/docs/plans/2026-12-09--feature-implementation-guide-draft/draft-skill/feature-hrl-study-pack/SKILL.md)
to persist a grouped study guide, Context7 packs, provenance, CLI lookup commands,
and official online doc links for this feature into homelab-reference-library
(and optionally copy the snapshot into HRL_excerpt/).
```

## Scope and removal

Both skills are reusable across repositories. MuseBoard supplies the worked
example and the [HRL_excerpt](HRL_excerpt/README.md) snapshot, not mandatory
APIs, libraries, hardware, or file names. To stop using the draft, stop passing
its file path. Removing this packet and its capability-map entry removes the
project-local draft and excerpt without changing application code or stored
recordings; the installed companion skill lives independently in
`/Users/joshc/develop/global-skills/skills/documentation/feature-hrl-study-pack/`.

## Provenance

Origin: the user's 2026-12-09 request to capture and tighten the preceding
implementation walkthrough, updated later on 2026-12-09 to require structured
clickable API/language-construct reference links, worked examples, and paired
CLI doc-lookup commands across any target repository. Direct inputs: the
[stored-session plan](../2026-12-08--mvp-stored-session-analysis/PLAN.md), the
source/test symbols linked in the worked example, and the user's requirements
for test-data provenance, reading examples, onboarding, and attention points.
Authoring skill: `skill-creator`. This is first-party guidance; external library
documentation is referenced, and no external implementation was copied.
