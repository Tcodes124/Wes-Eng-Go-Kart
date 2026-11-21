// Pit wall: race-engineering workspace. Receives live updates from server.py over Server-Sent Events.

const $ = (id) => document.getElementById(id);
const TRAIL_MAX = 1200;
const STALE_AFTER_S = 1.5;  // no packet for this long: "Stale" before "No signal"

// Track map acceleration steps, by the IMU's longitudinal G (negative = braking).
// Each step's upper limit and the CSS color it uses; the legend in index.html matches.
const ACCEL_STEPS = [
  [-0.45, "--acc-b3"],     // hard braking
  [-0.20, "--acc-b2"],     // braking
  [-0.05, "--acc-b1"],     // light braking
  [0.05, "--acc-0"],       // coasting
  [0.15, "--acc-a1"],      // light acceleration
  [0.25, "--acc-a2"],      // accelerating
  [Infinity, "--acc-a3"],  // hard acceleration
];

function accelColor(g, palette) {
  if (g == null) return palette["--acc-0"];
  for (const [limit, name] of ACCEL_STEPS) if (g <= limit) return palette[name];
  return palette["--acc-a3"];
}

// Trace point layout from server.py: [distance_m, lap_ms, speed_kmh, pack_a, power_kw, pack_v]
const TRACE_CHANNELS = [
  { i: 2, name: "Speed", unit: "km/h", dec: 0 },
  { i: 4, name: "Power", unit: "kW", dec: 1 },
  { i: 5, name: "Pack voltage", unit: "V", dec: 1 },
];

// Kart display codes -> button labels in plain words. The board shows the code itself.
const CALL_LABELS = {
  "PUSH": "Push", "SAVE BATT": "Save battery", "PIT": "Pit", "TEMP HIGH": "Temp high", "GOOD LAP": "Good lap",
  "RAIN": "Rain coming",
};

const ICON_PATHS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  warn: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  danger: '<path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"`
    + ` stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`;
}

const view = {
  snap: null,
  trail: [],
  gHistory: [],
  curTrace: [],
  refTrace: null,
  traceLap: null,
  lastEventAt: 0,
  lastPacketAt: 0,
  serverUp: false,
  frozen: false,
  lapsKey: "",
  linkState: "",
  controlsBuilt: false,
};

// ---------- formatting ----------

function fmtLap(ms, decimals = 3) {
  if (!ms) return "–";
  const m = Math.floor(ms / 60000);
  const s = (ms % 60000) / 1000;
  const width = decimals ? 3 + decimals : 2;
  return `${m}:${s.toFixed(decimals).padStart(width, "0")}`;
}

function fmtSector(ms) {
  return ms == null ? "–" : (ms / 1000).toFixed(3);
}

function setText(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

function setHTML(el, html) {
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function levelOf(value, warnAt, dangerAt) {
  if (value >= dangerAt) return "danger";
  if (value >= warnAt) return "warn";
  return "ok";
}

// Timing colors: purple = fastest of the session, green = faster than the lap before, yellow = slower.
function timingClass(value, fastest, previous, useYellow = true) {
  if (value == null) return "";
  if (value === fastest) return "t-fastest";
  if (previous != null && value < previous) return "t-improved";
  return useYellow && previous != null ? "t-slower" : "";
}

// Value of channel i at a distance along a trace, interpolated.
function valueAt(trace, dist, i) {
  if (!trace || trace.length < 2 || dist < trace[0][0] || dist > trace[trace.length - 1][0]) return null;
  for (let k = 1; k < trace.length; k++) {
    if (trace[k][0] >= dist) {
      const a = trace[k - 1];
      const b = trace[k];
      const f = b[0] === a[0] ? 0 : (dist - a[0]) / (b[0] - a[0]);
      return a[i] + f * (b[i] - a[i]);
    }
  }
  return null;
}

// ---------- live connection ----------

function connect() {
  const es = new EventSource("/events");
  es.addEventListener("init", (e) => {
    const snap = JSON.parse(e.data);
    view.trail = snap.trail || [];
    view.curTrace = snap.cur_trace || [];
    view.refTrace = snap.ref_trace || null;
    view.traceLap = snap.latest ? snap.latest.lap : null;
    view.lapsKey = "";
    view.serverUp = true;
    apply(snap);
  });
  es.addEventListener("update", (e) => {
    const snap = JSON.parse(e.data);
    if (view.snap && snap.session !== view.snap.session) {
      view.trail = [];
      view.gHistory = [];
      view.curTrace = [];
      view.refTrace = null;
      view.lapsKey = "";
    }
    if (snap.ref_trace) view.refTrace = snap.ref_trace;
    if (snap.latest && snap.latest.lap !== view.traceLap) {
      view.curTrace = [];
      view.traceLap = snap.latest.lap;
    }
    if (snap.trace_point) view.curTrace.push(snap.trace_point);
    if (snap.point) {
      view.trail.push(snap.point);
      if (view.trail.length > TRAIL_MAX) view.trail.shift();
    }
    if (snap.new_packet && snap.latest) {
      view.lastPacketAt = performance.now();
      view.gHistory.push([snap.latest.max_lat_g, snap.latest.max_long_g]);
      if (view.gHistory.length > 40) view.gHistory.shift();
    }
    apply(snap);
  });
  es.onopen = () => { view.serverUp = true; };
  es.onerror = () => { view.serverUp = false; renderLink(); };
}

function apply(snap) {
  view.snap = snap;
  view.lastEventAt = performance.now();
  buildControls();
  // Safety info stays live even while the display is frozen.
  renderLink();
  renderAlerts();
  renderMessages();
  setText("raw-hex", snap.raw_hex || "–");
  if (!view.frozen) renderData();
}

function renderData() {
  renderTiming();
  renderLaps();
  renderChannels();
  renderStrategy();
  drawTrack();
  drawGG();
  drawTraces();
}

// ---------- status bar ----------

function secondsSincePacket() {
  const s = view.snap;
  if (!s || s.since_last_rx_s === null) return null;
  return s.since_last_rx_s + (performance.now() - view.lastEventAt) / 1000;
}

function renderLink() {
  const s = view.snap;
  let state = "";
  let text;
  let age = "";
  if (!view.serverUp) {
    state = "bad";
    text = "Pit server offline";
  } else if (!s) {
    return;
  } else {
    const secs = secondsSincePacket();
    if (secs === null) {
      text = "Waiting for kart";
    } else if (secs > s.config.link_timeout_s) {
      state = "bad"; text = "No signal"; age = `${Math.floor(secs)} s`;
    } else if (secs > STALE_AFTER_S) {
      state = "stale"; text = "Stale"; age = `${secs.toFixed(1)} s`;
    } else {
      state = "ok"; text = "Live"; age = `${secs.toFixed(1)} s`;
    }
  }
  $("link").className = `link ${state}`;
  setText("link-text", text);
  setText("link-age", age);
  if (state !== view.linkState) {
    view.linkState = state;
    setText("link-announce", { ok: "Kart link live", stale: "Kart data stale", bad: text }[state] || text);
  }
  if (!s) return;
  const l = s.link;
  setText("link-rate", `${l.rate_hz.toFixed(1)} pkt/s`);
  setText("link-loss", `${l.loss_pct === null ? "–" : l.loss_pct}% lost`);
  setText("source", s.source === "simulator" ? "Simulated kart" : `Radio ${s.source}`);
  setText("session", `Session ${s.session}`);
  setText("lap-dist", s.timing ? `${s.timing.lap_dist_m.toFixed(0)} m into lap` : "");
}

function renderAlerts() {
  const alerts = view.snap.alerts;
  const html = alerts.length
    ? alerts.map((a) => `<div class="alert ${a.level}">${icon(a.level)}<span>${a.text}</span></div>`).join("")
    : `<div class="alert ok">${icon("check")}<span>No alerts</span></div>`;
  setHTML($("alerts"), html);
}

// ---------- timing ----------

function completeLaps() {
  return view.snap.laps.filter((l) => l.complete);
}

function bestSector(k) {
  const vals = completeLaps().map((l) => l.sectors && l.sectors[k]).filter((v) => v != null);
  return vals.length ? Math.min(...vals) : null;
}

function renderTiming() {
  const s = view.snap;
  const t = s.latest;
  if (!t) return;
  setText("lap", String(t.lap));
  setText("lap-of", ` / ${s.config.race_laps}`);

  const tm = s.timing;
  const delta = $("delta");
  if (tm && tm.delta_ms != null) {
    const d = tm.delta_ms / 1000;
    setText("delta", `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(2)}`);
    delta.className = `delta mono ${d < 0 ? "ahead" : "behind"}`;
  } else {
    setText("delta", "–");
    delta.className = "delta mono";
  }

  // This lap's sectors, colored against the session's best and the previous lap.
  const laps = completeLaps();
  const prev = laps.length ? laps[laps.length - 1] : null;
  document.querySelectorAll("#cur-sectors [data-s]").forEach((el) => {
    const k = Number(el.dataset.s);
    const v = tm ? tm.cur_sectors[k] : null;
    const best = bestSector(k);
    el.textContent = fmtSector(v);
    let cls = "";
    if (v != null) {
      if (best == null || v < best) cls = "t-fastest";
      else if (prev && prev.sectors && prev.sectors[k] != null && v < prev.sectors[k]) cls = "t-improved";
      else cls = "t-slower";
    }
    el.className = `mono ${cls}`;
  });

  const all = s.laps;
  const previous = all.length > 1 ? all[all.length - 2].time_ms : null;
  setText("last-lap", fmtLap(t.last_lap_ms));
  $("last-lap").className = `mono ${timingClass(t.last_lap_ms || null, t.best_lap_ms, previous, false)}`;
  setText("best-lap", fmtLap(t.best_lap_ms));
  $("best-lap").className = `mono ${t.best_lap_ms ? "t-fastest" : ""}`;
  setText("ref-label", tm && tm.ref ? `Fastest, lap ${tm.ref.lap}` : "Fastest lap");
  tickClock();
}

// Lap clock runs smoothly between the 4-per-second packets.
function tickClock() {
  const now = new Date();
  setText("tod", now.toTimeString().slice(0, 8));
  const s = view.snap;
  if (!s || !s.latest || view.frozen) return;
  let ms = s.latest.current_lap_ms;
  const secs = secondsSincePacket();
  if (secs !== null && secs < s.config.link_timeout_s && view.lastPacketAt) {
    ms += performance.now() - view.lastPacketAt;
  }
  setText("current-lap", fmtLap(ms, 1));
}

function renderLaps() {
  const laps = view.snap.laps;
  const key = `${view.snap.session}:${laps.length}`;
  if (key === view.lapsKey) return;
  view.lapsKey = key;
  const body = $("lap-rows");
  if (!laps.length) {
    body.innerHTML = '<tr><td colspan="6" class="dim">No laps yet</td></tr>';
    return;
  }
  const fastest = Math.min(...laps.filter((l) => l.complete).map((l) => l.time_ms).concat([Infinity]));
  const bests = [0, 1, 2].map(bestSector);
  body.innerHTML = laps.map((l, i) => {
    const prev = i > 0 ? laps[i - 1] : null;
    const timeCls = l.complete ? timingClass(l.time_ms, fastest, prev && prev.complete ? prev.time_ms : null, false) : "dim";
    const sectorCells = [0, 1, 2].map((k) => {
      const v = l.sectors ? l.sectors[k] : null;
      const p = prev && prev.sectors ? prev.sectors[k] : null;
      return `<td class="${timingClass(v, bests[k], p)}">${fmtSector(v)}</td>`;
    }).join("");
    const wh = l.complete ? l.wh.toFixed(1) : '<span class="dim">–</span>';
    return `<tr><td>${l.lap}</td><td class="${timeCls}">${fmtLap(l.time_ms)}</td>${sectorCells}<td>${wh}</td></tr>`;
  }).reverse().join("");
}

// ---------- channels and energy ----------

function renderChannels() {
  const s = view.snap;
  const t = s.latest;
  if (!t) return;
  const c = s.config;
  const temp = (v, max) => levelOf(v, max - c.temp_warn_margin_c, max);
  const chargeLvl = t.charge_pct < 15 ? "danger" : t.charge_pct < 30 ? "warn" : "ok";
  const words = { ok: "", warn: "Warm", danger: "Hot" };
  const rows = [
    ["Speed", t.speed_kmh.toFixed(1), "km/h", ""],
    ["Charge", String(t.charge_pct), "%", chargeLvl, { ok: "", warn: "Low", danger: "Critical" }[chargeLvl]],
    ["Pack voltage", t.pack_v.toFixed(2), "V", t.pack_v < c.min_pack_v ? "warn" : "", t.pack_v < c.min_pack_v ? "Low" : ""],
    ["Pack current", t.pack_a.toFixed(1), "A", ""],
    ["Power", (t.pack_v * t.pack_a / 1000).toFixed(2), "kW", ""],
    ["Battery temp", String(t.batt_temp_c), "°C", temp(t.batt_temp_c, c.batt_temp_max_c)],
    ["Motor temp", String(t.motor_temp_c), "°C", temp(t.motor_temp_c, c.motor_temp_max_c)],
    ["Controller temp", String(t.ctrl_temp_c), "°C", temp(t.ctrl_temp_c, c.ctrl_temp_max_c)],
    ["Lateral G", Math.abs(t.max_lat_g).toFixed(2), "G", ""],
    ["Long G", `${t.max_long_g >= 0 ? "+" : "−"}${Math.abs(t.max_long_g).toFixed(2)}`, "G", ""],
    ["GPS", t.gps_fix ? "Fix" : "No fix", "", t.gps_fix ? "" : "warn"],
    ["SD log", t.sd_ok ? "OK" : "Off", "", t.sd_ok ? "" : "warn"],
  ];
  setHTML($("channels"), rows.map(([name, value, unit, lvl, word]) => {
    const cls = lvl === "ok" ? "" : lvl;
    const stateWord = word !== undefined ? word : (words[lvl] || "");
    return `<tr><td class="name">${name}</td><td class="${cls}">${value}</td><td class="unit">${unit}</td>`
      + `<td class="state ${cls}">${stateWord}</td></tr>`;
  }).join(""));
}

function renderStrategy() {
  const s = view.snap;
  const st = s.strategy;
  let level = "";
  let iconName = "";
  let text;
  let sub;
  if (st.wh_per_lap === null) {
    text = "Needs one full lap";
    sub = "Energy use is measured over complete laps";
  } else if (st.margin < 0) {
    level = "danger"; iconName = "danger";
    text = "Won't finish";
    sub = `${(-st.margin).toFixed(1)} laps short at this pace`;
  } else if (st.margin < 1) {
    level = "warn"; iconName = "warn";
    text = "Tight";
    sub = `${st.margin.toFixed(1)} laps of energy to spare`;
  } else {
    level = "ok"; iconName = "check";
    text = "On target";
    sub = `${st.margin.toFixed(1)} laps of energy to spare`;
  }
  $("verdict").className = `verdict ${level}`;
  setHTML($("verdict-icon"), iconName ? icon(iconName) : "");
  setText("verdict-text", text);
  setText("verdict-sub", sub);
  setText("wh-lap", st.wh_per_lap === null ? "–" : `${st.wh_per_lap.toFixed(1)} Wh`);
  setText("laps-possible", st.laps_possible === null ? "–" : st.laps_possible.toFixed(1));
  setText("laps-left", st.laps_left === null ? "–" : String(st.laps_left));
  setText("pct-lap", st.wh_per_lap === null ? "–"
    : `${(st.wh_per_lap / s.config.pack_capacity_wh * 100).toFixed(1)}%`);
  for (const [id, key] of [["race-laps", "race_laps"], ["pack-wh", "pack_capacity_wh"]]) {
    const input = $(id);
    if (document.activeElement !== input) input.value = s.config[key];
  }
}

// ---------- pit board ----------

function buildControls() {
  if (view.controlsBuilt) return;
  view.controlsBuilt = true;
  const entries = Object.entries(view.snap.catalog).map(([code, text]) => [Number(code), text]);
  const button = (code, label, aria) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.code = String(code);
    b.textContent = label;
    if (aria) b.setAttribute("aria-label", aria);
    b.addEventListener("click", () => post("/api/message", { code }));
    return b;
  };
  $("msg-primary").replaceChildren(...entries.filter(([, t]) => !t.startsWith("SECTOR"))
    .map(([code, text]) => button(code, CALL_LABELS[text] || text)));
  $("msg-sector").replaceChildren(...entries.filter(([, t]) => t.startsWith("SECTOR"))
    .map(([code, text]) => {
      const n = text.replace("SECTOR ", "");
      return button(code, `S${n}`, `Losing time in sector ${n}`);
    }));
}

function renderMessages() {
  const m = view.snap.message;
  const pending = m && (m.status === "sending" || m.status === "delivered");
  document.querySelectorAll("#msg-primary button, #msg-sector button").forEach((b) => {
    b.classList.toggle("active", Boolean(pending && Number(b.dataset.code) === m.code));
  });
  $("board").classList.toggle("empty", !m);
  setText("board-text", m ? m.text : "—");

  const [done, current, failedStep] = !m ? [-1, -1, -1] : {
    sending: [0, 1, -1],
    delivered: [1, 2, -1],
    acknowledged: [2, -1, -1],
    failed: [0, -1, 1],
  }[m.status];
  document.querySelectorAll("#msg-steps li").forEach((li) => {
    const step = Number(li.dataset.step);
    li.className = step === failedStep ? "failed" : step <= done ? "done" : step === current ? "current" : "";
  });

  const el = $("msg-status");
  if (!m) {
    setText("msg-status", "Nothing sent yet");
    el.className = "msg-status dim";
    return;
  }
  const text = {
    sending: `Sending, try ${m.attempts}`,
    delivered: "On the driver's screen, waiting for their OK",
    acknowledged: `Driver confirmed after ${(m.acked_at - m.sent_at).toFixed(1)} s`,
    failed: "Didn't reach the kart. Send again or use the real board",
  }[m.status];
  setText("msg-status", text);
  el.className = `msg-status ${m.status === "acknowledged" ? "ok" : m.status === "failed" ? "danger" : "dim"}`;
}

// ---------- drawing ----------

function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  return { ctx, w: rect.width, h: rect.height };
}

function emptyNote(ctx, text) {
  ctx.fillStyle = cssVar("--text-3");
  ctx.font = `12px ${cssVar("--font-ui")}`;
  ctx.fillText(text, 12, 22);
}

// Stacked strips against distance: this lap in red over the fastest lap in grey,
// sector lines, and a cursor where the kart is now.
function drawTraces() {
  const { ctx, w, h } = fitCanvas($("traces"));
  const cur = view.curTrace;
  const ref = view.refTrace;
  if ((!cur || cur.length < 2) && !ref) { emptyNote(ctx, "Waiting for data"); return; }

  const tm = view.snap.timing;
  const length = (tm && tm.ref && tm.ref.length_m)
    || Math.max(cur.length ? cur[cur.length - 1][0] : 0, ref ? ref[ref.length - 1][0] : 0, 1);
  const left = 48;
  const right = 12;
  const top = 6;
  const axis = 32; // two rows under the strips: sector names, then distance
  const gap = 8;
  const n = TRACE_CHANNELS.length;
  const labelH = 18; // each strip gets a label row above its plot
  const stripH = (h - top - axis - gap * (n - 1) - labelH * n) / n;
  const xOf = (d) => left + (Math.min(d, length) / length) * (w - left - right);
  const mono11 = `11px ${cssVar("--font-mono")}`;
  const ui12 = `12px ${cssVar("--font-ui")}`;
  const colors = {
    grid: cssVar("--chart-grid"), t3: cssVar("--text-3"), t2: cssVar("--text-2"), text: cssVar("--text"),
    ref: cssVar("--ref"), cur: cssVar("--accent"), line: cssVar("--line"),
  };
  const cursorDist = cur.length ? cur[cur.length - 1][0] : null;

  TRACE_CHANNELS.forEach((ch, si) => {
    const labelY = top + si * (stripH + gap + labelH) + 12;
    const y0 = labelY + labelH - 12;
    const vals = [];
    for (const tr of [cur, ref]) if (tr) for (const p of tr) vals.push(p[ch.i]);
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    if (!isFinite(lo)) { lo = 0; hi = 1; }
    const span = Math.max(hi - lo, ch.i === 2 ? 10 : 1);
    lo -= span * 0.08;
    hi = lo + span * 1.16;
    const yOf = (v) => y0 + stripH - ((v - lo) / (hi - lo)) * stripH;

    // Frame and grid
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (const f of [0, 0.5, 1]) {
      const y = Math.round(y0 + stripH * f) + 0.5;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w - right, y); ctx.stroke();
    }
    ctx.fillStyle = colors.t3;
    ctx.font = mono11;
    ctx.textAlign = "right";
    ctx.fillText(hi.toFixed(ch.dec), left - 6, y0 + 10);
    ctx.fillText(lo.toFixed(ch.dec), left - 6, y0 + stripH);
    ctx.textAlign = "left";

    // Sector boundaries
    ctx.setLineDash([3, 4]);
    for (const f of [1 / 3, 2 / 3]) {
      const x = Math.round(xOf(length * f)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + stripH); ctx.stroke();
    }
    ctx.setLineDash([]);

    const line = (tr, color, width, alpha) => {
      if (!tr || tr.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.lineJoin = "round";
      ctx.beginPath();
      tr.forEach((p, k) => {
        const x = xOf(p[0]);
        const y = yOf(p[ch.i]);
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    line(ref, colors.ref, 1.25, 0.8);
    line(cur, colors.cur, 1.75, 1);

    // Channel name, value now, and the reference value at the same spot
    ctx.font = ui12;
    ctx.fillStyle = colors.t2;
    ctx.fillText(ch.name, left, labelY);
    let x = left + ctx.measureText(ch.name).width + 10;
    if (cursorDist != null) {
      const now = cur[cur.length - 1][ch.i];
      ctx.font = `12px ${cssVar("--font-mono")}`;
      ctx.fillStyle = colors.cur;
      const nowText = `${now.toFixed(ch.dec)} ${ch.unit}`;
      ctx.fillText(nowText, x, labelY);
      x += ctx.measureText(nowText).width + 10;
      const rv = valueAt(ref, cursorDist, ch.i);
      if (rv != null) {
        ctx.fillStyle = colors.ref;
        ctx.fillText(`ref ${rv.toFixed(ch.dec)}`, x, labelY);
      }
    }
  });

  // Cursor at the kart's current distance
  if (cursorDist != null) {
    const x = Math.round(xOf(cursorDist)) + 0.5;
    ctx.strokeStyle = colors.t2;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, h - axis); ctx.stroke();
  }

  // Sector names, then the distance axis
  ctx.font = mono11;
  ctx.textAlign = "center";
  ctx.fillStyle = colors.t2;
  ["S1", "S2", "S3"].forEach((label, k) => {
    ctx.fillText(label, xOf(length * (k + 0.5) / 3), h - axis + 14);
  });
  ctx.fillStyle = colors.t3;
  const step = length > 1200 ? 200 : 100;
  for (let d = 0; d <= length; d += step) {
    ctx.textAlign = d === 0 ? "left" : "center";
    ctx.fillText(`${d}`, xOf(d), h - 4);
  }
  ctx.textAlign = "right";
  ctx.fillText("m", w - right, h - 4);
  ctx.textAlign = "left";
}

// GPS map: earlier laps grey, this lap colored by acceleration, sector starts marked,
// the kart as a white dot.
function drawTrack() {
  const { ctx, w, h } = fitCanvas($("track"));
  const pts = view.trail;
  if (pts.length < 2) { emptyNote(ctx, "Waiting for GPS"); return; }
  const lat0 = pts[0][0];
  const lon0 = pts[0][1];
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180);
  const xy = pts.map((p) => [(p[1] - lon0) * kx, (p[0] - lat0) * 111320]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of xy) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const pad = 28;
  const scale = Math.min((w - 2 * pad) / Math.max(maxX - minX, 1), (h - 2 * pad) / Math.max(maxY - minY, 1));
  const offX = (w - (maxX - minX) * scale) / 2;
  const offY = (h - (maxY - minY) * scale) / 2;
  const px = ([x, y]) => [offX + (x - minX) * scale, h - (offY + (y - minY) * scale)];
  const currentLap = view.snap.latest ? view.snap.latest.lap : pts[pts.length - 1][3];

  const trace = (from, to, color, width, alpha) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = from; i < to; i++) {
      const jump = i > from && Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]) > 50;
      const [x, y] = px(xy[i]);
      if (i === from || jump) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  let firstOfLap = pts.findIndex((p) => p[3] === currentLap);
  if (firstOfLap < 0) firstOfLap = pts.length;
  if (firstOfLap > 1) trace(0, Math.min(firstOfLap + 1, pts.length), cssVar("--text-3"), 2, 0.3);

  // This lap, one segment at a time, each in the color of its acceleration step.
  const palette = Object.fromEntries(ACCEL_STEPS.map(([, name]) => [name, cssVar(name)]));
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = firstOfLap + 1; i < pts.length; i++) {
    if (Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]) > 50) continue;  // GPS jump
    const [x1, y1] = px(xy[i - 1]);
    const [x2, y2] = px(xy[i]);
    ctx.strokeStyle = accelColor(pts[i][4], palette);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Sector starts, placed by distance along the last complete lap in the trail.
  const lapPts = [];
  for (let i = 0; i < pts.length; i++) if (pts[i][3] === currentLap - 1) lapPts.push(i);
  if (lapPts.length > 10) {
    const cum = [0];
    for (let k = 1; k < lapPts.length; k++) {
      const a = xy[lapPts[k - 1]];
      const b = xy[lapPts[k]];
      cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = cum[cum.length - 1];
    const marks = [["S/F", 0], ["S2", total / 3], ["S3", 2 * total / 3]];
    ctx.font = `11px ${cssVar("--font-mono")}`;
    for (const [label, d] of marks) {
      const k = Math.max(1, cum.findIndex((c) => c >= d));
      const [ax, ay] = px(xy[lapPts[k - 1]]);
      const [bx, by] = px(xy[lapPts[Math.min(k, lapPts.length - 1)]]);
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const ux = -(by - ay) / len;
      const uy = (bx - ax) / len;
      ctx.strokeStyle = cssVar("--text");
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax - ux * 8, ay - uy * 8);
      ctx.lineTo(ax + ux * 8, ay + uy * 8);
      ctx.stroke();
      ctx.fillStyle = cssVar("--text-2");
      const lx = Math.max(2, Math.min(w - 30, ax + ux * 14 - 8));
      const ly = Math.max(12, Math.min(h - 4, ay + uy * 14 + 4));
      ctx.fillText(label, lx, ly);
    }
  }

  // The kart: white with a dark ring, so it never reads as a braking zone.
  const [cx, cy] = px(xy[xy.length - 1]);
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = cssVar("--text");
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = cssVar("--panel");
  ctx.stroke();
}

function drawGG() {
  const { ctx, w, h } = fitCanvas($("gg"));
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) / 2 - 18;
  const perG = r / 1.5;
  ctx.strokeStyle = cssVar("--chart-grid");
  ctx.lineWidth = 1;
  for (const g of [0.5, 1.0, 1.5]) {
    ctx.beginPath();
    ctx.arc(cx, cy, g * perG, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.stroke();
  ctx.fillStyle = cssVar("--text-3");
  ctx.font = `11px ${cssVar("--font-mono")}`;
  ctx.textAlign = "center";
  ctx.fillText("accel", cx, cy - r - 6);
  ctx.fillText("brake", cx, cy + r + 13);
  ctx.textAlign = "left";
  ctx.fillText("1.5G", cx + r * 0.72 + 2, cy - r * 0.72);

  view.gHistory.forEach(([lat, long], i) => {
    const last = i === view.gHistory.length - 1;
    ctx.globalAlpha = last ? 1 : 0.15 + 0.45 * (i / view.gHistory.length);
    ctx.beginPath();
    ctx.arc(cx - lat * perG, cy - long * perG, last ? 5 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = last ? cssVar("--accent") : cssVar("--text-3");
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

// ---------- actions ----------

async function post(url, body) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  } catch (err) {
    alert(`Couldn't reach the pit server: ${err.message}`);
  }
}

$("race-laps").addEventListener("change", (e) => post("/api/config", { race_laps: Number(e.target.value) }));
$("pack-wh").addEventListener("change", (e) => post("/api/config", { pack_capacity_wh: Number(e.target.value) }));

function setFrozen(frozen) {
  view.frozen = frozen;
  const b = $("freeze");
  b.setAttribute("aria-pressed", String(frozen));
  b.innerHTML = frozen ? `${icon("play")}<span>Resume</span>` : `${icon("pause")}<span>Freeze</span>`;
  b.setAttribute("aria-label", frozen ? "Resume live display" : "Freeze display");
  b.title = b.getAttribute("aria-label");
  $("frozen-chip").hidden = !frozen;
  if (!frozen && view.snap) renderData();
}
$("freeze").addEventListener("click", () => setFrozen(!view.frozen));

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const b = $("theme-toggle");
  b.innerHTML = theme === "sun" ? `${icon("moon")}<span>Dark</span>` : `${icon("sun")}<span>Sun</span>`;
  b.setAttribute("aria-label", theme === "sun" ? "Switch to dark mode" : "Switch to Sun mode, high contrast for daylight");
  b.title = b.getAttribute("aria-label");
  try { localStorage.setItem("pit-theme", theme); } catch (e) { /* private mode */ }
  if (view.snap) { drawTrack(); drawGG(); drawTraces(); }
}
$("theme-toggle").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "sun" ? "dark" : "sun");
});

// Use the team logo file when it's in the static folder, else keep the text wordmark.
async function loadLogo() {
  try {
    const { url } = await (await fetch("/api/logo")).json();
    if (!url) return;
    const img = new Image();
    img.alt = "Wes Engg";
    img.onload = () => $("logo").replaceChildren(img);
    img.src = url;
  } catch (e) { /* keep the text wordmark */ }
}

let savedTheme = "dark";
try { savedTheme = localStorage.getItem("pit-theme") || "dark"; } catch (e) { /* private mode */ }
setTheme(savedTheme);
setFrozen(false);
loadLogo();

window.addEventListener("resize", () => { if (view.snap && !view.frozen) { drawTrack(); drawGG(); drawTraces(); } });
setInterval(() => { tickClock(); renderLink(); }, 100);

connect();
