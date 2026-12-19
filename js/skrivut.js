// Printable PECS cards: the same symbols, colours and labels as the app, for the physical binder.
import { loadVocab, loadUser } from "./store.js";
import { DAGER, getDt, dagForDt, emptyDt } from "./dagtavle-store.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const COLORS = { pronoun: "#FFE680", verb: "#B5E3A1", noun: "#FFCC99", desc: "#A9D3F5", social: "#F7B8D2", neg: "#F4A3A3", folder: "#D9D2E9" };
const params = new URLSearchParams(location.search);

function ids(v, key) {
  if (key === "favoritter") return Object.keys(v.symbols).filter((id) => v.symbols[id].fav && !v.symbols[id].to);
  if (key === "kjerne") return v.core.filter((id) => v.symbols[id]);
  const b = v.boards[key];
  return b ? b.cells.filter((c) => c && c !== "tilbake" && v.symbols[c] && !v.symbols[c].to) : [];
}
const card = (v, id, s) => {
  const x = v.symbols[id];
  return `<div class="cell" style="--s:${s}mm"><div class="pc" style="--c:${COLORS[x.cls] || "#ccc"};--s:${s}mm"><img alt="" src="${esc(x.img)}"><b>${esc(x.label)}</b></div></div>`;
};

// Day / week plans from the dagtavle. ?dagplan=demo and ?ukeplan=demo use an in-memory example.
async function planData(demo) {
  if (!demo) return getDt();
  const ex = await (await fetch("data/eksempeluke.json")).json();
  const dt = emptyDt();
  for (const d of DAGER) dt.maler[d.k] = (d.k === "lor" || d.k === "son" ? ex.helg : ex.ukedag).map((s, i) => Object.assign({ id: d.k + i }, s));
  return dt;
}
const mmCard = (v, s, mm) => (v.symbols[s.sym] ? card(v, s.sym, mm) : "");

async function main() {
  await loadUser();
  const v = await loadVocab();
  const pg = document.createElement("style");
  document.head.append(pg);
  const sel = $("u-board");
  sel.innerHTML = [["favoritter", "Favoritter (★)"], ["kjerne", "Kjerneord"]].concat([["dagplan", "Dagplan (i dag)"], ["ukeplan", "Ukeplan (A4 liggende)"]], Object.entries(v.boards).map(([k, b]) => [k, b.title]))
    .map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join("");
  sel.value = params.get("board") || (params.get("ukeplan") ? "ukeplan" : params.get("dagplan") ? "dagplan" : "mat");
  if (!sel.value) sel.value = "mat";
  if (params.get("size") === "3.5") $("u-size").value = "35";
  if (params.get("strip") === "0") $("u-strip").checked = false;
  const demo = params.get("dagplan") === "demo" || params.get("ukeplan") === "demo";
  const draw = async () => {
    pg.textContent = `@page { size: A4 ${sel.value === "ukeplan" ? "landscape" : "portrait"}; margin: 10mm; }`;
    if (sel.value === "dagplan" || sel.value === "ukeplan") return drawPlan(demo);
    const mm = Number($("u-size").value);
    let out = "";
    if ($("u-strip").checked) {
      out += `<div class="strip" style="--s:${mm}mm">${["jeg", "vil-ha"].filter((i) => v.symbols[i]).map((i) => card(v, i, mm)).join("")}<div class="slot">bildet kommer her</div></div>`;
    }
    const list = ids(v, sel.value);
    out += `<div class="grid">${list.map((id) => card(v, id, mm)).join("")}</div>`;
    if (!list.length) out += `<p>Ingen kort å skrive ut. Merk ord med ★ i voksenmodus for å lage favorittkort.</p>`;
    $("u-out").innerHTML = out;
  };
  async function drawPlan(demo) {
    const dt = await planData(demo);
    const mm = Number($("u-size").value);
    const now = new Date();
    if (sel.value === "dagplan") {
      const day = dagForDt(dt, now);
      $("u-out").innerHTML = `<h2 class="ptitle">${DAGER.find((d) => d.k === day.key).navn} ${now.getDate()}.${now.getMonth() + 1}.</h2>
        <div class="grid dayrow">${day.steps.map((s) => mmCard(v, s, mm)).join("")}</div>
        <div class="pocket">Ferdig</div>`;
    } else {
      const maxN = Math.max(1, ...DAGER.map((d) => (dt.maler[d.k] || []).length));
      const small = Math.max(10, Math.min(28, Math.floor(165 / maxN) - 2));
      $("u-out").innerHTML = `<div class="week">${DAGER.map((d) => `<div class="wcol"><div class="whead" style="background:${d.farge}">${d.navn}</div>
        ${(dt.maler[d.k] || []).map((s) => mmCard(v, s, small)).join("")}</div>`).join("")}</div>`;
    }
    if (Object.values(v.symbols).some((x) => x.imgSource === "arasaac")) $("u-out").insertAdjacentHTML("beforeend", `<p class="credit">Noen bilder er fra ARASAAC (CC BY-NC-SA, © Government of Aragón).</p>`);
  }
  for (const e of [sel, $("u-size"), $("u-strip")]) e.addEventListener("change", draw);
  $("u-print").addEventListener("click", () => window.print());
  draw();
}
main();
