# DIY Auxiliary EEG Electrode Build Guide (Hackaday Project 162169 + Athena Boundary)

> **Source:** *"Muse EEG Headset: Making Extra Electrode"* by Andrew (NeuroTechLA / NeuroTechX, `2018-11-02`)  
> **Reviewed:** December 9, 2026  
> **Pages inspected:**
> - [`/details`](https://hackaday.io/project/162169-muse-eeg-headset-making-extra-electrode/details) (full 7-step instructions)
> - [`/components`](https://hackaday.io/project/162169-muse-eeg-headset-making-extra-electrode/components) (7-item bill of materials)
> *(Note: the project root overview and `/instructions` pages returned an anti-bot gate and were skipped; `/details` and `/components` contained the complete build instructions and parts list.)*

> [!WARNING]
> **Hardware-Generation Boundary — Legacy Muse 2016 (Micro-USB) vs. Muse S Athena (`MS-03`, USB-C):**  
> This Hackaday tutorial was written for the **legacy Muse 2016** headset, which uses a **5-pin Micro-USB Type B** port with **Pin 4 (ID/OTG)** wired to a single `Right Aux` channel.  
> MuseBoard targets **Muse S Athena (`MS-03`)**, which uses a **USB-C** port supporting up to 4 amplified auxiliary channels (`AUX_1`–`AUX_4`, unpublished USB-C pinout). **Do NOT wire a Micro-USB Pin 4 plug into Athena.**
>
> - **What transfers directly to Athena (`MS-03`):** Electrode choices (dry spiky vs. wet gold-cup vs. solid-gel snap pads), lead-wire stripping/tinning, fine-tip soldering and fume safety, heat-shrink strain relief, the DIY hook-and-loop 10–20 head strap (`Cz` / `Oz`), excess-wire management, and electrical safety rules.
> - **What does NOT transfer directly:** The Micro-USB Type B plug and Pin 4 pinout (for Athena, start with a dedicated **Athena USB-C 1-channel extension cable** or verify USB-C pin mapping carefully with a breakout + multimeter first), legacy `Right Aux` channel naming, and legacy `muse-lsl` transport.

---

## 1. Electrical & Soldering Safety Disclaimers

- **Unofficial community hardware modification:** Not an official InteraXon tutorial.
- **NEVER plug an electrode cable into any power source** (wall charger, power bank, or powered computer USB port).
- **Inspect for solder bridges before plugging into any headset:** Use a multimeter in continuity mode to verify the electrode wire is **not** shorted to `GND` or `VBUS`.
- **Soldering fume protection:** When using `60/40` tin/lead rosin-core solder, use a **P100-rated disposable respirator** (filters 99.97% of particulate/metal-fume hazards) and good ventilation.

---

## 2. Bill of Materials (from Hackaday `/components` & `/details`)

| Qty | Component / Part (Original Tutorial) | Est. Cost (2018) | Athena (`MS-03`) Adaptation Note |
| :--- | :--- | :--- | :--- |
| `1 ×` | **Long Hair Dry EEG Electrode** — Florida Research Instruments 5 mm Spike Disposable/Reusable Dry EEG Electrode (`TDE-210`) | ~$1 + tax/ship | **Transfers directly.** Can also swap for wet Gold Cup electrodes (+ `Ten20` paste) or solid-gel snap pads. |
| `1 ×` | **Lead Wire for EEG Electrode** — Florida Research Instruments `TDE-207XX` Snap Lead Wire | ~$8.15 + tax/ship | **Transfers directly.** Any touch-proof / OpenBCI snap or gold-cup lead wire works. |
| `10 ×` | **5-Pin Micro USB Type B Male Connector w/ Plastic Cover** (`Uxcell` 10-pack on Amazon) | ~$5.28 + tax/ship | **Legacy Muse 2016 / Muse 2 ONLY.** Does **not** fit Muse S Athena's **USB-C** port. |
| `1 ×` | **Heat Shrink Tubing** — `8'` of `3/16"` | ~$5 | **Transfers directly** for insulating solder joints and adding strain relief. |
| `1 ×` | **`60/40` Tin/Lead Rosin Flux-Core Solder** (`Sn60Pb40`, `0.032"` / `0.8 mm`, `4 oz`) | ~$8.99 + tax/ship | **Transfers directly** (pair with P100 respirator / fume extraction). |
| `1 ×` | **Fastening Hook & Loop Cable Roll** | ~$9 | **Transfers directly** for building the `Cz` / `Oz` scalp strap. |
| `1 ×` | **Adhesive Hook & Loop Squares** | ~$4 | **Transfers directly** to anchor the strap onto the headband sides. |

**Additional tools referenced in `/details`:**
- Temperature-controlled fine-tip soldering iron (author notes a non-temperature-controlled iron works in a pinch, though temperature-controlled is best practice)
- Wire strippers and wire cutters
- 3rd-arm ("helping hands") clamps
- Hole punch and scissors (for sizing the electrode slot in the strap)
- P100-rated respirator mask

---

## 3. Electrode Types Explained (Step 1)

Because you strip the safety jacket off the connector end of a standard EEG lead wire, you can choose whichever electrode style fits the site you are measuring:

1. **Dry spiky EEG electrodes (`TDE-210`):** Snap onto a snap lead wire; `5 mm` spikes part hair to contact the scalp without paste.
2. **Wet gold-cup electrodes:** Standard reusable cups used with conductive paste (e.g., `Ten20`); require cleanup after use but give lower, more stable scalp impedance through thick hair.
3. **Solid-gel foam snap electrodes (EMG / ECG):** Peel-and-stick pads for bare skin (forehead, jaw, collarbone/chest) paired with snap lead wires.

---

## 4. Step-by-Step Build Instructions (Steps 1–7 from `/details`)

### Step 1 — Gather Supplies & Select Electrode Type
Lay out the headset, lead wire, chosen electrode(s), connector kit, heat shrink, solder, iron, strippers/cutters, helping-hands clamp, and hook-and-loop strap materials.

### Step 2 — Wire Preparation
1. Take the EEG lead wire and pull off the touch-proof safety jacket (or snip right behind the safety jacket and strip the insulation) to expose **`1–7 mm`** of bare inner conductor.
2. *Recovery tip:* If a solder attempt goes wrong or bridges pins, simply snip off the tip, strip fresh wire (`1–7 mm`), and try again.
3. Snap your dry/gel electrode onto the opposite end if using a snap lead.

### Step 3 — Soldering to the Connector *(Legacy Micro-USB Pin 4 Reference)*

On the **legacy Muse 2016**, InteraXon wired **Pin 4 (`ID` / USB OTG)** of the 5-pin Micro-USB Type B port as the analog auxiliary input:

| Micro-USB Pin | Name | Standard Wire Color | Function | Legacy Muse 2016 Role |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `VBUS` | Red | `+5 V` power | Charging only (**do not connect**) |
| **2** | `D-` | White | USB Data- | Data (**do not connect**) |
| **3** | `D+` | Green | USB Data+ | Data (**do not connect**) |
| **4** | **`ID`** | *(N/A)* | USB OTG host/device ID | **Auxiliary electrode input (`Right Aux`)** |
| **5** | `GND` | Black | Signal ground | Ground (**do not bridge to Pin 4**) |

**Soldering technique (from `/details`):**
1. Practice on a spare connector from the 10-pack with scrap wire first—the pins are very tight.
2. **Tin the stripped wire end** with a tiny amount of solder first.
3. Hold the tinned wire onto the **Pin 4** pad (using helping-hands clamps) and touch it briefly with a hot, fine-tip iron so the solder flows onto the pad.
4. **Verify there is no bridge to Pin 5 (`GND`)** (the author specifically shows a solder-bridge mistake between Pin 4 and Pin 5 requiring cutting back and retrying).

> **Athena (`MS-03`) note:** Athena replaces Micro-USB with **USB-C** and exposes **4 amplified AUX inputs** (`AUX_1`–`AUX_4`, `725 µV` AC / `1.45 mV p-p` around a `1.45 V` DC offset) without an official public USB-C pinout. For Athena, start with a commercial **1-channel Athena USB-C extension cable** (which already solves the USB-C side safely) or inspect an adapter with a multimeter before attempting any multi-channel USB-C breakout solder job.

### Step 4 — Heat Shrink & Plastic Encasing
1. Slide `3/16"` heat-shrink tubing over the soldered joint and connector body so it extends slightly beyond the plastic shell for strain relief.
2. Shrink the tubing cleanly (avoiding direct contact with melted solder or bare plastic).
3. Snap the two plastic Micro-USB housing halves closed around the connector.

### Step 5 — Build the Hook & Loop Scalp Strap
1. Cut **`~20"`** of hook-and-loop roll for experimenting (or **`12–15"`** for a cleaner fitted strap).
2. Fold the strip in half to find the exact center and punch a hole at the midpoint.
3. Push the electrode through the center hole (trim the sides of the hole slightly with scissors if needed so it holds snugly).
4. **Cable strain relief:** Weave excess lead wire through unused punch holes or along the strap so dangling wire does not tug on the electrode and inject movement artifacts.
5. Peel and stick **adhesive hook-and-loop squares** onto the left and right sides of the headset band so the strap can anchor across the head.

### Step 6 — 10–20 Placement (`Cz` / `Oz`)
Anchor the hook-and-loop strap across the headset sides to hold the electrode firmly against standard 10–20 scalp positions:
- **`Cz`:** Directly at the top/crown of the head (classic site for **P300** event-related potentials and SMR neurofeedback).
- **`Oz`:** Directly at the back of the head over visual cortex (classic site for **SSVEP** steady-state visual evoked potentials).
- Punch additional holes in the strap if you want to reposition to other 10–20 sites (`Fz`, `Pz`, etc.).

### Step 7 — Connect & Test Signal Quality
- **Original tutorial (legacy Muse 2016):** Connect via `muse-lsl` (`urish/muse-lsl-python`) or Windows `BlueMuse` (`kowalej/BlueMuse`). The extra electrode streams on **`Right Aux`**. Seat the electrode firmly through hair, let contact settle, and confirm its live waveform amplitude and noise floor look similar to the 4 primary Muse channels.
- **MuseBoard Athena (`MS-03`) path:** Under `OpenMuse` preset `p1041`, auxiliary channels arrive inside the 8-channel `0x12` packet as `AUX_1`–`AUX_4` (`OpenMuse/decode.py`). In MuseBoard, removing the `row[:4]` slice in `backend/acquisition/openmuse_packets.py` (tracked under `DOE-89`) exposes those channels to capture and display.

---

## 5. Community Links Referenced by Project 162169

- NeuroTechX Awesome BCI list: <https://github.com/NeuroTechX/awesome-bci>
- NeuroTechX P300 / BCI Workshop instructions: <https://github.com/NeuroTechX/bci-workshop/blob/master/INSTRUCTIONS.md>
- Legacy `muse-lsl` Python (referenced by author): <https://github.com/urish/muse-lsl-python>
- Windows `BlueMuse` (referenced by author): <https://github.com/kowalej/BlueMuse>
