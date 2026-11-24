# Community resources and research register

[MRI/fMRI and EEG model research](brain-model-research/README.md): official BrainIAC,
BrainLM and LaBraM source/code/license review; remembered-project identification
remains provisional. Context7 had no matching BrainIAC/BrainLM entry.

Reviewed November 24, 2026 for Mac 12.7.6 + MS-03 (Athena). Start with
[connection/power findings](bluetooth/sustained-connection-research.md) and
[external processing resources](EXTERNAL-RESOURCES.md). Checked means inspected,
not endorsed or hardware-validated; planned means not yet reviewed. No messages
have been posted and no maintainers have been contacted.

[Resource roles and possibilities](RESOURCE-ROLES.md) explains how these pieces
fit together, what replay could enable, the local MNE-LSL clone and power limits.

| Resource | Status / why we use it |
| --- | --- |
| [Tim de Boer: Building a bedroom BCI](https://medium.com/building-a-bedroom-bci), [study](studies/bedroom-bci/README.md) | Checked all five original articles, two later corrections/context articles and pinned source. Useful labeled experiment workflow; original live classifier performed poorly. No code/model imported. |
| [Muse developer portal](https://choosemuse.com/pages/developers), [original SDK Drive](https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa), [downloaded overview](overview/muse-sdk-overview.md) | Checked: vendor API, examples, release/model support. Local files remain the version-specific reference. |
| [Muse support: Bluetooth](https://choosemuse.my.site.com/s/article/Bluetooth-Troubleshooting), [battery](https://choosemuse.my.site.com/s/article/Muse-Battery-Troubleshooting), [Customer Care](https://choosemuse.com/contactsupport/) | Checked: charging and single-client physical restrictions. Consumer app steps are not our developer handshake. |
| [r/museheadband](https://www.reddit.com/r/museheadband/) | Searched: community development/optical-data discussions exist; this pass found no verified Athena keepalive solution. Anecdotes are leads, not established compatibility. |
| [OpenMuse issues](https://github.com/DominiqueMakowski/OpenMuse/issues) and [pull requests](https://github.com/DominiqueMakowski/OpenMuse/pulls) | Checked via GitHub API after Firecrawl issue search returned no results. Important leads: [auto reconnect #25](https://github.com/DominiqueMakowski/OpenMuse/pull/25) is closed **unmerged**; [EEG/HRV proposal #26](https://github.com/DominiqueMakowski/OpenMuse/issues/26) and [missing battery #28](https://github.com/DominiqueMakowski/OpenMuse/issues/28) are open. Not delivered features in our pinned version. |
| [muse-lsl issues](https://github.com/alexandrebarachant/muse-lsl/issues), [source](https://github.com/alexandrebarachant/muse-lsl) | Source and Context7 checked: separate legacy/Athena drivers; do not transfer the legacy keepalive blindly. Specific outstanding issue-thread review remains planned. |
| [muse-js issues](https://github.com/urish/muse-js/issues) | Source/tests checked previously; Athena extension discussions remain planned. Existing legacy characteristic mismatch is a potential adapter gap. |
| [MuseLSL2](https://github.com/DominiqueMakowski/MuseLSL2) | Checked README: explicitly directs Athena users to OpenMuse. Its tentative timeout fix is not an independent Athena solution. |
| [Krigolson Lab methodology](https://www.krigolsonlab.com/working-with-muse.html) | Checked: research recording, event-marker and analysis examples; listed older models do not establish Athena support. Useful provenance rather than a reason to switch drivers. |
| [MNE-LSL examples](https://mne.tools/mne-lsl/stable/), [MNE forum](https://mne.discourse.group/) | Source cloned to `/Users/joshc/develop/mne-lsl`; Context7, replay and rolling-bandpower source checked. Candidate for live analysis or saved-session replay; not yet integrated or runtime-tested here. [Roles and useful possibilities](RESOURCE-ROLES.md). Forum review remains planned. |
| [LSL project](https://github.com/sccn/labstreaminglayer), [LabRecorder](https://github.com/labstreaminglayer/App-LabRecorder) | Linked by OpenMuse and Krigolson; installation/build compatibility and issue review remain planned. They transport/record streams; they do not keep the physical Muse powered. |
| [BrainFlow supported boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#muses-athena), [issues](https://github.com/brainflow-dev/brainflow/issues) | Athena board docs checked: explicitly lists Mac/Linux. Candidate independent acquisition + processing; package version, macOS 12 binary compatibility and device trial still pending. |
| [SerialBridge](https://github.com/IrtizaNasar/SerialBridge) | Search lead only; provenance, maintenance, license and actual Athena implementation **unreviewed**. Not recommended over tested clients. |

## Lookup tools and limits

Context7 checked muse-lsl, Bleak 3.1.0 and MNE-LSL. No matching official
LibMuse/OpenMuse entry was established; direct pinned source fills that gap.
Firecrawl checked vendor support, repositories and lab methodology. Its specialized
`firecrawl_research_search_github` route returned HTTP 410 again on November 24;
this was not a GitHub clone failure or evidence of excessive downloads. Direct
MNE-LSL cloning succeeded. Normal search plus read-only GitHub API were used in
earlier research. The tool did not explain the 410's cause; [details](RESOURCE-ROLES.md).
Empty search results are not evidence that a capability is absent.

Downloaded resources remain indexed in [RESOURCE-INDEX](../RESOURCE-INDEX.md);
[Bluetooth sources](bluetooth/resources.md) retain exact investigated revisions.

[Detailed Krigolson/source review](KRIGOLSON-REVIEW.md) now follows linked repositories,
records the deprecated MATLAB tools and Mac-link 404, identifies the available
UVic follow-up, and separates reusable methodology from unverified Athena support.

[Visual fitting research](bluetooth/contact-display-research.md) reviews pinned
OpenMuse/muse-lsl display code, a Muse 2 GUI lead and downloaded vendor quality
callbacks. It distinguishes reusable guidance from unvalidated contact claims.
