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
    l.style.setProperty("--n", Math.max(4, ...String(sym.label).split(/\s+/).map((w) => w.length))); // see .lbl in app.css
    b.append(l);
  }
  if (sym.fav) {
    const f = document.createElement("span");
    f.className = "fav";
    f.textContent = "★";
    b.append(f);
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
    allowed = new Set(opts.visible[boardId] || defaultVisible(board, vocab));
  }
  board.cells.forEach((id, idx) => {
    const sym = id && vocab.symbols[id];
    const keep = id === "tilbake";
    const hidden = sym && !keep && ((allowed && !allowed.has(id)) || sym.hidden);
    let node;
    if (sym && !hidden) {
      node = makeCard(id, sym, opts.showLabels);
    } else if (opts.adult) {
      if (sym) { node = makeCard(id, sym, opts.showLabels); node.classList.add("dim"); }
      else { node = document.createElement("button"); node.type = "button"; node.className = "card empty"; node.dataset.id = ""; node.textContent = "+"; }
    } else {
      node = document.createElement("div");
      node.className = "gap";
    }
    node.dataset.idx = idx;
    if (opts.moveFrom === idx) node.classList.add("moving");
    el.append(node);
  });
}

// Activate on pointerup inside the same card as pointerdown; ignore quick repeats.
export function attachTouch(root, onActivate, getDebounce) {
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
    const key = c.dataset.id || "i" + c.dataset.idx;
    const now = performance.now();
    if (now - (last.get(key) || -1e9) < getDebounce()) return;
    last.set(key, now);
    onActivate(c.dataset.id, c.dataset.idx === undefined ? -1 : Number(c.dataset.idx), c);
    c.classList.add("hit");
    setTimeout(() => c.classList.remove("hit"), 120);
  });
  root.addEventListener("contextmenu", (e) => e.preventDefault());
}

// PECS phase 1-2 default: the child's favourites on this board, otherwise one picture.
export function defaultVisible(board, vocab) {
  const items = board.cells.filter((c) => c && !vocab.symbols[c].to);
  const fav = items.filter((c) => vocab.symbols[c].fav);
  return fav.length ? fav : items.slice(0, 1);
}
