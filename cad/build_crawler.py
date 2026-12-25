"""Screw-Level Rev 5 OpenCASCADE B-Rep CAD — India COTS v2 NDT Crawler (NDT-01).

Upgrades over Rev 4:
  - Triangular truss lightening cutouts on 5 mm 6061-T6 unibody plate (waterjet-ready 1:1 DXF)
  - Full ISO metric fastener stacks (SHCS head + recessed hex socket + washer + underside nyloc nut)
    on every bolted joint (IP65 box, L-brackets, KFL002 bearings, dovetail, rocker stops, wheel cheeks)
  - Retaining circlips/E-clips on axle shafts + parallel keyway blocks
  - PG9 waterproof cable glands on IP65 electronics enclosure
  - Stainless D-shackle with threaded cross-pin on rear fall-arrest lug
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
    Polygon,
    Pos,
    RegularPolygon,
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
CHEEK_OD = 76.0         # 2.0 mm radial nitrile tread -> 3.5 mm gap over 1.5 mm paint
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

# PBR Colors
C_ALU = Color(0.78, 0.82, 0.87, 1.0)
C_STEEL = Color(0.38, 0.43, 0.50, 1.0)
C_DARK = Color(0.14, 0.17, 0.22, 1.0)
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)
C_MAGNET = Color(0.80, 0.56, 0.26, 1.0)
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)
C_TEAL = Color(0.06, 0.48, 0.44, 1.0)
C_BRASS = Color(0.86, 0.64, 0.18, 1.0)
C_PCB = Color(0.08, 0.50, 0.25, 1.0)
C_TERM = Color(0.10, 0.66, 0.34, 1.0)
C_CLEAR = Color(0.72, 0.86, 0.96, 0.26)
C_GASKET = Color(0.18, 0.20, 0.24, 1.0)
C_NUT = Color(0.62, 0.68, 0.76, 1.0)


def make_shcs(head_r: float, head_h: float, label: str, color: Color = C_ALU) -> Part:
    """ISO 4762 Socket-Head Cap Screw with recessed hex socket."""
    head = Cylinder(head_r, head_h, align=(Align.CENTER, Align.CENTER, Align.MIN))
    sock = extrude(RegularPolygon(radius=head_r * 0.52, side_count=6), amount=head_h * 0.6)
    bolt = head - (Pos(0, 0, head_h * 0.48) * sock)
    bolt.label = label
    bolt.color = color
    return bolt


def make_fastener_stack(head_r: float, shank_r: float, grip_len: float, label: str) -> Compound:
    """Complete ISO metric bolted joint: SHCS head + top washer + shank + bottom washer + nyloc hex nut."""
    head_h = head_r * 1.15
    wash_t = 1.0
    wash_r = head_r * 1.45
    nut_h = shank_r * 1.8

    head = Pos(0, 0, wash_t) * make_shcs(head_r, head_h, f"{label}_shcs", C_ALU)
    w_top = Cylinder(wash_r, wash_t, align=(Align.CENTER, Align.CENTER, Align.MIN)) - Cylinder(
        shank_r + 0.15, wash_t + 1, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    w_top.label = f"{label}_washer_top"
    w_top.color = C_STEEL

    shank = Pos(0, 0, -(grip_len + nut_h + 2.5)) * Cylinder(
        shank_r, grip_len + nut_h + 3.5, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    shank.label = f"{label}_shank"
    shank.color = C_STEEL

    w_bot = Pos(0, 0, -(grip_len + wash_t)) * (
        Cylinder(wash_r, wash_t, align=(Align.CENTER, Align.CENTER, Align.MIN))
        - Cylinder(shank_r + 0.15, wash_t + 1, align=(Align.CENTER, Align.CENTER, Align.MIN))
    )
    w_bot.label = f"{label}_washer_bot"
    w_bot.color = C_STEEL

    nut = Pos(0, 0, -(grip_len + wash_t + nut_h)) * (
        extrude(RegularPolygon(radius=shank_r * 2.0, side_count=6), amount=nut_h)
        - Cylinder(shank_r + 0.1, nut_h + 1, align=(Align.CENTER, Align.CENTER, Align.MIN))
    )
    nut.label = f"{label}_nyloc_nut"
    nut.color = C_NUT

    comp = Compound(children=[head, w_top, shank, w_bot, nut])
    comp.label = label
    return comp


def make_kfl002(label: str) -> Compound:
    """Real oval 2-bolt KFL002 flange pillow-block bearing with fastener stacks."""
    flange = extrude(SlotOverall(48.0, 22.0), amount=6.0)
    boss = Cylinder(15.5, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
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

    b1 = Pos(-17.5, 0, 6.0) * make_fastener_stack(4.0, 2.4, 11.0, f"{label}_m5_1")
    b2 = Pos(17.5, 0, 6.0) * make_fastener_stack(4.0, 2.4, 11.0, f"{label}_m5_2")
    comp = Compound(children=[body, race, b1, b2])
    comp.label = label
    return comp


def make_triangle_pocket(cx: float, cy: float, w: float, h: float, flip: bool = False) -> Part:
    """Filleted triangular truss lightening pocket (pure 2D waterjet cut)."""
    sgn = -1.0 if flip else 1.0
    pts = [
        (cx - w / 2.0, cy - sgn * h / 2.0),
        (cx + w / 2.0, cy - sgn * h / 2.0),
        (cx, cy + sgn * h / 2.0),
    ]
    tri = extrude(Polygon(*pts, align=None), amount=PLATE_T + 2)
    tri = fillet(tri.edges().filter_by(Axis.Z), radius=5.0)
    return Pos(0, 0, PLATE_Z - 1) * tri


def make_unibody_plate() -> Part:
    """Pure 2D flat 5 mm 6061-T6 truss unibody plate (waterjet-ready 1:1 DXF)."""
    plate = Pos(0, PLATE_CY, PLATE_Z) * Box(
        PLATE_W, PLATE_L, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    plate = fillet(plate.edges().filter_by(Axis.Z), radius=12.0)

    lug = Pos(0, -173.0, PLATE_Z) * Box(
        92.0, 30.0, PLATE_T, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    lug = fillet(lug.edges().filter_by(Axis.Z), radius=8.0)
    plate = plate + lug

    # 6 triangular truss lightening cutouts flanking the IP65 box
    for sx in (-1, 1):
        plate = plate - make_triangle_pocket(sx * 78.0, -76.0, 34.0, 48.0, flip=False)
        plate = plate - make_triangle_pocket(sx * 78.0,  -4.0, 34.0, 52.0, flip=True)
        plate = plate - make_triangle_pocket(sx * 78.0,  62.0, 34.0, 44.0, flip=False)

    # Rear Ø14 mm D-shackle hole + Ø18 mm tether grommet hole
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
    """Flux-shunted axial N52 wheel w/ 18x radial traction slots, 6x M4 SHCS face bolts & shaft circlip."""
    parts = []
    tire = Cylinder(WHEEL_R, WHEEL_W) - Cylinder(CHEEK_OD / 2.0, WHEEL_W + 2)
    for gz in (-8.5, 8.5):
        groove = Cylinder(WHEEL_R + 1, 2.0) - Cylinder(WHEEL_R - 1.0, 2.2)
        tire = tire - (Pos(0, 0, gz) * groove)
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

    # 6x M4 SHCS face bolts on each wheel
    for i in range(6):
        ang = i * (math.pi / 3.0)
        by = cy + math.sin(ang) * 26.0
        bz = cz + math.cos(ang) * 26.0
        bx = cx + out_sign * 12.0
        rot_y = 90 if out_sign > 0 else -90
        parts.append(Pos(bx, by, bz) * Rot(0, rot_y, 0) * make_shcs(2.9, 3.4, f"{name}_m4_shcs_{i+1}", C_ALU))

    # Ø12 h6 keyed shaft + parallel keyway bar + retaining E-clip ring
    shaft = Pos(cx - out_sign * 8.0, cy, cz) * Rot(0, 90, 0) * Cylinder(SHAFT_D / 2.0, 48.0)
    shaft.label = f"{name}_shaft_12mm"
    shaft.color = C_ALU
    parts.append(shaft)

    key = Pos(cx + out_sign * 2.0, cy, cz + 5.2) * Box(18.0, 4.0, 3.0)
    key.label = f"{name}_key_4x4"
    key.color = C_BRASS
    parts.append(key)

    circlip = Pos(cx + out_sign * 18.8, cy, cz) * Rot(0, 90, 0) * Torus(major_radius=6.8, minor_radius=1.0)
    circlip.label = f"{name}_circlip"
    circlip.color = C_DARK
    parts.append(circlip)

    comp = Compound(children=parts)
    comp.label = name
    return comp


def make_worm_drives_and_brackets() -> list:
    """L-brackets w/ full M5 fastener stacks, oval KFL002 bearings, and finned Ø40 mm 50W motors."""
    items = []
    for sx in (-1, 1):
        side = "R" if sx > 0 else "L"
        top_leg = Pos(sx * 92.0, REAR_Y, PLATE_Z - 5.0) * Box(28.0, 44.0, 5.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        vert_leg = Pos(sx * 103.5, REAR_Y, 20.0) * Box(5.0, 44.0, PLATE_Z - 20.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        lbr = fillet((top_leg + vert_leg).edges().filter_by(Axis.Y), radius=2.0)
        lbr.label = f"worm_l_bracket_{side}"
        lbr.color = C_ALU
        items.append(lbr)

        # Full M5 fastener stacks through unibody plate + L-bracket (10 mm total grip)
        for by in (REAR_Y - 14.0, REAR_Y + 14.0):
            items.append(Pos(sx * 92.0, by, PLATE_Z + PLATE_T) * make_fastener_stack(4.2, 2.4, 10.0, f"worm_lbr_m5_{side}"))

        rot_y = 90 if sx > 0 else -90
        items.append(Pos(sx * 106.0, REAR_Y, AXLE_Z) * Rot(0, rot_y, 0) * make_kfl002(f"worm_kfl002_{side}"))

        gbox = chamfer((Pos(sx * 76.0, REAR_Y, AXLE_Z) * Box(42.0, 44.0, 38.0)).edges(), length=2.2)
        gbox.label = f"worm_gearbox_50w_{side}"
        gbox.color = C_DARK
        items.append(gbox)

        coupler = Pos(sx * 101.0, REAR_Y, AXLE_Z) * Rot(0, 90, 0) * Cylinder(9.5, 22.0)
        coupler.label = f"worm_coupler_{side}"
        coupler.color = C_STEEL
        items.append(coupler)

        motor = Pos(sx * 74.0, REAR_Y + 52.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(19.5, 62.0)
        motor.label = f"worm_motor_50w_{side}"
        motor.color = C_STEEL
        items.append(motor)
        for fi in range(6):
            fin = Pos(sx * 74.0, REAR_Y + 34.0 + fi * 7.5, AXLE_Z) * Rot(90, 0, 0) * Cylinder(21.8, 2.2)
            fin.label = f"worm_motor_fin_{side}_{fi}"
            fin.color = C_DARK
            items.append(fin)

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
    """2D stainless rocker plate + oval KFL002 pivot bearing + ±10° M5 hard-stop shoulder bolts."""
    rocker_up = Pos(0, FRONT_Y + 13.0, AXLE_Z) * Rot(90, 0, 0) * make_rocker_plate_2d()
    rocker_up.label = "rocker_plate_ss"
    rocker_up.color = C_STEEL

    kfl = Pos(0, FRONT_Y + 2.0, AXLE_Z) * Rot(90, 0, 0) * make_kfl002("rocker_kfl002_pivot")
    pin = Pos(0, FRONT_Y + 6.0, AXLE_Z) * Rot(90, 0, 0) * Cylinder(6.0, 34.0)
    pin.label = "rocker_pivot_pin"
    pin.color = C_ALU

    stops = [
        Pos(-18.0, FRONT_Y + 20.0, PLATE_Z + PLATE_T) * make_fastener_stack(4.0, 2.4, 14.0, "rocker_stop_L"),
        Pos( 18.0, FRONT_Y + 20.0, PLATE_Z + PLATE_T) * make_fastener_stack(4.0, 2.4, 14.0, "rocker_stop_R"),
    ]
    return [rocker_up, kfl, pin, *stops]


def make_electronics_box() -> tuple[list, list]:
    """IP65 enclosure w/ gasket, PG9 glands, full M5 fastener stacks, detailed RPi 5 & Cytron MDD10A."""
    items = []
    petg = []

    # Dark thermal_pad interface sheet between IP65 base / buck / MDD10A and 6061 plate (57.8 C)
    thermal_pad = Pos(0, -22.0, PLATE_Z + PLATE_T - 0.5) * Box(
        136.0, 150.0, 1.5, align=(Align.CENTER, Align.CENTER, Align.MIN)
    )
    thermal_pad.label = "thermal_pad"
    thermal_pad.color = C_DARK
    items.append(thermal_pad)

    # 2x 20x20x3 mm bolted Al L-angle side stiffener ribs (X = +-95 mm, Y = -140..+120 mm, Z = 49 mm)
    for side_idx, sx in enumerate((-95.0, 95.0)):
        horiz_leg = Pos(sx, -10.0, 49.0) * Box(20.0, 260.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        vert_x = sx - 8.5 if sx < 0 else sx + 8.5
        vert_leg = Pos(vert_x, -10.0, 52.0) * Box(3.0, 260.0, 17.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        rib = horiz_leg + vert_leg
        rib.label = f"stiffener_rib_L_{side_idx + 1}"
        rib.color = C_ALU
        items.append(rib)

    base = fillet(
        (Pos(0, -22.0, PLATE_Z + PLATE_T) * Box(142.0, 156.0, 8.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=6.0,
    )
    base.label = "ip65_base"
    base.color = C_DARK
    items.append(base)
    petg.append(base)

    gasket_outer = fillet(
        (Pos(0, -22.0, PLATE_Z + PLATE_T + 8.0) * Box(143.0, 157.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=6.0,
    )
    gasket_inner = Pos(0, -22.0, PLATE_Z + PLATE_T + 7.5) * Box(134.0, 148.0, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    gasket = gasket_outer - gasket_inner
    gasket.label = "ip65_gasket"
    gasket.color = C_GASKET
    items.append(gasket)

    shell = fillet(
        (Pos(0, -22.0, PLATE_Z + PLATE_T + 11.0) * Box(142.0, 156.0, 32.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=6.0,
    )
    shell.label = "ip65_clear_lid"
    shell.color = C_CLEAR
    items.append(shell)

    # Full M5 fastener stacks anchoring IP65 enclosure through unibody plate
    for sx in (-56, 56):
        for sy in (-88, 44):
            items.append(Pos(sx, sy, PLATE_Z + PLATE_T + 43.0) * make_fastener_stack(4.2, 2.4, 48.0, "ip65_m5"))

    # 2x PG9 waterproof cable glands on rear wall of IP65 box
    for gx in (-28.0, 28.0):
        gland = Pos(gx, -106.0, PLATE_Z + PLATE_T + 16.0) * Rot(90, 0, 0) * Cylinder(7.5, 14.0)
        gland.label = "ip65_pg9_gland"
        gland.color = C_DARK
        items.append(gland)

    z_pcb = PLATE_Z + PLATE_T + 10.0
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

    mdd = Pos(34.0, -28.0, z_pcb) * Box(50.0, 84.0, 2.8, align=(Align.CENTER, Align.CENTER, Align.MIN))
    mdd.label = "elec_cytron_mdd10a"
    mdd.color = C_DARK
    items.append(mdd)
    for ty in (-64.0, 8.0):
        term = Pos(34.0, ty, z_pcb + 2.8) * Box(34.0, 9.0, 10.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        term.label = "elec_screw_terminal"
        term.color = C_TERM
        items.append(term)

    buck = Pos(30.0, 32.0, z_pcb) * Box(52.0, 30.0, 13.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    buck.label = "elec_buck_48v"
    buck.color = C_MAGNET
    items.append(buck)

    return items, petg


def make_dovetail_bay_and_ut_pod() -> tuple[list, list]:
    """Dovetail w/ full M6 fastener stacks, GX16, coil springs, BNC UT probes & D-shackle w/ cross-pin."""
    items = []
    petg = []

    rail = chamfer((Pos(0, 126.0, 36.0) * Box(168.0, 24.0, 16.0)).edges().filter_by(Axis.Z), length=2.0)
    rail.label = "ut_dovetail_clamp"
    rail.color = C_TEAL
    items.append(rail)

    for bx in (-58.0, 58.0):
        items.append(Pos(bx, 126.0, 44.0) * make_fastener_stack(5.4, 3.0, 14.0, "ut_dovetail_m6"))

    gx = Pos(0, 142.0, 50.0) * Rot(90, 0, 0) * Cylinder(8.5, 22.0)
    gx.label = "ut_gx16_connector"
    gx.color = C_ALU
    items.append(gx)

    gx_nut = Pos(0, 148.0, 50.0) * Rot(90, 0, 0) * Cylinder(11.0, 6.0)
    gx_nut.label = "ut_gx16_collar"
    gx_nut.color = C_ORANGE
    items.append(gx_nut)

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

    ut_bar = chamfer((Pos(0, 156.0, 16.0) * Box(196.0, 28.0, 14.0)).edges().filter_by(Axis.Z), length=2.0)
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
        bnc = Pos(px, 156.0, 26.0) * Cylinder(3.2, 7.0)
        bnc.label = f"ut_bnc_{i+1}"
        bnc.color = C_ALU
        items.append(bnc)

    boot = Pos(18.0, -186.0, PLATE_Z + 2.5) * Rot(90, 0, 0) * Cylinder(9.5, 22.0)
    boot.label = "tether_boot"
    boot.color = C_ORANGE
    items.append(boot)
    petg.append(boot)

    shackle = Pos(-24.0, -186.0, PLATE_Z + 2.5) * Torus(major_radius=11.0, minor_radius=2.6)
    shackle.label = "fall_arrest_shackle"
    shackle.color = C_ALU
    items.append(shackle)

    cross_pin = Pos(-24.0, -176.0, PLATE_Z + 2.5) * Rot(0, 90, 0) * Cylinder(3.4, 28.0)
    cross_pin.label = "fall_arrest_pin"
    cross_pin.color = C_STEEL
    items.append(cross_pin)

    return items, petg


def main() -> None:
    print("Building Screw-Level Rev 5 B-Rep CAD (NDT-01 // India COTS v2)...")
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
    assembly.label = "ndt01_rev5_screw_level_assembly"

    step_asm = CAD_DIR / "cots_v3_assembly.step"
    export_step(assembly, str(step_asm))

    glb_path = ASSETS_DIR / "cots_v2_cad.glb"
    export_gltf(assembly, str(glb_path), binary=True, linear_deflection=0.8, angular_deflection=0.45)

    threemf_path = CAD_DIR / "cots_v3_petg_parts.3mf"
    mesher = Mesher()
    for p in (ebox_petg + bay_petg):
        mesher.add_shape(p)
    mesher.write(str(threemf_path))

    for f in (dxf_plate, dxf_rocker, svg_path, step_plate, step_asm, glb_path, threemf_path):
        print(f"  ✓ {f.relative_to(ROOT)} ({f.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
