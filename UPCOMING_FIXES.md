# Upcoming fixes

## Pre-baseline alpha: UnderCover import needs cleanup

The initial import brought too much material into MuseBoard from UnderCover.
UnderCover is a learning-lab/course project, and its source code and repository
setup are nonstandard for the application foundation we want here. Its layout,
course dependencies and agent-facing documents must be reviewed rather than
accepted as MuseBoard's long-term baseline.

The `pre-baseline` and `alpha` tags mark this checkpoint before cleanup. They
identify an early scaffold, not a finished application or an accepted baseline.

## Cleanup to plan before building the application

- [ ] Audit the imported files and distinguish reusable engineering standards
  from course exercises, insurance examples, historical plans and teaching notes.
- [ ] Reduce the UnderCover reference snapshot and AI-facing instructions to
  what MuseBoard needs, retaining useful source provenance.
- [ ] Review all imported dependencies, including the optional
  `undercover-reference` group and frontend tools. Remove packages without a
  justified MuseBoard use instead of keeping the entire learning-lab inventory.
- [ ] Review the root package/config layout and choose a conventional structure
  for MuseBoard's frontend, backend and their tooling. Do not copy UnderCover's
  combined setup merely because it already exists.
- [ ] Reconcile AGENTS.md, standards, setup instructions, manifests, resource
  indexes and share copies with the cleaned foundation.
- [ ] Verify the cleaned setup and document the accepted baseline before
  implementing application features.

This file records the user's review and upcoming work. The cleanup itself has
not been implemented. Preserve the existing SDK documentation and example
resources while planning the changes.
