"""Analytical magnetic-circuit sweep for NDT-01 UNIBODY flux-shunt wheel (with saturation & leakage)."""

import csv
import math
from pathlib import Path

MU0 = 4.0e-7 * math.pi  # H/m

# N52 axial disc: 68 mm OD x 12 mm thickness
MAG_OD_M = 0.068
MAG_THICK_M = 0.012
BR_T = 1.45
MU_R_MAG = 1.05

# Twin 76 mm OD x 6 mm thick 1018 steel flux-shunt cheeks
CHEEK_OD_M = 0.076
CHEEK_THICK_M = 0.006
B_SAT_1018_T = 1.90
LEAKAGE_FACTOR = 0.45  # 45% of magnet flux reaches the hull air-gap
NITRILE_TREAD_MM = 2.0

# Crawler mass for slip safety factor at mu = 0.5
CRAWLER_MASS_KG = 10.0
G_MPS2 = 9.81
MU_SLIP = 0.5

PAINT_GAPS_MM = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5]


def compute_wheel_pull(paint_gap_mm: float) -> tuple[float, float, float, float, float]:
    """Return (total_gap_mm, B_gap_T, pull_per_wheel_N, total_pull_4w_N, sf_slip_mu05)."""
    total_gap_mm = paint_gap_mm + NITRILE_TREAD_MM
    g_m = total_gap_mm * 1e-3

    # Magnet area and internal reluctance
    a_mag = math.pi * (MAG_OD_M / 2.0) ** 2
    r_mag = MAG_THICK_M / (MU0 * MU_R_MAG * a_mag)

    # Curved Ø76 mm x 6 mm cheek line-contact + flux-spread effective pole area
    l_eff_m = 0.028  # ~28 mm effective arc at hull interface
    a_pole_single = CHEEK_THICK_M * l_eff_m
    fringing = 1.0 + (g_m / CHEEK_THICK_M)
    a_gap_eff = 2.0 * a_pole_single * fringing

    # Two series air gaps (north cheek -> hull -> south cheek)
    r_gap = (2.0 * g_m) / (MU0 * a_gap_eff)

    # Magnetomotive force and flux with leakage/fringing factor
    mmf = (BR_T / (MU0 * MU_R_MAG)) * MAG_THICK_M
    flux_wb = (mmf / (r_mag + r_gap)) * LEAKAGE_FACTOR

    # Cheek steel saturation check (1018 steel <= 1.90 T) and gap clamp (<= Br = 1.45 T)
    b_cheek_t = min(flux_wb / (2.0 * a_pole_single), B_SAT_1018_T)
    flux_sat_wb = b_cheek_t * (2.0 * a_pole_single)
    b_gap_t = min(flux_sat_wb / a_gap_eff, BR_T)

    # Maxwell stress tensor pull force across both cheek poles
    pull_per_wheel_n = (b_gap_t**2 * a_gap_eff) / (2.0 * MU0)
    total_pull_4w_n = 4.0 * pull_per_wheel_n
    sf_slip_mu05 = (total_pull_4w_n * MU_SLIP) / (CRAWLER_MASS_KG * G_MPS2)

    return total_gap_mm, b_gap_t, pull_per_wheel_n, total_pull_4w_n, sf_slip_mu05


def main() -> None:
    out_csv = Path(__file__).resolve().parent / "pull_force_curve.csv"
    rows = []

    print(
        f"{'paint_gap_mm':>12} {'total_gap_mm':>12} {'B_gap_T':>9} "
        f"{'pull_1w_N':>11} {'pull_4w_N':>11} {'sf_slip_mu05':>12}"
    )
    print("-" * 72)

    for paint_gap_mm in PAINT_GAPS_MM:
        total_gap_mm, b_gap_t, pull_1w, pull_4w, sf_slip = compute_wheel_pull(paint_gap_mm)
        rows.append(
            {
                "paint_gap_mm": f"{paint_gap_mm:.1f}",
                "total_gap_mm": f"{total_gap_mm:.1f}",
                "B_gap_T": f"{b_gap_t:.4f}",
                "pull_per_wheel_N": f"{pull_1w:.2f}",
                "total_pull_4w_N": f"{pull_4w:.2f}",
                "sf_slip_mu05": f"{sf_slip:.2f}",
            }
        )
        print(
            f"{paint_gap_mm:12.1f} {total_gap_mm:12.1f} {b_gap_t:9.4f} "
            f"{pull_1w:11.2f} {pull_4w:11.2f} {sf_slip:12.2f}"
        )

    with open(out_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "paint_gap_mm",
                "total_gap_mm",
                "B_gap_T",
                "pull_per_wheel_N",
                "total_pull_4w_N",
                "sf_slip_mu05",
            ],
        )
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nExported: {out_csv}")


if __name__ == "__main__":
    main()
