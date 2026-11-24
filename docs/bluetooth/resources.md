# Bluetooth source resources

## Downloaded references retained in place

The developer download origin is the [Muse SDK Drive folder](https://drive.google.com/drive/folders/1ID35qK7zCvRXmQTFsbDgmPkVGhnPeCxa).
Original SDK binaries and PDFs remain on the public share. Its complete
provenance is in the [project resource index](../../RESOURCE-INDEX.md),
[download manifest](../download-manifest.json) and [PDF catalog](../PDF-ORIGINALS.md).

| Resource | Location / purpose |
| --- | --- |
| Vendor SDK API references | `docs/from-sdk-archives/`, separated by platform and release; native interfaces, presets and model details. |
| Drive release notes | `docs/from-drive/`; includes the 8.0.0 MS-03 support announcement. |
| Original Mac examples and headers | `lab/`; reference implementations preserved independently of our worker. |
| Saved support guidance | [customer-care.md](../support/customer-care.md); physical prerequisites only, not a consumer-app prerequisite for SDK development. |
| Our native worker | `native/macos/`; vendor SDK-backed transport and its tests. |

## Third-party sources and exact revisions

| Project | Source | Investigated revision |
| --- | --- | --- |
| muse-lsl | https://github.com/alexandrebarachant/muse-lsl | `e8e0e9662165b06f5fa1de3380bde7ce8c8feee2` |
| muse-js | https://github.com/urish/muse-js | `4e864578c55dd7e26d85b429863f47ccabac54a0`; npm package 3.3.0 |
| OpenMuse | https://github.com/DominiqueMakowski/OpenMuse | `a9be252188321e269537eabf609bc207be293f8c`; package 0.1.8 |
| Bleak | https://github.com/hbldh/bleak | Production dependency pinned to 3.1.0 in `pyproject.toml` / `uv.lock`; diagnostic environments may differ. |

Source trees and diagnostic environments are under `.work/diagnostics/`.
Pinned Git source archives, a README and checksums are retained under
`\\HOM-LAB-HVH-01\public\apps\muse-sdk\lab\third-party`.
The OpenMuse archive name includes its commit; a manifest records bytes,
SHA-256 and origin URL. These archives contain upstream source/test fixtures,
not our live signal recordings.

The lightweight `docs/bluetooth/` documentation is mirrored under
`/Users/joshc/HomelabSMB/hvh-01-public/apps/muse-sdk/docs/bluetooth/`.
Live result artifacts stay private under `.artifacts/labs/`; they contain
counts and state summaries, not raw EEG values. Device identifiers are retained
only in ignored diagnostic selection files when required for the next connection.

## Official and Context7 references checked

- [Muse developer entry point](https://choosemuse.com/pages/developers).
- [Muse Bluetooth troubleshooting](https://choosemuse.my.site.com/s/article/Bluetooth-Troubleshooting).
- [Muse battery/LED guidance](https://choosemuse.my.site.com/s/article/Muse-Battery-Troubleshooting).
- [Apple Command Line Tools](https://developer.apple.com/documentation/xcode/installing-the-command-line-tools).
- Context7: official Bleak sources and third-party muse-lsl documentation were
  consulted. Neither an official LibMuse nor an OpenMuse entry was resolved;
  unrelated similarly named entries were not used as evidence.

Borrowing a working connection pattern remains distinct from validated
application integration. Track dependencies, event schema, stop/disconnect,
timeouts and timing tests when promoting an implementation.

## Updated research register

[Community sources checked/planned](../COMMUNITY.md), [sustained connection](sustained-connection-research.md)
and [processing examples](../EXTERNAL-RESOURCES.md) distinguish documentation
claims from actual hardware outcomes and unmerged proposals.
