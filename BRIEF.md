# NDT Magnetic Crawler — Working Design Brief (India COTS v1)

> **Status: Working Draft — NOT Full & Final.**
> Everything in this brief (3D layout, mechanical architecture, BOM, and standards mapping) is an early collaborative starting point. **Varun's and his agent's inputs, critiques, alternative parts, and PRs/edits are explicitly valued** so we stay aligned on the same page before cutting metal or ordering hardware.

---

## 1. Live Interactive Explorers (Public HTTPS)

- **TOKA 4 Reference + Blueprint + Brief (`#brief`):** https://personalchandrashekhar-star.github.io/gecko-crawler-tour/
- **India COTS v1 (6061 Unibody + Quick-Swap Payloads):** https://personalchandrashekhar-star.github.io/gecko-crawler-tour/cots.html
- **Repository:** https://github.com/personalchandrashekhar-star/gecko-crawler-tour

---

## 2. Where Did These Designs Come From? (No Patents / No Proprietary CAD)

Zero patents, leaked drawings, or proprietary CAD files were used. Every 3D mesh is built procedurally in Three.js from public information and first-principles mechanical design:

- **Gecko Robotics TOKA 4 Model:** Conceptual layout reconstructed from publicly published specs (`32" × 20" × 6"`, `~56 lbs / 25 kg`, 4 permanent magnetic wheels, 24–32 ultrasonic transducers, front/rear 1080p driving cameras).
- **India COTS v1 Prototype:** Original simplified design sized around locally available Indian off-the-shelf hardware (5 mm 6061-T6 unibody plate, 2WD rear differential drive, passive front rocker axle, tethered 24V PSU).
- **Modular Payload Bay:** Inspired by **Nexxis' (Australia)** public modular-carrier philosophy (*Magneto*), simplified into a rugged 2-bolt aluminum dovetail clamp + waterproof IP67 GX16 aviation connector.
- **Navy & NDT Context:** Drawn from public **Indian Navy iDEX / SPRINT / DISC** hull-inspection briefs and open inspection standards (**ISO 9712**, **ASME Sec V**, **API 653**, **IRS / IACS UR Z**).

*(If we pursue commercialization or tenders later, we should run a formal patent / freedom-to-operate check on Gecko Robotics and Nexxis claims.)*

---

## 3. First-Principles Simplifications (5 Deletions for Robustness)

Instead of replicating enterprise complexity on prototype #1, we deleted failure-prone parts and hardened what remains:

1. **2020/2040 Extrusions + Brackets → 5 mm 6061-T6 Unibody Plate:** Single laser/waterjet-cut plate with lightening pockets and an integrated tether lug removes loose fasteners on vertical steel.
2. **Front 2 Drive Motors → Passive Articulating Rocker Axle:** A center-pivoting front beam keeps all 4 N52 wheels planted over weld caps while halving motor mass and wiring.
3. **Onboard 24V Li-Ion Battery → Ground 24V 10A PSU via Tether:** The umbilical already carries Cat6 and couplant water; moving power to the ground removes fire risk, weight, and runtime limits.
4. **Redundant ESP32 Bridge → Single RPi 5 + Cytron MDD10A:** One dual-channel driver and BNO085 IMU inside an IP65 box eliminates extra serial links and firmware drift.
5. **Fragile Pogo Pins → 2-Bolt Dovetail + IP67 GX16 Plug:** Threaded aviation connectors survive couplant runoff, salt spray, and vertical-wall vibration.

---

## 4. Indian COTS Prototype BOM (v1 Estimate: ₹39,500)

| # | Subsystem / Part | Likely Indian Vendor / Source | Est. Cost (INR) |
| :- | :--- | :--- | --: |
| 1 | 5 mm 6061-T6 Aluminum Unibody Plate (cut + pockets) | Local laser/waterjet fab / IndiaMART | ₹1,600 |
| 2 | 4× N52 Neodymium Magnetic Wheels (2 drive + 2 rocker) | IndiaMART / local magnet dealer | ₹8,800 |
| 3 | 2× 24V High-Torque Planetary Motors w/ Encoders | Robu.in / Evelta | ₹4,800 |
| 4 | Raspberry Pi 5 (4 GB) + Active Cooler + 64 GB SD | Robu.in / Silverline | ₹6,800 |
| 5 | Cytron MDD10A Dual Driver + 24V→5V Buck + BNO085 IMU | Robu.in / Evelta | ₹3,400 |
| 6 | 24V 10A Mean Well PSU + 20 m Tether (Power/Cat6/Tube) | SP Road / local electrical | ₹3,600 |
| 7 | 12V Peristaltic Couplant Pump + IP67 GX16 + IP65 Box | Robu.in / Lamington Road | ₹2,200 |
| 8 | Pod A: Starter UT Probe + Pulser Front-End (gimbal) | IndiaMART / NDT vendor | ₹6,500 |
| 9 | Pod B: 1080p Wide-Angle USB Camera + High-CRI LED Bar | Robu.in / Evelta | ₹1,800 |
| | **TOTAL V1 PROTOTYPE (Base + UT + RVI Pods)** | *Optional MFL Pod C: +₹6,500–₹14,000* | **₹39,500** |

*Prices are rough directional estimates in INR and exclude shipping, GST variations, and calibration blocks.*

---

## 5. Indian Navy & NDT Standards Reference

- **iDEX / SPRINT / DISC:** Indian Navy innovation challenges targeting remote magnetic crawlers for vertical steel warship hull inspection to reduce dry-docking, scaffolding, and diver risk.
- **MIP (Manufacturing Information Package / Milestone Indigenisation Plan):** Framework needed to graduate a COTS prototype toward shipyard adoption (e.g., Mazagon Dock, Cochin Shipyard).
- **ISO 9712:** NDT personnel qualification & certification (Level 2 UT operator; ASNT SNT-TC-1A equivalent).
- **ASME Section V, Article 5:** Rules for Ultrasonic Thickness Measurement (calibration, transducer selection, surface prep).
- **API 653:** Aboveground steel storage tank inspection, corrosion rates, and minimum safe wall thickness (`Tmin`).
- **IRS / IACS UR Z Series:** Marine classification rules (`UR Z10.x` hull surveys, `UR Z17 / Z35` NDT supplier approval) governing ship hull thickness gauging.

---

## 6. Open Questions for Varun & His Agent

Please critique, push back, or propose changes on any of the following:

- **Wheel Adhesion & Paint Clearance:** Are Ø60–75 mm N52 wheels strong enough on thick marine anti-fouling paint / rusted steel (target ≥ 2.5× robot weight pull force), or should we spec bigger rings / dual-magnet hubs?
- **2WD Rocker vs. 4WD Turning:** Does passive front rocker scrub too much during tight turns on vertical steel, requiring 4WD or omni/differential geometry tweaks?
- **Starter UT Front-End:** Specific low-cost COTS pulser-receiver / probe recommendations in India (or open-source UT boards) that can output clean A-scan waveforms to RPi 5?
- **Tether & Voltage Drop:** At 20–50 m tether length, is 24V DC acceptable or should we step up to 48V DC on the ground and buck locally to minimize cable thickness & weight?
- **Waterproofing & Safety Arrest:** Should we add a dedicated secondary fall-arrest steel wire lug or brake/worm-gear lock on loss of power?

---

## 7. Patent Landscape & Preliminary Freedom-to-Operate (FTO) Check

> *Preliminary engineering landscape review only — **not formal legal advice**. Before commercial sales or defense tenders, have an Indian patent attorney run a live **IPO InPASS** search against exact claim language.*

### Key Patent Families Identified

| Assignee | Family / Publication Numbers | Core Claim Focus | Relevance to Our India COTS v1 |
| :--- | :--- | :--- | :--- |
| **Gecko Robotics** | `WO2018102112A1` (*Steel climbing robot with magnetic wheels*) | Azimuthally staggered rare-earth magnet rings inside wheels to climb 90° joints and rough steel. | **Design around:** Use standard COTS axial/ring N52 hub magnets instead of azimuthally staggered multi-ring hubs. |
| **Gecko Robotics** | `WO2020185719A2` / `US11673272B2` / `US20180181136A1` (*Inspection robot*) | Multi-directional crawler with radially oriented magnets inside elastomeric wheel bodies + inspection payload. | **Design around:** Use standard flat ring/cup N52 hubs with nitrile grip sleeves; keep 2WD unibody + passive rocker distinct. |
| **Gecko Robotics** | `WO2022226222A1` / `US11971389` / `US12566158B2` (*Ultrasonic surface inspection*) | Automated UT sensor sleds, shaped transducer elements, PAUT, and Rapid Ultrasonic Gridding (RUG). | **Low risk in v1:** Starter Pod A uses a standard single/dual-element COTS UT probe, not shaped-element RUG sled arrays. |
| **Nexxis / CSIRO Data61** | *Magneto* platform (public modular quadruped architecture) | Legged quadruped with 3-DOF limbs and compliant 3-DOF permanent/electromagnetic *Magnopod* feet. | **No overlap:** Our crawler is wheeled (2WD + passive rocker), not legged, and uses a generic 2-bolt aluminum dovetail + GX16 plug. |

### Indian Territorial Status

- **Patents Are Territorial:** US grants (`US11673272B2`, `US11971389`, `US12566158B2`) do **not** apply inside India unless entered via PCT national phase and granted by the **Indian Patent Office (IPO)**.
- **Publicly Sparse IN Filings:** Open-web indexes show heavy US/WIPO filings for Gecko Robotics and AU/partner distribution for Nexxis, with sparse public direct Indian national-phase crawler entries — *confirm directly on IPO InPASS before commercial launch.*
- **Export Caveat:** Shipping hardware or selling services into the **US, EU, or Australia** triggers those local patent jurisdictions directly — consult counsel before exporting.

### Design-Around Rules for India COTS v1 (Keep It Clean)

1. **Standard COTS Magnetic Wheels:** Stick to off-the-shelf axial/ring N52 magnetic hubs with slip-on nitrile sleeves — avoid azimuthally staggered magnet rings or radially embedded elastomer wheel designs.
2. **2WD Unibody + Rocker Geometry:** Keep the single 5 mm 6061-T6 unibody plate with a passive front rocker axle (distinct from Gecko's staggered 4WD hubs and Nexxis' 4-legged *Magneto*).
3. **Standard UT Probe First:** Start with COTS ASME Sec V single/dual-element UT probes in Pod A; if scaling to phased-array / shaped-element sleds later, verify against `WO2022226222A1` claims.
4. **Open Modular Interface:** Use a generic machined aluminum dovetail rail + threaded **IP67 GX16** aviation plug — zero proprietary latch mechanics copied from commercial vendors.
