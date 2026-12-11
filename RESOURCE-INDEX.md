# MuseBoard resource index

[Mac requirements](docs/MACOS-REQUIREMENTS.md) · [Adapter/Linux work plan](docs/plans/macos-linux-sdk-adapter-non-implemented.md)

[Development foundation](docs/FOUNDATION-IMPORT.md) · [Project standards](docs/CODE_STANDARDS.md) · [Setup](docs/PROCESS.md)

This index maps the SDK resources staged for MuseBoard. Project location:
`/Users/joshc/develop/museboard`. Documentation and example source files are
mirrored on the public share; original PDFs are kept only on that share.

[Running labs](docs/LABS.md) · [Verification](docs/PLAN-VERIFICATION.md) · [Native remaining work](native/macos/README.md) · [Linux port](docs/LINUX-PORT.md)

[Bluetooth work: method results, potential blockers and next checks](docs/bluetooth/README.md) ·
[OpenMuse live test](docs/bluetooth/methods/openmuse.md) ·
[Xcode's role](docs/bluetooth/xcode.md)

[Recommended transport and annotated implementation tree](docs/bluetooth/recommendation.md) ·
[Operational scenario registry](docs/testing/scenarios/README.md) ·
[Electrode contact guidance](docs/bluetooth/electrode-contact.md)

[Product direction and showcase write-up](docs/PRODUCT-DIRECTION.md) ·
[Validation priorities / blockers](docs/VALIDATION-GATES.md) ·
[Runnable deferrals](brief_deferral.MD)

[Community research register](docs/COMMUNITY.md) · [External processing resources](docs/EXTERNAL-RESOURCES.md) ·
[Sustained connection research](docs/bluetooth/sustained-connection-research.md) ·
[Upstream integration test review](docs/testing/UPSTREAM-INTEGRATION-REVIEW.md) · [Repairable gaps](docs/REPAIRABLE-GAPS.md)

## Start here

[Dashboard improvements and feature/tool/workflow design-review table](docs/dashboard/DESIGN-REVIEW.md).

[Supporting full-text papers and local media](docs/support-material/README.md):
the 2020 Muse response-time experiment and the 2023 systematic review that cites it.

[Record, label and reopen activity reviews](docs/observations/README.md) ·
[Activity label definitions](docs/observations/labels/README.md) ·
[Bedroom BCI article-series study and workflows](docs/studies/bedroom-bci/README.md).

[Brain MRI/fMRI model research](docs/brain-model-research/README.md): candidate identity,
EEG compatibility, code/license findings and reversible experiment proposals.

[EEGNet/CNN follow-up](docs/brain-model-research/EEGNET-CNN-REVIEW.md): later article,
pinned primary source, input/rate contracts and optional offline experiment boundaries.

[EEGLAB automated pipelines — high-priority research](docs/EXTERNAL-RESOURCES.md#high-priority-research--eeglab-automated-pipelines):
user-prioritized direction to research and incorporate reproducible EEG preprocessing
and analysis; tutorial synopsis, integration questions and current research status.

[EEGChain — high-priority research](docs/EXTERNAL-RESOURCES.md#high-priority-research--eegchain):
user-prioritized EEGLAB-based visual pipeline editor, reusable configurations and
interactive/batch processing; synopsis, pinned source and integration questions.

[Concrete input contracts and near-term experiments](docs/brain-model-research/INPUT-CONTRACT-EXAMPLES.md):
activity-label examples, array shapes, mismatch scenarios and small useful deliverables.

[Capability/source map](docs/CAPABILITY-MAP.md): related implementation files,
upstream origins, individual runs/tests and safe replacement boundaries.

[Resource roles / status / useful possibilities](docs/RESOURCE-ROLES.md) includes
the local MNE-LSL source checkout and explains replay versus device power control.

| Resource | Location |
| --- | --- |
| Project introduction and staging scope | [README](README.md) |
| Legacy Native examples controls: purpose, status values and product correction | [Native examples explained](docs/NATIVE-EXAMPLES.md) |
| SDK overview | [Readable overview](docs/overview/muse-sdk-overview.md) |
| Five getting-started and support topics; offline API entry points by platform/version | [Documentation index](docs/README.md) |
| PDF manuals converted to Markdown, with extracted figures | [Markdown manual index](docs/PDF-MARKDOWN.md) |
| Original PDFs, exact public paths and individual re-download URLs | [PDF original catalog](docs/PDF-ORIGINALS.md) |
| Example projects by SDK version and platform | [Lab example index](lab/README.md) |
| SDK archives, MuseLab installers and demo recordings | [Public package guide](lab/SHARE-PACKAGES.md) |
| Community and vendor support | [Community/support index](docs/COMMUNITY.md) |

## Public share

Open [the Muse SDK share](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/).
Windows path: `\\HOM-LAB-HVH-01\public\apps\muse-sdk`.
Mounted Mac path: `/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk`.

| Resource | Public location |
| --- | --- |
| Share introduction and source record | [README](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/README.md) |
| Original downloaded files, preserving Drive organization | [downloads/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/downloads/) |
| SDK archives grouped by version | [lab/sdk-packages/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/lab/sdk-packages/) |
| MuseLab installers grouped by release | [lab/tools/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/lab/tools/) |
| MuseDirect/MuseLab demonstration recordings | [lab/demos/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/lab/demos/) |
| Mirrored docs, media and original PDFs | [docs/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/) |
| Mirrored example source/text files | [lab/](smb://HOM-LAB-HVH-01/public/apps/muse-sdk/lab/) |

SDK archives include their matching libraries and vendor examples. Resources
were downloaded/extracted; staging does not mean the SDK, installers or examples
have been installed, built or run.

## Documentation layout and provenance

| Local resource (also mirrored on the share) | Contents |
| --- | --- |
| [docs/from-drive/](docs/from-drive/) | Standalone Drive documents and release notes; PDF originals are referenced through the catalog. |
| [docs/from-sdk-archives/](docs/from-sdk-archives/) | Version/platform-specific API HTML, Markdown manuals, vendor READMEs and licenses. |
| [docs/overview/](docs/overview/) | Full SDK overview and the five topic documents. |
| [docs/support/](docs/support/) | Saved vendor customer-care reference. |
| [Documentation manifest](docs/documentation-manifest.json) | Mirrored vendor files: source archive/member or Drive path, sizes and SHA-256. |
| [Download manifest](docs/download-manifest.json) | Original file URLs, SDK archive checksums and unavailable items. |
| [PDF conversion manifest](docs/pdf-markdown-manifest.json) | PDF-to-Markdown mappings and extracted media. Each manual's images live under a sibling `media/` directory. |
| [PDF originals manifest](docs/pdf-originals.json) | Public PDF paths, original URLs, archive members and hashes. |
| [Share-only PDF provenance](docs/share-only-pdf-provenance.json) | Original vendor provenance rows for PDFs removed from the local project. |
| [Example manifest](lab/examples-manifest.json) | Copied example files mapped to their source archives/members and hashes. |
| [Package manifest](lab/package-manifest.json) | Original source paths mapped to organized public binary packages. |
| [Historical share records](docs/share-records/README.md) | Earlier staging and verification snapshots. |
| [Latest PDF relocation receipt](share-only-pdf-verification.json) | Verification results from the PDF relocation and lightweight-file mirror. |

## Original sources and re-downloads

- [Original Google Drive folder](https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa).
- [Original SDK overview Google Doc](https://docs.google.com/document/d/1DwpsFm6zaIyHdU-I_5otbDYTuOe4LgDlNj4HM27iGHA/edit).
- Use the [download manifest](docs/download-manifest.json) for individual file URLs.
  For PDF manuals inside SDK archives, the [PDF catalog](docs/PDF-ORIGINALS.md)
  identifies both the archive download URL and the member to extract.
- [Muse community: r/museheadband](https://www.reddit.com/r/museheadband/).
- [Vendor customer care](https://choosemuse.com/pages/contact).

The original snapshot downloaded 46 of 47 listed files. The owner-disabled
[Muse SDK release-notes item](https://drive.google.com/uc?id=1plVibL6z-0FJo2Dh8ftmSb2un36CqbCI)
was unavailable; see the project README and download manifest. SDK archive
release notes and the separately downloadable release-note files were staged.
## Xcode build toolchain installer

Full Xcode 14.2 is retained at
`/Users/joshc/HomelabSMB/hvh-01-public/apps/xcode/14.2/Xcode_14.2.xip`
(`\\HOM-LAB-HVH-01\public\apps\xcode\14.2`).
[Apple re-download](https://developer.apple.com/download/all/?q=Xcode%2014.2).
SHA-256: `686b9d53ca49e50d563bc0104b1e8b4f7ccfe80064a6d689965fb819bf8efe72`.
Installation owner: dotfile-vnext `roles/xcode_toolchain`; consuming project:
MuseBoard. See [Mac requirements](docs/MACOS-REQUIREMENTS.md) for current status.

[Concise capability proposals](proposal.markdown) · [Optional upstream reconnect experiment](lab/experiments/openmuse-reconnect/README.md)

[Recording, marker editing and indexed snippet exports](docs/ACTIVITY-CAPTURE.md) · [Durable local metadata](data/README.md)

[Krigolson methodology comparison and activity-dataset direction](docs/KRIGOLSON-REVIEW.md) · [Individual capability/experiment runs](lab/experiments/README.md)

[Concurrent annotation and missing-capability draft plan](docs/plans/2026-11-24--observation-workflow/README.md)
includes architecture/sequence diagrams and tests needed before concurrent-client guarantees.
