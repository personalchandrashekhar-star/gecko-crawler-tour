"""Steady-state thermal rise check for NDT-01 sealed IP65 polycarbonate enclosure at 45 C ambient."""

T_AMB_C = 45.0
LIMIT_BARE_C = 80.0
LIMIT_HEATSINK_C = 65.0

# Heat sources (W)
Q_RPI5_W = 9.0
Q_BUCK_48_24_W = 10.5
Q_BUCK_AUX_W = 2.5
Q_MDD10A_W = 3.5
Q_TOTAL_W = Q_RPI5_W + Q_BUCK_48_24_W + Q_BUCK_AUX_W + Q_MDD10A_W

# Sealed IP65 polycarbonate box: 142 x 156 x 42 mm
L_M, W_M, H_M = 0.142, 0.156, 0.042
A_BOX_M2 = 2.0 * (L_M * W_M + L_M * H_M + W_M * H_M)
H_CONV_RAD_PC = 8.5  # W/(m^2*K) natural convection + radiation in still shipyard air

# 5 mm 6061-T6 unibody plate heatsink (effective coupled area ~0.10 m^2)
A_PLATE_M2 = 0.10
H_PLATE_EFF = 14.0  # W/(m^2*K) aluminum plate + hull/airflow coupling


def main() -> None:
    # Case 1: Bare sealed polycarbonate enclosure
    t_bare_c = T_AMB_C + Q_TOTAL_W / (H_CONV_RAD_PC * A_BOX_M2)
    bare_status = "PASS" if t_bare_c <= LIMIT_BARE_C else "OVERHEAT FAIL"

    # Case 2: Buck + MDD10A bolted to 5 mm 6061-T6 unibody plate heatsink via 1.5 mm 3.0 W/mK pad
    pad_t_m = 0.0015
    pad_k_w_mk = 3.0
    pad_a_eff_m2 = 0.0040  # ~40 cm^2 active power-device contact footprint
    dt_pad_c = (Q_BUCK_48_24_W + Q_BUCK_AUX_W + Q_MDD10A_W) * pad_t_m / (pad_k_w_mk * pad_a_eff_m2)
    g_total_w_per_k = (H_CONV_RAD_PC * A_BOX_M2) + (H_PLATE_EFF * A_PLATE_M2)
    t_heatsink_c = T_AMB_C + Q_TOTAL_W / g_total_w_per_k + dt_pad_c
    hs_status = "PASS" if t_heatsink_c <= LIMIT_HEATSINK_C else "FAIL"

    print("=== NDT-01 IP65 Thermal Check (45 C Indian Shipyard Ambient, 25.5 W Load) ===")
    print(f"Bare Polycarbonate Box : {t_bare_c:.2f} C (limit <= {LIMIT_BARE_C:.0f} C) -> {bare_status}")
    print(f"With 6061-T6 Heatsink  : {t_heatsink_c:.2f} C (incl. +{dt_pad_c:.2f} C pad, limit <= {LIMIT_HEATSINK_C:.0f} C) -> {hs_status}")


if __name__ == "__main__":
    main()
