# KartHub carrier part selection, BOM rev 04

Searches run on DigiKey on 2026-12-03 in the owner's desktop Chrome. Method,
per the owner: filter only on hard requirements, always with In Stock and
Product Status = Active, sort by Most Popular, and take the highest-ranked
part that meets the datasheet requirements. Rank is the position in that
sorted list. Where a datasheet or reference design names a part, it is noted;
a named part that is obsolete or out of stock falls back to the Most Popular
pick. Prices are DigiKey quantity-1 prices, stock as shown that day.

Requirement sources: LTC4364 datasheet Rev B (Figure 10, 48 V hot swap with
OV regulation at 72 V), TI LM5146-Q1-EVM12V user guide (SNVU591, BOM),
TPS62933 datasheet (Table 10-2), TPS56637 datasheet (SLVSEG1A, Table 4), CM5
datasheet, CM5 IO board rev 2 design files.

## Power path

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 32 | LTC4364 pass FET M1 | Datasheet pick, not ranked | FDB33N25TM (onsemi), 250 V D2PAK planar | n/a | Trench parts at the top of the 100 V list are not SOA-rated for linear mode; ADI Figure 10 names FDB33N25 | FDB33N25TMCT-ND | 20,562 | 3.57 |
| 64 | LTC4364 reverse-block FET M2, LM5146 low side | MOSFET N-ch, Vdss 100 V (1,448 results) | CSD19532Q5B (TI), 4.9 mohm, 5 x 6 mm | 17 | 9 CSD19537Q3 (3 x 3 mm), 12 IPT015N10N5 (TOLL). ADI M2 FDB3632: 0 stock, 78 weeks. EVM Q2 NVMFS6B14NLT1G: obsolete | 296-37478-1-ND | 25,342 | 3.56 |
| 65 | LM5146 high side | Same search | BSC146N10LS5ATMA1 (Infineon), 14.6 mohm, Qg 10 nC | 19 | 17 CSD19532Q5B: 62 nC gate charge, about 0.5 W extra switching loss at 60 V in, 400 kHz | 448-BSC146N10LS5ATMA1CT-ND | 16,497 | 2.27 |
| 66 | Gate-source zeners x2 | Zener, Vz 15 V (444 results) | MMSZ5245BT1G (onsemi), SOD-123 | 2 | 1 1N4744A (through-hole). ADI names DDZ9702T (rank 13) | MMSZ5245BT1GOSCT-ND | 33,549 | 0.17 |
| 37 | INA237 VBUS clamp | Zener, Vz 68 to 75 V (247 results) | MMSZ5267BT1G (onsemi), 75 V SOD-123 | 1 | none | MMSZ5267BT1GOSCT-ND | 53,441 | 0.17 |
| 67 | LTC4364 VCC zener | Same search | CMZ5945B TR13 PBFREE (Central), 68 V SMA | 2 | rank 1 is 75 V; ADI Figure 10 names this part | 1514-CMZ5945BTR13PBFREECT-ND | 13,557 | 0.76 |
| 68 | LTC4364 sense resistor | Chip resistor, 10 mohm (586 results) | CRA2512-FZ-R010ELF (Bourns), 3 W 2512 | 1 | none | CRA2512-FZ-R010ELFCT-ND | 289,483 | 0.55 |
| 33 | Damping bulk + LM5146 input bulk (x2) | Aluminium, 33 uF, 100 V | EEE-FK2A330P (Panasonic), SMD, AEC-Q200 | 1 | none; also the EVM part | PCE3846CT-ND | 25,802 | 1.25 |
| 34 | Hold-up bulk (x3) | Aluminium, 330 uF, 100 V (58 results) | EEV-FK2A331M (Panasonic), SMD 18 x 17 mm | 1 | none | PCE3505CT-ND | 16,424 | 3.07 |

## Buck converters

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 39, 40 | 5 V AUX and 3.3 V AUX bucks | Reuse of item 7 | TPS62933DRLR (TI) | n/a | Fed from 12 V; datasheet Table 10-2 values | 296-TPS62933DRLRCT-ND | (rev 03) | 1.70 |
| 69 | 6.8 uH: LM5146, 5 V AUX (x2) | Fixed inductor, 6.8 uH, rating 6 A or more (338 results) | 74439346068 (Wurth WE-XHMI), 11.3 A sat | 1 | none; EVM SPM10065VT-6R8M-D is rank 8 | 732-10705-1-ND | 4,553 | 4.05 |
| 70 | 3.3 uH: TPS56637 5 V 6 A | Fixed inductor, 3.3 uH, rating 7 A or more | 744325330 (Wurth WE-HCI), 15 A sat | 1 | none; TI example IHLP3232DZER3R3M11 is rank 6 | 732-1169-1-ND | 5,488 | 4.27 |
| 71 | 4.7 uH: M.2 3.3 V, 3.3 V AUX (x2) | Fixed inductor, 4.7 uH, rating 4 A or more | 74438357047 (Wurth WE-MAPI), 6.4 A sat, 44 mohm | 1 | none; rank 3 744311470 (19.5 mohm) is the fallback if the 3 A rail runs hot | 732-11202-1-ND | 10,344 | 1.69 |
| 72 | LM5146 input caps (x5) | MLCC, 2.2 uF, 100 V | C1210C225K1RACTU (KEMET), X7R 1210 | 2 | 1 CL31B225KCHSNNE is 1206; EVM layout is 1210 | 399-C1210C225K1RACTUCT-ND | 271,707 | 1.09 |
| 73 | Buck output caps (x13) | MLCC, 22 uF, 25 V | CGA6P3X7R1E226M250AB (TDK), X7R 1210, AEC-Q200 | 3 | 1 and 2 are X5R 1206. This is the EVM's named alternate | 445-180363-1-ND | 288,262 | 1.82 |
| 74 | 12 V-fed buck input caps (x8) | MLCC, 10 uF, 25 V | GRM31CR71E106KA12L (Murata), X7R 1206 | 2 | 1 GRM21BR61E106KA73L is X5R 0805 | 490-6518-1-ND | 383,233 | 0.33 |
| 75 | HF decoupling (x5) | MLCC, 0.1 uF, 100 V (551 results) | CC0603KRX7R0BB104 (YAGEO), X7R 0603 | 1 | none | 311-1523-1-ND | 582,416 | 0.24 |

X5R parts are skipped because X5R is rated to 85 C and loses most of its
capacitance at DC bias; the carrier sits in a closed box on the kart.

## Connectors and support

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 12 | CM5 board-to-board (x2) | Mezzanine, 100 positions, 0.40 mm (22 results) | DF40C-100DS-0.4V(51) (Hirose), 1.5 mm stack | 1 | none. CM5 datasheet names Amphenol 10164227-1001A1RLF (rank 2, 270 in stock) | H11615CT-ND | 159,410 | 2.39 |
| 13 | M.2 M-key socket | Edgeboard, M.2 (NGFF) (101 results) | 1-2199119-5 (TE), Key M, 3.2 mm | 4 | 1 2199230-4 is Key E; 2 1-2199230-5 key unconfirmed, 177 in stock; 3 no stock | A115902CT-ND | 12,269 | 2.15 |
| 16 | Camera port 1, 22-pin FPC | FFC/FPC, 22 positions (121 results) | FH12-22S-0.5SH(55) (Hirose), bottom contacts | 1 | none; also the CM5 IO board part | HFJ122CT-ND | 16,955 | 2.57 |
| 17 | RJ45 magjack, Gigabit | RJ45 with magnetics, 1 port, 10/100/1000 (209 results) | ARJM11C7-502-AB-ER2-T (Abracon), -40 to 85 C | 4 | 1 L829-1J1T-43 and 2 RJMG201K21120FR are 0 to 70 C; 3 74981104402 is vertical | 535-ARJM11C7-502-AB-ER2-TCT-ND | 7,459 | 4.15 |
| 18 | USB flashing and debug | USB-C receptacle, USB 2.0 (300 results) | USB4105-GF-A (GCT) | 1 | none | 2073-USB4105-GF-ACT-ND | 296,614 | 0.80 |
| 26 (29) | GPS antenna (LoRa waits on D6) | RF connector, U.FL styles (36 results) | U.FL-R-SMT-1(10) (Hirose) | 1 | none | H11891CT-ND | 440,426 | 1.67 |
| 53 | RTC coin-cell holder | Battery holder, coin 20.0 mm (234 results) | 3034 (Keystone), SMD retainer | 3 | 1 Keystone 103 and 2 MPD BS-7 are through-hole. Also the CM5 IO board part | 36-3034-ND | 61,938 | 0.48 |

## Still open on the carrier

- Owner decisions: D1 (board MCU), CM5 variant (wireless, RAM, eMMC), D6
  (LoRa module), N2/N4/N5, and the motor controller / BMS / peak current
  questions that set the shunt, branch fuse rating and feed wire gauge.
- Not searched yet: DT connectors (wait on wire gauge and harness design),
  M.2 standoff, the coin cell itself (CR2032 or BR2032), GPS bias-T, guard
  buffers, 5 V sensor-supply switch, sensor conditioning, LM5146 EMI filter
  and BAT41KFILM, and the MAX96714 crystal (DNP under N5).
