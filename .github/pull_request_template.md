<!--
Thanks for opening a pull request! Fill in the parts below.
Delete any line or section that doesn't apply. The steps are in Wes-Eng-Git-card.pdf in the top folder.
Text between these arrow markers is hidden on GitHub; you can leave it or delete it.
-->

## What this changes

<!-- One or two sentences. Example: "Adds the CAN transceiver to the dash pod schematic and BOM." -->

## Why

<!-- The reason, or the issue it closes. Example: "Closes #12" closes that issue when this merges. -->

## Area

- [ ] Hardware (board: )
- [ ] Shared KiCad library (`Hardware/lib/`)
- [ ] BOM
- [ ] Firmware
- [ ] Software / pit dashboard
- [ ] Docs

## Checklist

- [ ] My branch started from the latest `main`
- [ ] I only committed files I meant to change
- [ ] The title says what this does, not "update" or "test"

**KiCad changes**

- [ ] I own this board / sheet, or Teddy agreed I could edit it
- [ ] ERC run: __ errors, __ warnings
- [ ] DRC run (board changes only): __ errors, __ warnings
- [ ] New parts have `Manufacturer`, `MPN` and `DigiKey_PN`, and the board BOM is updated
- [ ] No `.kicad_prl`, `-backups`, `fp-info-cache`, `.lck` or autosave files
- [ ] Screenshot or KiRi diff below

**Firmware / software changes**

- [ ] It builds
- [ ] Tested on: hardware / simulator / not tested yet (say why)
- [ ] No passwords, keys or tokens in the code

## Screenshots or notes for the reviewer

<!-- Drag images straight into this box. Point out anything you are unsure about. -->
