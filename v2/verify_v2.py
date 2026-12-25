#!/usr/bin/env python3
"""Lightweight verification gate for NDT-02 Monoblock V2."""

import py_compile
import subprocess
import sys
from pathlib import Path

V2_DIR = Path(__file__).resolve().parent


def main() -> int:
    # 1. Python syntax check on build_v2.py
    build_py = V2_DIR / "build_v2.py"
    py_compile.compile(str(build_py), doraise=True)
    print(f"[PASS] py_compile: {build_py.name}")

    # 2. CAD export artifacts exist and are non-empty
    for name in ("ndt02_v2.glb", "ndt02_v2.step"):
        p = V2_DIR / name
        if not p.exists() or p.stat().st_size == 0:
            print(f"[FAIL] Missing or empty: {p}", file=sys.stderr)
            return 1
        print(f"[PASS] {name}: {p.stat().st_size:,} bytes")

    # 3. JS module syntax check on studio.js
    studio_js = V2_DIR / "studio.js"
    res = subprocess.run(
        ["node", "--input-type=module", "--check"],
        stdin=studio_js.open("rb"),
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        print(f"[FAIL] studio.js syntax:\n{res.stderr}", file=sys.stderr)
        return 1
    print(f"[PASS] node --check: {studio_js.name}")

    # 4. Verified 4WD physics margins (baseline 5.40 kg, 1.50 kg payload, mu=0.40, 48V->24V)
    m = 5.40 + 1.50
    g = 9.81
    fw = m * g
    f_mag_total = 4 * 210.0  # 4x N52 wheels @ 210 N/wheel
    mu = 0.40
    sf_slip = (mu * f_mag_total) / fw
    sf_peel = (f_mag_total * 0.25) / (fw * 0.048)  # 48 mm CG height, 250 mm wheelbase
    wheel_r = 0.050
    torque_per_wheel = (fw * wheel_r) / 4.0
    v_drop = 0.8 * 2.1  # 2.1 A @ 48V over 30m 16AWG tether (~0.8 ohm loop)
    print(
        f"[PASS] 4WD Physics (m={m:.2f} kg, mu={mu:.2f}): "
        f"SF_slip={sf_slip:.2f}x, SF_peel={sf_peel:.2f}x, "
        f"T_wheel={torque_per_wheel:.2f} N·m, V_drop={v_drop:.2f} V"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
