// Rendering and touch handling for cards. Cells never move: gaps stay in the grid.
export function makeCard(id, sym, showLabels) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "card " + sym.cls;
  b.dataset.id = id;
  const img = document.createElement("img");
  img.src = sym.img;
  img.alt = "";
  img.draggable = false;
  b.append(img);
  if (showLabels) {
    const l = document.createElement("span");
    l.className = "lbl";
    l.textContent = sym.label;
    b.append(l);
  }
  return b;
}

export function renderBoard(el, vocab, boardId, opts) {
  const board = vocab.boards[boardId];
  el.style.setProperty("--cols", board.cols);
  el.style.setProperty("--rows", board.rows);
  el.replaceChildren();
  let allowed = null;
  if (opts.limited) {
    allowed = new Set(opts.visible[boardId]
      || board.cells.filter((c) => c && !vocab.symbols[c].to).slice(0, 4));
  }
  for (const id of board.cells) {
    if (!id || (allowed && !allowed.has(id) && id !== "tilbake")) {
      const g = document.createElement("div");
      g.className = "gap";
      el.append(g);
    } else {
      el.append(makeCard(id, vocab.symbols[id], opts.showLabels));
    }
  }
}

// Activate on pointerup inside the same card as pointerdown; ignore quick repeats.
export function attachTouch(root, onActivate, debounceMs) {
  const last = new Map();
  let down = null;
  const cardOf = (e) => e.target.closest && e.target.closest(".card");
  root.addEventListener("pointerdown", (e) => { down = cardOf(e); });
  root.addEventListener("pointercancel", () => { down = null; });
  root.addEventListener("pointerup", (e) => {
    const c = cardOf(e);
    const started = down;
    down = null;
    if (!c || c !== started) return;
    const id = c.dataset.id;
    const now = performance.now();
    if (now - (last.get(id) || -1e9) < debounceMs) return;
    last.set(id, now);
    onActivate(id);
    c.classList.add("hit");
    setTimeout(() => c.classList.remove("hit"), 120);
  });
  root.addEventListener("contextmenu", (e) => e.preventDefault());
}
