# Plan: feature implementation guide draft

**Status:** draft skill captured; fresh-use trials and promotion pending.
**Skill name:** `feature-implementation-guide-draft`.

## Intended outcome

Help a learner start implementing a specific feature by connecting its actual
entry point, tests and test-data construction, important functions/types,
dependencies, and reading material. Reproduce the useful structure of the
stored-session spike-analysis response with fewer words and a clearer reading
order. Include small explanations that prevent mistakes before they happen.

## Deliverables

- A callable draft skill beneath this plan folder, with `-draft` as the suffix
  of both the plan folder and skill name.
- A compact response contract covering implementation/example location, tests
  and test data, key project symbols, workflow, reading links, onboarding, and
  details needing attention.
- A worked example showing the expected level of specificity and brevity.
- Companion UI metadata matching the draft name, plus structural/link checks.
- A grouped companion global skill (`feature-hrl-study-pack`, canonical in
  `global-skills` and copied into `draft-skill/feature-hrl-study-pack/`),
  referenced at the end of `feature-implementation-guide-draft` as an optional
  follow-up command to persist grouped HRL study guides & Context7 packs.
- A project-local `HRL_excerpt/` copy of the MuseBoard
  `python-eeg-signal-analysis` HRL study guide, Context7 packs, provenance, and
  catalog excerpt.

The plan packet is the temporary source of truth for this draft. No application
feature, test fixture, installation, global catalog entry, or runtime bridge is
created by this work.

## Output acceptance criteria

- [x] Distinguish the intended implementation location from an existing example
      and from code that is only planned or a placeholder.
- [x] Name the exact test functions and fixture/data builders or files. Explain
      what input they construct and which behavior their assertions establish.
- [x] Show a short, ordered map of key project functions and types with links,
      their role, and the important input/output contract.
- [x] Give one compact core workflow from input through processing to output.
- [x] Link the relevant SDK/library functions, required language/framework/contract
      constructs used in the seam, and specific example/tutorial or
      implementation documentation, explaining what to learn from each and
      ordering required items before optional extensions.
- [x] Pair local CLI documentation/inspection commands alongside clickable
      online doc links whenever both are available, and include a copy-pasteable
      **Quick study commands** block (project module inspection, library/language
      symbol docs, local doc browser when supported, and targeted test commands
      with needed subset flags).
- [x] Include feature-specific onboarding explanations: confusing parameter
      meanings, units, return values, indexing, or similarly useful distinctions.
- [x] Separate concrete attention points from the onboarding explanation; tie
      each point to its practical consequence or required implementation choice.
- [x] Keep example code, installed dependencies, optional tools, and proposed
      adaptations clearly distinguished. Do not imply example code is integrated.
- [x] Preserve missing evidence honestly; locating tests is not running tests,
      and synthetic data does not certify hardware or user activity.
- [x] Keep the response focused, normally about 350–550 words, adapting to the
      user's requested detail rather than omitting an essential contract.

These checks describe the authored instructions and worked example. They do not
establish performance in a fresh conversation.

## Placement and overlap

This is a reusable implementation-onboarding skill held here at the user's
specified draft location. `bring-me-up-to-speed-alpha` covers broader context and
terminology; this draft specifically maps code, tests/data, and a reading path.
The existing human-relayed feature-review draft manages a reviewer/implementer
loop; this draft produces one implementation guide without introducing that
loop. Neither is a dependency. Resolve overlap and choose a canonical owner if
the user later requests promotion to the global skill library.

## Verification and next trial

Run the authoring skill's `scripts/quick_validate.py` against the draft folder,
check local Markdown links and companion metadata, and run `git diff --check`.
Record actual results below. No application suite is required for this
documentation-only addition.

- Structural validator: passed using the existing global-skills virtualenv's
  Python and `skill-creator/scripts/quick_validate.py`. The initial system
  `python3` attempt could not import `yaml`; reusing the existing environment
  required no installation or environment change.
- Local links: all 14 relative Markdown links in the packet resolve.
- Companion metadata: draft name/status, UI description length, invocation
  prompt, and capability-map link passed validation.
- Whitespace: `git diff --check` passed; new packet files were also checked for
  trailing whitespace and missing final newlines.
- Worked example: 797 whitespace-delimited words (including the compact clickable
  reading-path table with online links, CLI lookup commands, the copy-pasteable
  quick study commands block, and the closing `$feature-hrl-study-pack`
  follow-up command); inspected against all response blocks and re-validated
  (`quick_validate.py` on both skills, all packet/HRL_excerpt relative links,
  `git diff --check`). This is an author review, not an independent behavior
  trial.
- [ ] Trial a fresh feature explanation using only the skill and target repo.
- [ ] Trial a case with no existing tests/example: report the absence and label
      suggested locations, without creating files or inventing evidence.
- [ ] Refine from actual user feedback; promote/install only when requested.

For a trial, check whether the reader can locate the implementation and test
data, trace one input to its output, explain a key API distinction, and identify
the relevant unresolved contract. Do not require a quiz from the user.

## Apply and undo

Apply by reading the draft skill and supplying a target feature. Its output is a
conversation response by default. Undo by removing this packet and its new
capability-map entry. Existing application code, test data, recordings, and
unrelated work remain independently owned.
