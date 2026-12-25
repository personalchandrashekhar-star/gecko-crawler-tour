"""High-Detail Rev 4 OpenCASCADE B-Rep CAD — India COTS v2 NDT Crawler.

Upgrades over Rev 3:
  - Real SHCS (socket-head cap screws w/ recessed hex) across IP65 box, L-brackets, KFL002, dovetail
  - Real oval 2-bolt KFL002 flange pillow-block bearings (flange + boss + inner race + bolts)
  - Detailed Ø40 mm 50W worm-gear motors w/ 6x radial cooling fins, ears & encoder cable gland
  - Detailed 76 mm flux-shunted N52 wheels w/ 18x radial traction slots + 6x M4 face bolts
  - Detailed RPi 5 (USB/RJ45/GPIO), Cytron MDD10A screw terminals, IP65 perimeter gasket lip
  - Helical stacked coil die springs on UT guide rods, BNC-topped brass UT transducers & D-shackle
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
    Torus,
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

# --- Parametric Dimensions (mm) ---
WHEEL_OD = 80.0
WHEEL_R = WHEEL_OD / 2.0
WHEEL_W = 34.0
CHEEK_OD = 76.0         # 2.0 mm radial nitrile tread (+1.5 mm paint = 3.5 mm gap)
CHEEK_T = 6.0
MAG_OD = 68.0
MAG_T = 12.0
SHAFT_D = 12.0
WHEEL_BORE_D = 12.05

TRACK_HALF_X = 140.0
REAR_Y = -114.0
FRONT_Y = 98.0
AXLE_Z = WHEEL_R

PLATE_W = 210.0
PLATE_L = 306.0
PLATE_CY = -15.0
PLATE_T = 5.0
PLATE_Z = 44.0

M5_CLR_R = 2.75
M6_CLR_R = 3.30

# PBR-friendly Colors
C_ALU = Color(0.78, 0.82, 0.87, 1.0)
C_STEEL = Color(0.36, 0.42, 0.50, 1.0)
C_DARK = Color(0.13, 0.17, 0.22, 1.0)
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)
C_MAGNET = Color(0.80, 0.56, 0.26, 1.0)
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)
C_TEAL = Color(0.06, 0.48, 0.44, 1.0)
C_BRASS = Color(0.86, 0.64, 0.18, 1.0)
C_PCB = Color(0.08, 0.50, 0.25, 1.0)
C_TERM = Color(0.10, 0.66, 0.34, 1.0)
C_CLEAR = Color(0.72, 0.86, 0.96, 0.28)
C_GASKET = Color(0.18, 0.20, 0.24, 1.0)


def make_shcs(head_r: float, head_h: float, label: str, color: Color = C_ALU) -> Part:
    """Socket-head cap screw with recessed hex pocket."""
    head = Cylinder(head_r, head_h, align=(Align.CENTER, Align.CENTER, Align.MIN))
    sock = Cylinder(head_r * 0.48, head_h * 0.55, align=(Align.CENTER, Align.CENTER, Align.MIN))
    bolt = head - (Pos(0, 0, head_h * 0.5) * sock)
    bolt.label = label
    bolt.color = color
    return bolt


def make_kfl002(label: str) -> Compound:
    """Real oval 2-bolt KFL002 flange pillow-block bearing."""
    flange = extrude(SlotOverall(48.0, 22.0), amount=6.0)
    boss = Pos(0, 0, 0) * Cylinder(15.5, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    body = (flange + boss) - Cylinder(WHEEL_BORE_D / 2.0, 16.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for mx in (-17.5, 17.5):
        body = body - (Pos(mx, 0, -1) * Cylinder(2.75, 10.0, align=(Align.CENTER, Align.CENTER, Align.MIN)))
    body.label = f"{label}_housing"
    body.color = C_TEAL

    race = Cylinder(10.5, 13.5, align=(Align.CENTER, Align.CENTER, Align.MIN)) - Cylinder(
        WHEEL_BORE_D / 2.0, 16.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    race.label = f"{label}_race"
    race.color = C_ALU

    b1 = Pos(-17.5, 0, 6.0) * make_shcs(4.0, 4.5, f"{label}_bolt_1", C_ALU)
    b2 = Pos(17.5, 0, 6.0) * make_shcs(4.0, 4.5, f"{label}_bolt_2", C_ALU)
    comp = Compound(children=[body, race, b1, b2])
    comp.label = label
    return comp


def make_unibody_plate() -> Part:
    """Pure 2D flat 5 mm 6061-T6 laser/waterjet plate (zero 3D drops, >=12 mm margins)."""
    plate = Pos(0, PLATE_CY, PLATE_Z) * Box(
        PLATE_W, PLATE_L, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    plate = fillet(plate.edges().filter_by(Axis.Z), radius=12.0)

    lug = Pos(0, -173.0, PLATE_Z) * Box(
        92.0, 30.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    lug = fillet(lug.edges().filter_by(Axis.Z), radius=8.0)
    plate = plate + lug

    for px, py in [(-64, -44), (64, -44), (-64, 34), (64, 34)]:
        slot = Pos(px, py, PLATE_Z - 1) * extrude(
            SlotOverall(58.0, 34.0, rotation=90), amount=PLATE_T + 2
        )
        plate = plate - slot

    plate = plate - (Pos(-24, -175, PLATE_Z - 1) * Cylinder(7.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))
    plate = plate - (Pos(18, -175, PLATE_Z - 1) * Cylinder(9.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    m5_holes = [
        (-56, -88), (56, -88), (-56, 44), (56, 44),
        (-92, REAR_Y - 14), (-92, REAR_Y + 14),
        ( 92, REAR_Y - 14), ( 92, REAR_Y + 14),
        (-26, FRONT_Y), (26, FRONT_Y),
        (-18, FRONT_Y + 20), (18, FRONT_Y + 20),
    ]
    for hx, hy in m5_holes:
        plate = plate - (Pos(hx, hy, PLATE_Z - 1) * Cylinder(M5_CLR_R, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    for hx, hy in [(-58, 126), (58, 126)]:
        plate = plate - (Pos(hx, hy, PLATE_Z - 1) * Cylinder(M6_CLR_R, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    plate = plate - (Pos(0, FRONT_Y, PLATE_Z - 1) * Cylinder(6.2, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))

    plate.label = "unibody_plate_6061_t6"
    plate.color = C_ALU
    return plate


def make_rocker_plate_2d() -> Part:
    """Pure 2D laser-cut 5 mm stainless front articulating rocker plate."""
    beam = Box(252.0, 28.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN))
    beam = fillet(beam.edges().filter_by(Axis.Z), radius=8.0)
    beam = beam - Cylinder(WHEEL_BORE_D / 2.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN))
    for sx in (-1, 1):
        beam = beam - (Pos(sx * 114.0, 0, -1) * Cylinder(WHEEL_BORE_D / 2.0, PLATE_T + 2, align=(Align.CENTER, Align.CENTER, Align.MIN)))
        beam = beam - (Pos(sx * 24.0, 0, -1) * extrude(SlotOverall(12.0, 5.5, rotation=90), amount=PLATE_T + 2))
    beam.label = "rocker_plate_2d_ss"
    beam.color = C_STEEL
    return beam


def make_flux_shunted_wheel(name: str, cx: float, cy: float, cz: float, cap_color: Color) -> Compound:
    """Flux-shunted axial N52 wheel with 18x radial traction slots & 6x M4 face bolts."""
    parts = []
    # Thin 2.0 mm nitrile tire sleeve
    tire = Cylinder(WHEEL_R, WHEEL_W) - Cylinder(CHEEK_OD / 2.0, WHEEL_W + 2)
    for gz in (-8.5, 8.5):
        groove = Cylinder(WHEEL_R + 1, 2.0) - Cylinder(WHEEL_R - 1.0, 2.2)
        tire = tire - (Pos(0, 0, gz) * groove)
    # 18 radial traction slots around circumference
    for i in range(18):
        ang = i * (2.0 * math.pi / 18.0)
        lug = Rot(0, 0, math.degrees(ang)) * Pos(WHEEL_R - 0.2, 0, 0) * Box(2.4, 2.6, WHEEL_W + 2)
        tire = tire - lug
    tire = Pos(cx, cy, cz) * Rot(0, 90, 0) * tire
    tire.label = f"{name}_tire_2mm"
    tire.color = C_RUBBER
    parts.append(tire)

    mag = Pos(cx, cy, cz) * Rot(0, 90, 0) * (
        Cylinder(MAG_OD / 2.0, MAG_T) - Cylinder(WHEEL_BORE_D / 2.0, MAG_T + 4)
    )
    mag.label = f"{name}_n52_disc"
    mag.color = C_MAGNET
    parts.append(mag)

    for side in (-1, 1):
        cheek = Cylinder(CHEEK_OD / 2.0, CHEEK_T) - Cylinder(WHEEL_BORE_D / 2.0, CHEEK_T + 4)
        cheek = chamfer(cheek.edges(), length=0.7)
        cheek = Pos(cx + side * (MAG_T / 2.0 + CHEEK_T / 2.0), cy, cz) * Rot(0, 90, 0) * cheek
        cheek.label = f"{name}_cheek_{'L' if side < 0 else 'R'}"
        cheek.color = C_STEEL
        parts.append(cheek)

    out_sign = 1 if cx > 0 else -1
    hub = Cylinder(21.0, 9.0) - Cylinder(WHEEL_BORE_D / 2.0, 14.0)
    hub = Pos(cx + out_sign * 13.5, cy, cz) * Rot(0, 90, 0) * hub
    hub.label = f"{name}_clamp_hub"
    hub.color = cap_color
    parts.append(hub)

    # 6x M4 socket-head face bolts on each wheel cheek
    for i in range(6):
        ang = i * (math.pi / 3.0)
        by = cy + math.sin(ang) * 26.0
        bz = cz + math.cos(ang) * 26.0
        bx = cx + out_sign * 12.0
        rot_y = 90 if out_sign > 0 else -90
        bolt = Pos(bx, by, bz) * Rot(0, rot_y, 0) * make_shcs(2.8, 3.2, f"{name}_m4_bolt_{i+1}", C_ALU)
        parts.append(bolt)

    shaft = Pos(cx - out_sign * 8.0, cy, cz) * Rot(0, 90, 0) * Cylinder(SHAFT_D / 2.0, 48.0)
    shaft.label = f"{name}_shaft_12mm"
    shaft.color = C_ALU
    parts.append(shaft)

    comp = Compound(children=parts)
    comp.label = name
    return comp


def make_worm_drives_and_brackets() -> list:
    """Detailed L-brackets w/ SHCS, oval KFL002 bearings, and finned Ø40 mm 50W worm-gear motors."""
    items = []
    for sx in (-1, 1):
        side = "R" if sx > 0 else "L"
        top_leg = Pos(sx * 92.0, REAR_Y, PLATE_Z - 5.0) * Box(28.0, 44.0, 5.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        vert_leg = Pos(sx * 103.5, REAR_Y, 20.0) * Box(5.0, 44.0, PLATE_Z - 20.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        lbr = fillet((top_leg + vert_leg).edges().filter_by(Axis.Y), radius=2.0)
        lbr.label = f"worm_l_bracket_{side}"
        lbr.color = C_ALU
        items.append(lbr)

        # 2x M5 SHCS through flat plate into L-bracket
        for by in (REAR_Y - 14.0, REAR_Y + 14.0):
            items.append(Pos(sx * 92.0, by, PLATE_Z + PLATE_T) * make_shcs(4.2, 5.0, f"worm_lbr_m5_{side}", C_ALU))

        # Oval KFL002 flange pillow-block bearing
        rot_y = 90 if sx > 0 else -90
        pb = Pos(sx * 106.0, REAR_Y, AXLE_Z) * Rot(0, rot_y, 0) * make_kfl002(f"worm_kfl002_{side}")
        items.append(pb)

        # Right-angle worm gearbox with mounting ear
        gbox = Pos(sx * 76.0, REAR_Y, AXLE_Z) * Box(42.0, 44.0, 38.0)
        gbox = chamfer(gbox.edges(), length=2.2)
        gbox.label = f"worm_gearbox_50w_{side}"
        gbox.color = C_DARK
        items.append(gbox)

        coupler = Pos(sx * 101.0, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * Cylinder(9.5, 22.0)
        coupler.label = f"worm_coupler_{side}"
        coupler.color = C_STEEL
        items.append(coupler)

        # Upsized Ø40 mm 24V 50W motor barrel + 6x radial cooling fins
        motor = Pos(sx * 74.0, REAR_Y + 52.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(19.5, 62.0)
        motor.label = f"worm_motor_50w_{side}"
        motor.color = C_STEEL
        items.append(motor)
        for fi in range(6):
            fy = REAR_Y + 34.0 + fi * 7.5
            fin = Pos(sx * 74.0, fy, AXLE_Z) * Rot(90, 0, 0) * Cylinder(21.8, 2.2)
            fin.label = f"worm_motor_fin_{side}_{fi}"
            fin.color = C_DARK
            items.append(fin)

        # Encoder cap + rear cable gland
        enc = Pos(sx * 74.0, REAR_Y + 89.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(16.0, 14.0)
        enc.label = f"worm_encoder_{side}"
        enc.color = C_BRASS
        items.append(enc)

        gland = Pos(sx * 74.0, REAR_Y + 99.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(4.5, 8.0)
        gland.label = f"worm_gland_{side}"
        gland.color = C_RUBBER
        items.append(gland)
    return items


def make_front_rocker_assembly() -> list:
    """2D stainless rocker plate + oval KFL002 flange pivot bearing + stainless pin."""
    rocker_up = Pos(0, FRONT_Y + 13.0, AXLE_Z) * Rot(90, 0, 0) * make_rocker_plate_2d()
    rocker_up.label = "rocker_plate_ss"
    rocker_up.color = C_STEEL

    kfl = Pos(0, FRONT_Y + 2.0, AXLE_Z) * Rot(90, 0, 0) * make_kfl002("rocker_kfl002_pivot")
    pin = Pos(0, FRONT_Y + 6.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(6.0, 34.0)
    pin.label = "rocker_pivot_pin"
    pin.color = C_ALU
    return [rocker_up, kfl, pin]


def make_electronics_box() -> tuple[list, list]:
    """IP65 enclosure w/ gasket lip, SHCS bolts, detailed RPi 5 (USB/RJ45/GPIO), Cytron screw terminals."""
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

    # Perimeter rubber waterproof gasket lip
    gasket_outer = Pos(0, -22.0, PLATE_Z + PLATE_T + 8.0) * Box(
        143.0, 157.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    gasket_inner = Pos(0, -22.0, PLATE_Z + PLATE_T + 7.5) * Box(
        134.0, 148.0, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    gasket = fillet(gasket_outer.edges().filter_by(Axis.Z), radius=6.0) - gasket_inner
    gasket.label = "ip65_gasket"
    gasket.color = C_GASKET
    items.append(gasket)

    shell = Pos(0, -22.0, PLATE_Z + PLATE_T + 11.0) * Box(
        142.0, 156.0, 32.0, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    shell = fillet(shell.edges().filter_by(Axis.Z), radius=6.0)
    shell.label = "ip65_clear_lid"
    shell.color = C_CLEAR
    items.append(shell)

    for sx in (-56, 56):
        for sy in (-88, 44):
            items.append(Pos(sx, sy, PLATE_Z + PLATE_T + 43.0) * make_shcs(4.2, 5.0, "ip65_m5_bolt", C_ALU))

    z_pcb = PLATE_Z + PLATE_T + 10.0
    # Raspberry Pi 5 PCB + active cooler + RJ45/USB stacks + GPIO header
    pi = Pos(-30.0, -34.0, z_pcb) * Box(56.0, 85.0, 2.2, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pi.label = "elec_rpi5_pcb"
    pi.color = C_PCB
    items.append(pi)

    cooler = Pos(-30.0, -28.0, z_pcb + 2.2) * Box(36.0, 38.0, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    cooler.label = "elec_rpi5_cooler"
    cooler.color = C_ALU
    items.append(cooler)

    for px, lbl in [(-46.0, "rj45"), (-28.0, "usb1"), (-12.0, "usb2")]:
        port = Pos(px, -68.0, z_pcb + 2.2) * Box(13.5, 16.0, 13.5, align=(Align.CENTER, Align.CENTER, Align.MIN))
        port.label = f"elec_rpi5_{lbl}"
        port.color = C_ALU
        items.append(port)

    gpio = Pos(-53.0, -30.0, z_pcb + 2.2) * Box(5.0, 50.0, 8.5, align=(Align.CENTER, Align.CENTER, Align.MIN))
    gpio.label = "elec_rpi5_gpio"
    gpio.color = C_DARK
    items.append(gpio)

    # Cytron MDD10A dual driver + green screw-terminal blocks
    mdd = Pos(34.0, -28.0, z_pcb) * Box(50.0, 84.0, 2.8, align=(Align.CENTER, Align.CENTER, Align.MIN))
    mdd.label = "elec_cytron_mdd10a"
    mdd.color = C_DARK
    items.append(mdd)
    for ty in (-64.0, 8.0):
        term = Pos(34.0, ty, z_pcb + 2.8) * Box(34.0, 9.0, 10.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        term.label = "elec_screw_terminal"
        term.color = C_TERM
        items.append(term)

    # 48V -> 24V / 5V industrial buck converter
    buck = Pos(30.0, 32.0, z_pcb) * Box(52.0, 30.0, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    buck.label = "elec_buck_48v"
    buck.color = C_MAGNET
    items.append(buck)

    return items, petg


def make_dovetail_bay_and_ut_pod() -> tuple[list, list]:
    """Dovetail clamp + SHCS + GX16 bulkhead + helical coil springs + BNC-topped brass UT probes + D-shackle."""
    items = []
    petg = []

    rail = Pos(0, 126.0, 36.0) * Box(168.0, 24.0, 16.0)
    rail = chamfer(rail.edges().filter_by(Axis.Z), length=2.0)
    rail.label = "ut_dovetail_clamp"
    rail.color = C_TEAL
    items.append(rail)

    for bx in (-58.0, 58.0):
        items.append(Pos(bx, 126.0, 44.0) * make_shcs(5.6, 6.5, "ut_dovetail_m6", C_ALU))

    gx = Pos(0, 142.0, 50.0) * Rot(90, 0, 0) * Cylinder(8.5, 22.0)
    gx.label = "ut_gx16_connector"
    gx.color = C_ALU
    items.append(gx)

    gx_nut = Pos(0, 148.0, 50.0) * Rot(90, 0, 0) * Cylinder(11.0, 6.0)
    gx_nut.label = "ut_gx16_collar"
    gx_nut.color = C_ORANGE
    items.append(gx_nut)

    # Guide rods + stacked torus helical die springs
    for rx in (-64.0, 64.0):
        rod = Pos(rx, 156.0, 31.0) * Cylinder(4.0, 30.0)
        rod.label = "ut_guide_rod"
        rod.color = C_ALU
        items.append(rod)

        for ci in range(5):
            coil = Pos(rx, 156.0, 21.0 + ci * 4.5) * Torus(major_radius=7.6, minor_radius=1.45)
            coil.label = f"ut_coil_spring_{ci}"
            coil.color = C_ORANGE
            items.append(coil)

    ut_bar = Pos(0, 156.0, 16.0) * Box(196.0, 28.0, 14.0)
    ut_bar = chamfer(ut_bar.edges().filter_by(Axis.Z), length=2.0)
    ut_bar.label = "ut_probe_bar"
    ut_bar.color = C_DARK
    items.append(ut_bar)
    petg.append(ut_bar)

    # 8 brass UT transducers + top BNC coax connectors
    for i in range(8):
        px = -70.0 + i * 20.0
        pod = Pos(px, 156.0, 6.0) * Cylinder(5.5, 12.0)
        pod.label = f"ut_transducer_{i+1}"
        pod.color = C_BRASS
        items.append(pod)

        bnc = Pos(px, 156.0, 26.0) * Cylinder(3.2, 7.0)
        bnc.label = f"ut_bnc_{i+1}"
        bnc.color = C_ALU
        items.append(bnc)

    # Rear umbilical strain-relief boot + stainless D-shackle on Ø14 mm lug hole
    boot = Pos(18.0, -186.0, PLATE_Z + 2.5) * Rot(90, 0, 0) * Cylinder(9.5, 22.0)
    boot.label = "tether_boot"
    boot.color = C_ORANGE
    items.append(boot)
    petg.append(boot)

    shackle = Pos(-24.0, -186.0, PLATE_Z + 2.5) * Torus(major_radius=11.0, minor_radius=2.6)
    shackle.label = "fall_arrest_shackle"
    shackle.color = C_ALU
    items.append(shackle)

    return items, petg


def main() -> None:
    print("Building High-Detail Rev 4 B-Rep CAD (India COTS v2 NDT Crawler)...")
    plate = make_unibody_plate()
    rocker_2d = make_rocker_plate_2d()

    plate_2d_sec = section(plate, section_by=Plane.XY.offset(PLATE_Z + PLATE_T / 2.0))
    dxf_plate = CAD_DIR / "cots_v3_unibody_plate.dxf"
    dxf_p = ExportDXF()
    dxf_p.add_shape(plate_2d_sec)
    dxf_p.write(str(dxf_plate))

    rocker_2d_sec = section(rocker_2d, section_by=Plane.XY.offset(PLATE_T / 2.0))
    dxf_rocker = CAD_DIR / "cots_v3_rocker_plate.dxf"
    dxf_r = ExportDXF()
    dxf_r.add_shape(rocker_2d_sec)
    dxf_r.write(str(dxf_rocker))

    vis, hid = plate.project_to_viewport(Vector(0, 0, 1))
    svg_path = CAD_DIR / "cots_v3_fab_sheet.svg"
    svg = ExportSVG(scale=0.8)
    svg.add_layer("visible", line_weight=0.35)
    svg.add_layer("hidden", line_type=LineType.DASHED, line_weight=0.2)
    svg.add_shape(vis, layer="visible")
    if hid:
        svg.add_shape(hid, layer="hidden")
    svg.write(str(svg_path))

    step_plate = CAD_DIR / "cots_v3_unibody_plate.step"
    export_step(plate, str(step_plate))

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
    assembly.label = "cots_v4_ndt_crawler_assembly"

    step_asm = CAD_DIR / "cots_v3_assembly.step"
    export_step(assembly, str(step_asm))

    glb_path = ASSETS_DIR / "cots_v2_cad.glb"
    export_gltf(assembly, str(glb_path), binary=True)

    threemf_path = CAD_DIR / "cots_v3_petg_parts.3mf"
    mesher = Mesher()
    for p in (ebox_petg + bay_petg):
        mesher.add_shape(p)
    mesher.write(str(threemf_path))

    for f in (dxf_plate, dxf_rocker, svg_path, step_plate, step_asm, glb_path, threemf_path):
        print(f"  ✓ {f.relative_to(ROOT)} ({f.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
