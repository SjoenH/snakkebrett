import { loadVocab, loadSettings } from "./store.js";
import { initSpeech, speakSymbol, hasNorwegianVoice } from "./speech.js";
import { renderBoard, makeCard, attachTouch } from "./board.js";
import { createStrip } from "./strip.js";

async function init() {
  const vocab = await loadVocab();
  const settings = loadSettings();
  const preset = settings.preset;
  initSpeech(settings);
  document.body.classList.toggle("no-labels", !settings.showLabels);
  document.getElementById("app").classList.add(settings.fase);

  const strip = createStrip(vocab, settings);
  const boardEl = document.getElementById("board");
  const coreEl = document.getElementById("core");
  let boardId = new URLSearchParams(location.search).get("board");
  if (!vocab.boards[boardId]) boardId = vocab.home;

  const show = () => renderBoard(boardEl, vocab, boardId,
    { limited: preset.limited, visible: settings.visible, showLabels: settings.showLabels });
  show();

  if (preset.core) {
    coreEl.hidden = false;
    coreEl.style.setProperty("--ncore", vocab.core.length);
    coreEl.replaceChildren(...vocab.core.map((id) => makeCard(id, vocab.symbols[id], settings.showLabels)));
  }

  function activate(id) {
    const sym = vocab.symbols[id];
    speakSymbol(sym);
    if (sym.to && vocab.boards[sym.to]) { boardId = sym.to; show(); }
    else strip.add(id);
  }
  attachTouch(boardEl, activate, settings.debounceMs);
  attachTouch(coreEl, activate, settings.debounceMs);

  const warn = () => { document.getElementById("warn").hidden = hasNorwegianVoice() || !("speechSynthesis" in window); };
  setTimeout(warn, 1500);
  if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", () => setTimeout(warn, 300));

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
init();
