"""ASME Sec V / API 653 UT C-scan parser and SVG heatmap generator."""

import csv
from pathlib import Path

INPUT_CSV = Path("/tmp/ndt01_cscan_dryrun.csv")
OUT_SVG = Path(__file__).resolve().parent / "sample_cscan_heatmap.svg"
PITTING_THRESHOLD_MM = 10.5


def color_for_thickness(t_mm: float) -> str:
    """Return green/amber/red hex color for hull plate thickness."""
    if t_mm < PITTING_THRESHOLD_MM:
        return "#ef4444"  # Red: pitting / below 10.5 mm
    if t_mm < 11.5:
        return "#f59e0b"  # Amber: thinning
    return "#10b981"  # Green: nominal


def main() -> None:
    rows = []
    with open(INPUT_CSV, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            rows.append(
                (
                    float(row.get("timestamp") or row["t_s"]),
                    float(row["y_m"]),
                    float(row["thickness_mm"]),
                )
            )

    thicknesses = [r[2] for r in rows]
    min_t = min(thicknesses)
    mean_t = sum(thicknesses) / len(thicknesses)
    pitting_count = sum(1 for t in thicknesses if t < PITTING_THRESHOLD_MM)

    print("=== ASME Sec V / API 653 UT C-Scan Summary ===")
    print(f"Samples          : {len(rows)}")
    print(f"min_thickness_mm : {min_t:.2f} mm")
    print(f"mean_thickness_mm: {mean_t:.2f} mm")
    print(f"pitting_count    : {pitting_count} (< {PITTING_THRESHOLD_MM:.1f} mm)")

    # Render SVG heatmap strip
    w, h = 920, 220
    margin_x, bar_y, bar_h = 40, 80, 60
    usable_w = w - 2 * margin_x
    cell_w = usable_w / max(len(rows), 1)

    rects = []
    for idx, (_, _, t_mm) in enumerate(rows):
        x = margin_x + idx * cell_w
        fill = color_for_thickness(t_mm)
        rects.append(
            f'<rect x="{x:.2f}" y="{bar_y}" width="{max(cell_w, 1.0):.2f}" '
            f'height="{bar_h}" fill="{fill}"/>'
        )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="monospace, sans-serif">
  <rect width="{w}" height="{h}" fill="#0f172a"/>
  <text x="{margin_x}" y="32" fill="#f8fafc" font-size="16" font-weight="bold">NDT-01 UNIBODY — 2D (X,Y) UT C-Scan Heatmap (ASME Sec V Art. 5 / API 653)</text>
  <text x="{margin_x}" y="54" fill="#94a3b8" font-size="12">Samples: {len(rows)} | Tmin: {min_t:.2f} mm | Mean: {mean_t:.2f} mm | Pitting (&lt;10.5 mm): {pitting_count}</text>
  {"".join(rects)}
  <rect x="{margin_x}" y="{bar_y}" width="{usable_w}" height="{bar_h}" fill="none" stroke="#475569" stroke-width="1.5"/>
  <rect x="{margin_x}" y="165" width="14" height="14" fill="#10b981"/><text x="{margin_x + 20}" y="176" fill="#e2e8f0" font-size="11">&gt;= 11.5 mm (Nominal)</text>
  <rect x="{margin_x + 190}" y="165" width="14" height="14" fill="#f59e0b"/><text x="{margin_x + 210}" y="176" fill="#e2e8f0" font-size="11">10.5–11.5 mm (Thinning)</text>
  <rect x="{margin_x + 400}" y="165" width="14" height="14" fill="#ef4444"/><text x="{margin_x + 420}" y="176" fill="#e2e8f0" font-size="11">&lt; 10.5 mm (Pitting)</text>
</svg>
"""
    OUT_SVG.write_text(svg, encoding="utf-8")
    print(f"Exported: {OUT_SVG}")


if __name__ == "__main__":
    main()
