import { defaultVisible } from "./board.js";
// Adult mode: hold-to-open lock, gate, banner and the edit sheet.
import { getUser, saveUser, saveSettings, mediaPut, newId, PRESETS } from "./store.js";
import { resizeImage, recordingSupported, startRecording } from "./media.js";
import { speak } from "./speech.js";

const CLASSES = [["pronoun", "Pronomen"], ["verb", "Verb"], ["noun", "Substantiv"], ["desc", "Beskrivelse"],
  ["social", "Sosialt"], ["neg", "Nei/stopp"], ["folder", "Mappe"]];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let app = null;

export function initAdult(a) {
  app = a;
  initLock();
  $("b-coach").addEventListener("click", () => app.openCoach());
  $("b-done").addEventListener("click", exitAdult);
  $("b-move").addEventListener("click", () => { app.moveFrom = null; updateBanner(); app.render(); });
}

// ---- lock: 3 second hold on the gear, then a number gate ----
function initLock() {
  const g = $("gear");
  let t = null;
  const stop = () => { clearTimeout(t); t = null; g.classList.remove("holding"); };
  g.addEventListener("pointerdown", () => {
    stop();
    g.classList.add("holding");
    t = setTimeout(() => { stop(); openGate(); }, 3000);
  });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) g.addEventListener(ev, stop);
  g.addEventListener("contextmenu", (e) => e.preventDefault());
}

function openGate() {
  const dlg = $("gate");
  const grid = $("gate-grid");
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
  let step = 0;
  const want = [3, 1, 4];
  grid.replaceChildren(...digits.map((d) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = d;
    b.addEventListener("click", () => {
      if (d === want[step]) {
        step += 1;
        b.classList.add("ok");
        if (step === 3) { dlg.close(); enterAdult(); }
      } else {
        step = 0;
        grid.querySelectorAll(".ok").forEach((x) => x.classList.remove("ok"));
      }
    });
    return b;
  }));
  $("gate-cancel").onclick = () => dlg.close();
  dlg.showModal();
}

export function enterAdult() {
  app.adult = true;
  document.body.classList.add("adult");
  $("banner").hidden = false;
  updateBanner();
  app.render();
}
export function exitAdult() {
  app.adult = false;
  app.moveFrom = null;
  document.body.classList.remove("adult");
  $("banner").hidden = true;
  app.render();
}
function updateBanner() {
  $("b-move").hidden = !app.moveFrom;
  $("b-text").textContent = app.moveFrom ? "Voksenmodus: trykk på den nye plassen" : "Voksenmodus";
}

// ---- taps in adult mode ----
export async function adultTap(ctx) {
  if (app.moveFrom) return doMove(ctx);
  if (ctx.core) return openEdit({ id: ctx.id, core: true });
  const sym = ctx.id ? app.vocab.symbols[ctx.id] : null;
  openEdit({ id: ctx.id || null, idx: ctx.idx, boardId: app.boardId, folderOfBoard: sym && sym.to });
}

async function doMove(ctx) {
  const { boardId, idx: from } = app.moveFrom;
  app.moveFrom = null;
  updateBanner();
  if (boardId === app.boardId && ctx.idx !== from && ctx.idx >= 0 && !ctx.core) {
    const cells = boardCells(boardId);
    [cells[from], cells[ctx.idx]] = [cells[ctx.idx], cells[from]];
    await saveUser();
    await app.reload();
  } else app.render();
}

function boardCells(boardId) {
  const u = getUser();
  u.boards[boardId] = Object.assign({}, u.boards[boardId] || {}, { cells: app.vocab.boards[boardId].cells.slice() });
  return u.boards[boardId].cells;
}

// ---- edit sheet ----
export function openEdit(ctx) {
  const { id } = ctx;
  const orig = id ? app.vocab.symbols[id] : null;
  const isNew = !id;
  const d = {
    label: orig ? orig.label : "", cls: orig ? orig.cls : "noun", sound: orig && orig.sound || "",
    fav: !!(orig && orig.fav), img: orig ? orig.imgRaw : "icons/icon-192.png", imgBlob: null, imgSource: orig && orig.imgSource || null,
    audioBlob: null, audioRemove: false, folder: ctx.folderOfBoard || null, asFolder: false,
  };
  let previewUrl = orig ? orig.img : "icons/icon-192.png";
  let audioUrl = orig && orig.audio || null;
  let rec = null;

  const dlg = $("edit");
  const empty = isNew;
  dlg.innerHTML = `
  <form method="dialog" class="sheet" id="e-form">
    <h2>${isNew ? "Nytt ord" : esc(orig.label)}</h2>
    ${empty ? `<label class="row"><input type="checkbox" id="e-folder"> Ny mappe (eget brett)</label>` : ""}
    <label>Ord <input id="e-label" value="${esc(d.label)}" autocomplete="off"></label>
    <div class="swatches" id="e-cls">${CLASSES.map(([k, n]) =>
      `<label class="sw ${k}"><input type="radio" name="cls" value="${k}" ${k === d.cls ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>
    <label>Lydord (sies etter ordet) <input id="e-sound" value="${esc(d.sound)}" placeholder="for eksempel voff voff" autocomplete="off"></label>
    <label class="row"><input type="checkbox" id="e-fav" ${d.fav ? "checked" : ""}> <span class="star">★</span> Favoritt</label>
    <fieldset><legend>Bilde</legend>
      <img id="e-preview" class="preview" alt="" src="${esc(previewUrl)}">
      <input id="e-q" type="search" placeholder="Søk i symbolene" autocomplete="off">
      <div id="e-results" class="thumbs"></div>
      <button type="button" id="e-ar">Søk i ARASAAC (krever nett, kun ikke-kommersiell bruk)</button>
      <div id="e-ares" class="thumbs"></div>
      <label class="filebtn">Ta bilde / velg bilde <input type="file" id="e-file" accept="image/*" capture="environment"></label>
    </fieldset>
    <fieldset><legend>Stemme</legend>
      ${recordingSupported() ? `<button type="button" id="e-rec">Spill inn</button> <span id="e-count"></span>` : "<small>Opptak støttes ikke i denne nettleseren.</small>"}
      <span id="e-audio-btns" ${audioUrl ? "" : "hidden"}><button type="button" id="e-play">Spill av</button> <button type="button" id="e-del">Slett opptak</button></span>
    </fieldset>
    ${isNew || ctx.core ? "" : `<fieldset><legend>Plassen</legend>
      <button type="button" id="e-vis">Vis / skjul</button>
      <button type="button" id="e-clear">Tøm rute</button>
      <button type="button" id="e-move">Flytt</button>
      ${d.folder ? `<button type="button" id="e-open">Åpne for redigering</button>` : ""}
      <p class="warn">Flytt sjelden – barnet lærer seg hvor ordene står.</p></fieldset>`}
    <div class="actions"><button type="button" id="e-cancel">Avbryt</button><button type="button" id="e-save" class="primary">Lagre</button></div>
  </form>`;

  const q = (s) => dlg.querySelector(s);
  q("form").addEventListener("submit", (e) => e.preventDefault());
  const setPreview = (url) => { previewUrl = url; q("#e-preview").src = url; };
  const thumbs = (el, items, pick) => {
    el.replaceChildren(...items.map((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "thumb";
      b.innerHTML = `<img alt="" src="${esc(it.img)}"><span>${esc(it.label || "")}</span>`;
      b.addEventListener("click", () => pick(it));
      return b;
    }));
  };

  q("#e-q").addEventListener("input", () => {
    const t = q("#e-q").value.trim().toLowerCase();
    const hits = t ? app.vocab.bundled.filter((s) => s.label.toLowerCase().includes(t)).slice(0, 60) : [];
    thumbs(q("#e-results"), hits, (it) => {
      d.img = it.imgRaw || it.img; d.imgBlob = null; d.imgSource = null; setPreview(it.img);
    });
  });
  q("#e-ar").addEventListener("click", async () => {
    const t = q("#e-q").value.trim() || q("#e-label").value.trim();
    const box = q("#e-ares");
    if (!t) { box.textContent = "Skriv et søkeord først."; return; }
    box.textContent = "Søker …";
    try {
      const res = await fetch("https://api.arasaac.org/v1/pictograms/nb/search/" + encodeURIComponent(t));
      const list = (await res.json()).slice(0, 30);
      if (!list.length) { box.textContent = "Ingen treff."; return; }
      thumbs(box, list.map((p) => ({ img: `https://static.arasaac.org/pictograms/${p._id}/${p._id}_300.png`, label: "", pid: p._id })), async (it) => {
        try {
          const blob = await (await fetch(it.img)).blob();
          d.imgBlob = blob; d.imgSource = "arasaac";
          setPreview(URL.createObjectURL(blob));
        } catch (e) { box.textContent = "Kunne ikke hente bildet."; }
      });
    } catch (e) { box.textContent = "Ingen nettforbindelse."; }
  });
  q("#e-file").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      d.imgBlob = await resizeImage(f, 400); d.imgSource = null;
      setPreview(URL.createObjectURL(d.imgBlob));
    } catch (err) { alert("Kunne ikke lese bildet."); }
  });

  const showAudio = () => { q("#e-audio-btns").hidden = !audioUrl; };
  if (q("#e-rec")) {
    q("#e-rec").addEventListener("click", async () => {
      if (rec) { rec.stop(); return; }
      try {
        rec = await startRecording(5, (n) => { q("#e-count").textContent = n > 0 ? `${n} s` : ""; });
        q("#e-rec").textContent = "Stopp";
        const blob = await rec.done;
        rec = null;
        q("#e-rec").textContent = "Spill inn";
        d.audioBlob = blob; d.audioRemove = false;
        audioUrl = URL.createObjectURL(blob);
        q("#e-count").textContent = "";
        showAudio();
      } catch (err) { rec = null; q("#e-count").textContent = "Ingen tilgang til mikrofon."; }
    });
  }
  q("#e-play").addEventListener("click", () => { if (audioUrl) new Audio(audioUrl).play().catch(() => {}); });
  q("#e-del").addEventListener("click", () => { d.audioBlob = null; d.audioRemove = true; audioUrl = null; showAudio(); });

  const finish = () => { if (rec) rec.stop(); dlg.close(); };
  q("#e-cancel").addEventListener("click", finish);
  dlg.addEventListener("close", () => { if (rec) rec.stop(); }, { once: true });

  if (q("#e-vis")) {
    q("#e-vis").addEventListener("click", async () => {
      await toggleVisible(id);
      finish();
      await app.reload();
    });
    q("#e-clear").addEventListener("click", async () => {
      boardCells(ctx.boardId)[ctx.idx] = null;
      await saveUser(); finish(); await app.reload();
    });
    q("#e-move").addEventListener("click", () => {
      app.moveFrom = { boardId: ctx.boardId, idx: ctx.idx };
      finish(); updateBanner(); app.render();
    });
    if (q("#e-open")) q("#e-open").addEventListener("click", () => { finish(); app.setBoard(d.folder); });
  }

  q("#e-save").addEventListener("click", async () => {
    const u = getUser();
    const label = q("#e-label").value.trim();
    if (!label) { q("#e-label").focus(); return; }
    const asFolder = !!(q("#e-folder") && q("#e-folder").checked);
    const key = id || newId("u");
    const o = Object.assign({}, id && u.symbols[id] || {});
    o.label = label;
    o.cls = asFolder ? "folder" : dlg.querySelector('input[name="cls"]:checked').value;
    const snd = q("#e-sound").value.trim();
    if (snd) o.sound = snd; else if (orig && orig.sound) o.sound = ""; else delete o.sound;
    if (q("#e-fav").checked) o.fav = true; else delete o.fav;
    if (d.imgBlob) {
      const mid = newId("m");
      await mediaPut(mid, d.imgBlob);
      o.img = "media:" + mid;
      o.imgSource = d.imgSource;
    } else if (isNew || d.img !== (orig && orig.imgRaw)) {
      o.img = d.img; o.imgSource = null;
    }
    if (d.audioBlob) {
      const mid = newId("m");
      await mediaPut(mid, d.audioBlob);
      o.audio = "media:" + mid;
    } else if (d.audioRemove) o.audio = null;
    if (isNew) {
      if (asFolder) {
        const bid = newId("b");
        u.boards[bid] = { title: label, cols: 5, rows: 4, cells: ["tilbake", ...Array(19).fill(null)] };
        o.to = bid;
      }
      u.symbols[key] = o;
      boardCells(ctx.boardId)[ctx.idx] = key;
    } else u.symbols[key] = o;
    await saveUser();
    finish();
    await app.reload();
  });

  dlg.showModal();
}

export async function toggleVisible(id) {
  const u = getUser();
  const s = app.settings;
  if (s.preset.limited) {
    const b = app.vocab.boards[app.boardId];
    const cur = new Set(s.visible[app.boardId] || defaultVisible(b, app.vocab));
    if (cur.has(id)) cur.delete(id); else cur.add(id);
    const visible = Object.assign({}, s.visible, { [app.boardId]: [...cur] });
    await saveSettings({ visible });
  } else {
    const o = Object.assign({}, u.symbols[id] || {});
    if (app.vocab.symbols[id].hidden) delete o.hidden; else o.hidden = true;
    u.symbols[id] = o;
    await saveUser();
  }
}

export { PRESETS };
