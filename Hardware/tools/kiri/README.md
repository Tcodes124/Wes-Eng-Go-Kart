# KiRi: visual diffs of the boards

[KiRi](https://github.com/leoheck/kiri) renders a board's schematic and PCB at each git commit
and shows them side by side in the browser, with what changed highlighted. KiRi only runs on
Linux and macOS, so here it runs in a container: the official KiCad 10 image plus KiRi
(`Containerfile`). `kiri.ps1` builds the image the first time and runs it.

## Daily use

From the repo root, in PowerShell:

```powershell
.\Hardware\tools\kiri\kiri.ps1 karthub-carrier
```

Use any board folder name (`karthub-carrier`, `camera-board`, `dash-pod`, `pit-hub`). It renders
every commit that touched the board, plus uncommitted edits, then opens
`http://localhost:8080/web/index.html`. Press Ctrl+C in the terminal to stop it. Each commit
takes a few seconds to render the first time; after that it is cached in `<board>\.kiri`, which
git and Syncthing both ignore.

Anything after the board name goes to KiRi:

| Option | Does |
| --- | --- |
| `-t 5` | Only the last 5 commits |
| `-r` | Delete the old `.kiri` output and render again |
| `-l` | Render only, no viewer |
| `-h` | KiRi's full list of options |

Options for the script itself: `-NoBrowser` (print the address, don't open it) and `-Rebuild`
(rebuild the image after you change the `Containerfile`).

A board needs two versions to compare: two commits, or one commit plus uncommitted edits.

## Setting up a computer

1. Podman: `winget install -e --id Podman.CLI` (needs WSL 2; `wsl --install` first if
   `wsl --status` says it is missing).
2. Run the daily command once. It creates and starts the Podman machine if there is none, then
   builds the image (about 1 GB to download and 2.7 GB on disk, a few minutes). Docker Desktop works too, in place
   of Podman.

## Versions

- KiCad: the `KICAD_TAG` line in `Containerfile` (10.0.8). Any 10.0.x opens these boards.
- KiRi: pinned to commit `21ff94c` (2026-06-22), the first with KiCad 10 board support
  ([leoheck/kiri#142](https://github.com/leoheck/kiri/issues/142)). Change `KIRI_COMMIT` to update it.

After changing either one, run `.\Hardware\tools\kiri\kiri.ps1 -Rebuild` on each computer.

## Known quirks

- Git in the container uses `core.autocrlf=input`. With `true` (Git for Windows' default), KiRi
  gets CRLF files from old commits and its PCB layer list fills up with junk.
- Uncommitted edits show the author as "Local User".
