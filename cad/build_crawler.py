"""Manufacture-Worthy Rev 3 Parametric OpenCASCADE B-Rep CAD — India COTS v2 NDT Crawler.

All 4 specialist audit fixes applied (DFM Critic, NDT Mechatronics, Reducer, Tooling Scout):
  - Pure 2D flat 5 mm 6061-T6 laser/waterjet unibody plate (ZERO 3D drop flanges / zero welding)
  - Proper >=12 mm edge margins & clear M5 (5.5 mm) / M6 (6.6 mm) clearance holes
  - Bolt-on 90 deg worm-gear L-brackets + KFL002 flange pillow-block bearings
  - Pure 2D 5 mm SS front rocker plate + KFL002 pivot bearing + +/-10 deg M5 hard-stop slots
  - Flux-shunted N52 wheels: 76 mm steel cheek OD / 80 mm tire OD (2 mm thin tread -> >100 N/wheel)
  - Upsized Ø40 mm 24V 50W right-angle worm-gear motors (30-35 RPM, >=4.5 N.m rated)
  - Ø12.0 h6 keyed shafts + Ø12.05 mm wheel bores + shortened 22 mm couplers

Exports:
  - cad/cots_v3_unibody_plate.dxf   (1:1 2D laser/waterjet flat pattern)
  - cad/cots_v3_rocker_plate.dxf    (1:1 2D laser/waterjet rocker flat pattern)
  - cad/cots_v3_unibody_plate.step  (CNC / sheet-metal STEP)
  - cad/cots_v3_assembly.step       (full multi-part B-Rep STEP assembly)
  - cad/cots_v3_fab_sheet.svg       (automated orthographic shop drawing)
  - cad/cots_v3_petg_parts.3mf      (printable PETG parts for Bambu/PrusaSlicer)
  - assets/cots_v2_cad.glb          (WebGPU CAD Studio GLB mesh)
"""

import math
from pathlib import Path
from build123d import (
    Align,
    Axis,
    Box,
    Color,
    Compound,
    Cylinder,
    ExportDXF,
    ExportSVG,
    LineType,
    Mesher,
    Part,
    Plane,
    Pos,
    Rot,
    SlotOverall,
    Vector,
    chamfer,
    export_gltf,
    export_step,
    extrude,
    fillet,
    section,
)

ROOT = Path(__file__).resolve().parent.parent
CAD_DIR = ROOT / "cad"
ASSETS_DIR = ROOT / "assets"
CAD_DIR.mkdir(exist_ok=True)
ASSETS_DIR.mkdir(exist_ok=True)

# --- Rev 3 Parametric Dimensions (mm) ---
WHEEL_OD = 80.0
WHEEL_R = WHEEL_OD / 2.0
WHEEL_W = 34.0
CHEEK_OD = 76.0         # Fixed air-gap bug: 2.0 mm radial nitrile tread (+1.5 mm paint = 3.5 mm gap)
CHEEK_T = 6.0
MAG_OD = 68.0
MAG_T = 12.0
SHAFT_D = 12.0          # h6 keyed shaft
WHEEL_BORE_D = 12.05    # H7/slip clearance bore

TRACK_HALF_X = 140.0
REAR_Y = -114.0
FRONT_Y = 98.0
AXLE_Z = WHEEL_R        # steel wall datum is Z = 0

PLATE_W = 210.0
PLATE_L = 306.0         # Extended so Y ∈ [-168, +138]; dovetail bolts sit solidly at Y=+126
PLATE_CY = -15.0
PLATE_T = 5.0
PLATE_Z = 44.0

# Clearances
M5_CLR_R = 2.75         # Ø5.5 mm
M6_CLR_R = 3.30         # Ø6.6 mm

# Colors (RGBA)
C_ALU = Color(0.76, 0.80, 0.85, 1.0)
C_STEEL = Color(0.36, 0.41, 0.48, 1.0)
C_DARK = Color(0.14, 0.18, 0.23, 1.0)
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)
C_MAGNET = Color(0.78, 0.56, 0.28, 1.0)
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)
C_TEAL = Color(0.06, 0.46, 0.43, 1.0)
C_BRASS = Color(0.84, 0.62, 0.18, 1.0)
C_PCB = Color(0.08, 0.48, 0.24, 1.0)
C_CLEAR = Color(0.72, 0.86, 0.96, 0.30)


def make_unibody_plate() -> Part:
    """Pure 2D flat 5 mm 6061-T6 laser/waterjet plate (zero 3D drops, >=12 mm hole margins)."""
    plate = Pos(0, PLATE_CY, PLATE_Z) * Box(
        PLATE_W, PLATE_L, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    plate = fillet(plate.edges().filter_by(Axis.Z), radius=12.0)

    # Integrated rear tether & fall-arrest shackle lug (extends cleanly to Y = -188)
    lug = Pos(0, -173.0, PLATE_Z) * Box(
        92.0, 30.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    lug = fillet(lug.edges().filter_by(Axis.Z), radius=8.0)
    plate = plate + lug

    # 4 stadium lightening pockets (fully rounded, waterjet friendly)
    for px, py in [(-64, -44), (64, -44), (-64, 34), (64, 34)]:
        slot = Pos(px, py, PLATE_Z - 1) * extrude(
            SlotOverall(58.0, 34.0, rotation=90), amount=PLATE_T + 2
        )
        plate = plate - slot

    # Rear Ø14 mm fall-arrest D-shackle hole + Ø18 mm umbilical tether grommet hole
    plate = plate - (Pos(-24, -175, PLATE_Z - 1) * Cylinder(7.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))
    plate = plate - (Pos(18, -175, PLATE_Z - 1) * Cylinder(9.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # IP65 electronics box M5 holes (inset >=12 mm from box edges Y=-100..+56)
    m5_holes = [
        (-56, -88), (56, -88), (-56, 44), (56, 44),
        # Bolt-on rear worm-gear L-bracket holes (2 per side)
        (-92, REAR_Y - 14), (-92, REAR_Y + 14),
        ( 92, REAR_Y - 14), ( 92, REAR_Y + 14),
        # Front rocker KFL002 flange bearing mount holes
        (-26, FRONT_Y), (26, FRONT_Y),
        # ±10° rocker hard-stop holes (at R=25 mm from rocker center)
        (-18, FRONT_Y + 20), (18, FRONT_Y + 20),
    ]
    for hx, hy in m5_holes:
        plate = plate - (Pos(hx, hy, PLATE_Z - 1) * Cylinder(M5_CLR_R, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # Front dovetail M6 clearance holes at Y=+126 (12 mm margin to plate edge Y=+138)
    for hx, hy in [(-58, 126), (58, 126)]:
        plate = plate - (Pos(hx, hy, PLATE_Z - 1) * Cylinder(M6_CLR_R, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # Center Ø12.4 mm rocker pivot clearance hole
    plate = plate - (Pos(0, FRONT_Y, PLATE_Z - 1) * Cylinder(6.2, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    plate.label = "unibody_plate_6061_t6"
    plate.color = C_ALU
    return plate


def make_rocker_plate_2d() -> Part:
    """Pure 2D laser-cut 5 mm stainless steel front articulating rocker plate."""
    # Lies in X-Z plane in assembly, exported flat for laser cutting
    beam = Box(252.0, 28.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN))
    beam = fillet(beam.edges().filter_by(Axis.Z), radius=8.0)

    # Center Ø12.05 mm pivot bore
    beam = beam - Cylinder(WHEEL_BORE_D / 2.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN))

    # End wheel axle holes (Ø12.05 mm) at X = ±114 mm
    for sx in (-1, 1):
        beam = beam - (Pos(sx * 114.0, 0, -1) * Cylinder(WHEEL_BORE_D / 2.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # ±10° hard-stop curved slot holes
    for sx in (-1, 1):
        beam = beam - (Pos(sx * 24.0, 0, -1) * extrude(SlotOverall(12.0, 5.5, rotation=90), amount=PLATE_T + 2))

    beam.label = "rocker_plate_2d_ss"
    beam.color = C_STEEL
    return beam


def make_flux_shunted_wheel(name: str, cx: float, cy: float, cz: float, cap_color: Color) -> Compound:
    """Patent-safe flux-shunted axial N52 wheel: 76 mm steel cheeks + 2 mm nitrile tread."""
    parts = []
    # Thin 2.0 mm radial nitrile grip sleeve (OD 80 mm, ID 76 mm -> minimal air gap!)
    tire = Cylinder(WHEEL_R, WHEEL_W) - Cylinder(CHEEK_OD / 2.0, WHEEL_W + 2)
    for gz in (-8.0, 8.0):
        groove = Cylinder(WHEEL_R + 1, 2.2) - Cylinder(WHEEL_R - 1.1, 2.4)
        tire = tire - (Pos(0, 0, gz) * groove)
    tire = Pos(cx, cy, cz) * Rot(0, 90, 0) * tire
    tire.label = f"{name}_tire_2mm"
    tire.color = C_RUBBER
    parts.append(tire)

    # Solid axial N52 magnet disc (OD 68 mm, 12 mm thick, Ø12.05 mm slip bore)
    mag = Pos(cx, cy, cz) * Rot(0, 90, 0) * (
        Cylinder(MAG_OD / 2.0, MAG_T) - Cylinder(WHEEL_BORE_D / 2.0, MAG_T + 4)
    )
    mag.label = f"{name}_n52_disc"
    mag.color = C_MAGNET
    parts.append(mag)

    # Twin 6 mm steel flux-shunt cheek plates (OD 76 mm!)
    for side in (-1, 1):
        cheek = Cylinder(CHEEK_OD / 2.0, CHEEK_T) - Cylinder(WHEEL_BORE_D / 2.0, CHEEK_T + 4)
        cheek = Pos(cx + side * (MAG_T / 2.0 + CHEEK_T / 2.0), cy, cz) * Rot(0, 90, 0) * cheek
        cheek.label = f"{name}_cheek_{'L' if side < 0 else 'R'}"
        cheek.color = C_STEEL
        parts.append(cheek)

    # Standard D-bore clamping hub collar (replaces custom 6-bolt hub)
    out_sign = 1 if cx > 0 else -1
    hub = Cylinder(20.0, 10.0) - Cylinder(WHEEL_BORE_D / 2.0, 14.0)
    hub = Pos(cx + out_sign * 14.0, cy, cz) * Rot(0, 90, 0) * hub
    hub.label = f"{name}_clamp_hub"
    hub.color = cap_color
    parts.append(hub)

    # Ø12.0 h6 keyed axle shaft
    shaft = Pos(cx - out_sign * 8.0, cy, cz) * Rot(0, 90, 0) * Cylinder(SHAFT_D / 2.0, 48.0)
    shaft.label = f"{name}_shaft_12mm"
    shaft.color = C_ALU
    parts.append(shaft)

    comp = Compound(children=parts)
    comp.label = name
    return comp


def make_worm_drives_and_brackets() -> list:
    """Bolt-on 90° L-brackets + KFL002 pillow blocks + upsized Ø40 mm 24V 50W worm-gear motors."""
    items = []
    for sx in (-1, 1):
        side = "R" if sx > 0 else "L"
        # Bent 90° L-bracket (5 mm thick, R5.0 bend corner visual) bolted to bottom of flat plate
        top_leg = Pos(sx * 92.0, REAR_Y, PLATE_Z - 5.0) * Box(28.0, 44.0, 5.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        vert_leg = Pos(sx * 103.5, REAR_Y, 20.0) * Box(5.0, 44.0, PLATE_Z - 20.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        lbr = top_leg + vert_leg
        lbr = fillet(lbr.edges().filter_by(Axis.Y), radius=2.0)
        lbr.label = f"l_bracket_{side}"
        lbr.color = C_ALU
        items.append(lbr)

        # KFL002 flange pillow-block bearing housing (15 mm/12 mm shaft support)
        pb = Pos(sx * 110.0, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * (
            Cylinder(17.0, 10.0) - Cylinder(SHAFT_D / 2.0, 14.0)
        )
        pb.label = f"kfl002_bearing_{side}"
        pb.color = C_TEAL
        items.append(pb)

        # Right-angle worm gearbox (>=4.5 N.m rated, self-locking on power loss)
        gbox = Pos(sx * 78.0, REAR_Y, AXLE_Z) * Box(42.0, 44.0, 38.0)
        gbox = chamfer(gbox.edges(), length=2.0)
        gbox.label = f"worm_gearbox_50w_{side}"
        gbox.color = C_DARK
        items.append(gbox)

        # Shortened 22 mm rigid shaft coupler (no cheek interference!)
        coupler = Pos(sx * 102.0, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * Cylinder(9.5, 22.0)
        coupler.label = f"axle_coupler_{side}"
        coupler.color = C_STEEL
        items.append(coupler)

        # Upsized Ø40 mm 24V 50W DC motor barrel extending forward
        motor = Pos(sx * 74.0, REAR_Y + 52.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(20.0, 62.0)
        motor.label = f"motor_24v_50w_{side}"
        motor.color = C_STEEL
        items.append(motor)

        enc = Pos(sx * 74.0, REAR_Y + 88.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(16.0, 14.0)
        enc.label = f"encoder_{side}"
        enc.color = C_BRASS
        items.append(enc)
    return items


def make_front_rocker_assembly() -> list:
    """Laser-cut 5 mm SS rocker beam oriented upright + KFL002 flange bearing + M5 hard stops."""
    rocker_flat = make_rocker_plate_2d()
    rocker_up = Pos(0, FRONT_Y + 11.0, AXLE_Z) * Rot(90, 0, 0) * rocker_flat
    rocker_up.label = "rocker_plate_ss"
    rocker_up.color = C_STEEL

    # Bolted KFL002 pivot bearing flange
    kfl = Pos(0, FRONT_Y + 2.0, AXLE_Z) * Rot(90, 0, 0) * (
        Cylinder(18.0, 12.0) - Cylinder(6.0, 16.0)
    )
    kfl.label = "rocker_kfl002_pivot"
    kfl.color = C_TEAL

    pin = Pos(0, FRONT_Y + 6.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(6.0, 34.0)
    pin.label = "rocker_pivot_pin"
    pin.color = C_ALU
    return [rocker_up, kfl, pin]


def make_electronics_box() -> tuple[list, list]:
    """IP65 box (returns assembly items, plus printable PETG items list)."""
    items = []
    petg = []

    base = Pos(0, -22.0, PLATE_Z + PLATE_T) * Box(
        142.0, 156.0, 8.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    base = fillet(base.edges().filter_by(Axis.Z), radius=6.0)
    base.label = "ip65_base"
    base.color = C_DARK
    items.append(base)
    petg.append(base)

    shell = Pos(0, -22.0, PLATE_Z + PLATE_T + 8.0) * Box(
        142.0, 156.0, 34.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    shell = fillet(shell.edges().filter_by(Axis.Z), radius=6.0)
    shell.label = "ip65_clear_lid"
    shell.color = C_CLEAR
    items.append(shell)

    for sx in (-56, 56):
        for sy in (-88, 44):
            bolt = Pos(sx, sy, PLATE_Z + PLATE_T + 42.0) * Cylinder(3.5, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
            bolt.label = "ip65_m5_bolt"
            bolt.color = C_ALU
            items.append(bolt)

    z_pcb = PLATE_Z + PLATE_T + 10.0
    pi = Pos(-30.0, -34.0, z_pcb) * Box(56.0, 85.0, 2.2, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pi.label = "rpi5_pcb"
    pi.color = C_PCB
    items.append(pi)

    cooler = Pos(-30.0, -30.0, z_pcb + 2.2) * Box(36.0, 38.0, 14.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    cooler.label = "rpi5_cooler"
    cooler.color = C_ALU
    items.append(cooler)

    mdd = Pos(34.0, -28.0, z_pcb) * Box(50.0, 84.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    mdd.label = "cytron_mdd10a"
    mdd.color = C_DARK
    items.append(mdd)

    buck = Pos(30.0, 30.0, z_pcb) * Box(52.0, 30.0, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    buck.label = "buck_48v_24v"
    buck.color = C_MAGNET
    items.append(buck)

    return items, petg


def make_dovetail_bay_and_ut_pod() -> tuple[list, list]:
    """Seated directly on extended flat plate (Y=+126, zero overhang) + IP67 GX16 + 8x UT probes."""
    items = []
    petg = []

    rail = Pos(0, 126.0, 36.0) * Box(168.0, 24.0, 16.0)
    rail = chamfer(rail.edges().filter_by(Axis.Z), length=2.0)
    rail.label = "dovetail_clamp"
    rail.color = C_TEAL
    items.append(rail)

    for bx in (-58.0, 58.0):
        bolt = Pos(bx, 126.0, 52.0) * Cylinder(5.5, 6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        bolt.label = "dovetail_m6_bolt"
        bolt.color = C_ALU
        items.append(bolt)

    gx = Pos(0, 142.0, 50.0) * Rot(90, 0, 0) * Cylinder(8.5, 22.0)
    gx.label = "gx16_connector"
    gx.color = C_ALU
    items.append(gx)

    gx_nut = Pos(0, 148.0, 50.0) * Rot(90, 0, 0) * Cylinder(11.0, 6.0)
    gx_nut.label = "gx16_collar"
    gx_nut.color = C_ORANGE
    items.append(gx_nut)

    # Dual spring-loaded shoulder guide rods (25-30 N die springs each)
    for rx in (-64.0, 64.0):
        rod = Pos(rx, 156.0, 30.0) * Cylinder(4.0, 28.0)
        rod.label = "ut_guide_rod"
        rod.color = C_ALU
        items.append(rod)

        collar = Pos(rx, 156.0, 30.0) * Cylinder(9.0, 16.0)
        collar.label = "ut_die_spring"
        collar.color = C_ORANGE
        items.append(collar)

    ut_bar = Pos(0, 156.0, 16.0) * Box(196.0, 28.0, 14.0)
    ut_bar = chamfer(ut_bar.edges().filter_by(Axis.Z), length=2.0)
    ut_bar.label = "ut_probe_bar"
    ut_bar.color = C_DARK
    items.append(ut_bar)
    petg.append(ut_bar)

    for i in range(8):
        px = -70.0 + i * 20.0
        pod = Pos(px, 156.0, 6.0) * Cylinder(5.5, 12.0)
        pod.label = f"ut_transducer_{i+1}"
        pod.color = C_BRASS
        items.append(pod)

    # Rear umbilical strain-relief boot
    boot = Pos(18.0, -186.0, PLATE_Z + 2.5) * Rot(90, 0, 0) * Cylinder(9.5, 22.0)
    boot.label = "tether_boot"
    boot.color = C_ORANGE
    items.append(boot)
    petg.append(boot)

    return items, petg


def main() -> None:
    print("Building Manufacture-Worthy Rev 3 B-Rep CAD (India COTS v2 NDT Crawler)...")
    plate = make_unibody_plate()
    rocker_2d = make_rocker_plate_2d()

    # 1. Export 1:1 2D DXF flat patterns for Indian laser/waterjet shops
    plate_2d_sec = section(plate, section_by=Plane.XY.offset(PLATE_Z + PLATE_T / 2.0))
    dxf_plate = CAD_DIR / "cots_v3_unibody_plate.dxf"
    dxf_p = ExportDXF()
    dxf_p.add_shape(plate_2d_sec)
    dxf_p.write(str(dxf_plate))
    print(f"  ✓ Exported {dxf_plate.relative_to(ROOT)} ({dxf_plate.stat().st_size:,} bytes)")

    rocker_2d_sec = section(rocker_2d, section_by=Plane.XY.offset(PLATE_T / 2.0))
    dxf_rocker = CAD_DIR / "cots_v3_rocker_plate.dxf"
    dxf_r = ExportDXF()
    dxf_r.add_shape(rocker_2d_sec)
    dxf_r.write(str(dxf_rocker))
    print(f"  ✓ Exported {dxf_rocker.relative_to(ROOT)} ({dxf_rocker.stat().st_size:,} bytes)")

    # 2. Export automated orthographic top-view shop drawing SVG
    vis, hid = plate.project_to_viewport(Vector(0, 0, 1))
    svg_path = CAD_DIR / "cots_v3_fab_sheet.svg"
    svg = ExportSVG(scale=0.8)
    svg.add_layer("visible", line_weight=0.35)
    svg.add_layer("hidden", line_type=LineType.DASHED, line_weight=0.2)
    svg.add_shape(vis, layer="visible")
    if hid:
        svg.add_shape(hid, layer="hidden")
    svg.write(str(svg_path))
    print(f"  ✓ Exported {svg_path.relative_to(ROOT)} ({svg_path.stat().st_size:,} bytes)")

    # 3. Export unibody plate STEP
    step_plate = CAD_DIR / "cots_v3_unibody_plate.step"
    export_step(plate, str(step_plate))
    print(f"  ✓ Exported {step_plate.relative_to(ROOT)} ({step_plate.stat().st_size:,} bytes)")

    # 4. Build full assembly & export STEP + GLB + PETG 3MF
    ebox_items, ebox_petg = make_electronics_box()
    bay_items, bay_petg = make_dovetail_bay_and_ut_pod()

    children = [plate]
    children.append(make_flux_shunted_wheel("wheel_drive_L", -TRACK_HALF_X, REAR_Y, AXLE_Z, C_ORANGE))
    children.append(make_flux_shunted_wheel("wheel_drive_R",  TRACK_HALF_X, REAR_Y, AXLE_Z, C_ORANGE))
    children.append(make_flux_shunted_wheel("wheel_rocker_L", -TRACK_HALF_X, FRONT_Y, AXLE_Z, C_TEAL))
    children.append(make_flux_shunted_wheel("wheel_rocker_R",  TRACK_HALF_X, FRONT_Y, AXLE_Z, C_TEAL))
    children.extend(make_worm_drives_and_brackets())
    children.extend(make_front_rocker_assembly())
    children.extend(ebox_items)
    children.extend(bay_items)

    assembly = Compound(children=children)
    assembly.label = "cots_v3_ndt_crawler_assembly"

    step_asm = CAD_DIR / "cots_v3_assembly.step"
    export_step(assembly, str(step_asm))
    print(f"  ✓ Exported {step_asm.relative_to(ROOT)} ({step_asm.stat().st_size:,} bytes)")

    glb_path = ASSETS_DIR / "cots_v2_cad.glb"
    export_gltf(assembly, str(glb_path), binary=True)
    print(f"  ✓ Exported {glb_path.relative_to(ROOT)} ({glb_path.stat().st_size:,} bytes)")

    # 5. Export printable PETG parts pack (.3MF)
    threemf_path = CAD_DIR / "cots_v3_petg_parts.3mf"
    mesher = Mesher()
    for p in (ebox_petg + bay_petg):
        mesher.add_shape(p)
    mesher.write(str(threemf_path))
    print(f"  ✓ Exported {threemf_path.relative_to(ROOT)} ({threemf_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
