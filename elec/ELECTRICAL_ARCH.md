# NDT-01 UNIBODY — Electrical & Wire-Harness Architecture

> Companion machine-readable netlist: [`elec/netlist.json`](./netlist.json).
> Target enclosure: IP65 polycarbonate box with perimeter gasket + 2× PG9 cable glands + front IP67 GX16 6-pin payload bulkhead.

---

## 1. Power Tree (48V Tethered — Zero Onboard Battery)

```text
Ground AC Mains (230V)
  └─▶ Mean Well 48V 5A SMPS (240W) ─▶ 5A Fast Fuse ─▶ 30m 16 AWG Tether (2.1V drop @ 2.6A)
        └─▶ IP65 Onboard Distribution Bus (48V DC, TVS 58V clamp)
              ├─▶ 48V→24V 10A Isolated Buck ─▶ 10A Fuse
              │     ├─▶ Cytron MDD10A Dual Driver ─▶ 2× 24V 50W NMRV030 Worm Motors
              │     └─▶ IP67 GX16 Pin 1/2 (24V Payload Bus, 3A polyfuse)
              ├─▶ 24V→12V 3A Buck ─▶ IRLZ44N MOSFET ─▶ 500 mL/min Peristaltic Couplant Pump
              └─▶ 24V→5V 5A Buck ─▶ Raspberry Pi 5 (USB-C PD header / 5V GPIO rail)
```

- **Why 48V on the tether:** At `~125 W` peak climb load (`2.6 A`), a `60 m` round-trip **16 AWG** loop drops **`2.05 V` (`4.3%`)** vs. **`8.2 V` (`17%`)** if run at 24V.
- **Protection:** `5 A` inline ground fuse on `48V+`, `58 V` TVS diode onboard, `10 A` blade fuse on `24V+`, `3 A` resettable polyfuse on the GX16 payload rail, and hardware E-stop on ground mains.

---

## 2. Raspberry Pi 5 GPIO Pinout

| Subsystem | Signal | RPi 5 Pin (BCM) | Notes |
| :--- | :--- | :--- | :--- |
| **Cytron MDD10A (Left)** | PWM / DIR | `GPIO 12` / `GPIO 23` | Hardware PWM0 (`20 kHz` silent drive) |
| **Cytron MDD10A (Right)** | PWM / DIR | `GPIO 13` / `GPIO 24` | Hardware PWM1 (`20 kHz` silent drive) |
| **Rear Encoder L** | Ch A / Ch B | `GPIO 5` / `GPIO 6` | `3.3V` quadrature pull-ups (via divider if 5V) |
| **Rear Encoder R** | Ch A / Ch B | `GPIO 16` / `GPIO 26` | `3.3V` quadrature pull-ups (via divider if 5V) |
| **BNO085 9-Axis IMU** | SDA / SCL | `GPIO 2` / `GPIO 3` | I2C1 @ `400 kHz` (`0x4A`) — pitch/roll watchdog |
| **Couplant Pump** | PWM Gate | `GPIO 18` | Drives `IRLZ44N` low-side MOSFET + flyback diode |
| **RS-485 Payload Bus** | TX / RX / DE | `GPIO 14` / `15` / `17` | `MAX3485` transceiver to GX16 Pins 3–4 |
| **UT Sync / Trigger** | TRIG_OUT | `GPIO 25` | Stamps `(X, Y)` encoder pulse to UT pod |
| **Couplant Flow Sense** | SENSE_IN | `GPIO 22` | Dry-run detect / water-empty cutoff |

---

## 3. IP67 GX16 6-Pin Modular Payload Bus (Nexxis-Style Quick Swap)

| Pin | Net | Rating / Spec | Function |
| :-: | :--- | :--- | :--- |
| **1** | `PAY_24V` | `24V DC`, `3A` fused | Power for UT pulser, LED bar, or MFL Hall rail |
| **2** | `GND` | `24V Return` | Common reference |
| **3** | `RS485_A` | Differential `A+` | Half-duplex telemetry / UT config (`115200`–`1 Mbps`) |
| **4** | `RS485_B` | Differential `B-` | Half-duplex telemetry / UT config |
| **5** | `TRIG_SYNC` | `3.3V` pulse | Hardware distance-encoder trigger for C-scan gridding |
| **6** | `POD_ID / SENSE` | Analog / 1-Wire | Auto-ID resistor (`UT=10kΩ`, `RVI=47kΩ`, `MFL=100kΩ`) |
