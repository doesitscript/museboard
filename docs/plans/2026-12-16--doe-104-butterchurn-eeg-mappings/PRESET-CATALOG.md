# Installed default preset catalog — static declarations

Source: `butterchurn-presets@2.4.7` default `getPresets()`; 100 entries.
All share the upstream EEG conversion and stock feature calculation described in [MAPPINGS.md](MAPPINGS.md).

Custom waves: 22 presets declare only time-waveform input, 7 only spectrum input,
3 both and 68 no base-enabled custom waves. This does not count the separate basic
waveform. 85 presets provide custom warp text; 84 provide custom composite text.

These are base declarations and explicit source-token references, not executed/effective
settings, measured visual effects or proof of sensitivity. Defaults are applied where
omitted. Equations can override base settings and overwrite referenced values. “none”
means no base-enabled custom-wave slot; it does not mean no EEG influence. “default”
shader means empty custom shader text, not no rendering. Time/random references in this
table are preset-local; engine time/noise/random infrastructure exists independently.

Machine-readable metadata and serialized-record SHA-256 fingerprints: [PRESET-CATALOG.json](PRESET-CATALOG.json).
No vendor source or EEG samples are copied into these tables.

| Preset | Explicit feature/time/random tokens | Custom waves: count / input | Base-enabled shapes | Basic mode / alpha / smoothing | Warp / composite |
| --- | --- | --- | --- | --- | --- |
| $$$ Royal - Mashup (197) | bass, bass_att, mid, time, treb, value2 | 3 / waveform | 1 | 0 / 0.001 / 0.75 | custom / custom |
| $$$ Royal - Mashup (220) | bass, bass_att, mid_att, rand_frame, time, treb, treb_att, value1, value2 | 3 / FFT | 0 | 7 / 4.1 / 0.63 | custom / default |
| $$$ Royal - Mashup (431) | bass_att, frame, mid_att, rand_frame, rand_preset, time, treb_att | 0 / none | 0 | 7 / 0.001 / 0.45 | custom / custom |
| _Aderrasi - Wanderer in Curved Space - mash0000 - faclempt kibitzing meshuggana schmaltz (Geiss color mix) | bass, bass_att, time | 0 / none | 0 | 5 / 100 / 0.5 | custom / custom |
| _Geiss - Artifact 01 | frame, time | 0 / none | 0 | 7 / 1.193 / 0 | custom / custom |
| _Geiss - Desert Rose 2 | bass_att, frame, time | 0 / none | 0 | 2 / 0.274 / 0.09 | custom / custom |
| _Geiss - untitled | bass_att, frame, mid_att, rand_frame, time, treb, treb_att | 0 / none | 1 | 0 / 0.001 / 0.63 | custom / custom |
| _Mig_049 | bass_att, frame, time, treb | 0 / none | 3 | 0 / 0.001 / 0 | custom / custom |
| _Mig_085 | bass, bass_att, time | 2 / waveform | 0 | 2 / 0.001 / 0.9 | custom / custom |
| _Rovastar + Geiss - Hurricane Nightmare (Posterize Mix) | bass, bass_att, time | 0 / none | 0 | 1 / 0.3 / 0.5 | default / custom |
| Aderrasi + Geiss - Airhandler (Kali Mix) - Canvas Mix | rand_frame, time | 0 / none | 0 | 1 / 3.072644 / 0 | custom / custom |
| Aderrasi - Potion of Spirits | bass_att, time | 0 / none | 0 | 5 / 0.001185 / 0.9 | default / default |
| Aderrasi - Songflower (Moss Posy) | bass_att, time | 0 / none | 0 | 5 / 0.001 / 0.5 | default / default |
| Aderrasi - Storm of the Eye (Thunder) - mash0000 - quasi pseudo meta concentrics | bass_att, time, treb | 0 / none | 0 | 2 / 100 / 0.5 | custom / default |
| An AdamFX n Martin Infusion 2 flexi - Why The Sky Looks Diffrent Today - AdamFx n Martin Infusion - Tack Tile Disfunction B | bass, bass_att, fps, mid, mid_att, rand_frame, time, treb, treb_att | 0 / none | 1 | 0 / 0.009 / 0 | custom / custom |
| cope + martin - mother-of-pearl | bass, mid, rand_frame, time, treb | 0 / none | 0 | 6 / 1.17 / 0 | custom / custom |
| Cope - The Neverending Explosion of Red Liquid Fire | bass, bass_att, mid, rand_frame, time, treb | 0 / none | 0 | 1 / 0.001 / 0 | custom / custom |
| Eo.S. + Phat - cubetrace - v2 | bass, fps, mid, treb | 2 / waveform | 4 | 2 / 0.001 / 0.9 | default / default |
| Eo.S. + Zylot - skylight (Stained Glass Majesty mix) | bass, mid, time, treb | 0 / none | 3 | 2 / 0.019788 / 0.9 | default / default |
| Eo.S. - glowsticks v2 05 and proton lights (+Krash′s beat code) _Phat_remix02b | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 4 / waveform | 0 | 2 / 0.001 / 0.9 | default / default |
| fiShbRaiN + Flexi - witchcraft 2.0 | bass, fps, mid, rand_frame, time, treb | 4 / waveform | 0 | 7 / 0.001 / 0.63 | custom / custom |
| flexi + amandio c - organic [random mashup] | bass, bass_att, fps, mid, time, treb_att | 0 / none | 4 | 0 / 0.001 / 0.75 | custom / custom |
| flexi + amandio c - organic12-3d-2.milk | bass, fps, mid, rand_frame, time, treb | 0 / none | 0 | 7 / 0.001 / 0.45 | custom / custom |
| Flexi + amandio c - piercing 05 - Kopie (2) - Kopie | bass, fps, mid, rand_frame, time, treb | 0 / none | 1 | 5 / 0 / 0.63 | custom / custom |
| flexi + fishbrain - neon mindblob grafitti | bass, fps, mid, rand_frame, treb, value1 | 1 / waveform | 4 | 7 / 0.001 / 0 | custom / custom |
| flexi + geiss - pogo cubes vs. tokamak vs. game of life [stahls jelly 4.5 finish] | bass, bass_att, fps, mid, treb, treb_att, value1 | 1 / waveform | 3 | 0 / 1.413 / 0 | custom / custom |
| Flexi + Martin - astral projection | bass, fps, mid, mid_att, time, treb, treb_att | 4 / waveform | 4 | 0 / 0.001 / 0.9 | custom / custom |
| Flexi + Martin - cascading decay swing | bass, fps, mid, rand_frame, time, treb | 0 / none | 0 | 0 / 0.001 / 0 | custom / custom |
| Flexi + stahlregen - jelly showoff parade | bass, treb | 0 / none | 0 | 0 / 0.207 / 0 | custom / custom |
| Flexi - alien fish pond | fps, random, value1, value2 | 1 / FFT | 1 | 0 / 0.004 / 0 | custom / custom |
| Flexi - area 51 | bass, bass_att, fps, mid, treb, treb_att | 0 / none | 0 | 0 / 0.9 / 0 | custom / custom |
| flexi - bouncing balls [double mindblob neon mix] | bass, bass_att, fps, mid, rand_frame, treb, treb_att, value1 | 1 / waveform | 2 | 0 / 1.413 / 0 | custom / custom |
| Flexi - infused with the spiral | bass, mid, mid_att, treb | 1 / FFT | 1 | 0 / 0.001 / 0 | custom / custom |
| Flexi - mindblob [shiny mix] | bass, treb | 0 / none | 1 | 0 / 2.789 / 0 | custom / custom |
| Flexi - mindblob mix | bass, fps, treb | 0 / none | 1 | 0 / 0.004 / 0 | custom / custom |
| flexi - mom, why the sky looks different today | bass, bass_att, time, treb, treb_att | 0 / none | 1 | 0 / 0.004 / 0 | custom / custom |
| flexi - patternton, district of media, capitol of the united abstractions of fractopia | time, value1 | 1 / waveform | 1 | 0 / 0.004 / 0 | custom / custom |
| Flexi - predator-prey-spirals | bass, fps, rand_frame, treb | 0 / none | 0 | 7 / 0.001 / 0.63 | custom / custom |
| Flexi - smashing fractals [acid etching mix] | bass, fps, treb | 0 / none | 3 | 1 / 0.004 / 0 | custom / custom |
| flexi - swing out on the spiral | bass, fps, mid, rand_frame, time, treb | 0 / none | 0 | 0 / 0.001 / 0 | custom / custom |
| Flexi - truly soft piece of software - this is generic texturing (Jelly)  | none | 0 / none | 1 | 0 / 0.004 / 0 | custom / custom |
| flexi - what is the matrix | time, value1 | 1 / waveform | 1 | 0 / 0.004 / 0 | custom / custom |
| Flexi, fishbrain, Geiss + Martin - tokamak witchery | bass, mid, rand_frame, time, treb | 4 / waveform | 0 | 7 / 0.001 / 0.63 | custom / custom |
| Flexi, martin + geiss - dedicated to the sherwin maxawow | bass, mid, rand_frame, time, treb | 0 / none | 0 | 0 / 0.001 / 0 | custom / custom |
| Fumbling_Foo & Flexi, Martin, Orb, Unchained - Star Nova v7b | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 1 / FFT | 1 | 0 / 0.001 / 0.75 | custom / custom |
| Geiss + Flexi + Martin - disconnected | bass, bass_att, fps, mid, mid_att, rand_frame, time, treb, treb_att | 1 / FFT | 1 | 0 / 0.001 / 0 | custom / custom |
| Geiss - Cauldron - painterly 2 (saturation remix) | frame, time | 0 / none | 0 | 1 / 2.707 / 0.1 | custom / custom |
| Geiss - Reaction Diffusion 2 | bass_att, frame, rand_frame, time, treb_att | 0 / none | 0 | 7 / 0 / 0.522 | custom / custom |
| Geiss - Spiral Artifact | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 0 | 6 / 100 / 0.9 | custom / custom |
| Geiss - Thumb Drum | frame, mid_att, rand_frame, time, treb_att | 0 / none | 0 | 5 / 0 / 0.63 | custom / custom |
| Geiss, Flexi + Stahlregen - Thumbdrum Tokamak [crossfiring aftermath jelly mashup] | rand_frame, time, treb_att | 0 / none | 0 | 5 / 0 / 0.63 | custom / custom |
| Goody - The Wild Vort | bass, mid, mid_att, time, treb | 0 / none | 1 | 2 / 0.001 / 0.9 | custom / custom |
| high-altitude basket unraveling - singh grooves nitrogen argon nz+ | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 1 | 6 / 0.001 / 0.54 | custom / custom |
| Idiot - Star Of Annon | bass, bass_att, mid, mid_att, time, treb, treb_att | 0 / none | 0 | 2 / 4.099998 / 0.63 | default / default |
| Krash + Illusion - Spiral Movement | bass, bass_att, frame, mid, time, treb_att | 0 / none | 0 | 1 / 1 / 0.75 | default / default |
| martin + flexi - diamond cutter [prismaticvortex.com] - camille - i wish i wish i wish i was constrained | bass, bass_att, mid, rand_frame, time, treb | 0 / none | 2 | 7 / 0.001 / 0.63 | custom / custom |
| Martin - acid wiring | bass, fps, mid, rand_frame, time, treb | 0 / none | 1 | 4 / 0.001 / 0.45 | custom / custom |
| martin - angel flight | bass, fps, mid, time, treb | 2 / FFT+waveform | 1 | 7 / 0.39158 / 0.504 | custom / custom |
| martin - another kind of groove | bass, fps, mid, time, treb | 0 / none | 2 | 4 / 0.391579 / 0.45 | custom / custom |
| martin - bombyx mori | bass, bass_att, fps, frame, mid, mid_att, time, treb, treb_att | 1 / waveform | 1 | 6 / 0.001 / 0 | custom / custom |
| martin - castle in the air | bass_att, fps, mid_att, rand_frame, time, treb_att | 0 / none | 0 | 7 / 0.001 / 0.45 | custom / custom |
| martin - chain breaker | bass, bass_att, fps, frame, mid, mid_att, treb, treb_att, value1, value2 | 1 / FFT | 1 | 0 / 0.001 / 0 | custom / custom |
| Martin - charisma | bass, bass_att, fps, frame, mid, rand_frame, time, treb | 1 / waveform | 0 | 4 / 0.33064 / 0.108 | custom / custom |
| martin - disco mix 4 | bass, bass_att, fps, mid, mid_att, rand_frame, time, treb, treb_att | 1 / waveform | 2 | 2 / 0.001 / 0 | custom / custom |
| martin - extreme heat | bass, fps, rand_frame, rand_preset, time, treb | 1 / waveform | 1 | 5 / 0.001 / 0.45 | custom / custom |
| martin - frosty caves 2 | bass, fps, mid, rand_frame, rand_preset, time, treb | 0 / none | 0 | 7 / 0.001 / 0.45 | custom / custom |
| martin - fruit machine | bass, bass_att, fps, mid, mid_att, rand_frame, time, treb, treb_att | 0 / none | 3 | 5 / 0.001 / 0 | custom / custom |
| martin - ghost city | bass, fps, mid, time, treb | 0 / none | 0 | 6 / 0.001 / 0.45 | custom / custom |
| martin - glass corridor | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 0 | 6 / 0.001 / 0.45 | custom / custom |
| martin - infinity (2010 update) | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 2 | 0 / 0.002 / 0 | custom / custom |
| Martin - liquid arrows | bass, fps, mid, time, treb | 0 / none | 1 | 5 / 0.001 / 0.504 | custom / custom |
| martin - mandelbox explorer - high speed demo version | fps, rand_frame, time | 0 / none | 0 | 7 / 0.001 / 0.45 | custom / custom |
| martin - mucus cervix | bass, fps, mid, time, treb | 0 / none | 1 | 7 / 0.001 / 0.45 | custom / custom |
| Martin - QBikal - Surface Turbulence IIb | bass, fps, mid, time, treb, value1, value2 | 4 / FFT+waveform | 0 | 4 / 0.001 / 0.45 | custom / custom |
| martin - reflections on black tiles | bass, bass_att, fps, mid, rand_frame, time, treb, value1, value2 | 1 / waveform | 2 | 0 / 0.001 / 0.45 | custom / custom |
| martin - stormy sea (2010 update) | bass, bass_att, fps, rand_preset, time, treb | 0 / none | 2 | 6 / 0.001 / 0.54 | custom / custom |
| martin - The Bridge of Khazad-Dum | bass, fps, rand_preset, time, treb | 0 / none | 2 | 4 / 0.001 / 0.45 | custom / custom |
| martin - witchcraft reloaded | bass, bass_att, fps, frame, mid, mid_att, time, treb, treb_att, value1, value2 | 2 / waveform | 1 | 6 / 0.001 / 0.09 | custom / custom |
| martin [shadow harlequins shape code] - fata morgana | bass, bass_att, fps, frame, mid, mid_att, rand_preset, time, treb, treb_att | 0 / none | 4 | 0 / 0.001 / 0 | custom / custom |
| martin, flexi, fishbrain + sto - enterstate [random mashup] | bass, fps, mid, time, treb, value1 | 3 / FFT+waveform | 0 | 3 / 100 / 0.9 | custom / custom |
| Milk Artist At our Best - FED - SlowFast Ft AdamFX n Martin - HD CosmoFX | bass_att, frame, treb_att | 1 / waveform | 0 | 4 / 0.331 / 0.108 | custom / custom |
| ORB - Waaa | bass, bass_att, mid, time, treb | 3 / FFT | 3 | 1 / 0.001 / 0.75 | custom / custom |
| Phat+fiShbRaiN+Eo.S_Mandala_Chasers_remix | bass, bass_att, fps, mid, time, treb, treb_att | 3 / waveform | 3 | 7 / 0.001 / 0.63 | default / default |
| Rovastar + Loadus + Geiss - FractalDrop (Triple Mix) | bass, bass_att, rand_frame, time, treb_att | 0 / none | 4 | 7 / 0.1 / 0.9 | custom / custom |
| Rovastar - Oozing Resistance | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 0 | 0 / 4.099998 / 0.63 | default / default |
| sawtooth grin roam | bass, fps, mid, treb | 0 / none | 2 | 7 / 0.001 / 0.63 | custom / custom |
| shifter - dark tides bdrv mix 2 | bass, fps, mid, time, treb | 0 / none | 1 | 7 / 4.1 / 0.504 | custom / custom |
| suksma - heretical crosscut playpen | bass, bass_att, fps, mid, rand_frame, time, treb, treb_att | 0 / none | 4 | 0 / 0.625 / 0 | custom / custom |
| suksma - Rovastar - Sunflower Passion (Enlightment Mix)_Phat_edit + flexi und martin shaders - circumflex in character classes in regular expression | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 4 | 0 / 3.645 / 0.5 | custom / custom |
| suksma - uninitialized variabowl (hydroponic chronic) | bass, mid, time, treb | 0 / none | 1 | 0 / 0.401 / 0 | custom / custom |
| suksma - vector exp 1 - couldn′t not | bass, bass_att, mid, mid_att, time, treb, treb_att | 0 / none | 0 | 0 / 1 / 0.75 | custom / custom |
| TonyMilkdrop - Leonardo Da Vinci's Balloon [Flexi - merry-go-round + techstyle] | bass, bass_att, fps, mid, mid_att, rand_frame, time, treb, treb_att | 0 / none | 0 | 1 / 0.8 / 0.45 | custom / custom |
| TonyMilkdrop - Magellan's Nebula [Flexi - you enter first + multiverse] | bass, bass_att, fps, mid, mid_att, time, treb, treb_att | 0 / none | 1 | 1 / 0.8 / 0.9 | custom / custom |
| Unchained & Rovastar - Wormhole Pillars (Hall of Shadows mix) | bass, bass_att, time | 0 / none | 0 | 7 / 100 / 0.5 | default / default |
| Unchained - Rewop | bass_att, mid_att, time, treb_att | 0 / none | 0 | 1 / 1.254574 / 0 | default / default |
| Unchained - Unified Drag 2 | bass_att, mid_att, time, treb_att | 0 / none | 0 | 5 / 1.254574 / 0 | default / default |
| yin - 191 - Temporal singularities | bass, bass_att, fps, frame, mid_att, time, treb_att | 0 / none | 0 | 7 / 0.997938 / 0 | default / default |
| Zylot - Paint Spill (Music Reactive Paint Mix) | bass, bass_att, mid, mid_att, time, treb_att, value1, value2 | 1 / waveform | 0 | 2 / 0.001 / 0.75 | custom / custom |
| Zylot - Star Ornament | bass, bass_att, frame, mid, time, treb, treb_att | 0 / none | 4 | 0 / 0.001185 / 0.27 | default / default |
| Zylot - True Visionary (Final Mix) | bass, bass_att, mid, time, treb, treb_att | 1 / waveform | 0 | 0 / 0.001 / 0.27 | custom / custom |

## W09 Full 100-Preset Compliance Audit (`butterchurn-presets@2.4.7`)

Generated reproducibly via `node experiments/butterchurn-eeg-sandbox/audit_catalog.mjs` into [CATALOG-AUDIT.json](CATALOG-AUDIT.json) using the W06 §3.2 taxonomy (`audit-gate.ts` rules: `sampler_noise_*`, `rand_frame`, `rand_preset`, `time` in `warp`/`comp` GLSL).

- **Total stock presets audited:** 100
- **Clean-shader presets (0 forbidden GLSL tokens):** 47
- **Shader-blocked presets (forbidden GLSL tokens in warp/comp):** 53
- **`compliant_closure_adapted` (enabled in MuseBoard Route A sandbox):** **6** (`_Mig_085`, `Zylot - Star Ornament`, `Goody - The Wild Vort`, `_Mig_049`, `Zylot - True Visionary (Final Mix)`, `Flexi - smashing fractals [acid etching mix]`)
- **`shader_adapted_with_provenance`:** **0** (none required in W09; 47 noise/time-free presets already provide multi-archetype Route A coverage without custom GLSL rewrites)
- **`unsupported_excluded` (fail-closed rejected by `audit-gate.ts` / excluded from HUD):** **94** (53 shader-blocked + 41 clean-shader without authored Route A closure adapters yet — never run with hidden decorative fallback)

| Preset | W09 Disposition | Forbidden Shader Tokens | Structure (warp/comp/waves/shapes/pxEq) | Retained / Muted Controls & Reason |
| --- | --- | --- | --- | --- |
| $$$ Royal - Mashup (197) | `unsupported_excluded` | none | custom/custom/w:3/s:1/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| $$$ Royal - Mashup (220) | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/def/w:3/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| $$$ Royal - Mashup (431) | `unsupported_excluded` | rand_frame, rand_preset, sampler_noise_*, time | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, rand_preset, sampler_noise_*, time. |
| Aderrasi + Geiss - Airhandler (Kali Mix) - Canvas Mix | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Aderrasi - Potion of Spirits | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Aderrasi - Songflower (Moss Posy) | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Aderrasi - Storm of the Eye (Thunder) - mash0000 - quasi pseudo meta concentrics | `unsupported_excluded` | sampler_noise_* | custom/def/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*. |
| An AdamFX n Martin Infusion 2 flexi - Why The Sky Looks Diffrent Today - AdamFx n Martin Infusion - Tack Tile Disfunction B | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:1/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Cope - The Neverending Explosion of Red Liquid Fire | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Eo.S. + Phat - cubetrace - v2 | `unsupported_excluded` | none | def/def/w:2/s:4/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Eo.S. + Zylot - skylight (Stained Glass Majesty mix) | `unsupported_excluded` | none | def/def/w:0/s:3/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Eo.S. - glowsticks v2 05 and proton lights (+Krash′s beat code) _Phat_remix02b | `unsupported_excluded` | none | def/def/w:4/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi + Martin - astral projection | `unsupported_excluded` | sampler_noise_*, time | custom/custom/w:4/s:4/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*, time. |
| Flexi + Martin - cascading decay swing | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Flexi + amandio c - piercing 05 - Kopie (2) - Kopie | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:1/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Flexi + stahlregen - jelly showoff parade | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi - alien fish pond | `unsupported_excluded` | sampler_noise_* | custom/custom/w:1/s:1/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*. |
| Flexi - area 51 | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi - infused with the spiral | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi - mindblob [shiny mix] | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi - mindblob mix | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi - predator-prey-spirals | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Flexi - smashing fractals [acid etching mix] | `compliant_closure_adapted` | none | custom/custom/w:0/s:3/px:0 | Mappings: `smashing_fractals_r02_rings_r01_tint_v1`. Retained: shapes[0..2] concentric 100-sided additive rings rad/ang/x/y/RGB; zoom & custom blur-gradient acid-etching warp/comp shaders. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels, stock bass/treb/fps closures replaced. |
| Flexi - truly soft piece of software - this is generic texturing (Jelly)  | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Flexi, fishbrain, Geiss + Martin - tokamak witchery | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:4/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Flexi, martin + geiss - dedicated to the sherwin maxawow | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Fumbling_Foo & Flexi, Martin, Orb, Unchained - Star Nova v7b | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Geiss + Flexi + Martin - disconnected | `unsupported_excluded` | rand_frame | custom/custom/w:1/s:1/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame. |
| Geiss - Cauldron - painterly 2 (saturation remix) | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Geiss - Reaction Diffusion 2 | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Geiss - Spiral Artifact | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Geiss - Thumb Drum | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Geiss, Flexi + Stahlregen - Thumbdrum Tokamak [crossfiring aftermath jelly mashup] | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Goody - The Wild Vort | `compliant_closure_adapted` | none | custom/custom/w:0/s:1/px:1 | Mappings: `wild_vort_r02_twist_r05_centroid_v1`. Retained: shapes[0] 20-sided textured additive core x/y/rad/ang/RGB; pixel_eqs angular vortex rot(ang, q1); zoom & mirrored warp/comp feedback shaders. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels, stock pixel_eqs time/mid_att replaced with host phase. |
| Idiot - Star Of Annon | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Krash + Illusion - Spiral Movement | `unsupported_excluded` | none | def/def/w:0/s:0/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Martin - QBikal - Surface Turbulence IIb | `unsupported_excluded` | sampler_noise_*, time | custom/custom/w:4/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*, time. |
| Martin - acid wiring | `unsupported_excluded` | rand_frame, time | custom/custom/w:0/s:1/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, time. |
| Martin - charisma | `unsupported_excluded` | rand_frame, sampler_noise_*, time | custom/custom/w:1/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*, time. |
| Martin - liquid arrows | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Milk Artist At our Best - FED - SlowFast Ft AdamFX n Martin - HD CosmoFX | `unsupported_excluded` | none | custom/custom/w:1/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| ORB - Waaa | `unsupported_excluded` | none | custom/custom/w:3/s:3/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Phat+fiShbRaiN+Eo.S_Mandala_Chasers_remix | `unsupported_excluded` | none | def/def/w:3/s:3/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Rovastar + Loadus + Geiss - FractalDrop (Triple Mix) | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:4/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| Rovastar - Oozing Resistance | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| TonyMilkdrop - Leonardo Da Vinci's Balloon [Flexi - merry-go-round + techstyle] | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| TonyMilkdrop - Magellan's Nebula [Flexi - you enter first + multiverse] | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Unchained & Rovastar - Wormhole Pillars (Hall of Shadows mix) | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Unchained - Rewop | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Unchained - Unified Drag 2 | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| Zylot - Paint Spill (Music Reactive Paint Mix) | `unsupported_excluded` | time | custom/custom/w:1/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| Zylot - Star Ornament | `compliant_closure_adapted` | none | def/def/w:0/s:4/px:1 | Mappings: `star_ornament_r02_orbit_r01_shift_v1`. Retained: shapes[0] x/y/rad/ang/a/a2/border_a/RGB; shapes[1..3] orbit/rad/RGB; pixel_eqs zoom & rot. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels, stock bass/treb/Math.sin(time) closures replaced. |
| Zylot - True Visionary (Final Mix) | `compliant_closure_adapted` | none | custom/custom/w:1/s:0/px:1 | Mappings: `true_visionary_r02_spiral_r05_winding_v1`. Retained: waves[0] parametric spiral point_eqs x/y/RGB/a; pixel_eqs radial zoom & rot; custom warp/comp feedback shaders. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels, stock bass/treb/time wave & pixel_eqs replaced. |
| _Aderrasi - Wanderer in Curved Space - mash0000 - faclempt kibitzing meshuggana schmaltz (Geiss color mix) | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| _Geiss - Artifact 01 | `unsupported_excluded` | time | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| _Geiss - Desert Rose 2 | `unsupported_excluded` | none | custom/custom/w:0/s:0/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| _Geiss - untitled | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:1/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| _Mig_049 | `compliant_closure_adapted` | none | custom/custom/w:0/s:3/px:0 | Mappings: `mig049_r02_rms_r03_alpha_bloom_v1`. Retained: shapes[0..1] textured feedback polygons rad/ang/x/y/RGB; shapes[2] central core polygon rad/ang/RGB; zoom/rot & custom warp/comp blur-edge shaders. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels, stock bass_att/treb/time closures replaced. |
| _Mig_085 | `compliant_closure_adapted` | none | custom/custom/w:2/s:0/px:0 | Mappings: `mig085_r02_rms_r01_mean_v1, mig085_r05_centroid_r03_band_v1`. Retained: q1; q8; zoom; waves[0..1] point_eqs 3D ribbon geometry, colors & alpha mode; warp/comp feedback shaders. Muted: baseVals.warp=0, baseVals.wave_a=0, blendTime=0, neutral 128 audioLevels. |
| _Rovastar + Geiss - Hurricane Nightmare (Posterize Mix) | `unsupported_excluded` | none | def/custom/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| cope + martin - mother-of-pearl | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| fiShbRaiN + Flexi - witchcraft 2.0 | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:4/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| flexi + amandio c - organic [random mashup] | `unsupported_excluded` | sampler_noise_* | custom/custom/w:0/s:4/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*. |
| flexi + amandio c - organic12-3d-2.milk | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| flexi + fishbrain - neon mindblob grafitti | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:1/s:4/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| flexi + geiss - pogo cubes vs. tokamak vs. game of life [stahls jelly 4.5 finish] | `unsupported_excluded` | none | custom/custom/w:1/s:3/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| flexi - bouncing balls [double mindblob neon mix] | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:1/s:2/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| flexi - mom, why the sky looks different today | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| flexi - patternton, district of media, capitol of the united abstractions of fractopia | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| flexi - swing out on the spiral | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| flexi - what is the matrix | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| high-altitude basket unraveling - singh grooves nitrogen argon nz+ | `unsupported_excluded` | time | custom/custom/w:0/s:1/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| martin + flexi - diamond cutter [prismaticvortex.com] - camille - i wish i wish i wish i was constrained | `unsupported_excluded` | rand_frame, sampler_noise_*, time | custom/custom/w:0/s:2/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*, time. |
| martin - The Bridge of Khazad-Dum | `unsupported_excluded` | rand_preset, sampler_noise_*, time | custom/custom/w:0/s:2/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_preset, sampler_noise_*, time. |
| martin - angel flight | `unsupported_excluded` | none | custom/custom/w:2/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| martin - another kind of groove | `unsupported_excluded` | time | custom/custom/w:0/s:2/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| martin - bombyx mori | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| martin - castle in the air | `unsupported_excluded` | rand_frame, sampler_noise_*, time | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*, time. |
| martin - chain breaker | `unsupported_excluded` | none | custom/custom/w:1/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| martin - disco mix 4 | `unsupported_excluded` | rand_frame | custom/custom/w:1/s:2/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame. |
| martin - extreme heat | `unsupported_excluded` | rand_frame, rand_preset, sampler_noise_*, time | custom/custom/w:1/s:1/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, rand_preset, sampler_noise_*, time. |
| martin - frosty caves 2 | `unsupported_excluded` | rand_frame, rand_preset, sampler_noise_*, time | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, rand_preset, sampler_noise_*, time. |
| martin - fruit machine | `unsupported_excluded` | rand_frame, sampler_noise_*, time | custom/custom/w:0/s:3/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*, time. |
| martin - ghost city | `unsupported_excluded` | time | custom/custom/w:0/s:0/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| martin - glass corridor | `unsupported_excluded` | sampler_noise_*, time | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*, time. |
| martin - infinity (2010 update) | `unsupported_excluded` | none | custom/custom/w:0/s:2/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| martin - mandelbox explorer - high speed demo version | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| martin - mucus cervix | `unsupported_excluded` | sampler_noise_*, time | custom/custom/w:0/s:1/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*, time. |
| martin - reflections on black tiles | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:1/s:2/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| martin - stormy sea (2010 update) | `unsupported_excluded` | rand_preset, sampler_noise_*, time | custom/custom/w:0/s:2/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_preset, sampler_noise_*, time. |
| martin - witchcraft reloaded | `unsupported_excluded` | time | custom/custom/w:2/s:1/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| martin [shadow harlequins shape code] - fata morgana | `unsupported_excluded` | rand_preset, sampler_noise_*, time | custom/custom/w:0/s:4/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_preset, sampler_noise_*, time. |
| martin, flexi, fishbrain + sto - enterstate [random mashup] | `unsupported_excluded` | sampler_noise_*, time | custom/custom/w:3/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): sampler_noise_*, time. |
| sawtooth grin roam | `unsupported_excluded` | none | custom/custom/w:0/s:2/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| shifter - dark tides bdrv mix 2 | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| suksma - Rovastar - Sunflower Passion (Enlightment Mix)_Phat_edit + flexi und martin shaders - circumflex in character classes in regular expression | `unsupported_excluded` | time | custom/custom/w:0/s:4/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| suksma - heretical crosscut playpen | `unsupported_excluded` | rand_frame, sampler_noise_* | custom/custom/w:0/s:4/px:0 | Unadapted GLSL warp/comp shader contains forbidden token(s): rand_frame, sampler_noise_*. |
| suksma - uninitialized variabowl (hydroponic chronic) | `unsupported_excluded` | none | custom/custom/w:0/s:1/px:0 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
| suksma - vector exp 1 - couldn′t not | `unsupported_excluded` | time | custom/custom/w:0/s:0/px:1 | Unadapted GLSL warp/comp shader contains forbidden token(s): time. |
| yin - 191 - Temporal singularities | `unsupported_excluded` | none | def/def/w:0/s:0/px:1 | Shaders pass static token scan (0 forbidden tokens), but preset equations/waves/shapes have no authored Route A closure adapter yet; fail-closed excluded. |
