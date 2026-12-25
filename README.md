# NDT-01 UNIBODY — Magnetic UT Hull-Inspection Crawler

- **Live Tactical Console:** https://personalchandrashekhar-star.github.io/gecko-crawler-tour/
- **Master Engineering Log:** [`DEV_LOG.md`](./DEV_LOG.md) | **Design Brief & FTO:** [`BRIEF.md`](./BRIEF.md)
- **Electrical & Harness:** [`elec/ELECTRICAL_ARCH.md`](./elec/ELECTRICAL_ARCH.md) | [`elec/harness_diagram.svg`](./elec/harness_diagram.svg)
- **UT C-Scan Sample:** [`fw/sample_cscan_heatmap.svg`](./fw/sample_cscan_heatmap.svg)

## Rev 6 Shop-Floor Fab Pack

- **3D Assembly (`.STEP`):** [`cad/cots_v3_assembly.step`](./cad/cots_v3_assembly.step)
- **6061-T6 Unibody Plate (`.DXF` / `.STEP`):** [`cad/cots_v3_unibody_plate.dxf`](./cad/cots_v3_unibody_plate.dxf) | [`cad/cots_v3_unibody_plate.step`](./cad/cots_v3_unibody_plate.step)
- **Rocker Plate (`.DXF`):** [`cad/cots_v3_rocker_plate.dxf`](./cad/cots_v3_rocker_plate.dxf)
- **Fab Sheet (`.SVG`):** [`cad/cots_v3_fab_sheet.svg`](./cad/cots_v3_fab_sheet.svg)
- **PETG Enclosures (`.3MF`):** [`cad/cots_v3_petg_parts.3mf`](./cad/cots_v3_petg_parts.3mf)

## Verified Engineering Numbers

| Check | Result | Gate |
| :--- | :--- | :--- |
| **MuJoCo 90° Climb** | `0.300 → 0.882 m` (`6 mm` weld bead, `29.5 N` min pull) | **PASS** |
| **N52 Magnetic Pull** | `156.45 N/wheel` (`625.78 N` 4W, `SF_slip = 3.19` @ `1.5 mm` paint) | **PASS** |
| **6061-T6 Plate + L-Angles** | `0.149 mm` deflection (`SF = 6.13`, `5×` lug `SF >= 19.48`) | **PASS** |
| **IP65 Thermal (45 °C Amb)** | `57.82 °C` bolted to 6061-T6 heatsink (vs `88.27 °C` bare PC) | **PASS** |
| **48V Tether Drop (30 m)** | `2.05 V` (`4.3%` @ `2.6 A` peak over `16 AWG`) | **PASS** |
| **Master CI (`verify_all.py`)** | `16 / 16` checks | **PASS** |

## Quickstart

```bash
python3 sim/verify_all.py
```
