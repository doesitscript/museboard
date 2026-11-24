# MuseBoard

[Upcoming foundation work](UPCOMING_FIXES.md).

[Development foundation](docs/FOUNDATION-IMPORT.md) · [Agent instructions](AGENTS.md) · [Setup and checks](docs/PROCESS.md)

[Resource index — documentation, examples, public packages and original sources](RESOURCE-INDEX.md).

[Capability/source map](docs/CAPABILITY-MAP.md): related code, upstream origins,
individual run examples and boundaries to preserve when replacing a feature.

[PDFs converted to Markdown with extracted media](docs/PDF-MARKDOWN.md).

MuseBoard uses the Muse SDK. The SDK downloads, documentation and bundled
example projects were sourced from:

<https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa>

Snapshot date: 2026-11-21. Downloaded 46 of 47 listed files
(2,658,135,062 bytes), covering SDK releases 7.0.13, 7.1.1, 7.2.2,
8.0.0, 8.0.5 and 8.0.9; MuseLab releases 1.9.5, 1.9.6 and 1.10.0;
two MuseDirect/MuseLab demo videos; guides and release notes.

- [Documentation](docs/README.md): mirrored lightweight documentation and media, with public-share references for PDFs.
- [Example projects](lab/README.md): 2,697 files and package notes from all SDK archives.
- [Download manifest](docs/download-manifest.json): per-file original URLs, sizes and SHA-256 hashes.

## Run the lab application

See [setup and commands](docs/LABS.md), [implementation evidence](docs/PLAN-VERIFICATION.md) and
[remaining native adapter work](native/macos/README.md). Start with `nvm use`,
`uv sync --locked`, `npm ci` and `npm run dev`; open http://127.0.0.1:5173.
Set `MUSEBOARD_SDK_ROOT` as described in the setup guide to prepare samples.
The local UI/API and portable tests run on macOS 12.7.6. Real MS-03 acquisition
defaults to pinned OpenMuse/Bleak; original SDK acceptance remains incomplete.
Original sample builds/native tests need full Xcode; 8.0.9 needs macOS 13.5+.

[Recommended acquisition path and annotated file tree](docs/bluetooth/recommendation.md) ·
[Optional scenarios and remaining validation](docs/testing/scenarios/README.md).

[Bluetooth work and method comparison](docs/bluetooth/README.md) records the
working OpenMuse/muse-lsl live diagnostics and remaining SDK investigations.

## Lab software share

The original downloads are organized under
`\\HOM-LAB-HVH-01\public\apps\muse-sdk\downloads`.
From the controller Mac: `/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk`.
The share's README identifies this MuseBoard project as the SDK consumer and
records the original Drive URL. It also contains a documentation ZIP; the original SDK archives contain the examples.

SDK binaries and installers are stored on the share. The local `docs/` and
`lab/` directories hold reference material and vendor examples. No SDK or
MuseLab installer has been executed, and the examples have not been built or run.
Original vendor licenses are preserved alongside the documentation and examples.

## Unavailable source item

The folder lists 47 files; 46 could be downloaded. Google has disabled
viewer downloads for this item, so it is linked here rather than included:

- [Muse SDK _ RDK/Muse SDK/Muse SDK - Release notes](https://drive.google.com/uc?id=1plVibL6z-0FJo2Dh8ftmSb2un36CqbCI)

> Sorry, the owner hasn't given you permission to download this file.

The owner or an editor must enable downloads or supply a downloadable copy.
The SDK archives and the separately shared `release-note.md` files are included.

## Community and documentation

- [Muse headband community — r/museheadband](https://www.reddit.com/r/museheadband/).
- [Readable SDK overview](docs/overview/muse-sdk-overview.md) and [community/support index](docs/COMMUNITY.md).

## Storage policy and original sources

Original PDFs are stored **only on the public share**. [PDF paths, source URLs and re-download instructions](docs/PDF-ORIGINALS.md).
Markdown, HTML, licenses, release notes, manifests and extracted media are mirrored in both documentation trees. Example source/text files are mirrored in `lab/`.

- `from-drive/`: lightweight local documents/release notes; original PDFs are referenced through the PDF catalog.
- `from-sdk-archives/`: SDK documentation, Markdown manuals, vendor READMEs and licenses.
- `documentation-manifest.json`: mirrored vendor-file provenance, sizes and hashes; relocated PDF provenance is in `share-only-pdf-provenance.json`.
- `download-manifest.json`: original download URLs, SDK archive hashes and unavailable items.

## Source control

Private repository: <https://github.com/doesitscript/museboard>.
Documentation, extracted media and example text/source are versioned. Bundled
vendor binaries remain on the public share/local disk, excluded by
`lab/.gitignore`. Local environments and the generated staging transport
manifest are ignored.

[Capability proposals](proposal.markdown) · [Community research](docs/COMMUNITY.md) · [Optional reconnect experiment](lab/experiments/openmuse-reconnect/README.md)
[Recording and markers](docs/ACTIVITY-CAPTURE.md) — collect labeled snippets, correct timestamps and export data for offline analysis.

[Activity recording, presets and saved signal review](docs/observations/README.md) ·
[Bedroom BCI study and workflow maps](docs/studies/bedroom-bci/README.md).
