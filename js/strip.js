// PECS sentence strip (phase 4+). Created once; configure() is called after every reload.
import { makeCard } from "./board.js";
import { speak } from "./speech.js";

const MAX = 8;
let items = [];
let vocab = null;
let settings = null;
let lastFase = null;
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

export function initStrip() {
  cards().addEventListener("pointerup", () => {
    const ids = items.filter((id) => vocab.symbols[id]);
    if (ids.length) speak(ids.map((id) => vocab.symbols[id].label).join(" "));
  });
  document.getElementById("strip-back").addEventListener("click", () => { items.pop(); render(); });
  document.getElementById("strip-clear").addEventListener("click", reset);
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
