# KartHub BOMs

Bills of materials for the KartHub telemetry system, following the
functional block diagram rev 2026-12-03 (B)
(`KartHub_functional_block_diagram_rev2026-12-03.pdf`).

The BOM has two levels, the way production BOMs are usually split:

- `system-bom.csv` is the top-level, indented BOM. It lists every assembly,
  bought module, antenna and cable in the system, and points to a board BOM
  for each PCBA we build.
- One PCBA BOM per board lists the parts soldered onto that board. Each board
  BOM lives beside that board's KiCad project (`Hardware/<board>/`), and this
  folder (`Hardware/bom/`) keeps only the system BOM and this README. The
  Sub-BOM column in `system-bom.csv` gives each board BOM's path relative to
  this folder.

| File (from `Hardware/`) | Part number | What it covers |
| --- | --- | --- |
| `bom/system-bom.csv` | KH-1000 | Whole telemetry system |
| `karthub-carrier/karthub-carrier-bom.csv` | KH-1110 | KartHub CM5 carrier board (on kart) |
| `camera-board/camera-board-bom.csv` | KH-1210 | Camera serializer board (rear wing) |
| `dash-pod/dash-pod-bom.csv` | KH-1310 | Dash pod board (steering column) |
| `pit-hub/pit-hub-bom.csv` | KH-1410 | Pit hub board (off kart). Only built if D4 goes to (b) or (c); under D4 (a), as drawn, the pit hub is off-the-shelf and has no board. |

## Title block

| Field | Value |
| --- | --- |
| System | Wes Eng Go Kart KartHub telemetry system |
| Design reference | Functional block diagram rev 2026-12-03 (B) (PDF) |
| Board revisions | None yet (no schematics) |
| BOM revision | 06 (draft) |
| Date | 2026-12-03 |
| Prices | DigiKey, quantity 1, read 2026-12-03, chosen parts only |

This revision is a draft. Every block on the diagram that is part of the
telemetry system has a line. The diagram draws each pending owner decision
(D1 to D7 and N1 to N5, listed in the diagram's pending-decisions key and in
`KartHub_functional_block_diagram_rev2026-12-03_notes.md` in the repo root) as its recommended option, and the
BOM lists that option. A line that depends on a decision says so in Notes
(`Pending D3`, `Pending N2`, and so on).

Manufacturer, MPN, Supplier, Supplier PN, prices and lifecycle are filled in
only for parts that are verified (in the design-notes parts table or, from rev 04,
in the `part-selection-rev0x.md` files, with distributor link and date) and that no
pending decision touches: 0997005.WXN, LTC4364CMS-2#PBF,
SMCJ58A, LM5146QRGYRQ1, TPS56637RPAR, TPS62933DRLR, TPS259472ARPWR (dash eFuse
only), INA237AIDGSR, ASM330LHBTR, NEO-M9N-00B, TCAN1044AVDDFRQ1 (carrier
dash bus only), MAX96717GTJ/VY+T (camera serializer; the owner decided the
GMSL2 link on 2026-12-03) and MAX96714GTJ/VY+T (carrier deserializer, which
follows from that decision). The MAX96714 line is still DNP: the part is
chosen, but whether it is fitted on the first build waits on N5. From rev 04
carrier parts are picked by the DigiKey
Most Popular method (filter only on hard requirements, sort by Most Popular,
take the highest-ranked part that is active, in stock and fits the datasheet).
Each of those Notes cells gives the rank and why any higher-ranked part was
skipped, and `part-selection-rev04.md` (rev 04), `part-selection-rev05.md`
(rev 05) and `part-selection-rev06.md` (rev 06) list the searches. Rev 06
fills the camera board (KH-1210) the same way, because the owner picked it
as the first board to build (2026-12-03). Its parts are filled although the
board as a whole is pending D2 (option 3 would replace it), and the
camera-module connector, whose type the module sets, says Pending D2. Prices are
DigiKey quantity-1 prices, the Supplier PN is the cut-tape DigiKey number
where DigiKey offers one, and Lifecycle is DigiKey's Part Status, all read on
2026-12-03. For a part tied to a pending decision
those fields stay blank, and Notes name the candidate, for example
`Pending D3: candidate STM32H743ZIT6 (DigiKey, $19.57, 2026-12-03)`. Value
carries the part name where the diagram or the chosen part gives one. A
generic block with no chosen part has a Description only, and Notes say what
sets the choice. Designators and footprints stay blank until the schematic
exists. Blank means not chosen yet.

Board-BOM lines that carry over from rev 01 keep their item numbers. Item
numbers of removed lines are not reused, and new lines are numbered after the
last rev 01 line.

## Part numbers

Things we build get an internal part number: `KH-` plus four digits.

| Range | Use |
| --- | --- |
| KH-1000 | The whole system |
| KH-1x00 | An assembly (board plus whatever plugs into it) |
| KH-1x10 | That assembly's PCBA |
| KH-1x11 | That PCBA's bare PCB |
| KH-15xx | Cables we make |

Bought parts are identified by Manufacturer + MPN and don't get an internal
number.

## System BOM columns

| Column | What goes in it |
| --- | --- |
| Level | 0 is the system, 1 is an assembly or cable in it, 2 is a part of that assembly. |
| Item | Line number, top to bottom. |
| Part Number | Internal part number for things we build. |
| Description | Noun first, then details: `Cable, CAN, 4-wire`. |
| Qty / UoM | How many per parent, and the unit (`EA` for each). Qty 0 means the line is not used under the option drawn (KH-1410). |
| Make/Buy | `Make` if we design or build it, `Buy` if we order it finished. |
| Manufacturer / MPN | For bought items. |
| Supplier / Supplier PN | Where it's ordered and the distributor's part number. |
| Unit Price / Ext Price | Price for one, and price x Qty. |
| Lifecycle | Active, NRND, Last Time Buy or Obsolete, from the distributor page. |
| Sub-BOM | The board BOM file for a PCBA line, as a path relative to this folder. |
| Notes | Open decisions and anything a builder needs to know. |

## Board BOM columns

| Column | What goes in it |
| --- | --- |
| Item | Line number. Keep it stable so a line can be referred to in reviews and the change log. |
| Qty | Parts per board. Must equal the number of designators on the line. |
| Designator | Reference designators, comma separated (`C1, C2, C5`). Each designator appears on exactly one line. |
| Value | Value or part name as shown on the schematic (`10k`, `100nF`, `SX1262`). |
| Description | What the part is. For now it starts with the diagram block it belongs to. |
| Footprint | KiCad footprint, `Library:Name`. Must match the land pattern on the PCB. |
| Mount | `SMT` or `THT`. |
| DNP | Blank if fitted. `DNP` if the footprint stays empty. DNP lines stay in the BOM. |
| Manufacturer / MPN | Who makes the part and its exact orderable part number. |
| Alt Manufacturer / Alt MPN | An approved drop-in substitute, once one has been checked. |
| Supplier / Supplier PN | Where it is bought and that distributor's part number. |
| Unit Price / Ext Price | Price for one part, and Unit Price x Qty. |
| Lifecycle | Manufacturer status from the distributor page. |
| Notes | Anything an assembler or buyer needs to know. |

Board BOMs have one header row and no totals, so they upload as-is to
DigiKey's BOM Manager and to assembly houses. JLCPCB wants
`Comment, Designator, Footprint, LCSC Part #`, so rename Value to Comment and
add an LCSC column for them.

## Keeping it up to date

1. When a part is chosen, fill in Manufacturer, MPN, Supplier PN, price and
   lifecycle on its line. Use the exact orderable part number from the
   distributor page.
2. Once a board has a schematic, replace its block-level lines with one line
   per unique MPN and fill in designators and footprints. Put the same fields
   (Manufacturer, MPN, DigiKey_PN) on the KiCad symbols.
3. Leave Alt MPN blank unless the substitute has been checked against the
   footprint and datasheet.
4. Once parts have been ordered from a BOM revision, don't edit that revision.
   Bump the BOM revision and add a line to the change log.
5. If the block diagram changes, update the system BOM first, then the board
   BOMs.

Edit a CSV on one computer at a time. Syncthing makes a `.sync-conflict` copy
if both machines change it before syncing, and Excel locks the file while it
is open.

## DigiKey lists

Each board has its own DigiKey myList, so it can be priced, reviewed and
ordered on its own. To order several boards at once, add each list to the cart
at the board count you need; DigiKey merges parts the boards share. The pit hub
has no list while it is an off-the-shelf Pi 4 (D4 (a)).

| Board | DigiKey list | Bulk-add file | Lines | Parts | BOM estimate | List total | Team link |
| --- | --- | --- | --- | --- | --- | --- | --- |
| KartHub carrier | KartHub Carrier | `karthub-carrier/karthub-carrier-digikey-bulk-add.txt` | 45 | 88 | $190.25 | $182.34 | [open](https://www.digikey.com/en/mylists/list/CTOF4WJGNE) |
| Camera board | Camera Board | `camera-board/camera-board-digikey-bulk-add.txt` | 21 | 44 | $38.38 | $38.38 | [open](https://www.digikey.com/en/mylists/list/C1F8FN234O) |
| Dash pod | Dash Pod | `dash-pod/dash-pod-digikey-bulk-add.txt` | 3 | 3 | $27.96 | $27.96 | [open](https://www.digikey.com/en/mylists/list/ZBQ7SJOG8R) |

"BOM estimate" is the BOM's DigiKey quantity-1 prices for fitted parts with a
part number, read 2026-12-03. "List total" is what DigiKey showed for one board
when the lists were made on 2026-12-05. The carrier comes in lower because
DigiKey applies the price break for the 13 × 22 µF capacitors and prices the
BAT41 at $0.36. Most of the dash pod is not chosen yet (pending D3), so its
list holds only the three candidates the BOM names.

Each bulk-add file has one line per part, `qty,part number,reference`, ready
to paste into a list's bulk-add page. The reference names the BOM item, and
parts that appear on several lines are merged with their quantities added.
Most part numbers are DigiKey's. A few are manufacturer part numbers, because
the BOM has no DigiKey number for them yet: STM32G0B1CBU3 and LBAA0QB1SJ-296 on
the carrier, and STM32H743ZIT6 and SN75LVDS83BDGGR on the dash pod. DNP parts
go in a separate `-dnp.txt` file next to the main one, so pasting the main file
does not buy them. For now that is only the carrier's camera-link parts
(items 59, 62 and 84).

The lists live in Teddy's DigiKey account and are shared as Public, so anyone
with the link can open a read-only copy without signing in. To order, open the
link and add the list to your own cart. Edits are made from Teddy's account,
since the public link is read-only. When a board
BOM changes, rebuild its bulk-add file and update the list to match. A new list
must be shared the same way, and its link added to the table.

## Not on the BOM

The kart's own traction parts are not telemetry and are not listed: the
battery pack, main traction fuse, main kill switch, motor controller, BMS and
traction motor. KartHub only taps into that wiring. The branch fuse at the
tap, the Kelvin shunt in the pack negative lead and the fusible sense-lead
resistors at the shunt are telemetry-harness items, so they are listed in
`system-bom.csv`: the fuse (and its holder) under the KartHub feed cable
KH-1501, the resistors under the Kelvin sense cable KH-1505, and the shunt as
its own Buy line.

The laptops and the pit TV are existing equipment. The pit's 5 GHz access
point is listed because N3 (a) is drawn; a phone hotspot or campus Wi-Fi
(N3 (b) or (c)) would not be bought. The load on the 12 V accessory output is
not chosen (open question 3), so only the carrier's eFuse and connector are
listed. IR tire-temperature sensors are deferred (N4), so only the spare CAN
port is listed.

Enclosures, mounts, heatsinks and fasteners will be added once the mechanical
design starts. Cable connector housings and contacts, and the connectors
inside the boxes, will be added with the harness design and the schematics.

## Change log

| BOM rev | Date | Change |
| --- | --- | --- |
| 01 | 2026-12-02 | Skeleton from block diagram rev 2026-11-30. Replaces the earlier ESP32-S3 board BOM. |
| 01 | 2026-12-03 | Board BOMs moved beside their KiCad projects in `Hardware/<board>/`. Sub-BOM paths updated. No part changes. |
| 02 | 2026-12-03 | Draft from block diagram rev 2026-12-03 (B), with each pending decision as its recommended option. MPN, DigiKey PN, quantity-1 price and lifecycle filled for 11 locked parts; parts tied to a pending decision name their candidate in Notes. Removed the blocks that left the diagram (listed below). Added traction-tap feed, key, Kelvin shunt and sensor lines, the new carrier power, MCU, CAN, sensor-input and camera-support blocks, the STM32H743 dash, and the off-the-shelf pit hub. The pit hub board is Qty 0 and only applies under D4 (b) or (c). Cables renumbered KH-1501 to KH-1511. |
| 03 | 2026-12-03 | Camera link moved from FPD-Link III (DS90UB953 / DS90UB954) to GMSL2. The owner decided the MAX96717 serializer; the MAX96714 deserializer on the carrier follows from it. MPN, DigiKey PN, quantity-1 price and lifecycle filled for both; the MAX96714 stays DNP on the first build (N5). The camera sensor is still pending D2, drawn as a fixed-focus IMX708 (candidate Arducam B0638). The first-build bring-up kit is now the BE-IIS GMSL2 kit (N5). Design reference is the diagram SVG. Line changes listed below. |
| 04 | 2026-12-03 | Carrier part selection by the DigiKey Most Popular method (rank in each Notes cell; searches in `part-selection-rev04.md`). Filled: CM5 sockets, M.2 M-key socket, camera port 1 FPC, RJ45 magjack, USB-C, GPS U.FL, LTC4364 pass FET (250 V, per ADI Figure 10), damping and hold-up bulk, VBUS zener, both AUX bucks (TPS62933 reused) and the RTC coin-cell holder. Added the power-stage lines the diagram leaves implicit: FETs, LTC4364 sense resistor and zeners, inductors and power capacitors. Only the carrier BOM changes. Line changes listed below. |
| 05 | 2026-12-03 | Carrier part selection, batch 3 (parts that do not depend on the CM5 variant; searches in `part-selection-rev05.md`). Filled: guard buffers, 5 V sensor supply switch, GPS active-antenna bias-T, MAX96714 25 MHz crystal (still DNP). Added the coin cell, M.2 standoff, the LM5146 EVM bootstrap diode and input EMI filter, the bias-T passives and ESD diode, and the deserializer I2C repeater (DNP with the MAX96714). Only the carrier BOM changes. Line changes listed below. |
| 06 | 2026-12-03 | Camera board (KH-1210) filled for the first build, by the DigiKey Most Popular method and ADI's GMSL2 hardware design guide (searches in `part-selection-rev06.md`). Filled: FAKRA Z and camera-module connectors. Added the PoC filter, 3.3 V buck, both MAX96717 LDOs, and the capacitors and resistors around them. Only the camera board BOM changes. Line changes listed below. |

### Rev 02 line changes

Removed (item numbers are rev 01 numbers and are not reused):

- `karthub-carrier-bom.csv`: 2 input fuse (now the branch fuse at the
  traction tap, system BOM), 3 circuit breaker (now the LTC4364-2 timed
  breaker), 8 compute-rail eFuse, 20 watchdog / power-latch supervisor
  (watchdog now in the board-management MCU, latch now discrete), 22 Hall
  current sensor (D7 (a)), 23 ADC, 27 SX1262 transceiver and 28 its 915 MHz
  RF filter and matching network (D6 (a), pre-certified module).
- `camera-board-bom.csv`: 4 FPC connector to Camera Module 3 (D2 (B)).
- `dash-pod-bom.csv`: 2 TCAN4550 and 3 GW1NR-9 FPGA (D3 (a)).
- `pit-hub-bom.csv`: 2 STM32G0B1 base radio MCU, 3 SX1262, 4 RF network,
  5 antenna connector, 6 CM4 board-to-board connectors, 7 RJ45 and 8 HDMI
  (D4 (a), no custom board).
- `system-bom.csv`: Raspberry Pi CM4, Camera Module 3 Wide, Camera Module 3
  FFC cable, and the Ethernet cable from the pit hub to a laptop (laptops now
  join the AP's Wi-Fi). The HDMI cable to the pit TV moved under KH-1400 as a
  micro-HDMI to HDMI cable. The CM5 line no longer names a manufacturer,
  because Manufacturer is only filled for verified parts.

### Rev 03 line changes

The camera link moved from FPD-Link III to GMSL2. Lines that carry over keep
their item numbers, and new lines are numbered after the last rev 02 line. In
the system BOM the item number is the line position, so the bring-up kit
took over line 9 in place.

Removed (item numbers are rev 02 numbers and are not reused):

- `karthub-carrier-bom.csv`: 14 DS90UB954-Q1 deserializer, 54 9 V PoC LDO
  (now the 12 V PoC switch, item 60), 55 FPD-Link III PoC feed and filter,
  56 I2C bus switch (the CM5 now sets up the SerDes, with no MCU role) and 57
  the deserializer 1.8 V LDO.
- `camera-board-bom.csv`: 2 DS90UB953-Q1 serializer.

Changed:

- `system-bom.csv`: 9 is now the BE-IIS GMSL2 bring-up kit (dual GMSL2 HAT
  plus MAX96717 serializer board, Pending N5) in place of the Arducam IMX219
  V3Link kit. 12 is now a fixed-focus IMX708 module (Pending D2, candidate
  Arducam B0638). 31 KH-1502 now carries GMSL2 and 12 V PoC and is Pending N5
  only. Notes of 10 KH-1200, 11 KH-1210 and 13 (module cable) updated: under
  D2 option 3 a sealed ISX031 GMSL2 camera would replace KH-1210.
- `karthub-carrier-bom.csv`, Notes only: 15 FAKRA Z input (GMSL2, Pending N5
  only), 16 camera port 1 (BE-IIS kit, I2C wired like CAM/DISP 1), 19 guard
  buffers (deserializer I2C, PWDNB, PoC EN), 40 3.3 V AUX loads and 41 board
  MCU (SerDes setup removed).
- `camera-board-bom.csv`, Notes only: 1 bare PCB (TI EVM note removed), 5
  camera-module connector (IMX708 on FPC) and 6 PoC filter and local
  regulators (rails for the module and the MAX96717).

Added:

- `karthub-carrier-bom.csv` 59 to 63, all DNP on the first build under N5
  (b): MAX96714GTJ/VY+T deserializer (MPN, DigiKey PN, price and lifecycle
  filled), 12 V PoC switch, PoC filter, 25 MHz crystal and local regulators.
- `camera-board-bom.csv` 7: MAX96717GTJ/VY+T serializer (MPN, DigiKey PN,
  price and lifecycle filled). The camera board has no crystal: the MAX96717
  is strapped for RoR.

`dash-pod-bom.csv` and `pit-hub-bom.csv` are unchanged.

Changed: carrier 4 is now SMCJ58A, 5 LM5146QRGYRQ1, 6 the 5 V 6 A TPS56637RPAR,
7 the 3.3 V 3 A TPS62933DRLR (M.2 only), 9 the accessory eFuse at about 1 A,
10 the KartHub feed input (DT), 21 the INA237AIDGSR on the INA228 footprint,
24 ASM330LHBTR, 25 NEO-M9N-00B and 30 the dash DT 4-pin connector. Dash 4 is
the constant-current backlight buck and dash 6 the dash DT 4-pin connector.
Carrier 14 (DS90UB954-Q1) and the new 54 to 57 are DNP on the first build
under N5 (b). KH-1501 is now the feed from the traction tap, and KH-1503 the
dash cable with DT 4-pin connectors.

Added:

- `karthub-carrier-bom.csv` 31 to 56: LTC4364-2 surge stopper, two 100 V
  N-FETs, damping and hold-up bulk, power latch, key, Kelvin, vehicle CAN,
  spare CAN, wheel-speed and NTC connectors, VBUS R + zener, 5 V and 3.3 V AUX
  bucks, STM32G0B1 board-management MCU (D1), vehicle (N2) and dash CAN
  transceivers, dash 12 V eFuse, sensor-input supply and conditioning, GPS
  bias-T, 915 MHz LoRa module (D6), RTC backup, 9 V PoC LDO, PoC feed and
  filter, and I2C bus switch; 57 the deserializer 1.8 V LDO and 58 the
  removable vehicle-bus termination.
- `camera-board-bom.csv` 5 and 6: camera-module connector and PoC filter with
  local regulators.
- `dash-pod-bom.csv` 7 to 16: dash power-in TVS and reverse block, 5 V LDO,
  3.3 V buck, CAN transceiver, STM32H743 dash MCU, SDRAM, SN75LVDS83B, lap /
  acknowledge button and warning LED (all D3 (a)).
- `system-bom.csv`: IMX219 V3Link bring-up kit (N5), IMX462 camera module and
  its cable (D2), Wi-Fi antenna, Raspberry Pi 4, USB LoRa base radio,
  Ethernet switch, 5 GHz access point and pit cables (D4 (a), N3 (a)),
  branch fuse and holder, key switch, fusible sense-lead resistors, Kelvin
  shunt, wheel-speed sensor, NTC thermistors, and cables KH-1504 to KH-1511
  (key, Kelvin sense, vehicle CAN, wheel speed, NTC, and the GPS, LoRa and
  Wi-Fi antenna leads).

### Rev 04 line changes

Only `karthub-carrier-bom.csv` changes. Lines that carry over keep their item
numbers, and new lines are numbered after item 63. Nothing is removed.

Changed (part now chosen, with MPN, DigiKey PN, quantity-1 price and
lifecycle): 12 CM5 sockets DF40C-100DS-0.4V(51), 13 M.2 M-key socket
1-2199119-5, 16 camera port 1 FPC FH12-22S-0.5SH(55), 17 RJ45 magjack
ARJM11C7-502-AB-ER2-T, 18 USB-C receptacle USB4105-GF-A, 26 GPS U.FL
U.FL-R-SMT-1(10), 32 LTC4364 pass FET FDB33N25TM (now Qty 1; the
reverse-block FET moved to item 64), 33 damping bulk EEE-FK2A330P (Qty 2, one
also serves as the LM5146 input bulk), 34 hold-up bulk EEV-FK2A331M (Qty 3),
37 VBUS clamp zener MMSZ5267BT1G (series resistor stays generic), 39 and 40
AUX bucks TPS62933DRLR, 53 RTC coin-cell holder 3034 (coin cell chosen over a
supercap; the cell itself is not chosen). Notes only: 5 LM5146 (power stage
now in items 64 to 75, recompute R_ILIM), 7 TPS62933 (its passives), 29
915 MHz antenna connector (Pending D6, candidate U.FL-R-SMT-1(10)).

Added: 64 CSD19532Q5B (LTC4364 reverse-block FET and LM5146 low-side FET),
65 BSC146N10LS5ATMA1 (LM5146 high-side FET), 66 MMSZ5245BT1G 15 V
gate-source zeners, 67 CMZ5945B TR13 PBFREE 68 V LTC4364 VCC zener, 68
CRA2512-FZ-R010ELF 10 mohm sense resistor, 69 74439346068 6.8 uH (LM5146 and
5 V AUX), 70 744325330 3.3 uH (TPS56637), 71 74438357047 4.7 uH (M.2 3.3 V
and 3.3 V AUX), 72 C1210C225K1RACTU 2.2 uF 100 V, 73 CGA6P3X7R1E226M250AB
22 uF 25 V, 74 GRM31CR71E106KA12L 10 uF 25 V and 75 CC0603KRX7R0BB104
0.1 uF 100 V. Capacitor counts follow the TI reference designs; the schematic
sets the final counts.

The diagram labels the LTC4364 FETs "2 x 100 V N-FET"; the pass FET is now
250 V (ADI Figure 10), so that label changes at the next diagram revision.

### Rev 05 line changes

Only `karthub-carrier-bom.csv` changes. Lines that carry over keep their item
numbers, and new lines are numbered after item 75. Nothing is removed.

Changed (part now chosen, with MPN, DigiKey PN, quantity-1 price and
lifecycle): 19 guard buffers SN74LV541APWR (Qty 2), 47 5 V sensor supply
switch AP22653W6-7, 51 GPS bias-T feed AP22653W6-7 (a second one, as the
current limiter u-blox recommends), 62 MAX96714 crystal ECS-250-18-33Q-DS
(still DNP under N5). 75 0.1 uF goes from Qty 5 to 6 (one at the bias-T).
Notes only: 5 LM5146 (EVM D1 and EMI filter now items 76 to 78), 13 M.2
socket (standoff now item 79; "with standoff" dropped from the
description), 53 coin-cell holder (cell now item 83).

Added: 76 BAT41KFILM (LM5146 bootstrap diode), 77 HR2220V801R-10 and 78
ACM12V-701-2PL-TL00 (LM5146 input EMI filter, as on the EVM), 79 9774015243R
(M.2 standoff, 1.5 mm), 80 LQG15HS27NJ02D, 81 CRCW120610R0FKEAHP and 82
ESD9L5.0ST5G (GPS bias-T choke, resistor and ESD diode), 83 CR2032 (coin
cell) and 84 PCA9517ADP,118 (deserializer I2C repeater, DNP under N5).

The AP22653 RLIM resistors (100 kohm and 210 kohm), the crystal load caps
(about 33 pF C0G) and the M.2 screw are generic and get no line until the
schematic exists.

### Rev 06 line changes

Only `camera-board-bom.csv` changes. Lines that carry over keep their item
numbers, and new lines are numbered after item 7. Nothing is removed.

Changed (part now chosen, with MPN, DigiKey PN, quantity-1 price and
lifecycle): 3 FAKRA Z FA1-NZRP-PCB-8, 5 camera-module connector
FH12-22S-0.5SH(55) (still Pending D2; fits the drawn IMX708 module's 15-22
pin cable). Notes only: 1 bare PCB (the GMSL2 guide is now read), 6 PoC
filter and local regulators (points to the new lines).

Added: 8 ADL2012S-1R2M-T01, 9 ADL3225VM-150M-TL001 and 10 RC0402FR-071K5L
(PoC filter, ADI circuit T-2L-300), 11 TPS62932DRLR (3.3 V buck), 12
74438357047, 13 CGA6P3X7R1E226M250AB and 14 GRM31CR71E106KA12L (reused
carrier parts: buck inductor, output caps and 10 uF bulk), 15 TPS7A2018PDBVR
(VDD18 LDO), 16 TLV1117LV12DCYR (VDD 1.2 V LDO), 17 GCM155R71H104KE02J and
18 GRM155R71H103KA88D (0402 capacitors), 19 to 25 0402 1% resistors (SION
termination, XRES, camera I2C pull-ups, 10 kohm, buck feedback, CFG1
divider) and 26 a link ESD diode footprint (DNP, part not chosen).

The fitted parts come to about $38.38 per board at DigiKey quantity-1
prices, before the bare PCB.

## Where the format comes from

- Indented system BOM with Level, Part number, Qty, UoM and Make/Buy:
  [DAC.digital BOM examples](https://dac.digital/bill-of-materials-example-bom-types-a-template-and-how-ai-builds-one/),
  [Wikipedia: Bill of materials](https://en.wikipedia.org/wiki/Bill_of_materials),
  [BOMIST on multi-level BOMs](https://bomist.com/blog/what-is-a-multi-level-bom).
- Board BOM columns, from what assembly houses ask for in a turnkey order:
  [JLCPCB](https://jlcpcb.com/help/article/bill-of-materials-for-pcb-assembly),
  [PCBWay](https://m.pcbway.com/assembly-file-requirements.html),
  [MacroFab](https://support.macrofab.com/s/article/macrofab-required-design-files),
  [Colorado PCB Assembly](https://www.coloradopcbassembly.com/bom/).
- Item numbers, mounting type, lifecycle, approved alternates and BOM revisions
  tied to board revisions:
  [XKEMA electronics BOM guide](https://xkema.com/en/blog/how-to-create-electronics-bom/).
