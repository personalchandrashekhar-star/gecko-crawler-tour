"""Cylindrical curvature & belly-clearance CI gate for NDT-01 UNIBODY."""

import math

WHEELBASE_MM = 212.0
TRACK_MM = 246.0
BELLY_CLEARANCE_MM = 42.0  # 32.0 mm base + 10.0 mm gain from 100 mm OD wheels
PAINT_GAP_MM = 1.5
MIN_PULL_N = 90.0  # minimum per-wheel pull to hold 8.5 kg + 18 N tether on vertical steel


def pull_force_n(gap_mm: float) -> float:
    return 210.0 * math.exp(-0.31 * (gap_mm - 1.5))


def chordal_sag_mm(span_mm: float, diameter_mm: float | None) -> float:
    if diameter_mm is None:
        return 0.0
    r = diameter_mm / 2.0
    half = min(span_mm / 2.0, r)
    return r - math.sqrt(max(0.0, r * r - half * half))


def evaluate(name: str, diameter_mm: float | None, orient: str) -> tuple[str, float, float, float, str]:
    span = TRACK_MM if orient == "circumferential" else WHEELBASE_MM
    sag = chordal_sag_mm(span, diameter_mm)
    # Effective air-gap delta on convex cylinder when wheel rim contacts tangent
    gap_mm = PAINT_GAP_MM + (0.08 * sag if orient == "circumferential" else 0.05 * sag)
    pull_n = pull_force_n(gap_mm)
    clearance_mm = BELLY_CLEARANCE_MM - sag
    if clearance_mm < 0.0 or pull_n < MIN_PULL_N:
        status = "FAIL"
    elif clearance_mm < 5.0 or pull_n < 115.0:
        status = "WARN"
    else:
        status = "PASS"
    return f"{name} ({orient[:4]})", sag, pull_n, clearance_mm, status


def main() -> int:
    cases = [
        ("Flat Plate", None, "axial"),
        ("Ø2000 mm Tank", 2000.0, "circumferential"),
        ("Ø2000 mm Tank", 2000.0, "axial"),
        ("Ø1200 mm Vessel", 1200.0, "circumferential"),
        ("Ø1200 mm Vessel", 1200.0, "axial"),
        ("Ø600 mm Pipe", 600.0, "circumferential"),
        ("Ø600 mm Pipe", 600.0, "axial"),
    ]
    print(f"{'Target':<24} | {'Sag(mm)':>7} | {'Pull(N)':>7} | {'Clr(mm)':>7} | {'Status'}")
    print("-" * 64)
    no_fail = True
    for name, dia, orient in cases:
        label, sag, pull_n, clr, status = evaluate(name, dia, orient)
        print(f"{label:<24} | {sag:7.2f} | {pull_n:7.1f} | {clr:7.2f} | {status}")
        if status == "FAIL":
            no_fail = False
    print("-" * 64)
    print(f"Gate (Zero FAIL across all 7 targets; Ø600 circ WARN -> axial/NDT-02): {'PASS' if no_fail else 'FAIL'}")
    return 0 if no_fail else 1


if __name__ == "__main__":
    raise SystemExit(main())
