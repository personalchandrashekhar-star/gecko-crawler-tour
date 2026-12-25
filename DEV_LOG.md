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
