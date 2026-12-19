// "Først / Så" board: two big slots. Adult picks symbols, child taps to hear them.
import { saveSettings } from "./store.js";
import { speak } from "./speech.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function openFirstThen(app, { onGiveToChild } = {}) {
  const dlg = $("firstthen");
  const ft = () => Object.assign({ first: null, then: null, done: false }, app.settings.firstThen);
  const slot = (kind, title) => {
    const id = ft()[kind];
    const sym = id && app.vocab.symbols[id];
    return `<div class="slot-wrap"><h2>${title}</h2>
      <button type="button" class="slot ${sym ? sym.cls : "empty"} ${kind === "first" && ft().done ? "done" : ""}" data-kind="${kind}">
        ${sym ? `<img alt="" src="${esc(sym.img)}"><span>${esc(sym.label)}</span>` : "<span>Velg</span>"}</button>
      ${app.adult ? `<button type="button" class="pick" data-kind="${kind}">Bytt</button>` : ""}
      ${kind === "first" ? `<button type="button" class="check" id="ft-done" aria-label="Ferdig">✓</button>` : ""}</div>`;
  };
  const render = () => {
    dlg.innerHTML = `<div class="ft">
      <div class="ft-slots">${slot("first", "Først")}${slot("then", "Så")}</div>
      <div class="actions"><button type="button" id="ft-close">Lukk</button>
      ${app.adult ? `<button type="button" id="ft-give" class="primary">Ferdig, gi til barnet</button>` : ""}</div></div>`;
    dlg.querySelectorAll(".slot").forEach((b) => b.addEventListener("click", () => {
      const id = ft()[b.dataset.kind];
      if (!id) { if (app.adult) pick(b.dataset.kind); return; }
      speak((b.dataset.kind === "first" ? "Først " : "Så ") + app.vocab.symbols[id].label);
    }));
    dlg.querySelectorAll(".pick").forEach((b) => b.addEventListener("click", () => pick(b.dataset.kind)));
    dlg.querySelector("#ft-done").addEventListener("click", async () => {
      await save({ done: !ft().done }); render();
    });
    dlg.querySelector("#ft-close").addEventListener("click", () => dlg.close());
    const give = dlg.querySelector("#ft-give");
    if (give) give.addEventListener("click", () => { if (onGiveToChild) onGiveToChild(); render(); });
  };
  async function save(patch) {
    app.settings.firstThen = Object.assign(ft(), patch);
    await saveSettings({ firstThen: app.settings.firstThen });
  }
  function pick(kind) {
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
        b.addEventListener("click", async () => {
          await save({ [kind]: id, done: kind === "first" ? false : ft().done });
          p.close(); render();
        });
        return b;
      }));
    };
    p.querySelector("#pk-q").addEventListener("input", fill);
    p.querySelector("#pk-close").addEventListener("click", () => p.close());
    fill();
    p.showModal();
  }
  render();
  if (!dlg.open) dlg.showModal();
}
