// Printable PECS cards: the same symbols, colours and labels as the app, for the physical binder.
import { loadVocab } from "./store.js";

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

async function main() {
  const v = await loadVocab();
  const sel = $("u-board");
  sel.innerHTML = [["favoritter", "Favoritter (★)"], ["kjerne", "Kjerneord"]].concat(Object.entries(v.boards).map(([k, b]) => [k, b.title]))
    .map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join("");
  sel.value = params.get("board") || "mat";
  if (!sel.value) sel.value = "mat";
  if (params.get("size") === "3.5") $("u-size").value = "35";
  if (params.get("strip") === "0") $("u-strip").checked = false;
  const draw = () => {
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
  for (const e of [sel, $("u-size"), $("u-strip")]) e.addEventListener("change", draw);
  $("u-print").addEventListener("click", () => window.print());
  draw();
}
main();
