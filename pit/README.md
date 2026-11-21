# Pit Wall dashboard

The race engineer's live dashboard (architecture.md section 8). A small Python
server on the pit laptop reads telemetry from the pit LoRa board over USB, and
the dashboard opens in any browser. **No internet needed.**

## Run it

You need Python 3.9 or newer and pyserial (`python3 -m pip install pyserial`).
From this `pit` folder:

```bash
python3 server.py --simulate
```

Then open http://localhost:8000.

| Command | What it does |
|---|---|
| `python3 server.py --simulate` | Fake kart, real time. Use it to try the UI with no hardware |
| `python3 server.py --simulate --sim-speed 5` | Fake kart, 5x faster, so laps and battery drain show up quickly |
| `python3 server.py --port /dev/cu.usbserial-0001` | Real pit LoRa board. Find the port with `python3 -m serial.tools.list_ports` |
| add `--share` | Teammates on the same WiFi can open `http://<laptop IP>:8000` on their phones |

Run the tests with `python3 -m unittest -v`.

## What's on the screen

The layout follows real race-engineering telemetry tools (tiled panes, distance traces,
a values list, sector timing, a status bar) and fits one 1440×900 laptop screen.
Smaller screens stack the panes and scroll.

- **Status bar (top):** Live / Stale / No signal, seconds since the last packet, packets per
  second, % lost, time of day. Freeze holds the numbers still (alerts and the link stay live).
  Sun mode is for daylight.
- **Alerts:** red for "won't finish", overheating and lost signal; orange for warnings.
- **Lap:** current lap clock, **vs your best lap**: how far ahead (−, green) or behind
  (+, red) the kart is compared with its own fastest lap at the same point on track
  (there's only one kart, so it races itself), this lap's sector times, last and fastest lap.
- **Energy:** Wh per lap (average of the last 3 full laps), laps the battery can still do,
  laps left in the race, and a verdict (On target / Tight / Won't finish).
  Change race laps and pack size right on the page.
- **Laps:** every lap with its time, sectors S1–S3 and Wh.
- **Track:** this lap colored by the IMU's acceleration: green shades when accelerating
  (brighter = harder), red shades when braking, grey when coasting. Earlier laps in grey,
  S/F, S2 and S3 marks, and the kart as a white dot.
- **G-G:** recent peak cornering and braking/accel G, latest in red.
- **Lap trace:** speed, power and pack voltage against distance into the lap. This lap (red)
  is drawn over the fastest lap (grey), with sector lines and a cursor where the kart is now.
  Where the red line sits below the grey one, the kart is slower there.
- **Channels:** every live value from the kart in one list, with Warm/Hot/Low flags.
- **Pit board:** sends a preset call and shows it the way the driver sees it, with
  Sent → On screen → Driver OK. Calls are resent every 0.5 s until they arrive (gives up after 15 s).
- **Status bar (bottom):** the last radio packet as raw hex, and how far into the lap the kart is.

Timing colors follow the motorsport convention: **purple** = fastest of the session,
**green** = faster than the lap before, **yellow** = slower. They're only used on lap and sector times.

**Sectors and the delta are estimates.** The pit works out distance by adding up wheel speed
between packets, splits each lap into three equal-distance sectors, and compares against the
fastest lap at the same distance. Once the kart times sectors with GPS lines
(architecture.md 5.4), these should come from the kart instead.

Every packet received is also saved to `logs/session-<date>-<time>.csv` (not committed to git).

## Driver view

Open http://localhost:8000/driver (or **Driver view** in the pit wall's top bar) to see what
the kart's 2.7 inch screen shows: lap, battery, lap clock, VS BEST (ahead or behind the kart's
own fastest lap at this point on track), last and best.

When the engineer sends a call, like **Rain coming**, it pops up on the driver view as soon as
it reaches the kart over the radio: the screen inverts, the text goes huge, the red LED flashes.
It stays until the driver presses **OK**, and the pit wall then shows "Driver confirmed".

- **With the simulator,** the OK button (or the space bar) is the driver's steering-wheel
  button. While a driver view is open, the pretend driver waits for you to press it;
  with no driver view open, it confirms by itself after a couple of seconds.
- **With the real kart,** the driver view is a preview of what the kart's screen should be
  showing, worked out from the radio data. The real driver confirms with the button on
  the wheel, so OK is turned off on the page.

## Team logo

The Wes Eng logo is `static/logo.png` (transparent background, made from the team's logo).
It's in the pit wall's top bar and on the driver unit's bezel, and its red (#c90000) is the
dashboard's accent color. To swap it, replace the file; an SVG saved as `static/logo.svg`
is used first if present.

## Settings

`config.json` holds the race length, pack size, and alert limits. **These are
placeholders.** Replace them with real numbers from our pack and datasheets.

## Files

| File | Purpose |
|---|---|
| `telemetry.py` | Packet byte layouts, checksum, and USB line format. Must match the kart firmware |
| `simulator.py` | Fake kart with rough physics, for testing without hardware |
| `server.py` | Reads packets, works out laps, energy and alerts, and serves the page |
| `static/` | The dashboard page (HTML, CSS, JavaScript, no libraries) |
| `test_telemetry.py` | Tests for the packet code and simulator |

## What the pit LoRa board firmware must do

The ESP32 + LoRa board in the pit just passes packets between the radio and the laptop:

- **Radio → laptop:** for every packet received, print one line: `T:` + the packet
  as hex + newline. Example: `T:0101002a...`
- **Laptop → radio:** read lines from USB. For each `M:<hex>` line, send those
  bytes to the kart in its listen window right after the next uplink.
- Baud rate **115200**. Any other lines it prints (debug messages) are ignored.

## Firmware details that must match `telemetry.py`

- Uplink is the 46-byte packet in architecture.md 7.2, little-endian.
- Checksum is **CRC-16/CCITT-FALSE** (poly 0x1021, start 0xFFFF) over every byte before
  the CRC. Test it: the CRC of the ASCII text `123456789` must be `0x29B1`.
- **`flags` byte:** bit 0 = GPS fix, bit 1 = SD logging OK, bit 2 = driver acknowledged
  the message, and **bits 4–7 = the low 4 bits of the last `msg_id` the kart received.**
  That echo is how the pit knows a message arrived. Because it's 4 bits, `msg_id` cycles 1–15.
- Driver message codes: 1 PUSH, 2 SAVE BATT, 3 PIT, 4 TEMP HIGH, 5 GOOD LAP,
  6/7/8 = losing time in sector 1/2/3, 9 RAIN (show a rain icon with it).
- When a call arrives: invert the whole screen, show the text huge with "PRESS OK", flash the
  alert LED, and keep it there until the driver presses the OK button. Then set the ack bit.
  `static/driver.html` shows exactly this, so use it as the reference for the screen code.
- `last_lap_ms` / `best_lap_ms` are 0 until the first lap is completed.
