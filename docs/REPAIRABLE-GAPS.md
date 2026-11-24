# Repairable gaps — what needs work, tools or verification

This distinguishes incomplete configuration from an unusable environment.
Read-only inventory: `uv run python -m backend.validation.xcode_readiness`.
Regression tests: `backend/tests/labs/test_xcode_readiness.py`. Reports identify
the check time, full-app integrity, individual signed components, lookup and
selected developer directory separately; a timeout is not reported as a missing tool.

| Gap | Evidence / source of the replacement | Work still needed |
| --- | --- | --- |
| Xcode root resource manifest | The extracted bundle lacked `Contents/_CodeSignature/CodeResources`. The exact 137,689,288-byte file was recovered from our retained, checksum-verified Xcode 14.2 installer and restored; the plist passes lint, but deep verification still fails. | Complete verification and inspect any remaining missing resources. Do not generate a replacement manifest or re-sign the app to hide the discrepancy. |
| Xcode command resolver | The app's `Developer/usr/lib/libxcrun.dylib` was absent. Signed CLT 14.2 already provides a resolver; a temporary link advanced lookup to the license check and was removed. The exact original 338,800-byte resolver was then recovered from that installer and restored. | Scoped lookup now reaches the unaccepted-license check (exit 69); full-app verification still needs diagnosis. `xcrun` is part of Apple's tools, not a separate download to guess at. |
| License / first launch / selection | Signed `xcodebuild` runs and reports 14.2/14C18. Scoped lookup with the temporary resolver reported unaccepted license terms. Global selection remains CLT. | After integrity is established, resume the owning Ansible role's authorized license/first-launch/selection steps. Administrative authentication may still be required; no license/signature bypass was applied. |
| Native tests versus the entire IDE | Swift, XCTest and xcodebuild individually passed signature checks even while the full bundle failed. | Run the existing Swift suite as soon as verified lookup/setup works. Component availability alone does not prove the complete IDE ready. |
| Node command selection | Node 24.21.0 is already installed and pinned in `.nvmrc`; a fresh generic shell can still select Node 20. Node command links were restored by the locked install. | Run `nvm use` in the project before npm commands. No replacement Node download is currently indicated. |
| Python/browser tools | The pinned uv environment and real Playwright integration tests run locally. | No new dependency/tool replacement is indicated by the current tests. Keep lockfiles and scoped environments; do not replace working tools because Xcode failed a separate check. |
| SDK 8.0.9 original application's OS floor | The supplied app targets macOS 13.5; this Mac is 12.7.6. | Use a suitable newer validation host if that vendor example is needed. A resolver/configuration fix cannot make that deployment target supported here. Current product OpenMuse work can continue. |
| Contact/timing/dropout analysis | Current unknown contact quality, relative timestamps and real disconnects are documented; synthetic coverage is not physical evidence. | Engineering plus labeled/reference/device trials, prioritized in [validation gates](VALIDATION-GATES.md). These are not missing installer packages. |
| Browser Athena support | The inspected muse-js path requests legacy data characteristics absent on this headband. | A researched Athena adapter could be contributed later. The chosen OpenMuse/Bleak path already supplies acquisition; adding another product pipeline is not required now. |

The Xcode repair belongs to `dotfile-vnext/roles/xcode_toolchain`; its temporary
experiment/recovery ledger is
`docs/one_off_tasks/2026-11-24--xcode-signature-repair/README.md` in that repo.
App resources come from the retained signed installer, not another Xcode version.
[Xcode history](bluetooth/xcode.md) records outcomes; [brief deferrals](../brief_deferral.MD)
contain runnable follow-ups. Keep implementation gaps separate from postponed runs.
