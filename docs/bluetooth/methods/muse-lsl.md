# muse-lsl: working Athena streaming diagnostic

**Observed success:** the Athena-specific driver connected, received 166 EEG
samples during the final repeated check, sent the halt command, waited two
seconds for delivery and disconnected. This is normal successful acquisition
for the bounded diagnostic. It is not yet production frontend integration.

Source: [muse-lsl](https://github.com/alexandrebarachant/muse-lsl), checkout
`e8e0e9662165b06f5fa1de3380bde7ce8c8feee2` (package version 2.5.3).
Its Athena driver uses the newer multiplexed data characteristics instead of
assuming the older Muse per-channel layout.

Run from `/Users/joshc/develop/museboard`:

```bash
OPENBLAS_NUM_THREADS=1 .work/diagnostics/python-env/bin/python -u \
  .work/diagnostics/check-athena.py
```

Summary evidence: `.artifacts/labs/live-muselsl-reboot.json`. The helper and
environment are ignored diagnostic cache files, not installed application
dependencies. See [installation history](../third-party-diagnostics.md).

**Potential blockers / next checks:** investigate sustained sessions, dropped
packets, timestamp behavior and cancellation before promoting this client into
MuseBoard. Its success does not prove any particular vendor SDK release works.
The halt/delivery wait reduces a possible command/disconnect race; it did not
resolve LibMuse's separate observed startup failure.
