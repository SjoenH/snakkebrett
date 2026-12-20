// PECS sentence strip (phase 4+). Created once; configure() is called after every reload.
// The strip is the one sentence: the grid adds to it, and the rings (js/ring.js) set it whole.
import { makeCard } from "./board.js";
import { speak } from "./speech.js";
import { recast } from "./grammatikk.js";

const MAX = 8;
let items = [];
let vocab = null;
let settings = null;
let lastFase = null;
let onEdit = null;
const root = () => document.getElementById("strip");
const cards = () => document.getElementById("strip-cards");

function render() {
  cards().replaceChildren(...items.filter((id) => vocab.symbols[id])
    .map((id) => makeCard(id, vocab.symbols[id], true)));
}
function reset() {
  items = settings.preset.startWithIWant ? ["jeg", "vil-ha"] : [];
  render();
}
const edited = () => { if (onEdit) onEdit(); };

// Say a sentence: the child's words, with grammar added when «Utvid talen» is on (js/grammatikk.js).
export function sayWords(ids) {
  ids = ids.filter((id) => vocab.symbols[id]);
  if (!ids.length) return;
  speak(settings.utvidTale ? recast(ids, vocab) : ids.map((id) => vocab.symbols[id].label).join(" "));
}

export function initStrip() {
  cards().addEventListener("pointerup", () => sayWords(items));
  document.getElementById("strip-back").addEventListener("click", () => { items.pop(); render(); edited(); });
  document.getElementById("strip-clear").addEventListener("click", () => { reset(); edited(); });
  cards().addEventListener("contextmenu", (e) => e.preventDefault());
}

export function configureStrip(v, s) {
  vocab = v; settings = s;
  root().hidden = !s.preset.strip;
  if (lastFase !== s.fase) { lastFase = s.fase; reset(); } else render();
}

export function addToStrip(id) {
  if (!settings.preset.strip || items.length >= MAX) return;
  items.push(id);
  render();
}

export const getStrip = () => items.slice();
export function setStrip(ids) { items = ids.slice(0, MAX); render(); }
export function onStripEdit(fn) { onEdit = fn; }
