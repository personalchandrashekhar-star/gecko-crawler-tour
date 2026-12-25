"""Parametric OpenCASCADE B-Rep CAD generator for the Patent-Safe India COTS v2 NDT Crawler.

Exports:
  - cad/cots_v2_unibody_plate.step  (CNC / waterjet-ready 5 mm 6061-T6 plate)
  - cad/cots_v2_assembly.step       (full multi-part STEP assembly)
  - assets/cots_v2_cad.glb          (binary glTF mesh for the WebGPU CAD Studio viewer)
"""

from pathlib import Path
from build123d import (
    Align,
    Axis,
    Box,
    Color,
    Compound,
    Cylinder,
    Locations,
    Mode,
    Part,
    Pos,
    Rot,
    SlotOverall,
    chamfer,
    export_gltf,
    export_step,
    extrude,
    fillet,
)

ROOT = Path(__file__).resolve().parent.parent
CAD_DIR = ROOT / "cad"
ASSETS_DIR = ROOT / "assets"
CAD_DIR.mkdir(exist_ok=True)
ASSETS_DIR.mkdir(exist_ok=True)

# --- Parametric Dimensions (mm) ---
WHEEL_OD = 80.0
WHEEL_R = WHEEL_OD / 2.0
WHEEL_W = 34.0
TRACK_HALF_X = 138.0
REAR_Y = -112.0
FRONT_Y = 100.0
AXLE_Z = WHEEL_R  # steel wall datum is Z = 0

PLATE_W = 210.0
PLATE_L = 286.0
PLATE_T = 5.0
PLATE_Z = 44.0  # bottom face of 5 mm plate

# Colors (RGBA)
C_ALU = Color(0.76, 0.80, 0.85, 1.0)
C_STEEL = Color(0.32, 0.37, 0.44, 1.0)
C_DARK = Color(0.14, 0.18, 0.23, 1.0)
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)
C_MAGNET = Color(0.78, 0.56, 0.28, 1.0)
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)
C_TEAL = Color(0.06, 0.46, 0.43, 1.0)
C_BRASS = Color(0.84, 0.62, 0.18, 1.0)
C_PCB = Color(0.08, 0.48, 0.24, 1.0)
C_CLEAR = Color(0.72, 0.86, 0.96, 0.34)


def make_unibody_plate() -> Part:
    """5 mm 6061-T6 laser/waterjet unibody plate with pockets, holes, flanges, and tether lug."""
    plate = Pos(0, -15, PLATE_Z) * Box(
        PLATE_W, PLATE_L, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    plate = fillet(plate.edges().filter_by(Axis.Z), radius=12.0)

    # Integrated rear tether & fall-arrest shackle lug
    lug = Pos(0, -170, PLATE_Z) * Box(
        88.0, 30.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    lug = fillet(lug.edges().filter_by(Axis.Z), radius=8.0)
    plate = plate + lug

    # 4 stadium lightening pockets
    pocket_locs = [(-64, -44), (64, -44), (-64, 34), (64, 34)]
    for px, py in pocket_locs:
        slot = Pos(px, py, PLATE_Z - 1) * extrude(
            SlotOverall(62.0, 34.0, rotation=90), amount=PLATE_T + 2
        )
        plate = plate - slot

    # Shackle hole (Ø14 mm) and tether grommet hole (Ø18 mm)
    plate = plate - (Pos(-24, -171, PLATE_Z - 1) * Cylinder(7.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))
    plate = plate - (Pos(18, -171, PLATE_Z - 1) * Cylinder(9.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # M5 mounting holes (electronics box + front dovetail + corners)
    m5_pts = [
        (-62, -96), (62, -96), (-62, 54), (62, 54),
        (-42, 114), (42, 114),
        (-92, -138), (92, -138), (-92, 108), (92, 108),
        (0, 100),
    ]
    for hx, hy in m5_pts:
        plate = plate - (Pos(hx, hy, PLATE_Z - 1) * Cylinder(2.75, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    # Drop motor-mount flanges at rear (X = ±102)
    for sx in (-1, 1):
        flange = Pos(sx * 102.5, REAR_Y, 20.0) * Box(
            5.0, 56.0, PLATE_Z - 20.0 + PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
        )
        axle_hole = Pos(sx * 102.5, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * Cylinder(8.0, 12.0)
        plate = plate + flange - axle_hole

    # Front rocker drop clevis bracket
    clevis = Pos(0, FRONT_Y, 28.0) * Box(
        42.0, 26.0, PLATE_Z - 28.0 + PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    clevis_pin = Pos(0, FRONT_Y, AXLE_Z) * Rot(90, 0, 0) * Cylinder(6.2, 40.0)
    plate = plate + clevis - clevis_pin

    plate.label = "unibody_plate_6061_t6"
    plate.color = C_ALU
    return plate


def make_flux_shunted_wheel(name: str, cx: float, cy: float, cz: float, cap_color: Color) -> Compound:
    """Flux-shunted axial N52 magnetic wheel (patent-safe COTS axial disc + steel cheek plates)."""
    parts = []
    # Grooved nitrile outer sleeve
    tire = Cylinder(WHEEL_R, WHEEL_W) - Cylinder(32.0, WHEEL_W + 2)
    # 2 circumferential grip grooves
    for gz in (-8.5, 8.5):
        groove = Cylinder(WHEEL_R + 1, 2.6) - Cylinder(WHEEL_R - 1.8, 2.8)
        tire = tire - (Pos(0, 0, gz) * groove)
    tire = Pos(cx, cy, cz) * Rot(0, 90, 0) * tire
    tire.label = f"{name}_tire"
    tire.color = C_RUBBER
    parts.append(tire)

    # Solid axial N52 magnet core disc
    mag = Pos(cx, cy, cz) * Rot(0, 90, 0) * (Cylinder(30.0, 12.0) - Cylinder(6.0, 16.0))
    mag.label = f"{name}_n52_disc"
    mag.color = C_MAGNET
    parts.append(mag)

    # Twin steel flux-shunt cheek plates flanking the magnet disc
    for side in (-1, 1):
        cheek = Cylinder(33.0, 6.0) - Cylinder(6.0, 10.0)
        cheek = Pos(cx + side * 9.0, cy, cz) * Rot(0, 90, 0) * cheek
        cheek.label = f"{name}_cheek_{'L' if side < 0 else 'R'}"
        cheek.color = C_STEEL
        parts.append(cheek)

    # Outer anodized aluminum hub cap + 6 M4 bolt-circle holes
    out_sign = 1 if cx > 0 else -1
    hub = Cylinder(25.0, 4.0)
    with Locations(Rot(0, 0, 0)):
        for i in range(6):
            import math
            ang = i * math.pi / 3.0
            hub = hub - (Pos(math.cos(ang) * 18.0, math.sin(ang) * 18.0, 0) * Cylinder(2.2, 8.0))
    hub = Pos(cx + out_sign * 14.0, cy, cz) * Rot(0, 90, 0) * hub
    hub.label = f"{name}_hub"
    hub.color = cap_color
    parts.append(hub)

    # Axle shaft stub
    shaft = Pos(cx, cy, cz) * Rot(0, 90, 0) * Cylinder(5.5, 42.0)
    shaft.label = f"{name}_shaft"
    shaft.color = C_ALU
    parts.append(shaft)

    comp = Compound(children=parts)
    comp.label = name
    return comp


def make_worm_drives() -> list:
    """2x rear right-angle self-locking worm-gearbox motors with encoder caps."""
    items = []
    for sx in (-1, 1):
        side = "R" if sx > 0 else "L"
        gbox = Pos(sx * 82.0, REAR_Y, AXLE_Z) * Box(36.0, 38.0, 34.0)
        gbox = chamfer(gbox.edges(), length=2.0)
        gbox.label = f"worm_gearbox_{side}"
        gbox.color = C_DARK
        items.append(gbox)

        # Output shaft coupling to wheel
        coupler = Pos(sx * 108.0, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * Cylinder(7.5, 36.0)
        coupler.label = f"axle_coupler_{side}"
        coupler.color = C_STEEL
        items.append(coupler)

        # Perpendicular motor barrel extending forward
        motor = Pos(sx * 78.0, REAR_Y + 46.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(15.0, 56.0)
        motor.label = f"motor_24v_{side}"
        motor.color = C_STEEL
        items.append(motor)

        enc = Pos(sx * 78.0, REAR_Y + 80.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(12.5, 14.0)
        enc.label = f"encoder_{side}"
        enc.color = C_BRASS
        items.append(enc)
    return items


def make_front_rocker() -> list:
    """Passive articulating front stainless rocker axle with pivot pin & bronze bushing."""
    beam = Pos(0, FRONT_Y, AXLE_Z) * Box(246.0, 18.0, 16.0)
    beam = chamfer(beam.edges(), length=1.5)
    beam.label = "rocker_beam_ss"
    beam.color = C_STEEL

    bushing = Pos(0, FRONT_Y, AXLE_Z) * Rot(90, 0, 0) * Cylinder(12.0, 28.0)
    bushing.label = "rocker_bushing_bronze"
    bushing.color = C_BRASS

    pin = Pos(0, FRONT_Y, AXLE_Z) * Rot(90, 0, 0) * Cylinder(6.0, 44.0)
    pin.label = "rocker_pivot_pin"
    pin.color = C_ALU
    return [beam, bushing, pin]


def make_electronics_box() -> list:
    """IP65 polycarbonate box with Raspberry Pi 5, active cooler, Cytron MDD10A, and 48V buck."""
    items = []
    base = Pos(0, -22.0, PLATE_Z + PLATE_T) * Box(
        142.0, 156.0, 8.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    base = fillet(base.edges().filter_by(Axis.Z), radius=6.0)
    base.label = "ip65_base"
    base.color = C_DARK
    items.append(base)

    # Clear polycarbonate top cover
    shell = Pos(0, -22.0, PLATE_Z + PLATE_T + 8.0) * Box(
        142.0, 156.0, 34.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    shell = fillet(shell.edges().filter_by(Axis.Z), radius=6.0)
    shell.label = "ip65_clear_lid"
    shell.color = C_CLEAR
    items.append(shell)

    # 4 corner M4 lid screws
    for sx in (-62, 62):
        for sy in (-90, 46):
            bolt = Pos(sx, sy, PLATE_Z + PLATE_T + 42.0) * Cylinder(3.5, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
            bolt.label = "ip65_screw"
            bolt.color = C_ALU
            items.append(bolt)

    z_pcb = PLATE_Z + PLATE_T + 10.0
    # Raspberry Pi 5 PCB + aluminum active cooler
    pi = Pos(-30.0, -34.0, z_pcb) * Box(56.0, 85.0, 2.2, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pi.label = "rpi5_pcb"
    pi.color = C_PCB
    items.append(pi)

    cooler = Pos(-30.0, -30.0, z_pcb + 2.2) * Box(36.0, 38.0, 14.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    cooler.label = "rpi5_cooler"
    cooler.color = C_ALU
    items.append(cooler)

    # Cytron MDD10A dual motor driver
    mdd = Pos(34.0, -28.0, z_pcb) * Box(50.0, 84.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    mdd.label = "cytron_mdd10a"
    mdd.color = C_DARK
    items.append(mdd)

    # 48V -> 24V / 5V industrial buck converter
    buck = Pos(30.0, 30.0, z_pcb) * Box(52.0, 30.0, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    buck.label = "buck_48v_24v"
    buck.color = C_MAGNET
    items.append(buck)

    return items


def make_dovetail_bay_and_ut_pod() -> list:
    """Front 2-bolt aluminum dovetail clamp + IP67 GX16 bulkhead + spring-loaded brass UT probe bar."""
    items = []
    # Teal anodized dovetail clamp rail
    rail = Pos(0, 132.0, 38.0) * Box(168.0, 26.0, 16.0)
    rail = chamfer(rail.edges().filter_by(Axis.Z), length=2.0)
    rail.label = "dovetail_clamp"
    rail.color = C_TEAL
    items.append(rail)

    # 2x M6 hex clamp bolts
    for bx in (-58.0, 58.0):
        bolt = Pos(bx, 132.0, 54.0) * Cylinder(5.5, 6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        bolt.label = "dovetail_m6_bolt"
        bolt.color = C_ALU
        items.append(bolt)

    # Threaded IP67 GX16 aviation connector bulkhead
    gx = Pos(0, 146.0, 50.0) * Rot(90, 0, 0) * Cylinder(8.5, 22.0)
    gx.label = "gx16_connector"
    gx.color = C_ALU
    items.append(gx)

    gx_nut = Pos(0, 152.0, 50.0) * Rot(90, 0, 0) * Cylinder(11.0, 6.0)
    gx_nut.label = "gx16_collar"
    gx_nut.color = C_ORANGE
    items.append(gx_nut)

    # Dual compliance guide rods + spring collars
    for rx in (-64.0, 64.0):
        rod = Pos(rx, 160.0, 30.0) * Cylinder(4.0, 28.0)
        rod.label = "ut_guide_rod"
        rod.color = C_ALU
        items.append(rod)

        collar = Pos(rx, 160.0, 30.0) * Cylinder(8.5, 16.0)
        collar.label = "ut_spring_collar"
        collar.color = C_ORANGE
        items.append(collar)

    # UT transducer probe bar housing
    ut_bar = Pos(0, 160.0, 16.0) * Box(196.0, 28.0, 14.0)
    ut_bar = chamfer(ut_bar.edges().filter_by(Axis.Z), length=2.0)
    ut_bar.label = "ut_probe_bar"
    ut_bar.color = C_DARK
    items.append(ut_bar)

    # 8 brass ultrasonic transducer pods
    for i in range(8):
        px = -70.0 + i * 20.0
        pod = Pos(px, 160.0, 6.0) * Cylinder(5.5, 12.0)
        pod.label = f"ut_transducer_{i+1}"
        pod.color = C_BRASS
        items.append(pod)

    # Rear umbilical tether strain-relief boot + D-shackle
    boot = Pos(18.0, -182.0, PLATE_Z + 2.5) * Rot(90, 0, 0) * Cylinder(9.5, 22.0)
    boot.label = "tether_boot"
    boot.color = C_ORANGE
    items.append(boot)

    return items


def main() -> None:
    print("Building parametric B-Rep CAD model for India COTS v2 NDT Crawler...")
    plate = make_unibody_plate()
    step_plate = CAD_DIR / "cots_v2_unibody_plate.step"
    export_step(plate, str(step_plate))
    print(f"  ✓ Exported {step_plate.relative_to(ROOT)} ({step_plate.stat().st_size:,} bytes)")

    children = [plate]
    children.append(make_flux_shunted_wheel("wheel_drive_L", -TRACK_HALF_X, REAR_Y, AXLE_Z, C_ORANGE))
    children.append(make_flux_shunted_wheel("wheel_drive_R",  TRACK_HALF_X, REAR_Y, AXLE_Z, C_ORANGE))
    children.append(make_flux_shunted_wheel("wheel_rocker_L", -TRACK_HALF_X, FRONT_Y, AXLE_Z, C_TEAL))
    children.append(make_flux_shunted_wheel("wheel_rocker_R",  TRACK_HALF_X, FRONT_Y, AXLE_Z, C_TEAL))
    children.extend(make_worm_drives())
    children.extend(make_front_rocker())
    children.extend(make_electronics_box())
    children.extend(make_dovetail_bay_and_ut_pod())

    assembly = Compound(children=children)
    assembly.label = "cots_v2_ndt_crawler_assembly"

    step_asm = CAD_DIR / "cots_v2_assembly.step"
    export_step(assembly, str(step_asm))
    print(f"  ✓ Exported {step_asm.relative_to(ROOT)} ({step_asm.stat().st_size:,} bytes)")

    glb_path = ASSETS_DIR / "cots_v2_cad.glb"
    export_gltf(assembly, str(glb_path), binary=True)
    print(f"  ✓ Exported {glb_path.relative_to(ROOT)} ({glb_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
