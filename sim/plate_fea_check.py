"""First-principles bending, deflection, and 5x shock-load lug check for NDT-01 5 mm 6061-T6 plate."""

# Material: 6061-T6 Aluminum
SY_MPA = 276.0
TAU_Y_MPA = 0.577 * SY_MPA  # von Mises shear yield (~159.3 MPa)
E_MPA = 68900.0

# Plate geometry
PLATE_W_MM = 210.0
PLATE_T_MM = 5.0
SPAN_L_MM = 240.0

# Operating loads (800 N magnetic pull + 50 N UT spring preload)
F_BEND_N = 850.0

# Fall-arrest 5x shock load (10 kg crawler)
CRAWLER_MASS_KG = 10.0
SHOCK_FACTOR = 5.0
F_SHOCK_N = SHOCK_FACTOR * CRAWLER_MASS_KG * 9.81

# Shackle lug geometry: Ø14 mm hole centered 13 mm from rear edge
HOLE_D_MM = 14.0
EDGE_CENTER_MM = 13.0
EDGE_NET_MM = EDGE_CENTER_MM - (HOLE_D_MM / 2.0)


def main() -> None:
    # 1. Plate bending & deflection (simply supported span)
    i_mm4 = (PLATE_W_MM * (PLATE_T_MM**3)) / 12.0
    m_max_nmm = (F_BEND_N * SPAN_L_MM) / 4.0
    sigma_bend_mpa = (m_max_nmm * (PLATE_T_MM / 2.0)) / i_mm4
    delta_max_mm = (F_BEND_N * (SPAN_L_MM**3)) / (48.0 * E_MPA * i_mm4)
    sf_bend = SY_MPA / sigma_bend_mpa

    # 2. Fall-arrest lug: bearing, tear-out shear, net-section tension
    a_bearing_mm2 = HOLE_D_MM * PLATE_T_MM
    sigma_bearing_mpa = F_SHOCK_N / a_bearing_mm2
    sf_bearing = SY_MPA / sigma_bearing_mpa

    a_shear_mm2 = 2.0 * EDGE_NET_MM * PLATE_T_MM
    tau_tearout_mpa = F_SHOCK_N / a_shear_mm2
    sf_tearout = TAU_Y_MPA / tau_tearout_mpa

    a_net_mm2 = (PLATE_W_MM - HOLE_D_MM) * PLATE_T_MM
    sigma_net_mpa = F_SHOCK_N / a_net_mm2
    sf_net_tension = SY_MPA / sigma_net_mpa

    gates = {
        "Bending (SF >= 2.0)": (sf_bend, sf_bend >= 2.0),
        "Deflection (<= 1.0 mm)": (delta_max_mm, delta_max_mm <= 1.0),
        "Lug Bearing (SF >= 2.0)": (sf_bearing, sf_bearing >= 2.0),
        "Lug Tear-out Shear (SF >= 2.0)": (sf_tearout, sf_tearout >= 2.0),
        "Lug Net Tension (SF >= 2.0)": (sf_net_tension, sf_net_tension >= 2.0),
    }

    print("=== NDT-01 UNIBODY 5 mm 6061-T6 Plate FEA & Lug Check ===")
    print(f"Bending Stress   : {sigma_bend_mpa:.2f} MPa  | SF = {sf_bend:.2f}")
    print(f"Max Deflection   : {delta_max_mm:.3f} mm")
    print(f"5x Shock Load    : {F_SHOCK_N:.2f} N")
    print(f"Lug Bearing      : {sigma_bearing_mpa:.2f} MPa  | SF = {sf_bearing:.2f}")
    print(f"Lug Tear-out     : {tau_tearout_mpa:.2f} MPa  | SF = {sf_tearout:.2f}")
    print(f"Lug Net Tension  : {sigma_net_mpa:.2f} MPa  | SF = {sf_net_tension:.2f}")
    print("-" * 56)
    all_pass = True
    for name, (val, passed) in gates.items():
        status = "PASS" if passed else "FAIL"
        all_pass = all_pass and passed
        print(f"{name:<32} : {val:8.2f} -> {status}")
    print(f"OVERALL GATE: {'PASS' if all_pass else 'FAIL'}")


if __name__ == "__main__":
    main()
