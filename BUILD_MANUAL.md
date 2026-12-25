# NDT-01 UNIBODY — Build-Tomorrow Shop-Floor Manual (`BUILD_MANUAL.md`)

> **Rev 7 Production Target:** `NDT-01 UNIBODY` HTD-5M Belt-Coupled **4WD** Magnetic Wall-Climbing UT Crawler.
> **Verified Operating Envelope:** Flat hull → **Ø1200 mm vessel (circ/axial)** → **Ø600 mm pipe (axial)** · **Damp/Wet-Paint `μ ≥ 0.40` PASS** (`μ = 0.38` floor; `μ = 0.35` holds wall / rear weld stall) over crowned `6.0 mm` weld cap + `-18 N` tether drag.
> **Landed Indian COTS BOM:** **`₹96,600`** (strictly `< ₹1,00,000`, incl. 18% GST, Peenya/Bhosari fab, ASME Sec V cal block, spares).

---

## 1. Peenya / Bhosari Machine-Shop RFQ Specs

> [!WARNING]
> **Rev 6 CAD Files vs Rev 7 Spec:** The existing `cad/cots_v3_unibody_plate.dxf`, `cad/cots_v3_rocker_plate.dxf`, and `cad/cots_v3_fab_sheet.svg` files in `cad/` reflect **Rev 6 (`280 mm` track / `80 mm` OD wheels)**. Before sending to Peenya/Bhosari, update the `KFL001` mounting hole centers to **`246.0 mm` track × `212.0 mm` wheelbase** for **Rev 7 (`100 mm` OD wheels)**.

Send the updated DXF/SVG files with the notes below:

| Part | Material | Qty | Critical Spec & Tolerance | Notes |
| :--- | :--- | :-: | :--- | :--- |
| **Unibody Plate** | `5.0 mm` 6061-T6 | 1 | Laser/waterjet ±0.15 mm; **246.0 mm wheel track**, **21.0 mm** edge distance on rear `Ø14 mm` D-shackle lug | Deburr all edges `0.5 mm × 45°`; keep flat `< 0.3 mm` |
| **Front Rocker Plate** | `5.0 mm` SS304 | 1 | ±0.15 mm; `±10°` hard-stop slots; `Ø12.1 mm` reamed pivot bore | Match `KFL001` mounting hole pattern |
| **Side Stiffener Ribs** | `20×20×3 mm` 6061-T6 L-angle | 2 | Cut to `260 mm` length; drill `M4` clearance (`Ø4.5 mm`) on `50 mm` pitch | Reduces plate sag `1.624 → 0.149 mm` |
| **Magnetic Wheel Cheeks** | AISI 1018 Mild Steel | 8 | CNC lathe **Ø96.0 mm OD** × `6.0 mm` thick, `Ø12 H7` bore + `4 mm` keyway | Electroless nickel (`15 μm`) + marine epoxy seal |
| **Belly Clearance** | Assembly spec | — | **`42.0 mm`** nominal (`100 mm` OD wheels w/ `2 mm` 80A PU tread) | Clears `Ø600 mm` pipe chordal sag (`26.37 mm`) by `15.63 mm` |
| **Wheel Wipers** | `2.0 mm` Virgin PTFE | 4 | `34×15 mm` slotted scraper blade | Set **`0.5 mm`** ahead of tire/cheek to reject ferrous swarf |

---

## 2. Complete Buy-Tomorrow Indian COTS BOM (`₹96,600` Landed)

| Subsystem | Part / Spec | Qty | Indian Source | Landed (₹) |
| :--- | :--- | :-: | :--- | ---: |
| **Chassis & Bearings** | `5 mm` 6061-T6 + `2×` L-angles + `4× KFL001` (12 mm) + `4× Ø12 h6` shafts + SS316/PA66/Duralac kit | 1 kit | Peenya/Bhosari + IndiaMART | ₹11,200 |
| **4× N52 Mag Wheels** | **`75×16 mm` N52 NiCuNi axial ring** + `8× Ø96 mm` 1018 cheeks + bolted `2 mm` 80A PU treads (`100 mm` OD) | 4 | IndiaMART magnet vendor + lathe | ₹14,500 |
| **HTD-5M 4WD Kit** | `4× HTD-5M-24T` pulleys (`12 mm` bore, `16 mm` W) + `2× HTD-5M-545` (`109T`, `15 mm` W) belts | 1 kit | Robu.in / local bearing market | ₹1,600 |
| **2× Worm-Gear Motors** | `24V 50W NMRV030` self-locking worm motors w/ quadrature encoders | 2 | Robu.in / SP Road | ₹7,200 |
| **Compute & Control** | Raspberry Pi 5 (4 GB) + active cooler + 64 GB A2 SD + BNO085 IMU + Cytron MDD10A | 1 kit | Robu.in / Silverline | ₹10,600 |
| **48V Power & Tether** | Mean Well `48V 5A` (240W) SMPS + `30 m` 16 AWG 2-core silicone + `48→24V` & `24→5/12V` bucks + E-stop | 1 kit | SP Road / Lamington Road | ₹6,500 |
| **IP65 Box & Sealing** | `142×156×42 mm` IP65 PC box + `1.5 mm` `3 W/mK` silicone pad + `2× PG9` + `GX16-6` IP67 bulkhead | 1 kit | Robu.in / Lamington Road | ₹2,800 |
| **Industrial UT Pod** | USB/RS-485 A-scan pulser-receiver + `5 MHz` dual-element probe + Delrin constant-force gimbal | 1 kit | IndiaMART NDT supplier | ₹22,000 |
| **Couplant Loop** | `12V` peristaltic pump (`500 mL/min`) + `IRLZ44N` MOSFET + `6 mm` brass/Viton check-valve + silicone tube | 1 kit | Robu.in / pneumatics shop | ₹2,200 |
| **Swarf, Safety & Spares** | `4×` PTFE wipers + SS316 D-shackle + `30 m` wire-rope arrest + `1×` spare wheel/tread + `ASME Sec V` cal block | 1 kit | Local marine/NDT supplier | ₹9,600 |
| **Fab, 18% GST & Ship** | Laser/waterjet cutting + turning + GST delta + courier buffer | — | Peenya/Bhosari + courier | ₹8,400 |
| **TOTAL LANDED** | **Strictly `< ₹1,00,000` (`₹3,400` contingency remaining)** | — | **All Indian COTS** | **₹96,600** |

---

## 3. Mechanical Assembly Sequence & Torque Spec

1. **Degrease & Galvanic-Isolate:** Wipe `6061-T6` plate with IPA. Install **`PA66` nylon isolating washers** under every `SS316` bolt/nut touching aluminum. Coat threads & `KFL001` bores with **Duralac / Tef-Gel**.
2. **Stiffener Ribs:** Bolt `2× 20×20×3 mm` L-angles at `X = ±95 mm` using `M4×16` SHCS + nyloc (**`3.0 N·m`** + Loctite 243).
3. **Bearings & Axles:** Mount `4× KFL001` (`12 mm` ID) at `246.0 mm` track × `212.0 mm` wheelbase using `M6×20` SHCS + nyloc (**`9.5 N·m`**). Slide `Ø12 h6` shafts + `DIN 6799` E-clips. Verify zero binding by hand.
4. **N52 Magnetic Wheels (`100 mm` OD):** Wear thick leather gloves & keep steel tools `> 30 cm` away. Assemble `1× 75×16 mm` N52 ring between `2× Ø96 mm` nickel/epoxy-sealed 1018 cheeks, slip bolted `2 mm` 80A PU tread over OD, and install `4×` PTFE wipers at **`0.5 mm`** clearance.
5. **HTD-5M 4WD Sync Belts (Rocker Lock Required):** Press `4× HTD-5M-24T` flanged pulleys onto `Ø12 h6` keyed shafts (Loctite 243 on grub screws). **Lock the front rocker at `0°`** (pin/bolt through the `±10°` slot) when running the `15 mm` HTD-5M-545 (`109T`) belts—a `±10°` out-of-plane shaft tilt will derail a `15 mm` timing belt. Route belts left and right; tension to **`3–4 mm` deflection** under `5 N` thumb force at mid-span.
6. **NMRV030 Worm Motors:** Couple rear left/right `24V 50W NMRV030` gearboxes (`M5×16` SHCS, **`5.5 N·m`**). Confirm worm-gear self-lock (wheel will not back-drive under `10 kg` static pull).
7. **IP65 Thermal Stack:** Lay `136×150×1.5 mm` (`3.0 W/mK`) silicone thermal pad flat on the `6061-T6` plate. Mount IP65 base with `4× M5×60` through-bolts (**`4.0 N·m`**) compressing pad uniformly (`59.9 °C` max at `45 °C` ambient).
8. **Rear Fall-Arrest & Tether:** Attach `SS316` D-shackle to `Ø14 mm` lug (`21.0 mm` edge distance, `SF_tearout = 45.45` @ `490.5 N`). Clamp `16 AWG` umbilical in `PG9` gland + strain-relief boot tie.
9. **UT Pod & Couplant Check-Valve:** Slide Delrin gimbal pod onto front dovetail (`M6` lock screw), mate `IP67 GX16-6`, and fit brass/Viton check-valve inline (`arrow → probe`) to prevent `30 m` back-siphon.

---

## 4. Electrical Wiring & IP67 GX16-6 Pinout

| Net | Wire / Spec | From → To | Protection |
| :--- | :--- | :--- | :--- |
| **`+48V_TETHER`** | `16 AWG` silicone, red | Mean Well `48V` → Topside E-Stop → IP65 Bus | `5 A` fast fuse + `58V` TVS |
| **`+24V_DRV`** | `18 AWG` silicone | `48→24V 10A` Buck → `Cytron MDD10A` + `GX16-1` | `10 A` blade (`3 A` polyfuse pod) |
| **`+12V_PUMP`** | `22 AWG` | `24→12V 3A` Buck → `IRLZ44N` → Peristaltic Pump | Flyback `1N5819` across motor |
| **`+5V_RPI`** | `20 AWG` | `24→5V 5A` Buck → RPi 5 `5V` header | Reverse-polarity Schottky |
| **`PWM/DIR`** | `24 AWG` | `GPIO 12/23` (L), `13/24` (R) → `MDD10A` | `20 kHz` hardware PWM |
| **`ENCODERS`** | Shielded twisted pair | `GPIO 5/6` (L), `16/26` (R) ← NMRV030 quad | `3.3V` divider if `5V` logic |
| **`I2C_IMU`** | `26 AWG` twisted | `GPIO 2/3` (`0x4A`) ↔ `BNO085` | `400 kHz` I2C1 |
| **`GX16-6`** | `IP67` bulkhead | `1:+24V` `2:GND` `3:RS485_A` `4:RS485_B` `5:TRIG` `6:POD_ID` | `UT=10kΩ`, `RVI=47kΩ`, `MFL=100kΩ` |

---

## 5. RPi 5 Bringup & Verification Commands

```bash
# 1. Verify I2C BNO085 (expect 0x4A) and UART/RS-485
i2cdetect -y 1
ls -l /dev/ttyAMA* /dev/ttyUSB*

# 2. Run repository CI & firmware dry-run (must print 21/21 PASSED)
python3 sim/verify_all.py
python3 fw/ndt01_climb_node.py --dry-run

# 3. Parse a recorded scan CSV into 2D ASME Sec V C-scan SVG heatmap
python3 fw/ut_cscan_parser.py --csv /tmp/ndt01_cscan_dryrun.csv
```

---

## 6. ASME Sec V Art. 5 Calibration & Day-1 Hull Test Protocol

1. **Stepped-Block Calibration:** Couple `5 MHz` dual-element probe on carbon-steel stepped block (`2, 4, 6, 10, 12, 20 mm`). Record velocity (`5920 m/s`), zero-offset, and gate threshold (`±0.10 mm` repeatability required).
2. **Pull-Force Bench Check:** Hang crawler horizontally on `1.5 mm` painted steel coupon (`≥ 8 mm` thick). Pull perpendicular with luggage scale — verify **`≥ 170 N` per wheel** (`≥ 680 N` total) before climbing.
3. **E-Stop & Deadman Check:** Lift one corner on bench, command `0.15 m/s`, kill topside heartbeat → confirm `FAULT_COMMS_DEADMAN` drops PWM to `0.0` within **`500 ms`** and worm gears lock solid.
4. **Dry Tethered Vertical Climb (`1 m` height):** Attach independent overhead fall-arrest line (`slack < 150 mm`). Climb over a `6 mm` weld cap at `0.15 m/s`; verify `|pitch| < 14°`, `slip_flag == 0`, and zero edge lift.
5. **Damp/Wet-Paint & Couplant Run:** Mist hull plate with water (`μ ≥ 0.40`; wipe oily/soapy films where `μ ≤ 0.35`), enable echo-gated couplant PID, run `0.5 m` lawnmower pass, confirm **zero downward slip**, clean backwall echo, and inspect generated SVG `Tmin` heatmap.
