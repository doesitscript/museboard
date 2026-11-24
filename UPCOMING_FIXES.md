# Upcoming fixes

The `pre-baseline` and `alpha` tags mark the scaffold before import cleanup.

## Documentation/import cleanup applied

- [x] Compare the source fork with the matching upstream build stage.
- [x] Remove course/insurance documents, historical logs and fork-specific routing skills.
- [x] Preserve reusable coding/process standards with concise upstream provenance.
- [x] Remove the unused source-course Python dependency group and orphan AI settings.
- [x] Reconcile active documentation, manifests and mirrored share copies.

Details and verification: [foundation cleanup](docs/FOUNDATION-CLEANUP.md).

## Approved lab implementation and remaining work

The lab workflow and root frontend/backend tooling are now implemented under
[PLAN](docs/PLAN.md). The original import brought in too much UnderCover-specific
material from its learning-lab, nonstandard setup; cleanup decisions above remain
in force. Do not reintroduce those source-project assumptions.

- [ ] Finish original-sample native/UI tests and live acceptance of the per-SDK Swift helper.
- [ ] Obtain full Xcode on a compatible test Mac; retain the 8.0.9 macOS 13.5 floor.
- [ ] Record MS-03 firmware and prove all five SDK device workflows.
- [ ] Complete native acceptance evidence; fixtures do not satisfy it.
- [ ] Research/implement the separately planned Linux acquisition adapter.

[Concrete native instructions](native/macos/README.md) ·
[Current evidence](docs/PLAN-VERIFICATION.md).
