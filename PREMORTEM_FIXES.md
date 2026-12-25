# NDT-01 UNIBODY — Day-1 Shipyard Premortem & Engineering Fixes

Zero-fluff failure-mode audit for an Indian Navy steel ship hull (90° vertical, 1.5 mm marine epoxy paint, 6 mm weld beads, salt spray, 30 m umbilical).

## 1. Five Day-1 Shipyard Killers

### (a) 30 m Vertical Tether Drag & Peel Torque
- **Failure Mode:** 30 m Cat6 + PU couplant hose + safety line hangs ~18 N downward at the rear chassis lug (`[+15, 0, -153] mm`), creating a nose-up peel moment and steady-state climb droop. With pure-P (`kp=4.0`), `sim/run_mujoco_climb.py` **FAILED** (`0.339 m < 0.350 m` threshold).
- **Fix (`sim/run_mujoco_climb.py`):** Added `-18.0 N` Z-force via `mujoco.mj_applyFT` at the rear lug offset and upgraded the 2WD velocity loop to PI (`kp=4.0, ki=2.0`, clamped at `±7.5 N·m` NMRV030 peak).
- **Verified Result:** `0.300 m -> 0.664 m` (**`0.364 m` climbed**, crossed `6 mm` weld @ `Z=0.550 m`, min wheel pull **`24.1 N`**, max air-gap lift **`6.53 mm`**, max rocker **`3.31°`**, **`PASS — ZERO DETACHMENT`**).

### (b) Comms / RPi 5 Hang Watchdog
- **Failure Mode:** Wi-Fi/Cat6 drop or RPi 5 hang leaves MDD10A driving `7.5 N·m` into a weld bead or off a plate edge.
- **Fix (`fw/ndt01_climb_node.py`):** Added `COMMS_DEADMAN_TIMEOUT_S = 0.5` (`500 ms`) heartbeat watchdog (`last_heartbeat_t`) in `ClimbController.step()`. On timeout, motors immediately cut to `0.0 N·m` (`FAULT_COMMS_DEADMAN`, NMRV030 worm gears self-lock) and `pump_pwm` drops to `0.0`. Hardware 24V E-stop on the tether box remains the physical backstop.
- **Verified Result:** `--dry-run` asserts `FAULT_COMMS_DEADMAN` with `torque_nm == 0.0` and `pump_pwm == 0.0` at `Δt = 0.65 s > 0.5 s`.

### (c) Galvanic Corrosion (6061-T6 vs SS304/1018 in Salt Spray)
- **Failure Mode:** Direct contact between 6061-T6 unibody/L-angles and SS304/SS316 fasteners or 1018 steel shafts in marine salt spray rapidly pits the aluminum.
- **Fix:** Isolate all SS316/SS304 hardware with **nylon isolating washers** under bolt heads/nuts, coat threads/bearing seats with **Duralac or Tef-Gel** anti-seize, and finish 6061-T6 plates with **Type II/III anodize or marine clearcoat**.

### (d) Couplant Back-Siphon & Air-Lock
- **Failure Mode:** 30 m vertical head drains the couplant line when the peristaltic pump stops, causing air-lock and dry UT transducer coupling on restart.
- **Fix:** Install an **inline brass check-valve** at the crawler manifold inlet, execute a **12V prime burst** before climb start, and fit a **top-mount bleed tee** at the UT probe holder.

### (e) Ferrous Swarf / Weld-Spatter Bridging Wheel Gap
- **Failure Mode:** N52 flux-shunted wheels pick up ferrous grinding swarf and weld spatter, bridging the `1.5 mm` air gap and cutting magnetic pull.
- **Fix:** Mount **PTFE/rubber scraper wipers** `0.5 mm` ahead of each wheel cheek to sweep swarf/spatter before it enters the pole-shoe gap.

---

## 2. Shop-Floor Tolerance Audit Fixes (`cad/export_fastener_schedule.py`)
1. **`KFL002` (`15 mm` bore) → `KFL001` (`12 mm` bore):** Matched flange bearings to the `Ø12 h6` keyed drive/idler shafts.
2. **IP65 Enclosure `M5×48` → `M5×60` SHCS:** Corrected for actual stack (`8 + 3 + 32 + 5 + 1.5 + 1 + 5 = 55.5 mm`).
3. **L-Angle Stiffener `M4×12` → `M4×16` SHCS:** Corrected for actual stack (`3 + 5 + 1.6 + 4 = 13.6 mm`).
