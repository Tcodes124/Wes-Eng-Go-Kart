# KartHub carrier part selection, BOM rev 05

Batch 3: carrier parts that do not depend on the CM5 variant (wireless, RAM,
eMMC), which the owner left open on 2026-12-03. Same method as
`part-selection-rev04.md`: DigiKey in the owner's desktop Chrome, filter only on
hard requirements with In Stock and Product Status = Active, sort by Most
Popular, and take the highest-ranked part that meets the datasheet. A part a
datasheet or reference design names is kept when it is still active and
stocked. Prices are DigiKey quantity-1 prices, stock as shown on 2026-12-03.

Requirement sources: Diodes AP22653 datasheet DS41186 Rev 5-2; u-blox NEO-M9N
integration manual UBX-19014286 R10 (section 4.5.2, Table 26, section 4.9.4);
CM5 datasheet (VBAT); Panasonic CR2032 datasheet; TE drawing C-2199119 rev G;
TI LM5146-Q1-EVM12V user guide (SNVU591, Table 4); TI SN74LV541A and NXP/onsemi
PCA9517A datasheets; MAX96714 datasheet Rev 3.

## Support and protection

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 47 | 5 V sensor supply switch | Power distribution switch, 1 output, high side (1,012 results) | AP22653W6-7 (Diodes), adjustable limit 125 mA to 2.67 A | 2 | 1 TPS2116 is a power mux with no limit; 3 to 6 are load switches with no limit; 8 TPS2051B is fixed at 0.7 to 1.3 A | 31-AP22653W6-7CT-ND | 134,199 | 0.43 |
| 51 | GPS bias-T current limiter | Same part as item 47 | AP22653W6-7, RLIM 210 kohm, about 125 mA | n/a | u-blox recommends active current limiting; FAULT doubles as antenna-short detect | 31-AP22653W6-7CT-ND | 134,199 | 0.43 |
| 80 | GPS bias-T choke L1 | Fixed inductor, 27 nH, 300 mA or more (177 results) | LQG15HS27NJ02D (Murata), 0402, 350 mA, SRF 1.7 GHz | 1 | none | 490-2628-1-ND | 177,686 | 0.10 |
| 81 | GPS bias-T resistor R1 | Chip resistor, 10 ohm, 0.5 to 1 W (292 results) | CRCW120610R0FKEAHP (Vishay Dale), 1206, 0.75 W, AEC-Q200 | 1 | none. 0.24 W at the 155 mA maximum limit, so not 0.25 W | 541-10.0UCT-ND | 490,750 | 0.24 |
| 82 | GPS RF ESD | TVS diode, 0.5 pF or less (686 results) | ESD9L5.0ST5G (onsemi), 5 V, 0.5 pF, SOD-923 | 2 | 1 TPD4E02B04QDQARQ1 is a 4-channel USB array. Rank 5 TPD1E01B04DPYR (0.2 pF) is the fallback; rank 6 DF2S5M4CT breaks down too close to 3.3 V | ESD9L5.0ST5GOSCT-ND | 344,865 | 0.33 |
| 19 | Guard buffers (x2) | Buffer, non-inverting, 3-state (2,130 results) | SN74LV541APWR (TI), octal, Ioff, -40 to 125 C | 16 | 7 SN74LS244N and 14 SN74HC244N are DIP with no Ioff | 296-13700-1-ND | 3,134 | 1.16 |
| 84 | Deserializer I2C repeater (DNP, N5) | 2-wire (I2C) buffer (132 results) | PCA9517ADP,118 (NXP), unpowered pins high-impedance | 2 | 1 P82B715 is a 4.5 to 12 V cable extender | 568-5926-1-ND | 6,189 | 1.43 |

The bias-T follows u-blox Table 26 (C1 100 nF, L1 27 nH, R1 10 ohm), fed from
3.3 V AUX through the AP22653 with EN from the NEO-M9N LNA_EN. C1 reuses item
75. The antenna sees about 3.1 V at 15 mA.

## Mechanical, RTC and crystal

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 83 | RTC coin cell | Non-rechargeable, coin 20.0 mm (106 results) | CR2032 (Panasonic Energy), -30 to +85 C | 1 | none. Loose BR2032 not stocked (PC-pin versions only) | 11-CR2032-ND | 2,135,703 | 0.40 |
| 79 | M.2 module standoff | Standoff, M2 x 0.4 (34 results) | 9774015243R (Wurth WA-SMSI), 1.5 mm SMT | 2 | 1 9774025243R is 2.5 mm; TE drawing puts the module about 1.5 mm up | 732-7069-1-ND | 93,265 | 1.16 |
| 62 | MAX96714 25 MHz crystal (DNP, N5) | Crystal, 25 MHz (4,256 results) | ECS-250-18-33Q-DS (ECS), 18 pF, 40 ohm, -40 to 125 C, AEC-Q200 | 17 | Kept as the crystal ADI production-tests the MAX96714 with (datasheet Note 5). Rank 1 ABM8G-25.000MHZ-18-D2Y-T is the fallback | XC2004CT-ND | 51,129 | 0.87 |

Crystal load caps: with the MAX96714's 3 pF (X1) and 1 pF (X2) pin capacitance
and about 1.5 pF of trace per side, CL = 18 pF needs about 33 pF C0G per pin.
Oscillation margin, gm / (w^2 C1 C2), is about 850 ohm against 40 ohm ESR.

## LM5146 EVM leftovers

| BOM item | Function | Search (filters) | Pick | Rank | Higher ranks skipped | DigiKey PN | Stock | $ @1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 76 | Bootstrap diode (EVM D1) | Schottky, 100 V (1,168 results) | BAT41KFILM (ST), SOD-523 | 9 | 1 to 6 are 1 A+ power Schottkys; 7 BAT46W is 150 mA; 8 BAT41ZFILM is the SOD-123 version. EVM part kept | 497-5556-1-ND | 77,013 | 0.38 |
| 77 | EMI filter bead (EVM L2) | Ferrite bead, power line, 600 ohm or more (266 results) | HR2220V801R-10 (Laird), 800 ohm, 8 A, 2220 | 11 | 9 FBMH3225HM601NT is 1210 and only 3 A. EVM part kept | 240-2433-1-ND | 174,230 | 3.22 |
| 78 | EMI filter CM choke (EVM L3) | Common-mode choke, power, 2 lines, 500 ohm or more (214 results) | ACM12V-701-2PL-TL00 (TDK), 8 A, 80 V, AEC-Q200 | 7 | 1, 3, 4, 5 other footprints; 6 ACM1211-701 is the 85 C version. EVM part kept | 445-4083-1-ND | 17,785 | 1.92 |

## Still open on the carrier

- Owner decisions: D1 (board MCU), CM5 variant (wireless, RAM, eMMC), D6
  (LoRa module), N2/N4/N5, and the motor controller / BMS / peak current
  questions that set the shunt, branch fuse rating and feed wire gauge.
- Not searched yet: DT connectors (wait on wire gauge and harness design), the
  M.2 screw, sensor conditioning (item 48), the removable CAN termination
  (item 58), the PoC switch and filter and the deserializer regulators (items
  60, 61, 63, all DNP under N5), and generic resistor and capacitor values.
