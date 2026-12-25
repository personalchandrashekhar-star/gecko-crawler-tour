"""Master CI verification script for NDT-01 UNIBODY."""

import json
import math
import py_compile
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PYTHON = sys.executable

PY_COMPILE_TARGETS = [
    "fw/ndt01_climb_node.py",
    "fw/ut_cscan_parser.py",
    "sim/launch_gz.launch.py",
    "sim/run_mujoco_climb.py",
    "sim/magnet_flux_sweep.py",
    "sim/plate_fea_check.py",
    "sim/thermal_check.py",
    "sim/curvature_check.py",
    "cad/export_fastener_schedule.py",
]

RUN_TARGETS = [
    ("sim/run_mujoco_climb.py", []),
    ("sim/run_mujoco_climb.py", ["--wet-paint"]),
    ("sim/magnet_flux_sweep.py", []),
    ("sim/plate_fea_check.py", []),
    ("sim/thermal_check.py", []),
    ("sim/curvature_check.py", []),
    ("fw/ndt01_climb_node.py", ["--dry-run"]),
    ("fw/ut_cscan_parser.py", []),
    ("cad/export_fastener_schedule.py", []),
]


def check_py_compile() -> list[tuple[str, bool, str]]:
    results = []
    for rel in PY_COMPILE_TARGETS:
        try:
            py_compile.compile(str(ROOT / rel), doraise=True)
            results.append((f"py_compile {rel}", True, "OK"))
        except Exception as exc:
            results.append((f"py_compile {rel}", False, str(exc)))
    return results


def check_runs() -> list[tuple[str, bool, str]]:
    results = []
    for rel, args in RUN_TARGETS:
        cmd = [PYTHON, str(ROOT / rel), *args]
        proc = subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True, check=False)
        ok = proc.returncode == 0
        if rel == "sim/run_mujoco_climb.py" and "PASS" not in proc.stdout:
            ok = False
        detail = "exit 0" if ok else f"exit {proc.returncode}"
        results.append((f"run {rel} {' '.join(args)}".strip(), ok, detail))
    return results


def check_configs() -> list[tuple[str, bool, str]]:
    results = []
    # 1. elec/netlist.json
    try:
        data = json.loads((ROOT / "elec/netlist.json").read_text(encoding="utf-8"))
        ok = isinstance(data, dict) and len(data) > 0
        results.append(("json elec/netlist.json", ok, f"{len(data)} keys"))
    except Exception as exc:
        results.append(("json elec/netlist.json", False, str(exc)))

    # 2. sim/ndt01_world.sdf
    try:
        ET.parse(str(ROOT / "sim/ndt01_world.sdf"))
        results.append(("xml sim/ndt01_world.sdf", True, "valid XML"))
    except Exception as exc:
        results.append(("xml sim/ndt01_world.sdf", False, str(exc)))

    # 3. sim/ndt01_unibody.urdf (XML + continuous joints have finite non-negative effort & velocity)
    try:
        tree = ET.parse(str(ROOT / "sim/ndt01_unibody.urdf"))
        root = tree.getroot()
        cont_joints = [j for j in root.findall("joint") if j.get("type") == "continuous"]
        for j in cont_joints:
            limit = j.find("limit")
            if limit is None:
                raise ValueError(f"Joint {j.get('name')} missing <limit>")
            effort = float(limit.get("effort", "nan"))
            vel = float(limit.get("velocity", "nan"))
            if not (math.isfinite(effort) and effort >= 0.0 and math.isfinite(vel) and vel >= 0.0):
                raise ValueError(f"Joint {j.get('name')} invalid limit: effort={effort}, velocity={vel}")
        results.append(
            ("urdf sim/ndt01_unibody.urdf", True, f"{len(cont_joints)} continuous joints valid")
        )
    except Exception as exc:
        results.append(("urdf sim/ndt01_unibody.urdf", False, str(exc)))

    return results


def main() -> int:
    all_results = check_py_compile() + check_runs() + check_configs()
    print(f"{'Check':<42} | {'Status':<6} | {'Detail'}")
    print("-" * 72)
    failed = 0
    for name, ok, detail in all_results:
        status = "PASS" if ok else "FAIL"
        if not ok:
            failed += 1
        print(f"{name:<42} | {status:<6} | {detail}")
    print("-" * 72)
    print(f"TOTAL: {len(all_results) - failed}/{len(all_results)} PASSED")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
