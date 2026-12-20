// "Ringer": the radial board. Three rings outward from the middle: who → want/do → what (data/ringer.json).
// One stroke from the middle outwards builds a sentence and says it when the finger lifts; taps work too.
// Words never move: each sits at a fixed angle, and a word missing from the vocabulary leaves its place
// empty (motor planning). The strip holds the sentence; the rings only show where its words sit.
import { getStrip, setStrip } from "./strip.js";

const RINGS = [[38, 84], [88, 140], [144, 210]]; // radii in viewBox units
const HUB = 34;
const CORNER = 178, CORNER_R = 32;
let cfg = null;
const st = { el: null, vocab: null, labels: true, h: null, drag: null };

export async function loadRing() {
  if (!cfg) cfg = await (await fetch("data/ringer.json")).json();
  return cfg;
}

const lists = (slots) => [cfg.r1, cfg.r2, cfg.r3[slots[1]] || null];

function slotsFrom(items) {
  const slots = [null, null, null];
  let k = 0;
  for (const id of items) {
    for (let j = k; j < 3; j++) {
      const L = lists(slots)[j];
      if (L && L.includes(id)) { slots[j] = id; k = j + 1; break; }
    }
  }
  return slots;
}

// ---- geometry: degrees clockwise from 12 o'clock, centre at 0,0 ----
const rad = (a) => (a * Math.PI) / 180;
const P = (r, a) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a))];
const f = (n) => n.toFixed(1);
function wedge(r0, r1, a0, a1) {
  const L = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = P(r1, a0), [x1, y1] = P(r1, a1), [x2, y2] = P(r0, a1), [x3, y3] = P(r0, a0);
  return `M${f(x0)} ${f(y0)}A${r1} ${r1} 0 ${L} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r0} ${r0} 0 ${L} 0 ${f(x3)} ${f(y3)}Z`;
}
const slotAt = (a, n) => { const s = 360 / n; return Math.floor(((((a + s / 2) % 360) + 360) % 360) / s) % n; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function petal(id, r0, r1, a0, a1, o) {
  const sym = st.vocab.symbols[id];
  if (!sym || sym.hidden) {
    return `<path d="${wedge(r0, r1, a0, a1)}" fill="none" stroke="#D8D3C8" stroke-width="2" stroke-dasharray="5 5"/>`;
  }
  const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, arc = rad(a1 - a0) * rm;
  const size = Math.max(18, Math.min((r1 - r0) * 0.58, arc * 0.62, 78));
  const [ix, iy] = P(rm - (st.labels ? 7 : 0), am);
  const fs = Math.max(10, Math.min(16, (arc / Math.max(4, sym.label.length)) * 1.1));
  return `<g opacity="${o.dim ? 0.38 : 1}">
    <path d="${wedge(r0, r1, a0, a1)}" style="fill:${o.chosen ? "#fff" : `var(--${sym.cls}-t)`};stroke:${o.glow ? "#333" : `var(--${sym.cls})`}"
      stroke-width="${o.glow ? 6 : 3}" stroke-linejoin="round"/>
    <image href="${esc(sym.img)}" x="${f(ix - size / 2)}" y="${f(iy - size / 2)}" width="${f(size)}" height="${f(size)}"/>
    ${st.labels ? `<text x="${f(ix)}" y="${f(iy + size / 2 + fs)}" text-anchor="middle" font-size="${f(fs)}">${esc(sym.label)}</text>` : ""}</g>`;
}

function draw() {
  if (!st.el || !cfg || !st.vocab) return;
  const items = getStrip(), slots = slotsFrom(items), L = lists(slots);
  const next = slots[1] ? (slots[2] ? -1 : 2) : slots[0] ? 1 : -1;
  let s = "";
  for (let k = 0; k < 3; k++) {
    const [r0, r1] = RINGS[k];
    if (!L[k]) {
      s += `<path d="${wedge(r0, r1, 0, 359.99)}" fill="none" stroke="#D8D3C8" stroke-width="2" stroke-dasharray="6 6"/>
        <text y="${f(-(r0 + r1) / 2 + 5)}" text-anchor="middle" font-size="13" fill="#888">velg et ord innenfor først</text>`;
      continue;
    }
    const step = 360 / L[k].length;
    L[k].forEach((id, i) => {
      const chosen = slots[k] === id;
      s += petal(id, r0, r1, i * step - step / 2, i * step + step / 2,
        { chosen, glow: chosen || next === k, dim: slots[k] && !chosen });
    });
  }
  const pts = [[0, 0]];
  slots.forEach((id, k) => { if (id) pts.push(P((RINGS[k][0] + RINGS[k][1]) / 2, (L[k].indexOf(id) * 360) / L[k].length)); });
  if (pts.length > 1) {
    s += `<polyline points="${pts.map((q) => q.map(f).join(",")).join(" ")}" fill="none" stroke="#5668af" stroke-width="5"
      stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
  }
  const done = !!slots[2];
  s += `<circle r="${HUB}" fill="${done ? "#5668af" : "#fff"}" stroke="${done ? "#2f3d7a" : "#D8D3C8"}" stroke-width="3"/>
    <text y="7" text-anchor="middle" font-size="20">🔊</text>`;
  cfg.hjorner.forEach((id, i) => {
    const sym = st.vocab.symbols[id];
    if (!sym || sym.hidden) return;
    const x = (i % 2 ? 1 : -1) * CORNER, y = (i < 2 ? -1 : 1) * CORNER, on = items.length === 1 && items[0] === id;
    s += `<circle cx="${x}" cy="${y}" r="${CORNER_R}" style="fill:${on ? "#fff" : `var(--${sym.cls}-t)`};stroke:var(--${sym.cls})" stroke-width="4"/>
      <image href="${esc(sym.img)}" x="${x - 20}" y="${y - (st.labels ? 26 : 20)}" width="40" height="40"/>
      ${st.labels ? `<text x="${x}" y="${y + 26}" text-anchor="middle" font-size="11">${esc(sym.label)}</text>` : ""}`;
  });
  st.el.innerHTML = `<svg viewBox="-215 -215 430 430" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

export function renderRing(el, vocab, opts) {
  st.el = el; st.vocab = vocab; st.labels = opts.showLabels;
  if (!cfg) { loadRing().then(draw); return; }
  draw();
}

function polar(e) {
  const svg = st.el.querySelector("svg");
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  let a = (Math.atan2(p.x, -p.y) * 180) / Math.PI;
  if (a < 0) a += 360;
  return { x: p.x, y: p.y, r: Math.hypot(p.x, p.y), a };
}
function hitAt(p) {
  for (let i = 0; i < cfg.hjorner.length; i++) {
    const x = (i % 2 ? 1 : -1) * CORNER, y = (i < 2 ? -1 : 1) * CORNER;
    if (Math.hypot(p.x - x, p.y - y) < CORNER_R + 4) return { corner: cfg.hjorner[i] };
  }
  if (p.r < HUB + 2) return { hub: true };
  const L = lists(slotsFrom(getStrip()));
  for (let k = 0; k < 3; k++) {
    const [r0, r1] = RINGS[k];
    if (p.r >= r0 - 2 && p.r <= r1 + (k === 2 ? 15 : 2)) {
      if (!L[k]) return {};
      const id = L[k][slotAt(p.a, L[k].length)], sym = st.vocab.symbols[id];
      return sym && !sym.hidden ? { ring: k, id } : {};
    }
  }
  return {};
}

function choose(k, id) {
  const slots = slotsFrom(getStrip());
  if (slots[k] === id) return;
  slots[k] = id;
  if (k === 1 && slots[2] && !(cfg.r3[id] || []).includes(slots[2])) slots[2] = null;
  setStrip(slots.filter(Boolean));
  st.h.pick(id);
  draw();
}

// h: { pick(id) — say the word and count it, say(ids) — say the sentence }
export function attachRing(el, h) {
  st.el = el; st.h = h;
  el.addEventListener("pointerdown", (e) => {
    if (st.drag || !cfg || !el.querySelector("svg")) return; // one finger at a time
    el.setPointerCapture(e.pointerId);
    const p = polar(e), hit = hitAt(p);
    st.drag = { id: e.pointerId, x: p.x, y: p.y, start: hit, moved: false };
    if (hit.ring != null) choose(hit.ring, hit.id);
  });
  el.addEventListener("pointermove", (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const p = polar(e);
    if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) > 14) d.moved = true;
    if (!d.moved) return;
    const hit = hitAt(p);
    if (hit.ring != null) choose(hit.ring, hit.id);
  });
  el.addEventListener("pointerup", (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    st.drag = null;
    const hit = hitAt(polar(e));
    if (hit.hub && d.start.hub) { h.say(getStrip()); return; }
    if (hit.corner && d.start.corner === hit.corner) { setStrip([hit.corner]); h.pick(hit.corner); draw(); return; }
    if (d.moved && slotsFrom(getStrip()).some(Boolean)) setTimeout(() => h.say(getStrip()), 300); // one stroke = one sentence
  });
  el.addEventListener("pointercancel", (e) => { if (st.drag && e.pointerId === st.drag.id) st.drag = null; });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
