# Building a bedroom BCI — study

Reviewed November 24, 2026. This is a study of Tim de Boer's five-part 2021
series, with his 2022 corrections kept alongside it. It informs MuseBoard's
activity-recording work; no upstream classifier or acquisition code was installed.

| Read this for | Location |
| --- | --- |
| What happened at each stage, including disappointing results | [Stage-by-stage study](STAGES.md) |
| Recording, offline analysis and live-feedback workflows | [Workflow maps](WORKFLOWS.md) |
| Mistakes and corrections, including our own wording | [Mistakes and corrections](MISTAKES-AND-CORRECTIONS.md) |
| Vocabulary and consistent identifiers | [Terminology and naming](TERMINOLOGY-AND-NAMING.md) |
| The author's later CNN work and what could transfer | [EEGNet/CNN follow-up](../../brain-model-research/EEGNET-CNN-REVIEW.md) |
| Where the ideas fit our code and what to validate next | [MuseBoard application](MUSEBOARD-APPLICATION.md) |
| Original publication links, dates and retrieval details | [Originals register](originals/README.md), [machine-readable sources](originals/sources.json) |

The strongest match is the experiment structure: preserve signal plus events,
inspect quality, compare labeled intervals, and evaluate on genuinely new sessions.
The first project's model is not evidence that MuseBoard can recognize a named
activity. The author's later corrections are essential reading before imitation.

Related open-access full texts and figures are now in
[supporting papers](../../support-material/README.md): the 2020 motor-imagery
experiment and a 2023 systematic review that includes it as reference 131.

## Reading order and scope

Read the five original articles in order using the originals register, then the
2022 retrospective. The newer guide is a separate series, discovered through the
author's update; its first article and retrospective were reviewed here. Other
linked follow-ups are listed as reading candidates, not represented as reviewed.

Context7 did not resolve the Medium series or `Timm877/BCI_Project` itself.
It did resolve `/alexandrebarachant/muse-lsl`, which was queried for raw acquisition,
marker recording and device selection. Firecrawl retrieved all five articles,
the two later articles and the upstream repository page with HTTP 200. Pinned
upstream scripts were also inspected directly. No Firebase service was provisioned.

## Local tree

```text
docs/studies/bedroom-bci/
  README.md                    scope, reading order and intake method
  STAGES.md                    decisions, transformations and observed results
  WORKFLOWS.md                 workflow index
  diagrams/                    original/current/future workflows and label lineage
  MISTAKES-AND-CORRECTIONS.md   author corrections, code cautions and our corrections
  TERMINOLOGY-AND-NAMING.md    label/tag/marker terminology and naming guidance
  MUSEBOARD-APPLICATION.md      existing seams, proposed work and test contracts
  originals/
    README.md                  canonical originals and access instructions
    sources.json               source identities, dates and review status
```

The `originals/` directory is a source register, not a full article archive.
Original article text and images remain with their publishers. No personal EEG
or participant datasets are included. Our diagrams and commentary are newly written.

[Concurrent markers and capability-gap draft plan](../../plans/2026-11-24--observation-workflow/README.md)
contains two further diagrams and prioritized test contracts.
