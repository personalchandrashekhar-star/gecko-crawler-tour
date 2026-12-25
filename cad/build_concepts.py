"""Generate real OpenCASCADE B-Rep CAD (.STEP + lightweight .GLB) for:
  - NDT-02 SPINE (Team Gamma: Articulated Dual-Bogie Spine Crawler)
  - NDT-03 TRACK (Team Alpha: Dual Magnetic Tracked NDT Tank)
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
    Pos,
    Rot,
    SlotOverall,
    Torus,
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

C_ALU = Color(0.76, 0.80, 0.85, 1.0)
C_STEEL = Color(0.36, 0.42, 0.50, 1.0)
C_DARK = Color(0.14, 0.17, 0.22, 1.0)
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)
C_MAG = Color(0.80, 0.56, 0.26, 1.0)
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)
C_TEAL = Color(0.06, 0.48, 0.44, 1.0)
C_BRASS = Color(0.86, 0.64, 0.18, 1.0)
C_PCB = Color(0.08, 0.50, 0.25, 1.0)
C_CLEAR = Color(0.72, 0.86, 0.96, 0.26)


def build_ndt02_spine() -> Compound:
    """Concept C — Team Gamma: Articulated Dual-Bogie Spine (360 x 175 x 68 mm)."""
    parts = []
    wheel_r = 25.0
    wheel_w = 20.0
    axle_z = wheel_r
    track_x = 77.5

    # Front & Rear 5052-Al Bogie Plates (130 x 175 x 3 mm -> Y = +115 and Y = -115)
    for tag, cy in (("rear", -115.0), ("front", 115.0)):
        plate = fillet(
            (Pos(0, cy, 34.0) * Box(134.0, 126.0, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
            radius=10.0,
        )
        # Lightening slot
        plate = plate - (Pos(0, cy, 32.0) * extrude(SlotOverall(68.0, 28.0, rotation=90), amount=8.0))
        plate.label = f"spine_{tag}_plate"
        plate.color = C_ALU
        parts.append(plate)

        # 2x Ø50x20 mm N52 wheels + planetary gearmotors per bogie (4WD)
        for sx in (-1, 1):
            side = "R" if sx > 0 else "L"
            wy = cy
            tire = Pos(sx * track_x, wy, axle_z) * Rot(0, 90, 0) * (
                Cylinder(wheel_r, wheel_w) - Cylinder(19.0, wheel_w + 2)
            )
            tire.label = f"spine_tire_{tag}_{side}"
            tire.color = C_RUBBER
            parts.append(tire)

            hub = Pos(sx * track_x, wy, axle_z) * Rot(0, 90, 0) * Cylinder(19.0, 16.0)
            hub.label = f"spine_mag_{tag}_{side}"
            hub.color = C_MAG
            parts.append(hub)

            cap = Pos(sx * (track_x + 9.0), wy, axle_z) * Rot(0, 90, 0) * Cylinder(10.0, 4.0)
            cap.label = f"spine_cap_{tag}_{side}"
            cap.color = C_ORANGE if tag == "rear" else C_TEAL
            parts.append(cap)

            motor = Pos(sx * 46.0, wy, axle_z) * Rot(0, 90, 0) * Cylinder(11.0, 38.0)
            motor.label = f"spine_motor_{tag}_{side}"
            motor.color = C_STEEL
            parts.append(motor)

    # Central 100 mm SS304 2-DOF Articulated Spine + M8 U-Joint / Heim Clevis
    for tag, cy in (("rear", -34.0), ("front", 34.0)):
        arm = chamfer((Pos(0, cy, 36.0) * Box(26.0, 56.0, 16.0)).edges(), length=2.0)
        arm.label = f"spine_link_{tag}"
        arm.color = C_STEEL
        parts.append(arm)

    # Center U-joint cross-block + orthogonal pins
    uj = chamfer((Pos(0, 0, 36.0) * Box(28.0, 28.0, 22.0)).edges(), length=2.5)
    uj.label = "spine_ujoint_block"
    uj.color = C_TEAL
    parts.append(uj)

    pin_pitch = Pos(0, 0, 36.0) * Rot(0, 90, 0) * Cylinder(6.0, 42.0)
    pin_pitch.label = "spine_pitch_pin"
    pin_pitch.color = C_BRASS
    parts.append(pin_pitch)

    pin_roll = Pos(0, 0, 36.0) * Rot(90, 0, 0) * Cylinder(5.5, 48.0)
    pin_roll.label = "spine_roll_pin"
    pin_roll.color = C_ALU
    parts.append(pin_roll)

    # Rear IP65 electronics pod
    ebox = fillet(
        (Pos(0, -115.0, 38.0) * Box(94.0, 86.0, 28.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=6.0,
    )
    ebox.label = "spine_ip65_clear_box"
    ebox.color = C_CLEAR
    parts.append(ebox)

    pcb = Pos(0, -115.0, 42.0) * Box(62.0, 58.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pcb.label = "spine_pcb"
    pcb.color = C_PCB
    parts.append(pcb)

    # Front quick-swap UT/RVI pod
    ut_rail = Pos(0, 184.0, 26.0) * Box(126.0, 22.0, 14.0)
    ut_rail.label = "spine_ut_rail"
    ut_rail.color = C_TEAL
    parts.append(ut_rail)

    for i in range(5):
        px = -44.0 + i * 22.0
        probe = Pos(px, 184.0, 11.0) * Cylinder(6.0, 16.0)
        probe.label = f"spine_ut_probe_{i+1}"
        probe.color = C_BRASS
        parts.append(probe)

    asm = Compound(children=parts)
    asm.label = "ndt02_spine_assembly"
    return asm


def build_ndt03_track() -> Compound:
    """Concept A — Team Alpha: Dual Magnetic Tracked NDT Tank (340 x 260 x 115 mm)."""
    parts = []
    spr_r = 34.0
    track_len = 240.0
    track_w = 40.0
    track_x = 104.0

    # Central 6061-T6 chassis box (160 mm wide)
    hull = fillet(
        (Pos(0, 0, 24.0) * Box(160.0, 250.0, 44.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=8.0,
    )
    hull.label = "track_chassis_6061"
    hull.color = C_DARK
    parts.append(hull)

    # Top lid + electronics deck
    lid = fillet(
        (Pos(0, -10.0, 68.0) * Box(140.0, 168.0, 26.0, align=(Align.CENTER, Align.CENTER, Align.MIN))).edges().filter_by(Axis.Z),
        radius=6.0,
    )
    lid.label = "track_ip65_clear_lid"
    lid.color = C_CLEAR
    parts.append(lid)

    pcb = Pos(0, -10.0, 72.0) * Box(90.0, 110.0, 3.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    pcb.label = "track_controller_pcb"
    pcb.color = C_PCB
    parts.append(pcb)

    # Dual 250W BLDC planetary drives
    for sx in (-1, 1):
        side = "R" if sx > 0 else "L"
        motor = Pos(sx * 48.0, -76.0, 44.0) * Rot(0, 90, 0) * Cylinder(21.0, 64.0)
        motor.label = f"track_bldc_{side}"
        motor.color = C_STEEL
        parts.append(motor)

        # Track side rail frame
        rail = Pos(sx * track_x, 0, spr_r) * Box(20.0, track_len, 36.0)
        rail.label = f"track_side_rail_{side}"
        rail.color = C_ALU
        parts.append(rail)

        # Drive & idler sprockets (Ø68 mm)
        for end, sy in (("rear", -track_len / 2.0), ("front", track_len / 2.0)):
            spr = Pos(sx * track_x, sy, spr_r) * Rot(0, 90, 0) * Cylinder(spr_r, track_w + 4)
            spr.label = f"track_sprocket_{end}_{side}"
            spr.color = C_ORANGE if end == "rear" else C_TEAL
            parts.append(spr)

        # PU belt top & bottom straight runs
        belt_bot = Pos(sx * track_x, 0, 5.0) * Box(track_w, track_len, 6.0)
        belt_bot.label = f"track_belt_bot_{side}"
        belt_bot.color = C_RUBBER
        parts.append(belt_bot)

        belt_top = Pos(sx * track_x, 0, spr_r * 2.0 - 5.0) * Box(track_w, track_len, 6.0)
        belt_top.label = f"track_belt_top_{side}"
        belt_top.color = C_RUBBER
        parts.append(belt_top)

        # Visible N52 magnetic cleats + steel keeper plates (bottom & top runs)
        for ci in range(9):
            cy = -104.0 + ci * 26.0
            for cz in (2.0, spr_r * 2.0 - 2.0):
                cleat = Pos(sx * track_x, cy, cz) * Box(34.0, 14.0, 5.0)
                cleat.label = f"track_n52_cleat_{side}_{ci}"
                cleat.color = C_MAG
                parts.append(cleat)

    # Front Nexxis-style quick-swap UT bar
    bay = Pos(0, 142.0, 32.0) * Box(148.0, 26.0, 18.0)
    bay.label = "track_dovetail_bay"
    bay.color = C_TEAL
    parts.append(bay)

    ut = Pos(0, 162.0, 16.0) * Box(184.0, 26.0, 14.0)
    ut.label = "track_ut_bar"
    ut.color = C_DARK
    parts.append(ut)

    for i in range(7):
        px = -66.0 + i * 22.0
        probe = Pos(px, 162.0, 6.0) * Cylinder(5.5, 12.0)
        probe.label = f"track_ut_probe_{i+1}"
        probe.color = C_BRASS
        parts.append(probe)

    asm = Compound(children=parts)
    asm.label = "ndt03_track_assembly"
    return asm


def main() -> None:
    for name, fn in (("ndt02_spine", build_ndt02_spine), ("ndt03_track", build_ndt03_track)):
        print(f"Building {name}...")
        asm = fn()
        step_p = CAD_DIR / f"{name}.step"
        glb_p = ASSETS_DIR / f"{name}.glb"
        export_step(asm, str(step_p))
        export_gltf(asm, str(glb_p), binary=True, linear_deflection=0.8, angular_deflection=0.45)
        print(f"  ✓ {step_p.relative_to(ROOT)} ({step_p.stat().st_size:,} bytes)")
        print(f"  ✓ {glb_p.relative_to(ROOT)} ({glb_p.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
