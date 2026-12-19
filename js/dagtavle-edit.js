// Adult editor for the day schedule: weekday templates (Uke) and single days (Dag).
import { DAGER, getDt, lagreMal, lagreDag, tilbakestillDag, lagreInnst, dagForDt, isoDate, parseIso, weekKey } from "./dagtavle-store.js";
import { saveUser, getUser, mediaPut, newId } from "./store.js";
import { resizeImage } from "./media.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function openDagEditor(app, { onShow } = {}) {
  const dlg = $("dagedit");
  let tab = "uke";
  let key = DAGER[(new Date().getDay() + 6) % 7].k;
  let iso = isoDate(new Date());
  let steps = [];
  const hintKey = "dagtavle.hint";

  async function load() {
    const dt = await getDt();
    steps = tab === "uke" ? (dt.maler[key] || []).map((s) => Object.assign({}, s)) : dagForDt(dt, parseIso(iso)).steps;
  }
  const save = async () => {
    if (tab === "uke") await lagreMal(key, steps); else await lagreDag(iso, steps);
    await load();
  };
  const sym = (id) => app.vocab.symbols[id];

  async function render() {
    const dt = await getDt();
    const day = tab === "dag" ? dagForDt(dt, parseIso(iso)) : null;
    const seenHint = localStorage.getItem(hintKey);
    dlg.innerHTML = `<form method="dialog" class="sheet dagedit">
      <h2>Dagtavle</h2>
      ${dt.eksempel ? `<p class="warn">Dette er et eksempel – endre det.</p>` : ""}
      ${seenHint ? "" : `<p class="note">Hold dagen kort – 5–8 bilder. Del opp store ting (f.eks. «barnehage») bare hvis barnet trenger det.</p>`}
      <div class="phases"><button type="button" data-t="uke" class="${tab === "uke" ? "on" : ""}">Uke</button><button type="button" data-t="dag" class="${tab === "dag" ? "on" : ""}">Dag</button></div>
      ${tab === "uke" ? `<div class="phases wd">${DAGER.map((d) => `<button type="button" data-k="${d.k}" class="${d.k === key ? "on" : ""}" style="border-bottom:5px solid ${d.farge}">${d.k}</button>`).join("")}</div>`
        : `<label>Dato <input type="date" id="d-date" value="${iso}"></label>
           <p class="small">${day.endret ? `endret (fra mal: ${DAGER.find((d) => d.k === day.fra).navn.toLowerCase()})` : `fra mal: ${DAGER.find((d) => d.k === day.key).navn.toLowerCase()}`}</p>`}
      <ol class="dsteps">${steps.map((s, i) => { const y = sym(s.sym); return `<li data-i="${i}">
        <img alt="" src="${y ? esc(y.img) : ""}"><b>${y ? esc(y.label) : "?"}</b>${s.endret ? `<span class="endmark">endret</span>` : ""}
        <input type="time" data-f="start" value="${esc(s.start || "")}" aria-label="Starttid">
        <input type="number" data-f="min" min="5" max="120" step="5" placeholder="min" value="${s.min || ""}" aria-label="Minutter">
        <input type="text" data-f="notat" placeholder="notat" value="${esc(s.notat || "")}">
        <button type="button" data-a="up" aria-label="Opp">↑</button><button type="button" data-a="down" aria-label="Ned">↓</button><button type="button" data-a="del" aria-label="Slett">✕</button></li>`; }).join("")}</ol>
      <div class="tools"><button type="button" id="d-add">Legg til</button>
        <label class="filebtn">Nytt bilde <input type="file" id="d-photo" accept="image/*" capture="environment"></label></div>
      <fieldset><legend>Maler og kopiering</legend>
        ${tab === "uke" ? `<div class="phases wd">${DAGER.map((d) => `<label class="row"><input type="checkbox" data-c="${d.k}" ${d.k === key ? "disabled" : ""}> ${d.k}</label>`).join("")}</div>
          <button type="button" id="d-copy">Kopier mal til valgte dager</button>`
        : `<button type="button" id="d-reset">Tilbakestill dag til mal</button>
          <button type="button" id="d-tomal">Lagre som mal for ${DAGER.find((d) => d.k === day.key).navn.toLowerCase()}</button>`}</fieldset>
      <fieldset><legend>Visning</legend>
        <label class="row"><input type="checkbox" data-i="visTid" ${dt.innst.visTid ? "checked" : ""}> Vis klokkeslett på tavlen (TV)</label>
        <label class="row"><input type="checkbox" data-i="autoFolgTid" ${dt.innst.autoFolgTid ? "checked" : ""}> Følg klokka (alle skjermer viser samme steg)</label>
        <label class="row"><input type="checkbox" data-i="lydVedSlutt" ${dt.innst.lydVedSlutt ? "checked" : ""}> Svak lyd når tiden er ute</label>
        <label class="row"><input type="checkbox" data-i="visImorgen" ${dt.innst.visImorgen ? "checked" : ""}> Vis «I morgen» om kvelden</label>
        <label class="row"><input type="checkbox" data-i="kanKrysse" ${dt.innst.kanKrysse ? "checked" : ""}> Kan krysse av på tavlen</label></fieldset>
      <div class="actions"><a class="btnlink" href="skriv-ut.html?dagplan=idag" target="_blank">Skriv ut</a>
        <button type="button" id="d-show">Vis for barnet</button><button type="button" id="d-close" class="primary">Lukk</button></div></form>`;
    wire();
  }

  function wire() {
    const q = (s) => dlg.querySelector(s);
    q("form").addEventListener("submit", (e) => e.preventDefault());
    localStorage.setItem(hintKey, "1");
    dlg.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", async () => { tab = b.dataset.t; await load(); render(); }));
    dlg.querySelectorAll(".wd [data-k]").forEach((b) => b.addEventListener("click", async () => { key = b.dataset.k; await load(); render(); }));
    const dd = q("#d-date");
    if (dd) dd.addEventListener("change", async () => { if (dd.value) { iso = dd.value; await load(); render(); } });
    dlg.querySelectorAll(".dsteps li").forEach((li) => {
      const i = Number(li.dataset.i);
      li.querySelectorAll("input").forEach((inp) => inp.addEventListener("change", async () => {
        const f = inp.dataset.f, v = inp.value.trim();
        if (v) steps[i][f] = f === "min" ? Math.max(5, Math.min(120, Number(v))) : v; else delete steps[i][f];
        await save(); render();
      }));
      li.querySelectorAll("button").forEach((b) => b.addEventListener("click", async () => {
        const a = b.dataset.a;
        if (a === "del") steps.splice(i, 1);
        else if (a === "up" && i > 0) [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]];
        else if (a === "down" && i < steps.length - 1) [steps[i + 1], steps[i]] = [steps[i], steps[i + 1]];
        await save(); render();
      }));
    });
    q("#d-add").addEventListener("click", () => pick(async (id) => { steps.push({ id: newId("s"), sym: id }); await save(); render(); }));
    q("#d-photo").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const label = (prompt("Hva heter bildet? (f.eks. «barnehagen vår»)") || "").trim();
      if (!label) return;
      try {
        const blob = await resizeImage(f, 400), mid = newId("m"), uid = newId("u");
        await mediaPut(mid, blob);
        getUser().symbols[uid] = { label, cls: "noun", img: "media:" + mid };
        await saveUser();
        await app.reload();
        steps.push({ id: newId("s"), sym: uid });
        await save(); render();
      } catch (err) { alert("Kunne ikke lese bildet."); }
    });
    const cp = q("#d-copy");
    if (cp) cp.addEventListener("click", async () => {
      for (const c of dlg.querySelectorAll("[data-c]:checked")) await lagreMal(c.dataset.c, steps.map((s) => Object.assign({}, s, { id: newId("s") })));
      cp.textContent = "Kopiert";
    });
    const rs = q("#d-reset");
    if (rs) rs.addEventListener("click", async () => { await tilbakestillDag(iso); await load(); render(); });
    const tm = q("#d-tomal");
    if (tm) tm.addEventListener("click", async () => { await lagreMal(weekKey(parseIso(iso)), steps); await tilbakestillDag(iso); await load(); render(); });
    dlg.querySelectorAll("[data-i]").forEach((c) => { if (c.type === "checkbox") c.addEventListener("change", async () => { await lagreInnst({ [c.dataset.i]: c.checked }); }); });
    q("#d-show").addEventListener("click", () => { dlg.close(); if (onShow) onShow(); });
    q("#d-close").addEventListener("click", () => dlg.close());
  }

  function pick(done) {
    const p = $("picker");
    const all = Object.entries(app.vocab.symbols).filter(([, s]) => !s.to);
    p.innerHTML = `<form method="dialog" class="sheet"><h2>Velg bilde</h2>
      <input id="pk-q" type="search" placeholder="Søk" autocomplete="off"><div id="pk-grid" class="thumbs"></div>
      <div class="actions"><button type="button" id="pk-close">Avbryt</button></div></form>`;
    const grid = p.querySelector("#pk-grid");
    const fill = () => {
      const t = p.querySelector("#pk-q").value.trim().toLowerCase();
      grid.replaceChildren(...all.filter(([, s]) => s.label.toLowerCase().includes(t)).slice(0, 120).map(([id, s]) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "thumb";
        b.innerHTML = `<img alt="" src="${esc(s.img)}"><span>${esc(s.label)}</span>`;
        b.addEventListener("click", () => { p.close(); done(id); });
        return b;
      }));
    };
    p.querySelector("#pk-q").addEventListener("input", fill);
    p.querySelector("#pk-close").addEventListener("click", () => p.close());
    p.querySelector("form").addEventListener("submit", (e) => e.preventDefault());
    fill();
    p.showModal();
  }

  await load();
  await render();
  if (!dlg.open) dlg.showModal();
}
