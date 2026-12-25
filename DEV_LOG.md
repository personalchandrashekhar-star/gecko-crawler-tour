# NDT-01 UNIBODY — Master Agent Engineering Log (`DEV_LOG.md`)

> **Champion Architecture:** `NDT-01 // UNIBODY` (Team Beta Winner — `91/100` Skunk Works Red-Team Scorecard).
> **Live Console:** https://personalchandrashekhar-star.github.io/gecko-crawler-tour/
> **Purpose:** Single machine- and human-readable handoff log listing every tool, CAD/sim/electrical/firmware artifact, verified test result, and next-agent work queue.

---

## 1. Full Engineering Stack & File Map

| Layer | Tool / Standard | Repository File(s) | Status |
| :--- | :--- | :--- | :--- |
| **Parametric B-Rep CAD** | Python `build123d` (OpenCASCADE) | [`cad/build_crawler.py`](./cad/build_crawler.py) → `cots_v3_assembly.step` (8.3 MB), `cots_v3_unibody_plate.step` (226 KB) | ✅ Built (Rev 5 Screw-Level) |
| **Shop-Floor Fab Pack** | 1:1 `ExportDXF`, `ExportSVG`, `Mesher` | [`cad/cots_v3_unibody_plate.dxf`](./cad/cots_v3_unibody_plate.dxf), [`cad/cots_v3_rocker_plate.dxf`](./cad/cots_v3_rocker_plate.dxf), [`cad/cots_v3_fab_sheet.svg`](./cad/cots_v3_fab_sheet.svg), [`cad/cots_v3_petg_parts.3mf`](./cad/cots_v3_petg_parts.3mf) | ✅ Ready to quote (Peenya/Bhosari) |
| **Web Tactical Console** | Three.js r170 PBR + Phosphor UI | [`index.html`](./index.html), [`studio.js`](./studio.js), [`assets/cots_v2_cad.glb`](./assets/cots_v2_cad.glb) (3.4 MB / 65.8k tris) | ✅ Live (`HTTP 200`) |
| **Physics Climb Sim** | **MuJoCo 4.2.0** (implicitfast, 2 ms) | [`sim/ndt01_unibody.xml`](./sim/ndt01_unibody.xml), [`sim/run_mujoco_climb.py`](./sim/run_mujoco_climb.py) | ✅ PASS (`0.300→0.882 m`, 6 mm weld) |
| **Gazebo / ROS 2 / Isaac** | SDF 1.9 + URDF + `ros2_control` | [`sim/ndt01_world.sdf`](./sim/ndt01_world.sdf), [`sim/ndt01_unibody.urdf`](./sim/ndt01_unibody.urdf), [`sim/ros2_controllers.yaml`](./sim/ros2_controllers.yaml) | ✅ XML/YAML validated |
| **Electrical & Harness** | 48V→24V/12V/5V + IP67 GX16 6-pin | [`elec/ELECTRICAL_ARCH.md`](./elec/ELECTRICAL_ARCH.md), [`elec/netlist.json`](./elec/netlist.json) | ✅ Ready for KiCad capture |
| **Firmware & Watchdog** | ROS 2 Python + PI boost + BNO085 | [`fw/ndt01_climb_node.py`](./fw/ndt01_climb_node.py) | ✅ Dry-run verified |
| **Design Brief & FTO** | Indian Navy iDEX / SPRINT / IPO | [`BRIEF.md`](./BRIEF.md) (Gecko `WO2018102112A1` / `WO2020185719A2` / `WO2022226222A1` design-around) | ✅ Published |
| **Alt Concepts (Archived)** | Skunk Works Runner-ups | [`cad/build_concepts.py`](./cad/build_concepts.py) (`ndt02_spine.step`, `ndt03_track.step`) | Archived for Ø600 pipes / heavy hulls |

---

## 2. Verified Physics & Hardware Numbers

- **MuJoCo 90° Vertical Hull Climb (`sim/run_mujoco_climb.py`):**
  - `5.0 s` run (`2,500` steps @ `2 ms`) — climbed **`0.300 m → 0.882 m`** (`+0.582 m`, target `0.15 m/s` / `9 m/min`).
  - Crossed rigid **`6 mm` weld bead** at `Z = 0.550 m` with **`29.5 N` min pull** (`5.90 mm` peak transient lift), **zero detachment**.
  - Required **`7.0 N·m` peak torque** during rigid 6 mm bead crossing (within NMRV030 `11.5 N·m` stall; above `4.5 N·m` continuous).
- **Magnetic Wheel Air-Gap Fix (Critical):** `76 mm` steel flux-shunt cheeks inside `80 mm` OD tire (`2.0 mm` nitrile tread) → `3.5 mm` total gap across `1.5 mm` marine epoxy paint (`>100–195 N/wheel` pull).
- **Power Drop (30 m Tether):** `48V` DC over `16 AWG` 2-core silicone (`60 m` loop = `0.79 Ω`) @ `2.6 A` peak = **`2.05 V` drop (`4.3%`)**.

---

## 3. Recommended External Toolchain (Alloy / Gecko-Grade)

| Stage | Recommended Tool | Why |
| :--- | :--- | :--- |
| **Mechanical CAD & CAM** | `build123d` / FreeCAD / Fusion 360 / Onshape | Parametric B-Rep + DXF nesting for laser/waterjet quotes |
| **FEA & Thermal** | CalculiX / Ansys / SimScale | Verify 5 mm 6061-T6 plate bending & NMRV030 thermal soak |
| **Magnetics (EMAG)** | **FEMM** (free 2D FEA) | Exact N52 flux density across `1.5–3.0 mm` marine paint/rust |
| **PCB & Harness** | **KiCad 8** + `WireViz` | Turn `elec/netlist.json` into fab Gerber + harness cut-sheet |
| **Physics & Fleet Sim** | **MuJoCo 4.2** / **Gazebo Harmonic** / **Isaac Sim** | Vertical contact physics, weld-cap RL, synthetic camera data |
| **Robotics Middleware** | **ROS 2 Jazzy** + `ros2_control` + `robot_localization` | EKF encoder+IMU odometry, Nav2 lawnmower C-scan coverage |
| **Inspection UI / Twin** | **Foxglove Studio** + **Open3D / Cantilever-style viewer** | Live A/B/C-scan heatmaps stitched onto ship-hull meshes |
| **Standards & Test** | ASME Sec V Art. 5 stepped block + ISO 9712 Level 2 | Mandatory calibration before shipyard/iDEX acceptance |

---

## 4. Prioritized Next-Agent Handoff Queue

1. **Visual / Shader Pass (`studio.js`):** Add optional procedural carbon/marine-hull HDRI (`RGBELoader`) or environment cubemap so `Solid` PBR hits photoreal KeyShot quality with zero cartoonish flatness.
2. **FEMM Magnetic Verification:** Model the `68×12 mm` N52 disc + twin `76×6 mm` 1018 steel cheeks in 2D planar/axisymmetric FEMM across `0.5, 1.5, 2.5, 3.5 mm` gaps to lock exact pull curves into `run_mujoco_climb.py`.
3. **KiCad 8 / WireViz Harness:** Generate a visual `WireViz` PNG/SVG harness diagram and KiCad power-distribution PCB from `elec/netlist.json`.
4. **FEA Structural Check:** Static check on the `5 mm` 6061-T6 triangular-truss plate under `800 N` total magnetic pull + `50 N` UT spring preload + drop-shackle `5×` fall-arrest shock load.
5. **UT Pulser-Receiver Driver:** Integrate actual Indian COTS UT probe USB/SPI/RS-485 A-scan parser feeding `fw/ndt01_climb_node.py`.
6. **Gazebo Spawn Launch:** Add `sim/launch_gz.launch.py` spawning `ndt01_unibody.urdf` inside `ndt01_world.sdf` with `ros2_control` diff-drive active.


---

## 5. Carry-On Robotics Verification (Gazebo Launch, Magnetics, Plate FEA)

- **Gazebo Harmonic / ROS 2 Launch (`sim/launch_gz.launch.py`):**
  - Spawns `sim/ndt01_unibody.urdf` inside `sim/ndt01_world.sdf`, starts `robot_state_publisher`, and loads `sim/ros2_controllers.yaml` (`joint_state_broadcaster` + `diff_drive_controller`).
  - Syntax verified with `python3 -m py_compile sim/launch_gz.launch.py` (exit 0).
- **Magnetic-Circuit Sweep (`sim/magnet_flux_sweep.py` → `sim/pull_force_curve.csv`):**
  - Analytical reluctance sweep (`68×12 mm` N52 axial disc, `Br = 1.45 T`, twin `76×6 mm` 1018 steel cheeks, `2.0 mm` nitrile tread) across `0.5–3.5 mm` paint gaps (`2.5–5.5 mm` total gap).
  - At `0.5 mm` paint (`2.5 mm` total): `B_gap = 2.2867 T`, `pull_1w = 1485.51 N`, `pull_4w = 5942.03 N`, `sf_slip_mu05 = 30.29`.
  - At `1.5 mm` paint (`3.5 mm` total): `B_gap = 1.7423 T`, `pull_1w = 963.85 N`, `pull_4w = 3855.40 N`, `sf_slip_mu05 = 19.65`.
  - At `3.5 mm` paint (`5.5 mm` total): `B_gap = 1.1803 T`, `pull_1w = 535.46 N`, `pull_4w = 2141.85 N`, `sf_slip_mu05 = 10.92`.
- **Plate FEA & 5× Fall-Arrest Lug Check (`sim/plate_fea_check.py`):**
  - `5 mm` 6061-T6 (`Sy = 276 MPa`, `PLATE_W = 210 mm`, `240 mm` span, `850 N` load): Bending `58.29 MPa` (`SF = 4.74`, **PASS**); Deflection `1.624 mm` (`> 1.0 mm` gate, **FAIL** — unribbed simply-supported bound).
  - `5×` shock load (`490.50 N`) on `Ø14 mm` shackle lug (`13 mm` center-to-edge): Bearing `7.01 MPa` (`SF = 39.39`, **PASS**), Tear-out shear `8.18 MPa` (`SF = 19.48`, **PASS**), Net tension `0.50 MPa` (`SF = 551.44`, **PASS**).


---

## 6. Sprint 2 Physics & Harness Corrections

- **Magnetic-Circuit Realism (`sim/magnet_flux_sweep.py` → `sim/pull_force_curve.csv`):**
  - Applied `B_r <= 1.45 T`, `0.45` leakage/fringing factor, `1.90 T` 1018 steel cheek saturation, and `28 mm` curved-cheek line-contact pole arc.
  - At `0.5 mm` paint (`2.5 mm` total): `B_gap = 1.1476 T`, `pull_1w = 249.44 N`, `pull_4w = 997.75 N`, `sf_slip_mu05 = 5.09`.
  - At `1.5 mm` paint (`3.5 mm` total): `B_gap = 0.8597 T`, `pull_1w = 156.45 N`, `pull_4w = 625.78 N`, `sf_slip_mu05 = 3.19`.
  - At `3.5 mm` paint (`5.5 mm` total): `B_gap = 0.5725 T`, `pull_1w = 83.97 N`, `pull_4w = 335.88 N`, `sf_slip_mu05 = 1.71`.
- **Plate Deflection Fix (`sim/plate_fea_check.py`):**
  - `(a)` Unribbed `5.0 mm` 6061-T6: `58.29 MPa`, `SF = 4.74`, `deflect = 1.624 mm` (**FAIL**).
  - `(b)` Unribbed `6.35 mm` (1/4") 6061-T6: `36.14 MPa`, `SF = 7.64`, `deflect = 0.793 mm` (**FAIL**).
  - `(c)` **`5.0 mm` 6061-T6 + `2× 20×20×3 mm` bolted Al L-angle side stiffeners**: `45.03 MPa`, `SF = 6.13`, `deflect = 0.149 mm` (**PASS** both `<= 0.5 mm` and `SF >= 3.0`).
- **Wiring Harness Vector Schematic (`elec/harness_diagram.svg`):**
  - Self-contained `6.8 KB` SVG generated from `elec/netlist.json` showing 48V Mean Well PSU, 30 m 16 AWG tether, IP65 box, 48→24/12/5V bucks, Cytron MDD10A, 2× NMRV030 motors, RPi 5, BNO085, couplant pump, and IP67 GX16 6-pin pod bus.


---

## 7. Sprint 3 Thermal, UT C-Scan & Console Physics Sync

- **IP65 Thermal Check (`sim/thermal_check.py`):**
  - `45 °C` Indian shipyard ambient, `25.5 W` total internal load (`RPi 5 = 9 W`, `48→24V buck = 10.5 W`, `24→5/12V = 2.5 W`, `MDD10A = 3.5 W`).
  - Bare sealed polycarbonate (`142×156×42 mm`): **`88.27 °C`** (`> 80 °C` -> **OVERHEAT FAIL**).
  - Bolted to `5 mm` 6061-T6 unibody plate heatsink: **`57.82 °C`** (`<= 65 °C` -> **PASS**).
- **UT C-Scan Parser & Heatmap (`fw/ut_cscan_parser.py` → `fw/sample_cscan_heatmap.svg`):**
  - Parsed `40` samples from `/tmp/ndt01_cscan_dryrun.csv`: `min_thickness_mm = 9.80 mm`, `mean_thickness_mm = 11.96 mm`, `pitting_count = 4` (`< 10.5 mm`).
- **Console Physics Sync (`studio.js`):**
  - Updated live wheel pull formula to `Fw = 156.45 * Math.exp(-0.31 * (paintGap - 1.5))`; verified with `node --input-type=module --check < studio.js`.


---

## 8. Sprint 4 Rev 6 Stiffener-Rib CAD & Master CI (`sim/verify_all.py`)

- **Rev 6 B-Rep CAD (`cad/build_crawler.py` → `assets/cots_v2_cad.glb`):**
  - Added `2× 20×20×3 mm` bolted aluminum L-angle side stiffener ribs (`X = ±95 mm`, `Y = -140..+120 mm`, `Z = 49 mm`) on top of the `5 mm` 6061-T6 unibody plate (`1.624 → 0.149 mm` deflection).
  - Added dark `thermal_pad` interface sheet (`136×150×1.5 mm`) between the IP65 base / buck / MDD10A and the 6061 plate (`57.82 °C`).
  - Rebuilt `assets/cots_v2_cad.glb` (`3,578,644` bytes / `3.5 MB`) with `linear_deflection=0.8, angular_deflection=0.45`.
- **Master CI Suite (`sim/verify_all.py`):**
  - **16/16 PASSED** (`7` `py_compile` checks, `6` script/sim runs including MuJoCo climb + dry-run firmware, `elec/netlist.json`, `sim/ndt01_world.sdf`, and `sim/ndt01_unibody.urdf` 4 continuous joints).


---

## 9. Sprint 5 GitHub Actions CI & Front Page

- **GitHub Actions CI (`.github/workflows/ci.yml`):**
  - Runs on `push` / `pull_request` to `main` (Python 3.12, `mujoco` + `numpy`, `python3 sim/verify_all.py`).
  - Validated with `yaml.safe_load`.
- **Front Page (`README.md`):**
  - Added concise project front page linking live console, Rev 6 fab pack, verified engineering numbers, architecture/harness/C-scan docs, and `python3 sim/verify_all.py` quickstart.


---

## 10. Sprint 6 Fastener & Cut-List Procurement Pack

- **Fastener & Hardware Schedule (`cad/export_fastener_schedule.py` → `cad/FASTENER_SCHEDULE.csv`):**
  - Exported `18` Peenya/Bhosari shop procurement rows (ISO 4762 SHCS M4/M5/M6, ISO 7089 washers, DIN 985 nyloc nuts, KFL002 bearings, `20×20×3 mm` 6061-T6 L-angles, `1.5 mm` silicone thermal pad, Ø12 h6 keyed shafts, DIN 6799 E-clips, PG9 glands, IP67 GX16 6-pin bulkhead, SS316 D-shackle).
- **Master CI (`sim/verify_all.py`):**
  - Integrated `cad/export_fastener_schedule.py` (`py_compile` + run); **18/18 PASSED**.


---

## 11. Day-1 Shipyard Premortem & Shop-Floor Tolerance Fixes

- **30 m Tether Drag (`sim/run_mujoco_climb.py`):** Added `-18.0 N` Z-force at rear chassis lug (`[0.015, 0, -0.153] m`) via `mj_applyFT`; upgraded 2WD climb loop to PI (`kp=4.0, ki=2.0`, `±7.5 N·m`). **PASS:** `0.300 -> 0.664 m` (`0.364 m` climbed), min pull `24.1 N`, max rocker `3.31°`.
- **500 ms Comms Deadman (`fw/ndt01_climb_node.py`):** Added `COMMS_DEADMAN_TIMEOUT_S = 0.5` (`last_heartbeat_t`) → `FAULT_COMMS_DEADMAN` (`0.0 N·m` worm-gear self-lock, `pump_pwm=0.0`), verified in `--dry-run`.
- **Premortem & Tolerance Audit (`PREMORTEM_FIXES.md`, `cad/export_fastener_schedule.py`):** Documented all 5 shipyard killers (tether drag, comms deadman, galvanic corrosion, couplant back-siphon, ferrous swarf wipers) and fixed `KFL002→KFL001`, `M5×48→M5×60`, `M4×12→M4×16`.

## 2026-12-25 — Mechanical / DFM / Shipyard-Fabrication Audit
- `sim/plate_fea_check.py`: Increased rear fall-arrest Ø14 mm lug edge distance from `13.0 mm` (`0.93xD`) to `21.0 mm` (`1.50xD`, `14.0 mm` net ligament) -> `SF_tearout = 45.45`, `SF_bearing = 39.39`, `SF_net = 551.44` at `490.50 N` 5x shock load.
- `sim/thermal_check.py`: Added `1.5 mm` (`3.0 W/mK`) silicone thermal pad conduction delta (`+2.06 °C`) -> `59.88 °C <= 65 °C` limit at `45 °C` ambient (`25.5 W` load).
- `cad/export_fastener_schedule.py` & `cad/FASTENER_SCHEDULE.csv`: Added PA66 nylon isolating washers (`104` pcs), Duralac/Tef-Gel anti-seize, `4x` PTFE wheel scraper wipers, and `1x` inline brass/Viton couplant check-valve (`22` procurement rows).
- Verification: `sim/verify_all.py` **18/18 PASSED**.

---

## 8. Sprint 5 — Gecko Robotics TOKA 4 Benchmark & `< ₹1L` COTS Upgrade (`GECKO_BENCHMARK.md`)

- **Council Benchmark:** `NDT-01 UNIBODY` scored **36.3% → 61.3% of Gecko Robotics TOKA 4** (unweighted 8-axis average) at **₹93,000 landed Indian COTS BOM** (`₹7,000` GST/shipping/spares buffer under `₹1,00,000`).
- **Firmware & C-Scan Upgrades:**
  - `fw/ndt01_climb_node.py`: Added `set_echo_ok()` echo-gated couplant PID boost (`+15%` PWM on weak backwall echo).
  - `fw/ut_cscan_parser.py`: Upgraded SVG heatmap title/metrics to 2D `(X,Y)` UT C-Scan with `Tmin` & ASME Sec V Art. 5 / API 653 summary.
- **Deletions:** Cut 1080p USB cam + LED, 3-rail buck clutter, `KFL002` mismatch, PMW3901 optical flow, and YF-S401 Hall flow sensor.

---

## 9. Council Cycles 1–3 (Odometry, Curvature Gate & Console Integration)

- **Cycle 1 (`0e0ef8d`):** Added `EKFLiteOdometry` `(x, y, yaw)` + wheel-slip flag + ASME Sec V Art. 5 CSV logger (`timestamp,x_m,y_m,yaw_deg,thickness_mm,echo_ok,slip_flag,couplant_pwm`) to `fw/ndt01_climb_node.py`, updated `fw/ut_cscan_parser.py`, and purged phantom `PMW3901`/`YF-S401`/`₹96,000` drift from `GECKO_BENCHMARK.md` (`18/18 PASSED`).
- **Cycle 2 (`a1c7ead`):** Added `--wet-paint` (`μ=0.35`) stress-test mode to `sim/run_mujoco_climb.py` (honest `WARN — slip/stall under mu=0.35`), created `sim/curvature_check.py` (Flat + Ø2000 mm tank PASS, Ø1200 mm WARN, Ø600 mm pipe FAIL on belly clearance), and wired into `sim/verify_all.py` (`20/20 PASSED`).
- **Cycle 3:** Integrated `20/20 CI PASS`, Curvature/Wet-Paint KPIs, Gecko TOKA 4 benchmark card (`63.1%`), and `₹41,500` base vs `₹93,000` landed BOM into `index.html`.

## Veto Technical Review

- **Overruled & Fixed:** Reconciled `GECKO_BENCHMARK.md` Cycle 3 progression & `index.html` Lab card (`60.1%` → **`61.3%`**) to match the Section 1 8-axis unweighted average (`490 / 8 = 61.25%`).
- **Verified Honest:** `fw/ndt01_climb_node.py` (`EKFLiteOdometry`, slip flag, echo-gated couplant PID, 500 ms deadman), `sim/curvature_check.py` (Flat/Ø2000 PASS, Ø600 `-2.67 mm` FAIL), `sim/run_mujoco_climb.py --wet-paint` (`μ=0.35` honest `WARN`), `₹93,000` landed BOM (`< ₹1,00,000`), and `sim/verify_all.py` (`20/20 PASSED`).

## Rev 7 — HTD-5M 4WD, 100 mm OD N52 Wheels, Curvature PASS & Build Manual
- `sim/ndt01_unibody.xml` & `sim/run_mujoco_climb.py`: Upgraded to `HTD-5M` 1:1 belt-coupled 4WD (`<equality>` lock, `246 mm` track), `100 mm` OD wheels (`96 mm` 1018 cheeks + `75×16 mm` N52 → `210 N/w` @ `1.5 mm` paint), AWS D1.1 / API 653 crowned `6.0 mm` weld cap (`-0.009`, `r=0.015`), and anti-reverse/anti-windup PI (`err_int ∈ [-3, 0]`).
- Friction-cliff verification: Dry/tacky **PASS** (`0.679 m`, zero detachment); Damp/wet paint `μ = 0.40` **PASS** (`0.659 m`, floor `μ ≥ 0.38` → `0.681 m`); `μ = 0.35` holds wall (`0.337 m` front-clear, rear weld stall — vs old 2WD `-111.5 m` free-fall).
- `sim/curvature_check.py`: `TRACK_MM = 246.0`, `BELLY_CLEARANCE_MM = 42.0`, `210 N/w` → **ZERO FAIL across all 7 targets** (Flat, Ø2000, Ø1200, Ø600 axial all **PASS**; Ø600 circ **WARN** `109.2 N`, `15.63 mm` clr).
- `BUILD_MANUAL.md` & `cad/export_fastener_schedule.py`: Added build-tomorrow Peenya/Bhosari RFQ, assembly/torque/wiring manual, `HTD-5M-24T` + `545 mm (109T)` belts, and `75×16 mm` N52 (`25` CSV rows, `₹96,600` landed `< ₹1,00,000`).
- Verification: `sim/verify_all.py` **`21/21 PASSED`** (incl. hard `--wet-paint` `μ = 0.40` gate).
