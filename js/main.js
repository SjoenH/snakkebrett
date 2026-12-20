import { loadVocab, loadSettings, loadUser } from "./store.js";
import { initSpeech, configureSpeech, speakSymbol, hasNorwegianVoice, usesRecordedVoice } from "./speech.js";
import { renderBoard, makeCard, attachTouch } from "./board.js";
import { initStrip, configureStrip, addToStrip, sayWords, onStripEdit } from "./strip.js";
import { renderRing, attachRing, loadRing } from "./ring.js";
import { loadSetninger } from "./grammatikk.js";
import { initAdult, adultTap, enterAdult, exitAdult, openEdit } from "./adult.js";
import { openSettings } from "./settingsui.js";
import { openFirstThen } from "./firstthen.js";
import { openDag } from "./dagtavle-vis.js";
import { openDagEditor } from "./dagtavle-edit.js";
import { initLaere, openCoach, recordTap, applyGuide, startSession, setModelling } from "./laere.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

const app = {
  vocab: null, settings: null, boardId: null, adult: false, moveFrom: null,
  async reload() {
    app.vocab = await loadVocab();
    app.settings = await loadSettings();
    const root = $("app");
    root.className = app.settings.fase;
    document.body.classList.toggle("no-labels", !app.settings.showLabels);
    configureSpeech(app.settings);
    configureStrip(app.vocab, app.settings);
    app.render();
  },
  render() {
    if (!app.vocab.boards[app.boardId]) app.boardId = app.vocab.home;
    const s = app.settings;
    renderBoard($("board"), app.vocab, app.boardId, { limited: s.preset.limited, visible: s.visible,
      showLabels: s.showLabels, adult: app.adult, moveFrom: app.moveFrom && app.moveFrom.boardId === app.boardId ? app.moveFrom.idx : null });
    const ring = s.brett === "ringer" && !app.adult; // adults edit on the grid
    $("board").hidden = ring;
    $("ring").hidden = !ring;
    $("strip").hidden = !s.preset.strip || ring; // the rings show the sentence themselves
    if (ring) renderRing($("ring"), app.vocab, { showLabels: s.showLabels, autoSay: s.lesSetning });
    const core = $("core");
    core.hidden = !s.preset.core || ring;
    if (s.preset.core && !ring) {
      const ids = app.vocab.core.filter((id) => app.vocab.symbols[id]);
      core.style.setProperty("--ncore", ids.length);
      core.replaceChildren(...ids.map((id) => {
        const c = makeCard(id, app.vocab.symbols[id], s.showLabels);
        c.dataset.core = "1";
        return c;
      }));
    }
    applyGuide();
  },
  openCoach: (view, opts) => openCoach(view, opts),
  setBoard(id) { app.boardId = id; app.render(); },
};

function onActivate(id, idx, card) {
  if (app.adult) {
    adultTap({ id, idx, core: !!card.dataset.core });
    return;
  }
  const sym = app.vocab.symbols[id];
  if (!sym) return;
  speakSymbol(sym);
  recordTap(id);
  if (sym.to && app.vocab.boards[sym.to]) app.setBoard(sym.to);
  else addToStrip(id);
}

async function init() {
  await loadUser();
  initStrip();
  initSpeech(await loadSettings());
  app.boardId = params.get("board");
  await app.reload();
  if (!app.vocab.boards[app.boardId]) app.boardId = app.vocab.home;
  app.render();

  const deb = () => (app.adult ? 0 : app.settings.debounceMs);
  attachTouch($("board"), onActivate, deb);
  attachTouch($("core"), onActivate, deb);
  loadRing().catch(() => {});
  loadSetninger();
  attachRing($("ring"), {
    pick(id) {
      const sym = app.vocab.symbols[id];
      if (!sym) return;
      speakSymbol(sym);
      recordTap(id);
    },
    say: sayWords,
  });
  onStripEdit(() => app.render());
  initAdult(app);
  initLaere(app);
  const showDag = (mode) => openDag(app, { mode, demo: params.get("demo") === "1" });
  $("b-dag").addEventListener("click", () => openDagEditor(app, { onShow: () => showDag("dag") }));
  $("f-dag").addEventListener("click", (e) => { e.preventDefault(); showDag("dag"); });
  $("b-settings").addEventListener("click", () => openSettings(app));
  $("b-first").addEventListener("click", () => openFirstThen(app, { onGiveToChild: () => { exitAdult(); } }));

  const warn = () => { $("warn").hidden = usesRecordedVoice() || hasNorwegianVoice() || !("speechSynthesis" in window); };
  setTimeout(warn, 1500);
  if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", () => setTimeout(warn, 300));

  // Testing only: ?debug=voksen | forstsa | rediger | innstillinger
  const dbg = params.get("debug");
  if (dbg === "voksen") enterAdult();
  if (dbg === "forstsa") { enterAdult(); openFirstThen(app, { onGiveToChild: exitAdult }); }
  if (dbg === "rediger") { enterAdult(); openEdit({ id: app.vocab.boards[app.boardId].cells[1], idx: 1, boardId: app.boardId }); }
  if (dbg === "innstillinger") { enterAdult(); openSettings(app); }

  if (dbg === "veileder") { enterAdult(); openCoach(); }
  if (dbg === "trening") { startSession(1, params.get("demo") === "1"); }
  if (dbg === "fremgang") { enterAdult(); openCoach("fremgang", { demo: params.get("demo") === "1" }); }
  if (dbg === "modeller") setModelling(true);

  if (dbg === "dagtavle") { enterAdult(); openDagEditor(app, { onShow: () => showDag("dag") }); }
  if (params.get("vis") === "dag") showDag("dag");
  if (params.get("vis") === "tavle") showDag("tavle");

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
init();
