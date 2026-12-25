"""Run a 5-second MuJoCo 90-degree vertical ship-hull climb + 6 mm weld-cap crossing simulation.

Models realistic exponential air-gap decay for 76 mm flux-shunted axial N52 wheels:
    F_pull(gap_mm) = 195 * exp(-0.32 * (gap_mm - 1.5))  [N per wheel]
with 1.5 mm baseline marine epoxy paint over the ferromagnetic steel wall at X = 0.
"""

import argparse
import math
from pathlib import Path
import mujoco
import numpy as np

XML_PATH = Path(__file__).resolve().parent / "ndt01_unibody.xml"
WHEEL_BODIES = ["wheel_RL", "wheel_RR", "wheel_FL", "wheel_FR"]
WHEEL_R = 0.040
PAINT_GAP_MM = 1.5
DURATION_S = 5.0


def pull_force_n(gap_mm: float) -> float:
    return 195.0 * math.exp(-0.32 * (max(0.0, gap_mm) - 1.5))


def run_climb(mu_override: float | None = None) -> tuple[bool, float, float, float, float]:
    model = mujoco.MjModel.from_xml_path(str(XML_PATH))
    if mu_override is not None:
        model.geom_friction[:, 0] = mu_override
    data = mujoco.MjData(model)

    wheel_ids = [mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_BODY, n) for n in WHEEL_BODIES]
    rocker_jnt = mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_JOINT, "j_rocker")
    rocker_qadr = model.jnt_qposadr[rocker_jnt]
    chassis_id = mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_BODY, "chassis")

    mujoco.mj_forward(model, data)
    z_start = float(data.xpos[chassis_id, 2])
    min_pull = 1e9
    max_gap_mm = 0.0
    max_rocker_deg = 0.0
    detached = False

    steps = int(DURATION_S / model.opt.timestep)
    tether_drag_n = -18.0  # 30 m vertical tether weight drag at rear chassis lug
    lug_local = np.array([0.015, 0.0, -0.153])
    err_int = [0.0, 0.0]
    for step in range(steps):
        # Clear external forces each step
        data.xfrc_applied[:] = 0.0
        data.qfrc_applied[:] = 0.0

        # Apply 30 m vertical tether weight drag (-18 N downward Z) at rear chassis lug offset
        lug_world = data.xpos[chassis_id] + data.xmat[chassis_id].reshape(3, 3) @ lug_local
        mujoco.mj_applyFT(
            model,
            data,
            np.array([0.0, 0.0, tether_drag_n]),
            np.zeros(3),
            lug_world,
            chassis_id,
            data.qfrc_applied,
        )

        # Apply distance-dependent N52 magnetic adhesion toward the vertical steel wall (-X)
        for bid in wheel_ids:
            wx = float(data.xpos[bid, 0])
            surface_gap_m = max(0.0, wx - WHEEL_R)
            gap_mm = PAINT_GAP_MM + surface_gap_m * 1000.0
            f_mag = pull_force_n(gap_mm)
            # Force along -X pulls wheel flush into steel wall
            data.xfrc_applied[bid, 0] = -f_mag
            min_pull = min(min_pull, f_mag)
            max_gap_mm = max(max_gap_mm, surface_gap_m * 1000.0)
            if surface_gap_m > 0.015:
                detached = True

        # Command 2WD climb torque (negative Y-axis spin pushes wall -Z -> drives robot UP +Z!)
        # Velocity-controlled 2WD climb targeting 0.15 m/s (9 m/min) with NMRV030 peak clamp
        omega_target = -0.15 / WHEEL_R  # -3.75 rad/s drives UP (+Z)
        for idx, bid in enumerate(wheel_ids[:2]):
            jnt_id = mujoco.mj_name2id(model, mujoco.mjtObj.mjOBJ_JOINT, f"j_{WHEEL_BODIES[idx]}")
            omega = float(data.qvel[model.jnt_dofadr[jnt_id]])
            err = omega_target - omega
            err_int[idx] = max(-2.0, min(2.0, err_int[idx] + err * model.opt.timestep))
            tau = max(-7.5, min(7.5, 4.0 * err + 2.0 * err_int[idx]))
            data.ctrl[idx] = tau

        mujoco.mj_step(model, data)
        max_rocker_deg = max(max_rocker_deg, abs(math.degrees(float(data.qpos[rocker_qadr]))))

    z_end = float(data.xpos[chassis_id, 2])
    climbed_m = z_end - z_start
    crossed_weld = z_end > 0.60
    passed = (not detached) and climbed_m > 0.35 and crossed_weld
    return passed, climbed_m, min_pull, max_gap_mm, max_rocker_deg


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--wet-paint", action="store_true", help="Run mu=0.35 wet-paint stress test")
    args = ap.parse_args()

    passed, climbed_m, min_pull, max_gap_mm, max_rocker_deg = run_climb(0.35 if args.wet_paint else None)
    label = "WET-PAINT (mu=0.35)" if args.wet_paint else "DRY/TACKY (baseline)"
    print(f"=== MuJoCo 90° Vertical Hull Climb Telemetry [{label}] ===")
    print(f"Climbed Z         : {climbed_m:.3f} m (target > 0.350 m)")
    print(f"Min Wheel Pull    : {min_pull:.1f} N (max air gap lift: {max_gap_mm:.2f} mm)")
    print(f"Max Rocker Angle  : {max_rocker_deg:.2f} deg (hard stop: ±10.0 deg)")
    if args.wet_paint:
        print(f"Wet-Paint Margin  : {'PASS' if passed else 'WARN — slip/stall under mu=0.35'}")
        return
    print(f"Result            : {'PASS — ZERO DETACHMENT' if passed else 'FAIL'}")
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
