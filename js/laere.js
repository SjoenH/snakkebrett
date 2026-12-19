import { defaultVisible } from "./board.js";
// Teaching tools for adults: coach (Veileder), modelling mode, training sessions, progress, vocabulary growth.
// All data stays on the device. The child's view never shows progress, scores or rewards.
import { saveSettings, getLog, logTap, logModel, getOkter, addOkt } from "./store.js";
import { toggleVisible, exitAdult } from "./adult.js";
import { shareFile } from "./sync.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let app = null;
let veil = null;
let modelling = false;
let guide = null; // symbol id the adult wants to show the way to
let sess = null; // running training session
let hist = [];
let tipIdx = Math.floor(Math.random() * 1000);

export const isModelling = () => modelling;

export async function loadVeiledning() {
  if (!veil) veil = await (await fetch("data/veiledning.json")).json();
  return veil;
}

export function initLaere(a) {
  app = a;
  loadVeiledning().catch(() => {});
  // Two-finger tap on the core strip or the footer toggles modelling, without the 3 s lock.
  for (const el of [$("core"), document.querySelector("footer")]) twoFinger(el);
  $("m-off").addEventListener("click", () => setModelling(false));
  $("m-way").addEventListener("click", openWayPicker);
  for (const b of document.querySelectorAll("#train [data-k]")) b.addEventListener("click", () => attempt(b.dataset.k));
  $("t-undo").addEventListener("click", undo);
  let armed = null;
  $("t-end").addEventListener("click", () => {
    if (!armed) {
      $("t-end").textContent = "Trykk igjen";
      armed = setTimeout(() => { armed = null; $("t-end").textContent = "Avslutt"; }, 3000);
      return;
    }
    clearTimeout(armed); armed = null; $("t-end").textContent = "Avslutt";
    endSession();
  });
}

function twoFinger(el) {
  const down = new Set();
  let two = 0;
  el.addEventListener("pointerdown", (e) => {
    down.add(e.pointerId);
    if (down.size === 2) two = performance.now();
  }, true);
  el.addEventListener("pointerup", (e) => {
    const was = down.has(e.pointerId);
    down.delete(e.pointerId);
    if (two) {
      e.stopPropagation(); // do not speak a word for the toggle gesture
      if (was && down.size === 0) {
        const quick = performance.now() - two < 700;
        two = 0;
        if (quick) setModelling(!modelling);
      }
    }
  }, true);
  el.addEventListener("pointercancel", (e) => { down.delete(e.pointerId); if (!down.size) two = 0; }, true);
}

// ---- modelling ("Modeller") ----
export function setModelling(on) {
  modelling = on;
  document.body.classList.toggle("modeller", on);
  $("modbar").hidden = !on;
  if (!on) guide = null;
  app.render();
}

// Called for every tap in the child's view. Model taps never count as the child's.
export function recordTap(id) {
  if (guide === id) guide = null;
  if (modelling) {
    if (app.settings.log) logModel(id);
    return;
  }
  if (app.settings.log) logTap(id);
  if (sess && !sess.ord.includes(id)) sess.ord.push(id);
}

// ---- "Vis veien": calm static highlight, folder first, then the cell ----
function firstStep(from, target) {
  const v = app.vocab;
  const seen = new Set([from]);
  const queue = [];
  const expand = (b, first) => {
    for (const c of v.boards[b].cells) {
      const s = c && v.symbols[c];
      if (s && s.to && v.boards[s.to] && !seen.has(s.to)) { seen.add(s.to); queue.push([s.to, first || c]); }
    }
  };
  expand(from, null);
  while (queue.length) {
    const [b, first] = queue.shift();
    if (v.boards[b].cells.includes(target)) return first;
    expand(b, first);
  }
  return null;
}
function nextStep() {
  const v = app.vocab;
  if (v.boards[app.boardId].cells.includes(guide)) return guide;
  if (app.settings.preset.core && v.core.includes(guide)) return guide;
  const f = firstStep(app.boardId, guide);
  if (f) return f;
  if (app.boardId !== v.home) app.setBoard(v.home);
  return null;
}
export function applyGuide() {
  document.querySelectorAll(".guide").forEach((e) => e.classList.remove("guide"));
  if (!guide || !modelling) return;
  const id = nextStep();
  if (!id) return;
  const el = document.querySelector(`#board [data-id="${id}"], #core [data-id="${id}"]`);
  if (el) el.classList.add("guide");
}

function openWayPicker() {
  const dlg = $("picker");
  dlg.innerHTML = `<form method="dialog" class="sheet"><h2>Vis veien til …</h2>
    <input id="w-q" type="search" placeholder="Søk etter ord" autocomplete="off"><div id="w-res" class="thumbs"></div>
    <div class="actions"><button type="button" id="w-x">Avbryt</button></div></form>`;
  const q = (s) => dlg.querySelector(s);
  q("form").addEventListener("submit", (e) => e.preventDefault());
  const list = () => {
    const t = q("#w-q").value.trim().toLowerCase();
    const hits = Object.entries(app.vocab.symbols).filter(([id, s]) => !s.to && id !== "tilbake" && (!t || s.label.toLowerCase().includes(t))).slice(0, 60);
    q("#w-res").replaceChildren(...hits.map(([id, s]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "thumb";
      b.innerHTML = `<img alt="" src="${esc(s.img)}"><span>${esc(s.label)}</span>`;
      b.addEventListener("click", () => { guide = id; dlg.close(); app.render(); });
      return b;
    }));
  };
  q("#w-q").addEventListener("input", list);
  q("#w-x").addEventListener("click", () => dlg.close());
  list();
  dlg.showModal();
}

// ---- training session ("Trening") ----
const NAMES = { selvstendig: "Selvstendig", litt: "Litt hjelp", full: "Full hjelp" };
export function startSession(fase, demo) {
  sess = { dato: new Date().toISOString(), fase, n: 0, selvstendig: 0, litt: 0, full: 0, ord: [] };
  hist = [];
  if (demo) { Object.assign(sess, { n: 6, selvstendig: 3, litt: 2, full: 1, ord: ["ball", "mer"] }); hist = ["selvstendig", "selvstendig", "selvstendig", "litt", "litt", "full"]; }
  $("train").hidden = false;
  barText();
}
function barText() {
  $("t-info").textContent = `Fase ${sess.fase} · ${sess.n} forsøk · ${sess.selvstendig}/${sess.litt}/${sess.full}`;
}
function attempt(k) {
  if (!sess) return;
  sess[k] += 1; sess.n += 1; hist.push(k);
  barText();
}
function undo() {
  const k = hist.pop();
  if (!k || !sess) return;
  sess[k] -= 1; sess.n -= 1;
  barText();
}
async function endSession() {
  const s = sess;
  sess = null; hist = [];
  $("train").hidden = true;
  if (s && s.n > 0) await addOkt(s);
}

// ---- coach ----
function currentPhase() {
  const f = veil.faser;
  const n = app.settings.laerefase;
  if (n && f[n - 1] && f[n - 1].app === app.settings.fase) return n;
  return Math.max(1, f.findIndex((x) => x.app === app.settings.fase) + 1);
}
async function setPhase(n) {
  await saveSettings({ laerefase: n, fase: veil.faser[n - 1].app });
  await app.reload();
}

export async function openCoach(view = "hoved", opts = {}) {
  await loadVeiledning();
  const dlg = $("coach");
  const go = (v, o) => { render(v, o || opts); };
  const render = async (v, o) => {
    dlg.innerHTML = `<form method="dialog" class="sheet coach"></form>`;
    const f = dlg.querySelector("form");
    f.addEventListener("submit", (e) => e.preventDefault());
    if (v === "fremgang") await viewProgress(f, go, o);
    else if (v === "ord") viewWords(f, go);
    else viewMain(f, go);
    f.querySelector("[data-close]").addEventListener("click", () => dlg.close());
  };
  await render(view, opts);
  if (!dlg.open) dlg.showModal();
}

function viewMain(f, go) {
  const n = currentPhase();
  const ph = veil.faser[n - 1];
  const board = app.vocab.boards[app.boardId];
  const fr = (veil.fristelser[app.boardId] || []);
  const tip = veil.tips[tipIdx % veil.tips.length];
  f.innerHTML = `
    <h2>Veileder</h2>
    <p class="note">Snakkebrett erstatter ikke logoped/PPT. Del gjerne fremgangen med dem.</p>
    <div class="phases">${veil.faser.map((x) => `<button type="button" data-p="${x.nr}" class="${x.nr === n ? "on" : ""}">${x.nr}</button>`).join("")}</div>
    <section class="vcard"><h3>Fase ${n}: ${esc(ph.tittel)}</h3>
      <p><b>Mål.</b> ${esc(ph.mal)}</p>
      <ol>${ph.slik.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <p><b>Unngå.</b> ${esc(ph.unnga)}</p>
      <p><b>Videre når.</b> ${esc(ph.kriterium)}</p>
      <p class="small">Brettet i appen: ${esc(app.settings.preset.info)}</p></section>
    <div class="tools">
      <button type="button" id="c-train" class="primary">Start trening</button>
      <button type="button" id="c-model">${modelling ? "Slå av modellering" : "Modeller"}</button>
      <button type="button" id="c-prog">Fremgang</button>
      <button type="button" id="c-words">Foreslå neste ord</button>
      <a class="btnlink" href="skriv-ut.html?board=${encodeURIComponent(app.boardId)}" target="_blank">Skriv ut PECS-kort</a>
    </div>
    <p class="small">Modellering uten lås: trykk med to fingre samtidig på kjerneordene nederst eller på bunnlinjen. Voksne snakker og peker på brettet, barnet trenger ikke trykke.</p>
    <section class="vcard"><h3>Fristelser, brettet «${esc(board.title)}»</h3>
      ${fr.length ? `<ul>${fr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>Ingen forslag for dette brettet.</p>"}</section>
    <section class="vcard"><h3>Tips om modellering</h3><p id="c-tip">${esc(tip)}</p>
      <button type="button" id="c-next">Neste tips</button></section>
    <div class="actions"><button type="button" data-close class="primary">Lukk</button></div>`;
  const q = (s) => f.querySelector(s);
  f.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", async () => { await setPhase(Number(b.dataset.p)); go("hoved"); }));
  q("#c-next").addEventListener("click", () => { tipIdx += 1; q("#c-tip").textContent = veil.tips[tipIdx % veil.tips.length]; });
  q("#c-model").addEventListener("click", () => { $("coach").close(); exitAdult(); setModelling(!modelling); });
  q("#c-train").addEventListener("click", () => { $("coach").close(); exitAdult(); startSession(n); });
  q("#c-prog").addEventListener("click", () => go("fremgang"));
  q("#c-words").addEventListener("click", () => go("ord"));
}

// ---- progress ----
export const DEMO_SESSIONS = (() => {
  const mk = (fase, pr, i) => ({ dato: `2026-12-${String(1 + i).padStart(2, "0")}T10:00:00.000Z`, fase, n: 12, selvstendig: Math.round(12 * pr), litt: Math.round(12 * (1 - pr) * 0.6), full: 12 - Math.round(12 * pr) - Math.round(12 * (1 - pr) * 0.6), ord: ["ball", "mer"] });
  return [0.1, 0.25, 0.4, 0.55, 0.75, 0.85, 0.9].map((p, i) => mk(1, p, i))
    .concat([0.5, 0.65, 0.7].map((p, i) => mk(2, p, 8 + i)));
})();
const DEMO_LOG = { "2026-12-15": { mer: 14, "vil-ha": 11, ball: 9 }, "2026-12-16": { mer: 9, spise: 7, ball: 6, vann: 4, hjelp: 3 } };

function readyFor(sessions, phase) {
  if (![1, 3, 4].includes(phase)) return false;
  const s = sessions.filter((x) => x.fase === phase).slice(-3);
  return s.length === 3 && s.every((x) => x.n >= 10 && x.selvstendig / x.n >= 0.8);
}

function chart(list) {
  const W = 320, H = 130, L = 30, R = 8, T = 8, B = 20;
  const x = (i) => (list.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (list.length - 1));
  const y = (p) => T + (1 - p / 100) * (H - T - B);
  const pts = list.map((s, i) => [x(i), y((100 * s.selvstendig) / s.n)]);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Andel selvstendige forsøk per økt">
    ${[0, 50, 100].map((p) => `<line x1="${L}" x2="${W - R}" y1="${y(p)}" y2="${y(p)}" stroke="#ddd8cc"/><text x="${L - 4}" y="${y(p) + 4}" text-anchor="end" font-size="10" fill="#6b6658">${p}%</text>`).join("")}
    <line x1="${L}" x2="${W - R}" y1="${y(80)}" y2="${y(80)}" stroke="#5668af" stroke-dasharray="4 3"/>
    <polyline fill="none" stroke="#5668af" stroke-width="2" points="${pts.map((p) => p.join(",")).join(" ")}"/>
    ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#5668af"/>`).join("")}
    <text x="${W / 2}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#6b6658">Økt 1–${list.length}</text></svg>`;
}

async function topWords(demo) {
  const log = demo ? DEMO_LOG : await getLog(); // the log holds the child's taps only, never modelling
  const cutoff = demo ? "" : new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const tot = {};
  for (const [day, m] of Object.entries(log)) if (day >= cutoff) for (const [id, n] of Object.entries(m)) tot[id] = (tot[id] || 0) + n;
  return Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 10);
}

async function viewProgress(f, go, o) {
  const demo = !!o.demo;
  const sessions = demo ? DEMO_SESSIONS : await getOkter();
  const phases = [...new Set(sessions.map((s) => s.fase))].sort();
  const top = await topWords(demo);
  const lbl = (id) => (app.vocab.symbols[id] ? app.vocab.symbols[id].label : id);
  const ready = phases.filter((p) => readyFor(sessions, p));
  f.innerHTML = `
    <h2>Fremgang</h2>
    <p class="note">Bare for voksne. Tallene sier hvor mye hjelp barnet trenger, og er ikke en test. Del gjerne med logoped/PPT.</p>
    ${demo ? `<p class="warn">Demodata, ikke lagret.</p>` : ""}
    ${ready.map((p) => `<p class="suggest">Klar for fase ${p + 1}? Les veiledningen først.</p>`).join("")}
    ${phases.length ? phases.map((p) => {
      const l = sessions.filter((s) => s.fase === p);
      return `<section class="vcard"><h3>Fase ${p}: ${l.length} økter</h3>${chart(l)}
        <p class="small">Siste økt: ${l[l.length - 1].selvstendig} selvstendig, ${l[l.length - 1].litt} litt hjelp, ${l[l.length - 1].full} full hjelp.</p></section>`;
    }).join("") : "<p>Ingen treningsøkter ennå. Start en fra Veileder.</p>"}
    <section class="vcard"><h3>Mest brukte ord${demo ? "" : " (14 dager)"}</h3>
      ${top.length ? `<ol>${top.map(([id, n]) => `<li>${esc(lbl(id))}: ${n}</li>`).join("")}</ol>` : "<p>Ingen data. Slå på «Tell trykk per ord» i innstillinger.</p>"}
      <p class="small">Bare barnets trykk. Det voksne modellerer er ikke med.</p></section>
    <div class="actions"><button type="button" id="p-csv" ${sessions.length ? "" : "disabled"}>Del med logoped</button>
      <button type="button" id="p-back">Tilbake</button><button type="button" data-close class="primary">Lukk</button></div>`;
  f.querySelector("#p-back").addEventListener("click", () => go("hoved"));
  f.querySelector("#p-csv").addEventListener("click", () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = ["dato;fase;forsok;selvstendig;litt_hjelp;full_hjelp;prosent_selvstendig;ord"].concat(sessions.map((s) =>
      [s.dato.slice(0, 10), s.fase, s.n, s.selvstendig, s.litt, s.full, s.n ? Math.round((100 * s.selvstendig) / s.n) : 0, q(s.ord.map(lbl).join(", "))].join(";")));
    shareFile(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv" }), `snakkebrett-fremgang-${new Date().toISOString().slice(0, 10)}.csv`);
  });
}

// ---- vocabulary that grows ----
function hiddenCells() {
  const v = app.vocab, s = app.settings, b = v.boards[app.boardId];
  const allowed = s.preset.limited ? new Set(s.visible[app.boardId] || defaultVisible(b, v)) : null;
  const list = b.cells.filter((c) => c && c !== "tilbake" && !v.symbols[c].to && ((allowed && !allowed.has(c)) || v.symbols[c].hidden));
  const core = (c) => (v.core.includes(c) ? 1 : 0);
  const fav = (c) => (v.symbols[c].fav ? 1 : 0);
  // Phase 1 starts from the favourites; later the core words come first. Ties keep the board order.
  const key = (c) => (s.preset.limited ? [fav(c), core(c)] : [core(c), fav(c)]);
  return list.map((c, i) => [c, i]).sort((a, b2) => {
    const ka = key(a[0]), kb = key(b2[0]);
    return kb[0] - ka[0] || kb[1] - ka[1] || a[1] - b2[1];
  }).map((x) => x[0]);
}

function viewWords(f, go) {
  const v = app.vocab;
  const list = hiddenCells();
  f.innerHTML = `
    <h2>Foreslå neste ord</h2>
    <p class="note">Skjulte ord på brettet «${esc(v.boards[app.boardId].title)}». Kjerneord og ★-favoritter står først. Plassene flytter seg aldri.</p>
    <div class="thumbs" id="n-list">${list.map((id) => `<button type="button" class="thumb ${v.symbols[id].cls}" data-id="${esc(id)}">
      <img alt="" src="${esc(v.symbols[id].img)}"><span>${esc(v.symbols[id].label)}${v.symbols[id].fav ? " ★" : ""}${v.core.includes(id) ? " (kjerne)" : ""}</span></button>`).join("")}</div>
    ${list.length ? "" : "<p>Ingen skjulte ord på dette brettet.</p>"}
    <p class="small">Trykk på et ord for å vise det. Bytt brett ved å gå ut av veilederen og åpne et annet brett.</p>
    <div class="actions"><button type="button" id="n-back">Tilbake</button><button type="button" data-close class="primary">Lukk</button></div>`;
  f.querySelector("#n-back").addEventListener("click", () => go("hoved"));
  f.querySelectorAll("#n-list button").forEach((b) => b.addEventListener("click", async () => {
    await toggleVisible(b.dataset.id);
    await app.reload();
    go("ord");
  }));
}
