# Foundation documentation cleanup — 2026-11-23

## Comparison

Compared the inspected UnderCover fork commit
`70ced494539293f41793b6e22b06d61252a6a581` with the freshly fetched matching
upstream build branch `upstream/week1day5-end` at `bb707146744a8f8b259e385ee3397c678440f0ff`.
Using the matching build stage avoids confusing normal course progression with
fork-specific additions. No source working-tree files were changed.

Fork-only additions: checkout/branch notes, the model-routing skill and its
connection walkthrough, model-routing documentation and agent run output.
The upstream coding standards and process are unchanged in the fork.

## Decisions applied

- Remove the complete source-project reference snapshot: course guides, insurance
  specifications/plans/prompts/context, brand, setup/Git instructions, logs and
  duplicate dependency/config snapshots.
- Remove the adapted optional model-routing skill, its Cursor discovery link,
  routing guide, AI environment placeholders and active instruction references.
- Remove the unused `undercover-reference` Python dependency group and reconcile
  `uv.lock`; keep the existing baseline service/development tools.
- Retain concise provenance, adapted generic engineering standards, the MuseBoard
  scaffold, and all Muse SDK documentation, media and vendor examples.
- Update the project guidance, import manifest, pending-work list and share copy.

This is a documentation/import cleanup, not application implementation or a
redesign of the frontend/backend package layout. Further package/layout review
remains in [UPCOMING_FIXES](../UPCOMING_FIXES.md).

## Recovery and verification

The `pre-baseline` and `alpha` tags retain the pre-cleanup state and are unchanged.
Earlier import/Git receipts are historical, not inventories of the current tree.
The companion [cleanup manifest](foundation-cleanup.json) lists removed paths
and the exact comparison. Verification results are recorded there after checks.
