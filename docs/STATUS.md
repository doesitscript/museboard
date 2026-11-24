# Project status

2026-11-24: OpenMuse/Bleak integrated as default; full native SDK acceptance incomplete.

The frontend, local API/CLI, SQLite results, strict five-release catalog,
preflight, verified SDK preparation and original-sample build orchestration are
present. All five actual Mac archives were prepared twice successfully with
unchanged archive checksums. Original SDK source and share-only PDFs are preserved.

The real Swift SDK adapter and native core/linked-fixture tests are present.
Original-sample XCTest/XCUITest overlays and SDK-specific MS-03 EEG acceptance
remain incomplete. After reboot, independent Bleak connected to Athena and
muse-lsl streamed 166 EEG samples and disconnected. LibMuse 8.0.5 discovered
and connected but failed in StartStreaming with BadStateError. OpenMuse 0.1.8
also connected, decoded 150 EEG samples and disconnected, reporting firmware
3.1.29. muse-js reached the device but requested an absent legacy characteristic;
an Athena protocol-support gap remains a potential blocker to investigate.
See [plain-language method results and next checks](bluetooth/README.md).
The application now owns a pinned OpenMuse/Bleak child process with bounded
events and explicit transport provenance. A real 60-second API/WS session
received 15,252 four-channel EEG samples and cleaned up. The ten-minute synthetic
trial passed. The requested ten-minute hardware trial ended early with Bluetooth
connection loss after 129,546 samples; cause unconfirmed. A subsequent dashboard
reconnect displayed EEG and disconnected cleanly; a later 120-second trial also
lost Bluetooth after 16,748 observed samples. Final results are recorded in
[verification](PLAN-VERIFICATION.md). Contact quality, physical packet loss and
clock accuracy remain unvalidated. [Recommended path and annotated tree](bluetooth/recommendation.md)
and [precise scenario gaps](testing/scenarios/README.md).
The current macOS 12.7.6 controller selects
CommandLineTools rather than full Xcode; the 8.0.9 sample requires macOS 13.5.
No original sample build or launch is claimed. The user reboot interrupted
Xcode 14.2 installation. Its verified installer is now cached locally and
Apple's extraction completed. The apply then stopped at signature verification:
`invalid resource directory (directory or signature have been modified)`.
The bundle's `_CodeSignature/CodeResources` is absent; first-launch/selection
remain blocked. See [priority and readiness actions](VALIDATION-GATES.md).
The installer is verified on the public share and the Downloads duplicate has
been removed. Phone Bluetooth must be
off explicitly; Airplane Mode alone does not prove isolation.

[Setup and commands](LABS.md) · [Execution evidence](PLAN-VERIFICATION.md) ·
[Native remaining work](../native/macos/README.md) · [Linux](LINUX-PORT.md).

Product direction now treats historical SDK preparation/builds as developer
tooling. The five-row table is not a product capability matrix; no expandable
rows or build-system expansion is planned. [Decision and showcase write-up](PRODUCT-DIRECTION.md).
