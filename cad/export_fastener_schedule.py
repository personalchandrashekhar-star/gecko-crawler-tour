"""Export Peenya/Bhosari shop-floor fastener & hardware procurement schedule to CSV."""

import csv
from pathlib import Path

OUT_CSV = Path(__file__).resolve().parent / "FASTENER_SCHEDULE.csv"

ITEMS = [
    ("ISO 4762 SHCS M4x16", "M4", "16 mm", 16, "SS316", "Stiffener L-angle & PG9/sensor mounts"),
    ("ISO 4762 SHCS M5x16", "M5", "16 mm", 16, "SS316", "NMRV030 & rocker bracket mounting"),
    ("ISO 4762 SHCS M5x60", "M5", "60 mm", 4, "SS316", "IP65 electronics box through-plate stack"),
    ("ISO 4762 SHCS M6x20", "M6", "20 mm", 16, "SS316", "KFL001 flange bearing & wheel hub"),
    ("ISO 7089 Flat Washer M4", "M4", "0.8 mm", 32, "SS316", "Under SHCS M4 heads & nuts"),
    ("ISO 7089 Flat Washer M5", "M5", "1.0 mm", 40, "SS316", "Under SHCS M5 heads & nuts"),
    ("ISO 7089 Flat Washer M6", "M6", "1.6 mm", 32, "SS316", "Under KFL001 & M6 SHCS"),
    ("DIN 985 Nyloc Nut M4", "M4", "-", 16, "SS316", "Vibration-proof M4 retention"),
    ("DIN 985 Nyloc Nut M5", "M5", "-", 20, "SS316", "Vibration-proof M5 retention"),
    ("DIN 985 Nyloc Nut M6", "M6", "-", 16, "SS316", "Vibration-proof KFL001 retention"),
    ("KFL001 Pillow/Flange Bearing", "12 mm ID", "-", 4, "SS304/Zinc", "Drive & idler axle support (matches Ø12 h6)"),
    ("6061-T6 L-Angle 20x20x3 mm", "20x20x3", "260 mm", 2, "6061-T6", "Bolted side stiffener ribs"),
    ("Silicone Thermal Pad Sheet", "136x150", "1.5 mm", 1, "3.0 W/mK", "IP65 buck/MDD10A to 6061 heatsink"),
    ("Precision Keyed Shaft Ø12 h6", "12 mm", "110 mm", 4, "SS316", "Magnetic wheel drive/idler axles"),
    ("DIN 6799 E-Clip", "12 mm", "1.1 mm", 8, "SS304", "Axial shaft retention on Ø12 h6"),
    ("PG9 Waterproof Cable Gland", "PG9", "-", 2, "PA66/IP68", "IP65 enclosure tether & pod exit"),
    ("IP67 GX16 6-Pin Bulkhead", "GX16-6", "-", 1, "SS304/Chrome", "UT probe pod bus"),
    ("Bow/D-Shackle Fall-Arrest", "Ø12 pin", "-", 1, "SS316", "Rear Ø14 mm lug 5x fall-arrest tether"),
    ("Nylon Isolating Washer M4/M5/M6", "M4-M6", "1.0 mm", 104, "PA66", "Galvanic isolation 6061-T6 vs SS316"),
    ("Marine Anti-Seize Compound", "50 g", "-", 1, "Duralac/Tef-Gel", "Thread & KFL001 bore salt-spray barrier"),
    ("PTFE Wheel Scraper Wiper", "34x15", "2.0 mm", 4, "PTFE", "Swarf/spatter wiper 0.5 mm ahead of cheek"),
    ("Inline Couplant Check-Valve", "6 mm OD", "-", 1, "Brass/Viton", "Prevent 30 m vertical couplant back-siphon"),
    ("HTD-5M-24T Timing Pulley", "12 mm bore", "16 mm W", 4, "6061-T6", "1:1 left/right 4WD belt drive coupling"),
    ("HTD-5M Timing Belt (545 mm)", "5 mm pitch", "15 mm W", 2, "Neoprene/FG", "109T for 212 mm wheelbase 4WD sync"),
    ("N52 Axial Ring Magnet (Upgr.)", "75x16 mm", "16 mm", 4, "N52 NiCuNi", "210 N/wheel @ 1.5 mm paint w/ 96 mm cheeks"),
]


def main() -> None:
    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["item", "size", "length_or_thick", "qty", "grade", "application"])
        writer.writerows(ITEMS)
    print(f"Exported {len(ITEMS)} procurement rows -> {OUT_CSV}")


if __name__ == "__main__":
    main()
