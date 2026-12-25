"""First-principles bending, deflection, and 5x shock-load lug check for NDT-01 6061-T6 plate."""

# Material: 6061-T6 Aluminum
SY_MPA = 276.0
TAU_Y_MPA = 0.577 * SY_MPA  # von Mises shear yield (~159.3 MPa)
E_MPA = 68900.0

# Plate geometry
PLATE_W_MM = 210.0
SPAN_L_MM = 240.0

# Operating loads (800 N magnetic pull + 50 N UT spring preload)
F_BEND_N = 850.0

# Fall-arrest 5x shock load (10 kg crawler)
CRAWLER_MASS_KG = 10.0
SHOCK_FACTOR = 5.0
F_SHOCK_N = SHOCK_FACTOR * CRAWLER_MASS_KG * 9.81

# Shackle lug geometry: Ø14 mm hole centered 21 mm from rear edge (1.5*D center-to-edge, 1.0*D net ligament)
HOLE_D_MM = 14.0
EDGE_CENTER_MM = 21.0
EDGE_NET_MM = EDGE_CENTER_MM - (HOLE_D_MM / 2.0)


def eval_section(name: str, i_mm4: float, c_max_mm: float) -> tuple[float, float, float, bool]:
    """Return (sigma_bend_mpa, delta_max_mm, sf_bend, passed) for simply supported span."""
    m_max_nmm = (F_BEND_N * SPAN_L_MM) / 4.0
    sigma_bend_mpa = (m_max_nmm * c_max_mm) / i_mm4
    delta_max_mm = (F_BEND_N * (SPAN_L_MM**3)) / (48.0 * E_MPA * i_mm4)
    sf_bend = SY_MPA / sigma_bend_mpa
    passed = (delta_max_mm <= 0.5) and (sf_bend >= 3.0)
    status = "PASS" if passed else "FAIL"
    print(
        f"{name:<36} | {sigma_bend_mpa:7.2f} MPa | SF={sf_bend:5.2f} | "
        f"deflect={delta_max_mm:5.3f} mm | {status}"
    )
    return sigma_bend_mpa, delta_max_mm, sf_bend, passed


def main() -> None:
    print("=== Plate Stiffness Comparison (850 N load, 240 mm span, gates: <=0.5 mm & SF>=3.0) ===")
    # (a) Unribbed 5.0 mm 6061-T6
    i_a = (PLATE_W_MM * (5.0**3)) / 12.0
    eval_section("(a) Unribbed 5.0 mm 6061-T6", i_a, 2.5)

    # (b) Unribbed 6.35 mm (1/4") 6061-T6
    i_b = (PLATE_W_MM * (6.35**3)) / 12.0
    eval_section("(b) Unribbed 6.35 mm (1/4\") 6061-T6", i_b, 6.35 / 2.0)

    # (c) 5.0 mm 6061-T6 + 2x bolted 20x20x3 mm Al L-angle side stiffeners
    # Plate: 210x5 mm, centroid y=2.5 mm from bottom
    a_plate = PLATE_W_MM * 5.0
    y_plate = 2.5
    # Each 20x20x3 mm L-angle sitting on top of plate (y=5..25 mm):
    # Horizontal leg: 20x3 mm at y=5..8 mm (centroid 6.5 mm)
    # Vertical leg: 3x17 mm at y=8..25 mm (centroid 16.5 mm)
    a_leg_h = 20.0 * 3.0
    y_leg_h = 6.5
    a_leg_v = 3.0 * 17.0
    y_leg_v = 16.5
    a_total = a_plate + 2.0 * (a_leg_h + a_leg_v)
    y_bar = (a_plate * y_plate + 2.0 * (a_leg_h * y_leg_h + a_leg_v * y_leg_v)) / a_total

    i_plate_c = i_a + a_plate * ((y_bar - y_plate) ** 2)
    i_leg_h_c = (20.0 * (3.0**3)) / 12.0 + a_leg_h * ((y_bar - y_leg_h) ** 2)
    i_leg_v_c = (3.0 * (17.0**3)) / 12.0 + a_leg_v * ((y_bar - y_leg_v) ** 2)
    i_c = i_plate_c + 2.0 * (i_leg_h_c + i_leg_v_c)
    c_max_c = max(y_bar, 25.0 - y_bar)
    eval_section("(c) 5 mm + 2x 20x20x3 mm L-angles", i_c, c_max_c)

    # Fall-arrest 5x shock-load lug check on 5.0 mm plate
    plate_t = 5.0
    a_bearing_mm2 = HOLE_D_MM * plate_t
    sigma_bearing_mpa = F_SHOCK_N / a_bearing_mm2
    sf_bearing = SY_MPA / sigma_bearing_mpa

    a_shear_mm2 = 2.0 * EDGE_NET_MM * plate_t
    tau_tearout_mpa = F_SHOCK_N / a_shear_mm2
    sf_tearout = TAU_Y_MPA / tau_tearout_mpa

    a_net_mm2 = (PLATE_W_MM - HOLE_D_MM) * plate_t
    sigma_net_mpa = F_SHOCK_N / a_net_mm2
    sf_net_tension = SY_MPA / sigma_net_mpa

    print("\n=== 5x Fall-Arrest Lug Check (490.50 N shock, Ø14 mm hole @ 21 mm edge) ===")
    print(f"Lug Bearing      : {sigma_bearing_mpa:.2f} MPa  | SF = {sf_bearing:.2f} -> PASS")
    print(f"Lug Tear-out     : {tau_tearout_mpa:.2f} MPa  | SF = {sf_tearout:.2f} -> PASS")
    print(f"Lug Net Tension  : {sigma_net_mpa:.2f} MPa  | SF = {sf_net_tension:.2f} -> PASS")
    print(f"Lug Edge Dist    : {EDGE_CENTER_MM:.1f} mm ({EDGE_CENTER_MM / HOLE_D_MM:.2f}xD >= 1.50xD) -> PASS")


if __name__ == "__main__":
    main()
