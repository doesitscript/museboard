# Project status

2026-11-23: portable lab application implemented; full native acceptance incomplete.

The frontend, local API/CLI, SQLite results, strict five-release catalog,
preflight, verified SDK preparation and original-sample build orchestration are
present. All five actual Mac archives were prepared twice successfully with
unchanged archive checksums. Original SDK source and share-only PDFs are preserved.

The real Swift SDK adapter, native XCTest/XCUITest overlays and actual MS-03 EEG
validation remain unimplemented. The current macOS 12.7.6 controller selects
CommandLineTools rather than full Xcode; the 8.0.9 sample requires macOS 13.5.
No native sample build, launch or Bluetooth session is claimed.

[Setup and commands](LABS.md) · [Execution evidence](PLAN-VERIFICATION.md) ·
[Native remaining work](../native/macos/README.md) · [Linux](LINUX-PORT.md).
