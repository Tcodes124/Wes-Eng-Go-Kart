// Driver display preview. Shows what the kart's screen shows, from the same live feed
// as the pit wall. A call from the pit appears only once the kart has received it
// over the radio, and stays until the driver presses OK.

const $ = (id) => document.getElementById(id);

let snap = null;
let lastEventAt = 0;
let lastPacketAt = 0;
let shownId = null;

function fmtLap(ms, decimals = 2) {
  if (!ms) return "–";
  const m = Math.floor(ms / 60000);
  const s = (ms % 60000) / 1000;
  return `${m}:${s.toFixed(decimals).padStart(3 + decimals, "0")}`;
}

function setText(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

function secondsSincePacket() {
  if (!snap || snap.since_last_rx_s === null) return null;
  return snap.since_last_rx_s + (performance.now() - lastEventAt) / 1000;
}

// The call on the kart's screen: delivered over the radio, not yet confirmed.
function activeCall() {
  const m = snap && snap.message;
  return m && m.status === "delivered" ? m : null;
}

function render() {
  if (!snap) return;
  const t = snap.latest;
  if (t) {
    setText("lap", String(t.lap));
    setText("batt", `${t.charge_pct}%`);
    setText("last", fmtLap(t.last_lap_ms));
    setText("best", fmtLap(t.best_lap_ms));
    const d = snap.timing && snap.timing.delta_ms;
    setText("gap", d == null ? "–" : `${d < 0 ? "−" : "+"}${(Math.abs(d) / 1000).toFixed(2)}`);
  }

  const call = activeCall();
  $("call").hidden = !call;
  $("normal").hidden = Boolean(call);
  $("led").className = call ? "led on blink" : "led";
  if (call) {
    setText("call-text", call.text);
    // Fit the text to the screen width: longer calls get smaller letters.
    $("call-text").style.fontSize = `${Math.min(24, 88 / (call.text.length * 0.62))}cqw`;
    $("call-icon").toggleAttribute("hidden", call.text !== "RAIN"); // SVG has no .hidden property
    if (shownId !== call.id) {
      shownId = call.id;
      setText("announce", `Pit call: ${call.text}. Press OK to confirm.`);
    }
  } else if (shownId !== null && snap.message && snap.message.status === "acknowledged") {
    setText("announce", `${snap.message.text} confirmed`);
    shownId = null;
  }

  const canPress = snap.driver_ok_here;
  $("ok").disabled = !canPress || !call;
  setText("caption", canPress
    ? "Preview of the 2.7 inch screen on the kart, running on the simulated kart. "
      + "Calls from the pit wall show up here once they reach the kart over the radio. "
      + "Press OK, or the space bar, to confirm them as the driver."
    : "Preview of what the kart's 2.7 inch screen should be showing, from the live radio data. "
      + "The real driver confirms calls with the steering-wheel button, so OK is off here.");
  tick();
}

// Lap clock runs smoothly between packets; radio status in the corner.
function tick() {
  if (!snap || !snap.latest) return;
  const secs = secondsSincePacket();
  const live = secs !== null && secs < snap.config.link_timeout_s;
  let ms = snap.latest.current_lap_ms;
  if (live && lastPacketAt) ms += performance.now() - lastPacketAt;
  setText("clock", fmtLap(ms, 1));
  setText("radio", live ? "RADIO OK" : "NO RADIO");
}

async function pressOk() {
  if ($("ok").disabled) return;
  try {
    const res = await fetch("/api/driver/ok", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  } catch (err) {
    setText("announce", `Couldn't press OK: ${err.message}`);
  }
}

$("ok").addEventListener("click", pressOk);
document.addEventListener("keydown", (e) => {
  if ((e.key === " " || e.key === "Enter") && !e.repeat && document.activeElement === document.body) {
    e.preventDefault();
    pressOk();
  }
});

const es = new EventSource("/events?role=driver");
const onData = (e) => {
  snap = JSON.parse(e.data);
  lastEventAt = performance.now();
  if (snap.new_packet) lastPacketAt = lastEventAt;
  render();
};
es.addEventListener("init", onData);
es.addEventListener("update", onData);
setInterval(tick, 100);
