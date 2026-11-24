# EEG-Based BCIs on Motor Imagery Paradigm Using Wearable Technologies: A Systematic Review

Aurora Saibene, Mirko Caglioni, Silvia Corchs and Francesca Gasparini.
*Sensors* 2023, 23(5), 2798. Published March 3, 2023.
[Publisher](https://www.mdpi.com/1424-8220/23/5/2798) ·
[DOI](https://doi.org/10.3390/s23052798).

## Relationship to the first paper

This is a **separate systematic review by different authors**, not a supplement
or a follow-up experiment from the same team. It includes Garcia-Moreno et al.'s
2020 response-time paper as **reference 131**, and discusses CNN/LSTM approaches
among the surveyed methods. It contextualizes that paper rather than independently
reproducing its accuracy or validating Athena compatibility.

The review selected 84 publications spanning 2012–2022 through a PRISMA-guided
process. Its questions cover wearable-system maturity, processing pipelines,
experimental paradigms and available datasets. Its own **Table S1** is a separate
supplement containing notes on the reviewed papers—not supplementary data belonging
to the 2020 experiment.
[Supplement landing page](https://www.mdpi.com/article/10.3390/s23052798/s1).
[Table S1 is now imported as reference material](supplementary/README.md), with the original PDF on the public share and a readable conversion in the project. No additional research analysis was performed for this import.

## What is useful for MuseBoard

| Read | What it contributes | Application here |
| --- | --- | --- |
| Sections 3 and 5.2 | EEG/MI terminology and device/channel differences | Keep channel placement and device identity explicit. Older Muse studies are not Athena acceptance tests. |
| Section 5.3.1 | Artifact handling, frequency/spatial filters and ICA approaches | Compare methods against our raw signal/units/gap contracts before adding an optional analysis module. No new filter is installed by this reference intake. |
| Sections 5.3.2–5.3.3 | Feature engineering and multiple classification approaches | Test interpretable baselines before choosing a larger model. The reviewed literature includes LDA/SVM and other traditional methods; the blog's broad criticism is not a universal prohibition. |
| Section 5.4 and Table 6 | Public datasets and their acquisition/task differences | Candidate benchmarks must match channel layout, clocks, representation and intended task. A wired-dataset result is not wearable live validation. |
| Sections 6–7 | Offline/online transfer, changing EEG across trials/days and responsiveness | Prioritize replay parity, held-out sessions and measured feedback latency before a live classifier. |

The authors explicitly leave uncertainty about transferring offline/wired benchmark
results into online wearable settings. Their discussion of ICA also distinguishes
offline component evaluation from techniques designed for online use. That supports
our current separation of acquisition, private recordings, signal-processing review
and future optional trained models. It does not select one universal pipeline for us.

For your labeled activities, the immediate value is a better experiment checklist:
define the activity and comparison condition, preserve markers and context, inspect
quality/exclusions, repeat on different sessions, and compare distributions before
claiming that the signal identifies the activity. These are our proposed uses of the
review, not findings about your activities.

## Local reference and provenance

- [Full Markdown](article.md): full scientific text, bibliography, eight local
  figures and six full tables; site chrome and repeated galleries removed.
- `media/`: eight full-resolution publisher figures.
- `originals/`: unchanged Firecrawl-returned HTML/Markdown source extracts.
- [Source manifest](source-manifest.json) and [media manifest](media-manifest.json):
  URLs, dates, license basis, transformations, byte counts and SHA-256.

Printed license: **CC BY 4.0**, © 2023 the authors, licensee MDPI. As on the first
paper, `dc.rights` metadata points to 3.0; that discrepancy is preserved. No trained
model, processing dependency or participant dataset was installed. The original
article PDF was not downloaded; the user-provided supplement is archived separately
on the public share.

[First paper](../sensors-2020-6730/README.md) ·
[Related workflow plan](../../../plans/2026-11-24--observation-workflow/PLAN.md) ·
[Signal-processing/model naming](../../../studies/bedroom-bci/TERMINOLOGY-AND-NAMING.md).
