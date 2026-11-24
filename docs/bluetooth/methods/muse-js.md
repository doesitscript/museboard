# muse-js: discovery succeeds, legacy protocol assumption fails

**Observed partial success:** real Chromium Web Bluetooth found and selected
Muse. **Observed failure:** muse-js 3.3.0 then requested telemetry characteristic
`273e000b-4c4d-454d-96be-f03bac821358`, which the connected Athena did not expose.
It received no EEG. The browser attempt used physical Bluetooth, not simulated
devices.

In plain language, the browser found the right hardware, but this version of
the library asked for an older-model data field. That is a failed initialization
step, not normal completed streaming and not proof that browser Bluetooth
cannot support Athena.

**Potential blocker / next check:** this version's older protocol assumptions
may need an Athena-specific adapter. Inspect its characteristic discovery and
decoder against the working OpenMuse/muse-lsl implementations before attempting
that extension. A missing field here is not proof that no future version or
extension could work. No production replacement was introduced.

Source: [muse-js](https://github.com/urish/muse-js), checkout
`4e864578c55dd7e26d85b429863f47ccabac54a0`; installed npm package 3.3.0.
Harness: `.work/diagnostics/js-runner/try-browser.cjs`.
Evidence: `.artifacts/labs/thirdparty-js.json`.
