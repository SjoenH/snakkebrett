// PECS sentence strip (phase 4+).
import { makeCard } from "./board.js";
import { speak } from "./speech.js";

const MAX = 8;

export function createStrip(vocab, settings) {
  const root = document.getElementById("strip");
  const cards = document.getElementById("strip-cards");
  let items = [];

  function initial() {
    return settings.preset.startWithIWant ? ["jeg", "vil-ha"] : [];
  }
  function render() {
    cards.replaceChildren(...items.map((id) => makeCard(id, vocab.symbols[id], true)));
  }
  function reset() { items = initial(); render(); }

  cards.addEventListener("pointerup", () => {
    if (items.length) speak(items.map((id) => vocab.symbols[id].label).join(" "));
  });
  document.getElementById("strip-back").addEventListener("click", () => { items.pop(); render(); });
  document.getElementById("strip-clear").addEventListener("click", reset);
  cards.addEventListener("contextmenu", (e) => e.preventDefault());

  root.hidden = !settings.preset.strip;
  if (settings.preset.strip) reset();

  return {
    add(id) {
      if (!settings.preset.strip || items.length >= MAX) return;
      items.push(id);
      render();
    },
  };
}
