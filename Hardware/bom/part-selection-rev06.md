# KartHub camera board part selection, BOM rev 06

The camera serializer board (KH-1210) is the first board to build, per the
owner on 2026-12-03. Same method as `part-selection-rev04.md`: DigiKey in the
owner's desktop Chrome, filter only on hard requirements with In Stock and
Product Status = Active, sort by Most Popular, and take the highest-ranked
part that meets the datasheet. A part a datasheet or reference design names
is kept when it is still active and stocked. Prices are DigiKey quantity-1
prices, stock as shown on 2026-12-03.

Requirement sources: MAX96717 datasheet (Tables 2, 3, 11 and 12; pin
descriptions), MAX96717 EV kit datasheet 319-100949 Rev 7 (coax BOM), ADI
GMSL2 Hardware Design and Validation Guide Rev 0 (sections 3.1, 3.2, 3.5,
3.6, Tables 5 and 6), TI TPS62932/3 datasheet SLUSEA4D (Table 7-1, Table
10-2, section 10.2.2), TI TPS7A20 and TLV1117LV (SBVS160C) datasheets.

## Connectors

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | FAKRA Z coax out | Coaxial connector assemblies, SMB FAKRA and FAKRA II (292 results) | FA1-NZRP-PCB-8 (Amphenol RF), plug, right angle, through hole, Code Z, 6 GHz | 3 | 1 3FA1ENZRJ-C01ER and 2 FA1-NZSJ-C01-0 are cable jacks | FA1-NZRP-PCB-8-ND | 1,069 | 4.53 |
| 5 | Camera module (Pending D2) | Reuse of carrier item 16 (22-position FPC, rank 1 of 121) | FH12-22S-0.5SH(55) (Hirose), 22-pin 0.5 mm, Pi 5 / CM5 pinout | 1 | none. Fits the drawn module's 15-22 pin cable | HFJ122CT-ND | 16,955 | 2.57 |

## PoC filter

ADI's guide (3.5) wants a multi-inductor notch filter with no ferrite beads,
at least 1 kohm from 7 MHz to 3 GHz, lowest inductance at the coax, and
points to its Table 5 circuits. The board draws about 0.13 A typical and 0.2 A
worst case from 12 V.

Search: fixed inductors, series Murata LQW18/21/32 and TDK ADL, ADL-VM,
ADL2012, ADL32VHC, 0.4 to 50 uH, In Stock, Active (58 results), Most Popular.

| Table 5 circuit | Parts | Result |
| --- | --- | --- |
| Coilcraft C-2L-300, C-2L-500, C-4L-1000 | all need 1210POC | Not stocked at DigiKey |
| M-2L-300-01 | LQW18CNR65J00D (r11) + LQW32FT470M0HL (r5) parallel 1.5 k | Skipped: DigiKey rates LQW32FT470M0HL at 100 mA, under the 0.2 A worst case |
| M-2L-300-02 | LQW21FT1R5M0HL (r31) + LQW32FT220M0HL (r3) | Skipped: LQW32FT220M0HL rated 110 mA |
| M-2L-500-02 | LQW21FT1R0 | Not stocked |
| T-2L-600 | ADL3225VHC-150M | Not stocked |
| T-2L-300 (300 mA at 105 C) | ADL2012S-1R2M-T01 (r27) + ADL3225VM-150M-TL001 (r47) parallel 1.5 k | Picked: each part's own rating is over 300 mA |

| BOM item | Function | Pick | Rank | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- |
| 8 | Link-side inductor | ADL2012S-1R2M-T01 (TDK), 1.2 uH 0805, 550 mA, AEC-Q200 | 27 | 445-ADL2012S-1R2M-T01CT-ND | 2,096 | 0.49 |
| 9 | DC-side inductor | ADL3225VM-150M-TL001 (TDK), 15 uH 3225, 725 mA, AEC-Q200 | 47 | 445-ADL3225VM-150M-TL001CT-ND | 6,391 | 1.24 |
| 10 | Damping resistor | RC0402FR-071K5L (YAGEO), 1.5 kohm 1% 0402 | 1 | 311-1.50KLRCT-ND | 155,242 | 0.10 |

## Power

The 3.3 V rail feeds the camera module (1.1 W max), MAX96717 VDDIO and both
LDOs: about 0.4 A typical, 0.62 A worst case.

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | 12 V to 3.3 V buck | DC-DC switching regulators, step-down buck, 1 output | TPS62932DRLR (TI), 2 A, 3.8 to 30 V in, SOT-583 | 1 | none. Same pinout and datasheet as the carrier's TPS62933 | 296-TPS62932DRLRCT-ND | 42,770 | 1.52 |
| 12 | Buck inductor | Reuse of carrier item 71 | 74438357047 (Wurth), 4.7 uH, 6.4 A sat | 1 | none (Table 10-2 asks 4.7 uH) | 732-11202-1-ND | 10,344 | 1.69 |
| 13 | Buck output (x2) | Reuse of carrier item 73 | CGA6P3X7R1E226M250AB (TDK), 22 uF 25 V X7R 1210 | 3 | 1 and 2 are X5R 1206 | 445-180363-1-ND | 288,262 | 1.82 |
| 14 | 10 uF bulk (x8) | Reuse of carrier item 74 | GRM31CR71E106KA12L (Murata), 10 uF 25 V X7R 1206 | 2 | 1 is X5R 0805 | 490-6518-1-ND | 383,233 | 0.33 |
| 15 | VDD18 1.8 V LDO | LDO, positive, fixed, 1 output, 1.2 V or 1.8 V (1,929 results) | TPS7A2018PDBVR (TI), 300 mA, SOT-23-5 | 1 | none | 296-TPS7A2018PDBVRCT-ND | 21,860 | 0.37 |
| 16 | VDD 1.2 V LDO | Same search | TLV1117LV12DCYR (TI), 1 A, SOT-223 | 14 | 10 TPS7A2012PDBVR: SOT-23-5 at 187 C/W, a 91 C rise at the 232 mA max | 296-TLV1117LV12DCYRCT-ND | 3,901 | 0.59 |

Buck settings (SLUSEA4D): RT floating for 500 kHz, EN floating for on, BST
0.1 uF to SW, SS/PG 10 nF (1.45 ms; the pin must not float), feedback 31.6 k
over 10 k for 3.33 V (Table 10-2 gives 31.3 k), input 2 x 10 uF + 0.1 uF.
Output: Table 10-2 asks 40 uF effective typical, 15 uF minimum. VDD runs at
1.2 V, where the MAX96717 allows 50 mVp-p of noise against 25 at 1.0 V.
Both LDOs need 1 uF ceramic or more in and out; the 10 uF parts are used.

## 0402 capacitors and resistors

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 17 | 0.1 uF (x9) | Ceramic capacitors, 10 nF to 100 nF (13,784 results) | GCM155R71H104KE02J (Murata), 50 V X7R 0402, AEC-Q200 | 8 | 1, 3, 4, 6 are 0603 or 0805; 2 is radial. ADI asks for 0402 on the link | 490-14514-1-ND | 5,533,611 | 0.10 |
| 18 | 10 nF (x5) | Same search | GRM155R71H103KA88D (Murata), 50 V X7R 0402 | 5 | ranks 1 to 4 are other values | 490-4516-1-ND | 2,357,019 | 0.10 |
| 19 | SION termination | Chip resistors, 0402, 1%, 49.9 ohm | RC0402FR-0749R9L (YAGEO) | 1 | none | 311-49.9LRCT-ND | 1,315,058 | 0.10 |
| 20 | XRES | Same, 402 ohm (27 results) | ERJ-2RKF4020X (Panasonic) | 1 | none | P402LCT-ND | 139,467 | 0.10 |
| 21 | Camera I2C pull-ups (x2) | Same, 2.2 kohm | RC0402FR-072K2L (YAGEO) | 1 | none | 311-2.20KLRCT-ND | 592,868 | 0.10 |
| 22 | 10 kohm (x3) | Same, 10 kohm | RC0402FR-0710KL (YAGEO) | 1 | none | 311-10.0KLRCT-ND | 14,065,080 | 0.10 |
| 23 | Buck feedback top | Same, 31.6 kohm | RC0402FR-0731K6L (YAGEO) | 1 | none | YAG3115CT-ND | 1,194,603 | 0.10 |
| 24 | CFG1 top | Same, 32.4 kohm | ERJ-2RKF3242X (Panasonic), AEC-Q200 | 1 | none | P32.4KLCT-ND | 481,484 | 0.10 |
| 25 | CFG1 bottom | Same, 68.1 kohm | RC0402FR-0768K1L (YAGEO) | 1 | none | YAG3213CT-ND | 89,418 | 0.11 |

The resistor search was 0402, 1%, In Stock, Active (14,204 results), then
narrowed by resistance; the rank is the part's place among that value's
parts. Capacitor counts: 0.1 uF for the two link AC caps, one per MAX96717
supply pin (VDD18, CAP_VDD, VDD, VDDIO), buck input, BST and the PWDNB delay;
10 nF for one per supply pin and the buck soft start. The EV kit fits four
0.01 uF caps, one per supply pin. The 10 kohm parts are the buck feedback
bottom, CFG0 to GND (I2C + RoR, address 0x80) and the PWDNB pull-up.

## Still open on the camera board

- D2 (camera module) still decides the connector and whether this board is
  built at all (option 3 replaces it).
- Datasheet Table 3's CAP_VDD row and the supply-sequencing section were not
  readable online; check the CAP_VDD capacitor and the PWDNB delay (10 kohm,
  0.1 uF, about 1 ms; the part needs PWDNB low for at least 1 ms to reset)
  when drawing the schematic.
- Link ESD (item 26) is a DNP footprint; no part chosen.
