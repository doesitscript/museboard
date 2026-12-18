# Discussion — DOE-104

## December 16, 2026 — Josh's requested discovery and branch transition

Josh observed that changing Butterchurn presets leaves “Stock engine AGC (longAvg) & smoothing always active” unchanged. He asked whether this means a single EEG interpretation with many display variants, and requested a Markdown explanation with individual Mermaid diagrams tracing each meaningful transformation from EEG to preset. Distinguish preset-specific pipelines from shared input processing and show concrete interpretation differences.

He also authorized committing the current branch with a minor version bump, merging it into main, creating a linked deferred physical-headband validation issue, and creating a new discovery issue and matching lower-case issue-ID/title branch from main. No push was requested.

Findings: the repeated text is a shared engine disclosure, not a preset audit. Input conversion is common, but preset programs can use waveform arrays, FFT arrays, normalized bands, time, state, noise and image feedback differently. The installed default catalog has 100 presets. Static inspection can describe available dependencies; it cannot certify their effective visible influence or repeatability. Examples in the report deliberately identify overwritten expressions and disabled base slots.

Created DOE-103 for deferred physical validation and DOE-104 for this documentation/discovery. Both are assigned to Josh. DOE-103 is Backlog, DOE-104 In Progress. DOE-96 fixes and diagnostics were committed in two logical groups, version 0.2.0, merged by fast-forward to local main, then this branch was created from that exact revision. This packet remains uncommitted for review. No hardware or original EEG data was accessed.

## December 16, 2026 — Pipeline terminology and repeatability clarification

Josh asked for a plain explanation of Hann/Welch, whether lack of seed control already prevents identical Butterchurn replay, and roughly ten examples. Added CLARIFICATIONS.md with scientific-control examples and ten actual installed Butterchurn presets, separating those two categories. Current integration has no reproducibility guarantee; this does not prove a controlled engine could never reproduce a particular preset. Seed control alone would not control clocks, input delivery or prior image/state.

Source inspection also corrected the earlier generic mention of scientific averaging: each current SciPy call receives exactly one full window with nperseg equal to window length, so it does not average multiple segments or successive outputs. Updated the main report and added a source-backed explanation. Documentation only; DOE-102 research remains unresolved.

## December 16, 2026 — VC-01: every visualization maps to its inputs

Josh clarified the product purpose: exploration. Presets may apply opinions, transformations and combined effects, but every interesting visual transformation must trace to the EEG/data and/or explicit events that caused it and must be repeatable. Unpredicted random transformations and autonomous effects that advance regardless of data are not acceptable. All visual output must map to its inputs.

Recorded this as VISUALIZATION-CONTRACT.md and linked it prominently from the plan, source report and clarifications. Reconstructible state, versioned mappings/configuration and a source/event timeline are required design considerations. Seed control alone would not satisfy the requirement, and current stock Butterchurn compliance is unverified. Existing descriptions of random/time-driven behavior are observations of limitations, not approved exceptions. DOE-102 retains open feasibility, provenance, input-influence and replay research; DOE-96’s narrower acceptance remains unchanged. No runtime or application work was performed.

## December 16, 2026 — Is Butterchurn inherently incapable?

Josh asked whether Butterchurn can meet VC-01. Read-only source checks found upstream revision `fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e` has deterministic/seed initialization and a controlled-input visual test harness, unlike installed 2.6.7. This strengthens feasibility for repeatable execution but does not establish data/event causality, per-preset lineage or isolation. Upstream RNG setup affects global random functions, so multi-pane interference must be evaluated. Added pinned source evidence and limitations to CLARIFICATIONS.md; no dependency/runtime changes or trials.

## December 16, 2026 — VC-02 and approved one-preset proof

Josh refined “stop when input stops”: the intended standard is ordinary data-driven EEG behavior, not a prescription to freeze all presentation. Constant readings still arrive; small changes should not cause wild effects. A headset off the scalp may still deliver noisy samples; this is not the same as missing samples and does not validate contact status. Missing samples must produce no new signal effects; a panel/timeline may remain active without inventing constant/zero readings or evolving stale-buffer effects. Random influences must be muted/eliminated, not merely seeded for entertainment. His supplied EEG references explain this intent and do not prescribe exact UI behavior.

Josh approved the recommendation to prove one audited preset first. Added PROOF-OF-CONCEPT.md in this existing plan entry, with _Mig_085 as the initial audit candidate, explicit selection caveat, dependency/control audit, bounded low-input response, provenance, synthetic comparison matrix and feasibility decision. Updated the canonical visualization contract and plan/README to reflect this clarification and remove the implication that freezing every visualizer is mandatory. No proof implementation, runtime trials, installs, original EEG access, hardware, commits or pushes were performed by this plan update.

## December 16, 2026 — VC-03: presets as different opinions about the data

Josh clarified that the goal is for presets to select and emphasize what is interesting about the source data and map those characteristics into visual output. Recorded this as different explainable interpretations over a shared trustworthy input foundation, rather than requiring every preset to emphasize the same feature or produce the same output. Stock Butterchurn shares upstream processing but its time/random/feedback effects mean this purpose is not already established for the whole catalog. Added the interpretation statement to the one-preset audit; no application changes or runtime validation.

## December 16, 2026 — VC-04: upgrade and independently authored preset sandboxes

Josh asked whether an upgrade was included and clarified that each preset should be a new sandbox: creatively choose which incoming data/features/events drive the usable functional transformations it offers, while keeping all effects data-driven, repeatable and traceable. Presets must not be limited to one fixed input interpretation with different appearance. If Butterchurn cannot provide this, investigate replacement.

The earlier plan already listed upstream deterministic controls as a feasibility lead. Made the technology decision explicit: compare installed-version adaptation, a concrete compatible pinned upgrade and replacement. Added the control-surface audit, public-API versus source/fork distinction, alternate authored mappings in the initial preset, and a bounded second-preset capability check. Shared acquisition/features are allowed; inability to author independent useful mappings is the disqualifying constraint. No upgrade compatibility, preset compliance, installed dependency or successful proof is claimed. Existing detailed timing/sensitivity/cumulative-bound/reconstruction requirements were preserved.

## December 16, 2026 — Context7/web research for future feature/preset connections

Josh requested research now, stored in this packet for the stage where data/features are connected to plugins and presets. Used Context7 for SciPy 1.18.1, MNE and Butterchurn, and Firecrawl web search/read of official documentation and primary papers. Added MAPPING-METHODOLOGY-RESEARCH.md with 12 proposed recipes, setting/scale/reference methodology, independent and combined drivers, graphical encoding guidance, an auditable connection worksheet, suggested evaluation sequence and evidence limitations. RESEARCH-SOURCES.json records consulted-source metadata without copying articles or personal EEG.

Read-only code checks distinguish current scientific features from absent general-purpose Butterchurn feature bindings. Saved relative alpha uses 1–40-Hz power as denominator, while live relative bands use summed canonical band powers; that identity must remain explicit. Connectivity/spectral-ratio and artifact caveats guide interpretation rather than declaring brain states or rejecting the user's activities. “Intelligence” initially means transparent, testable selection criteria; no ML/model inference or automatic correlation discovery was implemented. No app changes, active-session/private-recording reads, installs, hardware, commits or pushes.

## 2026-12-16T19:51:24-06:00 — UD-02 implementation approval and human-relayed kickoff

Josh explicitly authorized implementation and requested the first prompt for Antigravity. Codex is reviewer/coordinator; Antigravity implements; Josh relays prompts manually. Created EXECUTION-WORK-ORDER.md, the two role-owned logs, the filled CYCLE-001-IMPLEMENTER-PROMPT.md and a pre-kickoff file/hash snapshot. Earlier planning-only text is superseded for the bounded proof. W01–W04 require actual code and evidence; W05 is the next already-authorized mapping/second-preset slice after independent review. No code, tests/runtime, hardware, commits or pushes were performed for this kickoff.

## December 16, 2026 — UD-03 full implementation continuation

Josh asked whether the plan will carry the work beyond the proof to full implementation without needing a reminder. The prior work order stopped at the bounded proof/W05 and did not provide that continuation. Clarified the full local application destination under his implementation approval, added FULL-IMPLEMENTATION-ROADMAP.md (W06–W11), and linked the continuation rule in the plan/work order/current first prompt. Each accepted slice must lead to the next concrete authorized implementation handoff until the agreed capability is usable and verified; scope is the fixed VC-01–VC-04 goal, not unrestricted expansion. Technical design/review remains required, but routine phase progression needs no repeated implementation approval. User relay is still necessary; no automatic cross-chat execution, deployment, commits/pushes, hardware or private-data access is authorized. First slice W01–W04 is unchanged; no code or runtime work was performed by this clarification.
