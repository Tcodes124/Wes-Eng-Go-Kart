# Hardware

KiCad projects for the KartHub telemetry system, one per board, following the
KartHub functional block diagram in the repo root. All projects are KiCad 10.

```
Hardware/
  bom/                    System BOM (KH-1000) and the BOM README
  lib/                    Shared KiCad library used by every board
    KartHub.kicad_sym       Symbols
    KartHub.pretty/         Footprints
    3dmodels/               STEP models for those footprints
  karthub-carrier/        KartHub CM5 carrier (on kart)
  camera-board/           Camera serializer board (rear wing)
  dash-pod/               Dash pod board (steering column)
  pit-hub/                Pit hub board (off kart)
  tools/kiri/             KiRi visual diffs of the boards (see its README)
```

## Boards

| Folder | Board | PCBA | Bare PCB | Board BOM |
| --- | --- | --- | --- | --- |
| `karthub-carrier/` | KartHub CM5 carrier | KH-1110 | KH-1111 | `karthub-carrier-bom.csv` |
| `camera-board/` | Camera serializer board | KH-1210 | KH-1211 | `camera-board-bom.csv` |
| `dash-pod/` | Dash pod board | KH-1310 | KH-1311 | `dash-pod-bom.csv` |
| `pit-hub/` | Pit hub board | KH-1410 | KH-1411 | `pit-hub-bom.csv` |

Each board folder holds `<board>.kicad_pro`, `<board>.kicad_sch`,
`<board>.kicad_pcb`, its library tables and its PCBA BOM. The system BOM in
`bom/` points to each board BOM in its Sub-BOM column. See `bom/README.md` for
the BOM format and part numbers.

The part numbers are set once per project as text variables (`PCBA_PN` and
`PCB_PN`, on the Text Variables page of Schematic Setup or Board Setup). The title blocks use
them, and so can silkscreen text: type `${PCB_PN}` on the board.

## Starting point in each project

- One empty root schematic sheet, A4, with the title block filled in (rev A).
- An empty 4-layer board (F.Cu, In1.Cu, In2.Cu, B.Cu), 1.6 mm, KiCad's default
  stackup. No outline yet. The carrier, camera board and dash pod carry
  PCIe, Gigabit Ethernet, FPD-Link and LVDS, which need solid reference planes,
  so 4 layers is the floor. Change the stackup in Board Setup once a fab house
  is picked; the layer count is still open (see the BOM notes).
- KiCad's default design rules. Set the fab house's rules before routing.

## Shared library

Every project loads the library in `lib/` under the nickname `KartHub`, through
its own `sym-lib-table` and `fp-lib-table` (`${KIPRJMOD}/../lib/...`). Parts that
appear on more than one board, such as the CAN and FAKRA connectors, should go
in here once so mating halves stay consistent. Footprints point to their STEP
model with `${KIPRJMOD}/../lib/3dmodels/<name>.step`.

It starts with one part carried over from the old ESP32-S3 design: the
ASM330LHB IMU (`KartHub:ASM330LHBTR`, footprint
`KartHub:LGA-14_3x2.5mm_P0.5mm_LayoutBorder3x4y`, with its STEP model). The old
design itself is no longer in the repo; it is in git history at commit `7beb28e`
(`Hardware/go-kart-kicad-project/`).

Put the same fields on every symbol that the BOMs use: `Manufacturer`, `MPN`
and `DigiKey_PN`.

## Seeing what changed

`tools/kiri/kiri.ps1` shows a board's schematic and PCB across its commits, side by side in the
browser. From the repo root: `.\Hardware\tools\kiri\kiri.ps1 karthub-carrier`. Setup and
options are in `tools/kiri/README.md`.

## Working across both computers

This folder syncs between the desktop and the laptop with Syncthing. Open a
given project on one computer at a time: KiCad's lock files don't sync, so
nothing stops both machines editing the same file, and Syncthing then keeps
one copy as `.sync-conflict`. Close KiCad before switching computers.
