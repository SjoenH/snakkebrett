// Child view (?vis=dag) and infoboard / TV view (?vis=tavle) of the day schedule.
// Calm: only a short fade, no sound unless the adult turns it on, no rewards or scores.
import { speak, speakSymbol } from "./speech.js";
import { DAGER, dagForDt, getDt, loadStatus, saveStatus, naaIndex, timerFrac, tick, untick, canTick, addDays, isoDate, emptyDt } from "./dagtavle-store.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const MAANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const C = 2 * Math.PI * 25;

// In-memory example day for screenshots (?demo=1). Never saved.
async function demoModel() {
  const ex = await (await fetch("data/eksempeluke.json")).json();
  const dt = emptyDt();
  const steps = ex.ukedag.map((s, i) => Object.assign({ id: "d" + i }, s));
  steps[2].min = 20;
  steps[3].endret = true;
  const now = new Date();
  const k = DAGER[(now.getDay() + 6) % 7].k;
  dt.maler[k] = steps;
  const iso = isoDate(now);
  const map = { [iso]: { done: ["d0", "d1"], startet: { d2: Date.now() - 8 * 60000 }, sist: 0 } };
  return { dt, map, save: async () => {} };
}

export async function openDag(app, { mode = "dag", demo = false, onClose } = {}) {
  const root = $("dagvis");
  const model = demo ? await demoModel() : { dt: await getDt(), map: await loadStatus(), save: saveStatus };
  const { dt, map } = model;
  const tv = mode === "tavle";
  let sig = "", timer = null, lastTap = new Map(), beeped = new Set(), lock = null, idleT = null;
  root.hidden = false;
  document.body.classList.toggle("tvmode", tv);
  document.body.classList.add("dagopen");

  const sym = (id) => app.vocab.symbols[id];
  const card = (s, cls, extra = "") => {
    const y = sym(s.sym);
    if (!y) return "";
    const longest = Math.max(4, ...String(y.label).split(/\s+/).map((w) => w.length)); // small cards shrink long words to fit, see dagtavle.css
    const clock = tv && dt.innst.visTid && s.start ? `<small class="tid">${esc(s.start)}</small>` : "";
    return `<button type="button" class="dcard ${y.cls} ${cls}" data-sid="${esc(s.id)}" data-sym="${esc(s.sym)}">
      <img alt="" src="${esc(y.img)}"><span class="dl" style="--n:${longest}">${esc(y.label)}</span>${clock}
      ${s.endret ? (sym("endring") ? `<img class="endr" alt="endring" src="${esc(sym("endring").img)}">` : `<span class="endr txt" title="endring">⇄</span>`) : ""}${extra}</button>`;
  };
  const disc = (frac) => `<svg class="disc" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#e4dfd3"/>
    <circle class="sector" cx="50" cy="50" r="25" fill="none" stroke="#e0403a" stroke-width="50" stroke-dasharray="${(frac * C).toFixed(2)} ${C.toFixed(2)}"
      transform="rotate(${(-90 + (1 - frac) * 360).toFixed(1)} 50 50)"/></svg>`;

  function state() {
    const now = new Date();
    const day = dagForDt(dt, now);
    const st = map[day.iso] || { done: [], startet: {} };
    st.startet = st.startet || {};
    const idx = naaIndex(day.steps, st, now, dt.innst.autoFolgTid);
    return { now, day, st, idx };
  }
  function fracOf(S) {
    const cur = S.day.steps[S.idx];
    if (!cur || !cur.min) return null;
    if (!S.st.startet[cur.id]) { S.st.startet[cur.id] = Date.now(); map[S.day.iso] = S.st; model.save(); }
    return timerFrac(cur, S.st.startet[cur.id], Date.now());
  }
  const ready = () => !tv || dt.innst.kanKrysse;

  function render() {
    const S = state();
    const { day, st, idx } = S;
    const frac = fracOf(S);
    sig = [day.iso, idx, st.done.join(","), day.steps.map((s) => s.id + (s.endret ? "!" : "")).join(","), dt.innst.visTid, dt.innst.kanKrysse].join("|");
    const steps = day.steps;
    const done = steps.filter((s) => st.done.includes(s.id) && steps.indexOf(s) !== idx);
    const later = steps.filter((s, i) => i > idx + 1 && !st.done.includes(s.id));
    const nxt = idx >= 0 ? steps.find((s, i) => i > idx && !st.done.includes(s.id)) : null;
    const cur = idx >= 0 ? steps[idx] : null;
    const control = (cur && ready()) ? `<button type="button" class="dtick" aria-label="Ferdig">${sym("ferdig") ? `<img alt="" src="${esc(sym("ferdig").img)}">` : ""}<span>✓</span></button>` : "";
    const timerHtml = frac !== null ? `<div class="dtimer ${frac === 0 ? "zero" : ""}">${disc(frac)}</div>` : "";
    const hint = frac === 0 ? `<span class="ferdigq">ferdig?</span>` : "";
    let tomorrow = "";
    if (!cur && dt.innst.visImorgen) {
      const t = dagForDt(dt, addDays(S.now, 1)).steps.slice(0, 3);
      if (t.length) tomorrow = `<div class="dimorgen"><b>I morgen</b>${t.map((s) => card(s, "sm faint")).join("")}</div>`;
    }
    const head = tv ? `<header class="dhead"><b>${DAGER[(S.now.getDay() + 6) % 7].navn}</b> ${S.now.getDate()}. ${MAANEDER[S.now.getMonth()]}</header>` : "";
    const band = tv ? `<div class="dband" style="background:${DAGER[(S.now.getDay() + 6) % 7].farge}"></div>` : "";
    const back = !tv ? `<button type="button" class="dback" aria-label="Tilbake">${sym("tilbake") ? `<img alt="" src="${esc(sym("tilbake").img)}">` : "←"}<span>tilbake</span></button>` : "";
    const adultBar = app.adult ? `<div class="dadult">${!tv ? "" : ""}<button type="button" id="d-undo">Angre</button>${tv ? `<button type="button" id="d-full">Fullskjerm</button>` : ""}</div>` : "";
    const body = steps.length ? (tv ? `
      <div class="tvmain">
        <div class="tvnow">${cur ? card(cur, "cur", hint) + timerHtml + control : `<p class="dmsg">Ferdig for i dag</p>`}</div>
        ${nxt ? `<div class="tvnext"><span class="sa">så</span>${card(nxt, "nxt")}</div>` : ""}
      </div>
      <div class="tvrest">${steps.map((s, i) => card(s, "sm" + (st.done.includes(s.id) ? " done" : "") + (i === idx ? " here" : ""))).join("")}</div>
      ${tomorrow}`
      : `<div class="drow">
        ${done.length ? `<div class="dferdig"><span class="cap">Ferdig</span><div class="dfl">${done.map((s) => card(s, "sm done")).join("")}</div></div>` : ""}
        ${cur ? `<div class="dcur">${card(cur, "cur", hint)}<div class="dctl">${timerHtml}${control}</div></div>` : ""}
        ${nxt ? `<div class="dnext"><span class="sa">så</span>${card(nxt, "nxt")}</div>` : ""}
        ${later.length ? `<div class="dlater">${later.map((s) => card(s, "sm")).join("")}</div>` : ""}
        ${!cur ? `<p class="dmsg">Ferdig for i dag</p>` : ""}
      </div>${tomorrow}`)
      : `<p class="dmsg">Ingen plan i dag.</p>`;
    root.innerHTML = `<div class="dag ${tv ? "tv" : ""}">${band}${back}${head}${adultBar}${body}</div>`;
    wire(S, cur);
  }

  function wire(S, cur) {
    const { day } = S;
    const say = (el) => {
      const s = S.day.steps.find((x) => x.id === el.dataset.sid);
      if (!s) return;
      const y = sym(s.sym);
      if (s === cur) { if (y.audio) speakSymbol(y); else speak("Nå: " + y.label); } else speakSymbol(y);
    };
    root.querySelectorAll(".dcard").forEach((el) => el.addEventListener("click", () => {
      const k = el.dataset.sid, n = performance.now();
      if (n - (lastTap.get(k) || -1e9) < (app.settings.debounceMs || 400)) return;
      lastTap.set(k, n);
      say(el);
    }));
    const b = root.querySelector(".dtick");
    if (b) b.addEventListener("click", async () => {
      const n = performance.now();
      if (n - (lastTap.get("tick") || -1e9) < (app.settings.debounceMs || 400)) return;
      lastTap.set("tick", n);
      if (!tick(map, day.iso, cur.id, Date.now())) return; // 2 s cooldown, so a double tap can't skip two steps
      const S2 = state();
      const nx = S2.day.steps[S2.idx];
      if (nx && nx.min) { S2.st.startet[nx.id] = Date.now(); map[day.iso] = S2.st; }
      await model.save();
      const l = sym(cur.sym).label;
      speak(nx ? `Ferdig med ${l}. Nå: ${sym(nx.sym).label}` : `Ferdig med ${l}. Dagen er ferdig.`);
      render();
    });
    const un = root.querySelector("#d-undo");
    if (un) un.addEventListener("click", async () => { if (untick(map, day.iso)) { await model.save(); render(); } });
    const fs = root.querySelector("#d-full");
    if (fs) fs.addEventListener("click", () => { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); });
    const bk = root.querySelector(".dback");
    if (bk) bk.addEventListener("click", close);
    const fe = root.querySelector(".dferdig");
    if (fe) { // long press on the "Ferdig" strip undoes the last tick
      let t = null;
      fe.addEventListener("pointerdown", () => { t = setTimeout(async () => { if (untick(map, day.iso)) { await model.save(); render(); } }, 800); });
      for (const ev of ["pointerup", "pointerleave", "pointercancel"]) fe.addEventListener(ev, () => clearTimeout(t));
    }
  }

  function beep() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 440; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.9);
      o.start(); o.stop(ac.currentTime + 1);
    } catch (e) { /* ignore */ }
  }
  function refresh() {
    const S = state();
    const f = fracOf(S);
    const sg = [S.day.iso, S.idx, S.st.done.join(","), S.day.steps.map((s) => s.id + (s.endret ? "!" : "")).join(","), dt.innst.visTid, dt.innst.kanKrysse].join("|");
    if (sg !== sig || (f === 0) !== !!root.querySelector(".dtimer.zero")) { render(); if (f === 0 && dt.innst.lydVedSlutt && !beeped.has(S.idx + S.day.iso)) { beeped.add(S.idx + S.day.iso); beep(); } return; }
    const sec = root.querySelector(".sector");
    if (sec && f !== null) { // update the disc in place, no animation
      sec.setAttribute("stroke-dasharray", `${(f * C).toFixed(2)} ${C.toFixed(2)}`);
      sec.setAttribute("transform", `rotate(${(-90 + (1 - f) * 360).toFixed(1)} 50 50)`);
    }
  }

  async function wake() {
    try { if (navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch (e) { /* ignore */ }
  }
  const onVis = () => { if (document.visibilityState === "visible" && tv) wake(); };
  const onKey = (e) => {
    const cards = [...root.querySelectorAll(".dcard, .dtick")];
    const i = cards.indexOf(document.activeElement);
    if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); (cards[i + 1] || cards[0]).focus(); }
    else if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); (cards[i - 1] || cards[cards.length - 1]).focus(); }
  };
  const onMove = () => { document.body.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add("idle"), 3000); };
  function close() {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVis);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointermove", onMove);
    if (lock) lock.release().catch(() => {});
    clearTimeout(idleT);
    document.body.classList.remove("idle", "dagopen", "tvmode");
    root.hidden = true; root.innerHTML = "";
    if (onClose) onClose();
  }

  render();
  timer = setInterval(refresh, 5000);
  document.addEventListener("keydown", onKey);
  if (tv) { wake(); document.addEventListener("visibilitychange", onVis); document.addEventListener("pointermove", onMove); onMove(); }
  return close;
}
