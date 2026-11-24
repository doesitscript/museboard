# Muse SDK documentation for MuseBoard

[Product direction](PRODUCT-DIRECTION.md) · [Validation priorities and blockers](VALIDATION-GATES.md) · [Runnable deferrals](../brief_deferral.MD).

[Running the lab app](LABS.md) · [Current verification](PLAN-VERIFICATION.md) ·
[Native remaining work](../native/macos/README.md).

[Bluetooth connection work](bluetooth/README.md): plain-language method results,
OpenMuse/muse-lsl commands, potential blockers and the role of Xcode.

[Recommended transport and file tree](bluetooth/recommendation.md) ·
[Scenario registry and remaining validations](testing/scenarios/README.md) ·
[Electrode contact guidance](bluetooth/electrode-contact.md).

[PDFs converted to Markdown with extracted media](PDF-MARKDOWN.md).

Original download source: <https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa>

Retrieved on 2026-11-21 for the MuseBoard project at
`/Users/joshc/develop/museboard`.

The original snapshot contained 13,862 vendor documentation files,
including standalone Drive documents and offline API pages, images, stylesheets,
and scripts extracted from all 33 SDK archives.
Paths retain version and platform separation. Google Docs are exported as DOCX.

- `from-drive/`: documents and release notes shared separately on Drive.
- `from-sdk-archives/`: SDK documentation, vendor READMEs and licenses.
- `documentation-manifest.json`: source archive/member or Drive path, bytes and SHA-256.
- `download-manifest.json`: original download URLs, SDK archive checksums and unavailable files.

## Start here — SDK overview topics

- [Complete overview: Markdown](overview/muse-sdk-overview.md), [offline HTML](overview/muse-sdk-overview.html), [PDF](<smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/overview/muse-sdk-overview.pdf>), [Word](overview/muse-sdk-overview.docx).
- [Community and support](COMMUNITY.md), including [r/museheadband](https://www.reddit.com/r/museheadband/).

- [What is the Muse SDK & what is included?](overview/01-what-is-the-muse-sdk.md)
- [Get Started with SDK](overview/02-get-started-with-sdk.md)
- [How do I use the SDK?](overview/03-how-to-use-the-sdk.md)
- [How can I get support for SDK technical questions and troubleshooting?](overview/04-sdk-support-and-troubleshooting.md)
- [Does this support building for iOS with a unity plugin?](overview/05-ios-unity-plugin-support.md)

## Standalone documents

- [release-note.md](from-drive/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/release-note.md)
- [release-note.md](from-drive/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/release-note.md)
- [Muse SDK.docx](from-drive/Muse%20SDK.docx)
- [Muse Lab Guide for SDK Users V1.7.pdf](<smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/from-drive/MuseLab/Muse%20Lab%20Guide%20for%20SDK%20Users%20V1.7.pdf>)
- [Muse Lab Guide for SDK Users V1.6.pdf](<smb://HOM-LAB-HVH-01/public/apps/muse-sdk/docs/from-drive/MuseLab/MuseLab%201.9.6/Muse%20Lab%20Guide%20for%20SDK%20Users%20V1.6.pdf>)

## Offline API entry points

- [libmuse_android_7.0.13](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.0.13/libmuse_android_7.0.13/doc/index.html)
- [libmuse_ios_7.0.13](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.0.13/libmuse_ios_7.0.13/doc/index.html)
- [libmuse_windows_7.0.13](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.0.13/libmuse_windows_7.0.13/doc/index.html)
- [libmuse_android_7.1.1](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.1.1/libmuse_android_7.1.1/doc/index.html)
- [libmuse_catalyst_7.1.1](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.1.1/libmuse_catalyst_7.1.1/doc/index.html)
- [libmuse_ios_7.1.1](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.1.1/libmuse_ios_7.1.1/doc/index.html)
- [libmuse_macos_7.1.1](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.1.1/libmuse_macos_7.1.1/doc/index.html)
- [libmuse_windows_7.1.1](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.1.1/libmuse_windows_7.1.1/doc/index.html)
- [libmuse_android_7.2.2](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/libmuse_android_7.2.2/doc/index.html)
- [libmuse_catalyst_7.2.2](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/libmuse_catalyst_7.2.2/doc/index.html)
- [libmuse_ios_7.2.2](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/libmuse_ios_7.2.2/doc/index.html)
- [libmuse_macos_7.2.2](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/libmuse_macos_7.2.2/doc/index.html)
- [libmuse_windows_7.2.2](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%207.2.2/libmuse_windows_7.2.2/doc/index.html)
- [libmuse_android_8.0.0](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/libmuse_android_8.0.0/doc/index.html)
- [libmuse_catalyst_8.0.0](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/libmuse_catalyst_8.0.0/doc/index.html)
- [libmuse_ios_8.0.0](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/libmuse_ios_8.0.0/doc/index.html)
- [libmuse_macos_8.0.0](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/libmuse_macos_8.0.0/doc/index.html)
- [libmuse_windows_8.0.0](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.0/libmuse_windows_8.0.0/doc/index.html)
- [libmuse_android_8.0.5](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_android_8.0.5/doc/index.html)
- [libmuse_catalyst_8.0.5](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_catalyst_8.0.5/doc/index.html)
- [libmuse_ios_8.0.5](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_ios_8.0.5/doc/index.html)
- [libmuse_macos_8.0.5](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_macos_8.0.5/doc/index.html)
- [libmuse_windows_8.0.5](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.5/libmuse_windows_8.0.5/doc/index.html)
- [libmuse_android_8.0.9](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.9/libmuse_android_8.0.9/doc/index.html)
- [libmuse_catalyst_8.0.9](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.9/libmuse_catalyst_8.0.9/doc/index.html)
- [libmuse_ios_8.0.9](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.9/libmuse_ios_8.0.9/doc/index.html)
- [libmuse_macos_8.0.9](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.9/libmuse_macos_8.0.9/doc/index.html)
- [libmuse_windows_8.0.9](from-sdk-archives/Muse%20SDK%20_%20RDK/Muse%20SDK/Muse%20SDK%208.0.9/libmuse_windows_8.0.9/doc/index.html)

## Unavailable source item

The folder lists 47 files; 46 could be downloaded. Google has disabled
viewer downloads for this item, so it is linked here rather than included:

- [Muse SDK _ RDK/Muse SDK/Muse SDK - Release notes](https://drive.google.com/uc?id=1plVibL6z-0FJo2Dh8ftmSb2un36CqbCI)

> Sorry, the owner hasn't given you permission to download this file.

The owner or an editor must enable downloads or supply a downloadable copy.
The SDK archives and the separately shared `release-note.md` files are included.

## Storage policy and original sources

Original PDFs are stored **only on the public share**. [PDF paths, source URLs and re-download instructions](PDF-ORIGINALS.md).
Markdown, HTML, licenses, release notes, manifests and extracted media are mirrored in both documentation trees. Example source/text files are mirrored in `lab/`.

- `from-drive/`: lightweight local documents/release notes; original PDFs are referenced through the PDF catalog.
- `from-sdk-archives/`: SDK documentation, Markdown manuals, vendor READMEs and licenses.
- `documentation-manifest.json`: mirrored vendor-file provenance, sizes and hashes; relocated PDF provenance is in `share-only-pdf-provenance.json`.
- `download-manifest.json`: original download URLs, SDK archive hashes and unavailable items.
