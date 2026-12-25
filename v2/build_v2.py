#!/usr/bin/env python3
"""
NDT-02 // MONOBLOCK V2 — Clean-Sheet 4WD Magnetic Crawler
Low-profile boxed 6061-T6 chassis, beltless 4x inboard worm-gear 4WD,
Ø100 mm flux-shunted N52 magnetic wheels with 80A PU treads & PTFE wipers,
protected front UT probe sled, and rear SS316 fall-arrest + 48V tether boot.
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
    Location,
    export_gltf,
    export_step,
)

# Material palette (matte-satin studio look)
C_ALU = Color(0.76, 0.80, 0.85, 1.0)       # 6061-T6 anodized aluminum
C_ALU_DARK = Color(0.22, 0.25, 0.30, 1.0)  # Hard-anodized dark 6061-T6
C_STEEL = Color(0.42, 0.47, 0.54, 1.0)     # SS316 / mild steel flux shunts
C_DARK = Color(0.12, 0.14, 0.18, 1.0)      # Motor bodies / Delrin / GX16
C_RUBBER = Color(0.08, 0.09, 0.11, 1.0)    # 80A PU treads / strain-relief boot
C_MAG = Color(0.78, 0.54, 0.24, 1.0)       # N52 magnet core
C_ORANGE = Color(0.95, 0.44, 0.10, 1.0)    # Safety / UT / tether accents
C_PTFE = Color(0.90, 0.92, 0.94, 1.0)      # Slotted PTFE swarf wipers
C_PCB = Color(0.08, 0.46, 0.24, 1.0)       # Recessed electronics PCB
C_SMOKED = Color(0.18, 0.22, 0.28, 0.42)   # Smoked polycarbonate IP65 lid


def part(shape, name: str, color: Color):
    shape.label = name
    shape.color = color
    return shape


def shcs_bolt(x: float, y: float, z: float, axis=Axis.Z, r: float = 2.5, h: float = 3.0, name: str = "shcs"):
    """Visible ISO 4762 SHCS hex-socket cap screw."""
    cyl = Cylinder(r, h, align=(Align.CENTER, Align.CENTER, Align.CENTER))
    if axis == Axis.Y:
        cyl = cyl.rotate(Axis.X, 90)
    elif axis == Axis.X:
        cyl = cyl.rotate(Axis.Y, 90)
    return part(cyl.locate(Location((x, y, z))), name, C_STEEL)


def build_crawler() -> Compound:
    items = []

    # ------------------------------------------------------------------
    # 1. LOW-PROFILE BOXED 6061-T6 CHASSIS (256 x 136 mm, Z = 22..70 mm)
    # ------------------------------------------------------------------
    # Triangular truss floor plate (252 x 132 x 5 mm at Z = 22..27)
    floor = Box(252, 132, 5, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(floor.locate(Location((0, 0, 22))), "chassis_truss_floor", C_ALU_DARK))

    # Left & Right machined/folded 6061-T6 side flanges (256 x 6 x 46 mm) with axle bores
    for side, sy in [("left", 68), ("right", -68)]:
        flange = Box(256, 6, 46, align=(Align.CENTER, Align.CENTER, Align.MIN)).locate(Location((0, sy, 22)))
        for ax in (82, -82):
            bore = Cylinder(7.5, 10, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90).locate(Location((ax, sy, 50)))
            flange = flange - bore
        items.append(part(flange, f"chassis_flange_{side}", C_ALU))

        # Visible ISO SHCS bolt stack along each side flange
        for bx in (-112, -82, -52, -22, 8, 38, 68, 98):
            items.append(shcs_bolt(bx, sy + (3.5 if sy > 0 else -3.5), 62, axis=Axis.Y, r=2.4, h=2.5, name=f"flange_bolt_{side}_{bx}"))
            items.append(shcs_bolt(bx, sy + (3.5 if sy > 0 else -3.5), 29, axis=Axis.Y, r=2.4, h=2.5, name=f"flange_bolt_low_{side}_{bx}"))

    # Front & Rear bulkheads (6 x 130 x 46 mm)
    for end, bx in [("front", 125), ("rear", -125)]:
        bh = Box(6, 130, 46, align=(Align.CENTER, Align.CENTER, Align.MIN))
        items.append(part(bh.locate(Location((bx, 0, 22))), f"chassis_bulkhead_{end}", C_ALU_DARK))

    # ------------------------------------------------------------------
    # 2. RECESSED IP65 ELECTRONICS BAY + SMOKED POLYCARBONATE LID
    # ------------------------------------------------------------------
    # Recessed aluminum bay tub & internal PCB stack (narrowed to clear inboard motors)
    pcb = Box(140, 56, 3, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(pcb.locate(Location((0, 0, 32))), "electronics_pcb", C_PCB))

    # Heat-sinked motor driver modules on PCB
    for mx in (-42, -14, 14, 42):
        drv = Box(20, 26, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
        items.append(part(drv.locate(Location((mx, 0, 35))), f"motor_driver_{mx}", C_ALU_DARK))

    # IP65 perimeter gasket (cleared of inboard gearboxes)
    gasket = Box(150, 58, 2.5, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(gasket.locate(Location((0, 0, 65.5))), "ip65_gasket", C_RUBBER))

    # Smoked polycarbonate lid (Z = 68..72 mm, flush low profile)
    lid = Box(148, 56, 4, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(lid.locate(Location((0, 0, 68))), "ip65_smoked_lid", C_SMOKED))

    # Perimeter SHCS bolts on smoked lid
    for lx in (-64, -32, 0, 32, 64):
        for ly in (-24, 24):
            items.append(shcs_bolt(lx, ly, 72.5, axis=Axis.Z, r=2.2, h=2.5, name=f"lid_bolt_{lx}_{ly}"))

    # ------------------------------------------------------------------
    # 3. TRUE BELTLESS 4WD: 4x INBOARD WORM-GEAR MOTORS + Ø100 MAG WHEELS
    # ------------------------------------------------------------------
    wheel_positions = [
        ("fl", 82, 88),
        ("fr", 82, -88),
        ("rl", -82, 88),
        ("rr", -82, -88),
    ]

    for tag, wx, wy in wheel_positions:
        sgn = 1 if wy > 0 else -1

        # Inboard 24V worm-gear motor (body + gearbox + encoder cap, mirrored inward)
        motor_dir = -1 if wx > 0 else 1
        gearbox = Box(34, 28, 34, align=(Align.CENTER, Align.CENTER, Align.CENTER))
        items.append(part(gearbox.locate(Location((wx, sgn * 50, 50))), f"worm_gearbox_{tag}", C_ALU_DARK))

        motor_body = Cylinder(16, 48, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.Y, 90)
        items.append(part(motor_body.locate(Location((wx + motor_dir * 34, sgn * 46, 50))), f"worm_motor_{tag}", C_DARK))

        enc_cap = Cylinder(15, 10, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.Y, 90)
        items.append(part(enc_cap.locate(Location((wx + motor_dir * 62, sgn * 46, 50))), f"encoder_cap_{tag}", C_ORANGE))

        # Direct drive axle (no timing belts!)
        axle = Cylinder(7, 46, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90)
        items.append(part(axle.locate(Location((wx, sgn * 72, 50))), f"drive_axle_{tag}", C_STEEL))

        # Ø96 mm N52 magnet core + flux-shunt steel cheeks + Ø100 mm 80A PU tread
        pu_tread = Cylinder(50, 24, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90)
        items.append(part(pu_tread.locate(Location((wx, wy, 50))), f"pu_tread_{tag}", C_RUBBER))

        n52_core = Cylinder(48, 18, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90)
        items.append(part(n52_core.locate(Location((wx, wy, 50))), f"n52_magnet_{tag}", C_MAG))

        for cheek_idx, cy_off in enumerate((-10.5, 10.5)):
            cheek = Cylinder(48, 2.5, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90)
            items.append(part(cheek.locate(Location((wx, wy + cy_off, 50))), f"flux_shunt_{tag}_{cheek_idx}", C_STEEL))

        # Wheel hub + 6x visible SHCS bolts on outer wheel cheek
        hub = Cylinder(18, 26, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.X, 90)
        items.append(part(hub.locate(Location((wx, wy, 50))), f"wheel_hub_{tag}", C_ALU))

        for k in range(6):
            ang = k * (math.pi / 3.0)
            bx_off = 13.0 * math.cos(ang)
            bz_off = 13.0 * math.sin(ang)
            items.append(
                shcs_bolt(
                    wx + bx_off,
                    wy + sgn * 13.5,
                    50 + bz_off,
                    axis=Axis.Y,
                    r=2.0,
                    h=2.5,
                    name=f"wheel_bolt_{tag}_{k}",
                )
            )

        # Slotted PTFE swarf wiper (just ahead/behind wheel at Z = 0.5..10.5 mm, 4 mm wheel clearance)
        wiper_x = wx + (58 if wx > 0 else -58)
        wiper = Box(8, 26, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
        items.append(part(wiper.locate(Location((wiper_x, wy, 0.5))), f"ptfe_wiper_{tag}", C_PTFE))

    # ------------------------------------------------------------------
    # 4. PROTECTED FRONT UT PROBE SLED + ANTI-SNAG BUMPER
    # ------------------------------------------------------------------
    # Chamfered front anti-snag bumper
    bumper = Box(18, 136, 22, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(bumper.locate(Location((138, 0, 18))), "front_antisnag_bumper", C_ALU_DARK))

    for by in (-50, 0, 50):
        items.append(shcs_bolt(147.5, by, 29, axis=Axis.X, r=2.4, h=2.5, name=f"bumper_bolt_{by}"))

    # Constant-force spring-gimbaled dual-element UT probe sled
    sled_yoke = Box(28, 54, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(sled_yoke.locate(Location((146, 0, 10))), "ut_gimbal_yoke", C_ALU))

    ut_probe = Cylinder(13, 22, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(ut_probe.locate(Location((150, 0, 0.5))), "ut_probe_sled", C_ORANGE))

    couplant_manifold = Box(14, 24, 10, align=(Align.CENTER, Align.CENTER, Align.MIN))
    items.append(part(couplant_manifold.locate(Location((136, 26, 38))), "couplant_manifold", C_ALU))

    gx16 = Cylinder(8, 18, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.Y, 90)
    items.append(part(gx16.locate(Location((130, -28, 46))), "gx16_bulkhead", C_STEEL))

    # ------------------------------------------------------------------
    # 5. CLEAN REAR ANCHOR: SS316 D-SHACKLE + 48V TETHER STRAIN-RELIEF BOOT
    # ------------------------------------------------------------------
    # SS316 D-shackle fall-arrest lug (flush on rear bulkhead, with Ø14 mm pin bore)
    lug = Box(26, 24, 14, align=(Align.CENTER, Align.CENTER, Align.CENTER)).locate(Location((-138, -26, 44)))
    lug_hole = Cylinder(7, 20, align=(Align.CENTER, Align.CENTER, Align.CENTER)).locate(Location((-142, -26, 44)))
    items.append(part(lug - lug_hole, "fall_arrest_shackle", C_STEEL))

    # 48V umbilical strain-relief boot (tether anchor)
    boot = Cylinder(10, 28, align=(Align.CENTER, Align.CENTER, Align.CENTER)).rotate(Axis.Y, 90)
    items.append(part(boot.locate(Location((-142, 22, 44))), "tether_boot", C_RUBBER))

    return Compound(children=items)


def main():
    out_dir = Path(__file__).resolve().parent
    glb_path = out_dir / "ndt02_v2.glb"
    step_path = out_dir / "ndt02_v2.step"

    asm = build_crawler()
    export_step(asm, str(step_path))
    export_gltf(asm, str(glb_path), binary=True, linear_deflection=0.8, angular_deflection=0.45)

    print(f"Exported STEP: {step_path} ({step_path.stat().st_size / 1024:.1f} KB)")
    print(f"Exported GLB : {glb_path} ({glb_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
