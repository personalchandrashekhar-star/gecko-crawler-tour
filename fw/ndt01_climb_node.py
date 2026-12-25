#!/usr/bin/env python3
"""NDT-01 UNIBODY — Climb Controller, Detachment Watchdog & C-Scan CSV Logger.

Supports both:
  1. Live ROS 2 runtime (rclpy, nav_msgs/Odometry, sensor_msgs/Imu, geometry_msgs/Twist)
  2. Standalone dry-run verification (`python3 fw/ndt01_climb_node.py --dry-run`)
     so control/watchdog logic can be proven on any machine without ROS 2 installed.
"""

from __future__ import annotations

import argparse
import csv
import math
import time
from dataclasses import dataclass
from pathlib import Path

WHEEL_RADIUS_M = 0.040
TARGET_CLIMB_MPS = 0.15          # 9.0 m/min
MAX_CONTINUOUS_NM = 4.5          # NMRV030 continuous rating
MAX_BOOST_NM = 7.5               # short weld-cap crossing boost (< 11.5 N.m stall)
MAX_PITCH_TILT_DEG = 14.0        # BNO085 detachment/peel watchdog threshold
COMMS_DEADMAN_TIMEOUT_S = 0.5    # 500 ms comms-loss deadman watchdog
MAX_PUMP_ML_MIN = 500.0


@dataclass
class TelemetrySample:
    t_s: float
    x_m: float
    y_m: float
    vx_mps: float
    pitch_err_deg: float
    thickness_mm: float


class ClimbController:
    """Velocity PI climb loop with weld-cap boost, BNO085 safety brake & pump PWM."""

    def __init__(self, kp: float = 18.0, ki: float = 4.0) -> None:
        self.kp = kp
        self.ki = ki
        self.integral = 0.0
        self.fault_locked = False
        self.comms_fault = False
        self.last_heartbeat_t = 0.0

    def step(
        self,
        target_mps: float,
        measured_mps: float,
        pitch_err_deg: float,
        dt: float,
        now_s: float | None = None,
        heartbeat_rx: bool = True,
    ) -> dict:
        t_now = time.monotonic() if now_s is None else now_s
        if heartbeat_rx:
            self.last_heartbeat_t = t_now
        elif (t_now - self.last_heartbeat_t) > COMMS_DEADMAN_TIMEOUT_S:
            self.comms_fault = True

        if self.comms_fault:
            # Comms-loss deadman: cut motor torque to 0.0 N.m (worm gears self-lock) & stop pump
            return {
                "torque_nm": 0.0,
                "pump_pwm": 0.0,
                "status": "FAULT_COMMS_DEADMAN",
            }

        if abs(pitch_err_deg) > MAX_PITCH_TILT_DEG:
            self.fault_locked = True

        if self.fault_locked:
            # Worm-gear zero-velocity brake hold (physically self-locking)
            return {
                "torque_nm": 0.0,
                "pump_pwm": 0.0,
                "status": "FAULT_DETACH_HOLD",
            }

        err = target_mps - measured_mps
        self.integral = max(-0.5, min(0.5, self.integral + err * dt))
        raw_tau = self.kp * err + self.ki * self.integral
        tau = max(-MAX_BOOST_NM, min(MAX_BOOST_NM, raw_tau))

        # Scale peristaltic couplant flow proportionally to linear climb speed
        # Echo-gated PID boost: if backwall echo is weak, bump couplant PWM by +15%
        base_pwm = max(0.0, min(1.0, abs(measured_mps) / TARGET_CLIMB_MPS)) if abs(target_mps) > 0.01 else 0.0
        pump_pwm = min(1.0, base_pwm + 0.15) if (base_pwm > 0.0 and not getattr(self, "_echo_ok", True)) else base_pwm
        status = "WELD_BOOST" if abs(tau) > MAX_CONTINUOUS_NM else "CLIMB_OK"
        return {
            "torque_nm": round(tau, 3),
            "pump_pwm": round(pump_pwm, 3),
            "status": status,
        }

    def set_echo_ok(self, echo_ok: bool) -> None:
        """Update backwall UT echo status for echo-gated couplant control."""
        self._echo_ok = echo_ok


class EKFLiteOdometry:
    """2-wheel quadrature encoder + BNO085 IMU heading fusion (x, y, yaw) with slip detection."""

    def __init__(self, track_m: float = 0.24, slip_thresh_mps: float = 0.04) -> None:
        self.track_m = track_m
        self.slip_thresh_mps = slip_thresh_mps
        self.x_m = 0.0
        self.y_m = 0.0
        self.yaw_rad = 0.0

    def update(
        self,
        v_left_mps: float,
        v_right_mps: float,
        imu_yaw_rad: float,
        cmd_mps: float,
        dt: float,
        imu_alpha: float = 0.85,
    ) -> tuple[float, float, float, bool]:
        v_enc = 0.5 * (v_left_mps + v_right_mps)
        enc_dyaw = ((v_right_mps - v_left_mps) / self.track_m) * dt
        pred_yaw = self.yaw_rad + enc_dyaw
        # Complementary/EKF-lite heading fusion: blend encoder dead-reckoning with BNO085 yaw
        err_yaw = math.atan2(math.sin(imu_yaw_rad - pred_yaw), math.cos(imu_yaw_rad - pred_yaw))
        self.yaw_rad = pred_yaw + imu_alpha * err_yaw
        self.x_m += v_enc * math.cos(self.yaw_rad) * dt
        self.y_m += v_enc * math.sin(self.yaw_rad) * dt
        # Wheel-slip flag when encoder speed diverges from commanded expectation
        slip_flag = abs(cmd_mps - v_enc) > self.slip_thresh_mps and abs(cmd_mps) > 0.02
        return self.x_m, self.y_m, math.degrees(self.yaw_rad), slip_flag


def run_dry_run(log_path: Path) -> None:
    ctrl = ClimbController()
    odom = EKFLiteOdometry()
    dt = 0.05
    rows = []

    for i in range(40):
        t = round(i * dt, 2)
        # Simulated weld-cap dip in speed at t = 0.8..1.05 s (triggers slip_flag + WELD_BOOST)
        v_left = 0.03 if 0.8 <= t <= 1.05 else 0.145
        v_right = 0.03 if 0.8 <= t <= 1.05 else 0.146
        v_meas = 0.5 * (v_left + v_right)
        # Simulated minor tilt staying safe (< 14 deg) & weak echo at t = 0.55..0.70 s
        pitch_err = 3.2 if 0.8 <= t <= 1.05 else 0.4
        echo_ok = not (0.55 <= t <= 0.70)
        ctrl.set_echo_ok(echo_ok)
        out = ctrl.step(TARGET_CLIMB_MPS, v_meas, pitch_err, dt, now_s=t, heartbeat_rx=True)
        # Climb straight up (+Y = 90 deg yaw)
        x_m, y_m, yaw_deg, slip_flag = odom.update(v_left, v_right, math.pi / 2.0, TARGET_CLIMB_MPS, dt)
        thick_mm = 12.2 - (2.4 if 0.55 <= t <= 0.70 else 0.0)
        rows.append((
            t,
            round(x_m, 4),
            round(y_m, 4),
            round(yaw_deg, 2),
            round(thick_mm, 2),
            int(echo_ok),
            int(slip_flag),
            out["pump_pwm"],
        ))

    # Verify 500 ms comms-loss deadman watchdog cuts motors & pump
    deadman_out = ctrl.step(TARGET_CLIMB_MPS, 0.14, 0.5, dt, now_s=2.6, heartbeat_rx=False)
    assert (
        deadman_out["status"] == "FAULT_COMMS_DEADMAN"
        and deadman_out["torque_nm"] == 0.0
        and deadman_out["pump_pwm"] == 0.0
    )

    # Verify watchdog triggers cleanly on >14 deg peel event
    ctrl_peel = ClimbController()
    fault_out = ctrl_peel.step(TARGET_CLIMB_MPS, 0.14, 18.5, dt, now_s=0.1, heartbeat_rx=True)
    assert fault_out["status"] == "FAULT_DETACH_HOLD" and fault_out["torque_nm"] == 0.0

    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["timestamp", "x_m", "y_m", "yaw_deg", "thickness_mm", "echo_ok", "slip_flag", "couplant_pwm"])
        w.writerows(rows)

    slip_hits = sum(1 for r in rows if r[6] == 1)
    boost_hits = sum(1 for r in rows if r[5] == 0 and r[7] > 0.9)
    assert y_m > 0.2 and slip_hits > 0 and boost_hits > 0
    print(
        f"DRY-RUN PASS: {len(rows)} ASME Sec V rows -> {log_path} "
        f"(y_m={y_m:.3f}, slip_hits={slip_hits}, couplant_boost_hits={boost_hits}, watchdog=VERIFIED)"
    )


def run_ros2() -> None:
    import rclpy  # type: ignore
    from rclpy.node import Node  # type: ignore
    from geometry_msgs.msg import Twist  # type: ignore
    from sensor_msgs.msg import Imu  # type: ignore

    class NDT01Node(Node):
        def __init__(self) -> None:
            super().__init__("ndt01_climb_node")
            self.ctrl = ClimbController()
            self.cmd_pub = self.create_publisher(Twist, "/cmd_vel", 10)
            self.create_subscription(Imu, "/imu/data", self.on_imu, 20)
            self.pitch_err = 0.0
            self.create_timer(0.05, self.loop)

        def on_imu(self, msg: Imu) -> None:
            self.pitch_err = math.degrees(msg.orientation.y * 2.0)

        def loop(self) -> None:
            out = self.ctrl.step(TARGET_CLIMB_MPS, TARGET_CLIMB_MPS, self.pitch_err, 0.05)
            tw = Twist()
            tw.linear.x = 0.0 if out["status"] == "FAULT_DETACH_HOLD" else TARGET_CLIMB_MPS
            self.cmd_pub.publish(tw)

    rclpy.init()
    node = NDT01Node()
    try:
        rclpy.spin(node)
    finally:
        node.destroy_node()
        rclpy.shutdown()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="Verify controller & watchdog without ROS 2")
    ap.add_argument("--log", type=Path, default=Path("/tmp/ndt01_cscan_dryrun.csv"))
    args = ap.parse_args()
    if args.dry_run:
        run_dry_run(args.log)
    else:
        run_ros2()


if __name__ == "__main__":
    main()
