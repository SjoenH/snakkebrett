// Storage (IndexedDB), vocabulary merge and settings. User data = overrides on top of data/standard.json.
const DB = "snakkebrett";
const LS_KEY = "snakkebrett.settings";

export const PRESETS = {
  "fase1-2": { strip: false, core: false, startWithIWant: false, limited: true,
    info: "Få, store bilder. Bare noen få ord vises, og resten av plassene står tomme." },
  "fase3": { strip: false, core: true, startWithIWant: false, limited: false,
    info: "Alle bildene, og kjerneordene øverst. Ingen setningsstripe." },
  "fase4": { strip: true, core: true, startWithIWant: true, limited: false,
    info: "Setningsstripe som starter med «jeg vil ha». Anbefalt start." },
  "fase5-6": { strip: true, core: true, startWithIWant: false, limited: false,
    info: "Som fase 4, men barnet bygger setningen selv." },
};

const DEFAULTS = { fase: "fase4", showLabels: true, rate: 0.9, voiceURI: null, debounceMs: 400,
  visible: {}, firstThen: null, laerefase: null, log: false, lastExport: null, hud: "lys", stemme: "innspilt",
  brett: "rutenett", utvidTale: true, lesSetning: true };

// Skin tone for symbols that show people. data/hud.json lists the images that have a
// variant in symbols/hud-<tone>/ (made by tools/hudfarge.py).
export const HUD = { lys: "Lys", mork: "Mørk hud, svart krøllete hår" };
let hudList = null;
async function hudPath(img, tone) {
  if (typeof img !== "string" || !img.startsWith("symbols/")) return img;
  img = img.replace(/^symbols\/hud-[a-z]+\//, "symbols/"); // stored paths are always the light original
  if (!tone || tone === "lys") return img;
  if (!hudList) hudList = await (await fetch("data/hud.json")).json();
  return (hudList[tone] || []).includes(img) ? img.replace("symbols/", `symbols/hud-${tone}/`) : img;
}

// ---- IndexedDB helpers ----
let dbp = null;
function db() {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("kv");
        r.result.createObjectStore("media");
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => res(r && r.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const kvGet = (k) => tx("kv", "readonly", (s) => s.get(k));
export const kvSet = (k, v) => tx("kv", "readwrite", (s) => s.put(v, k));
export const mediaGet = (id) => tx("media", "readonly", (s) => s.get(id));
export const mediaPut = (id, blob) => tx("media", "readwrite", (s) => s.put(blob, id));
export const mediaClear = () => tx("media", "readwrite", (s) => s.clear());
export async function mediaAll() {
  const keys = await tx("media", "readonly", (s) => s.getAllKeys());
  const vals = await tx("media", "readonly", (s) => s.getAll());
  return keys.map((k, i) => [k, vals[i]]);
}
export const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// ---- user data ----
let user = null;
export const getUser = () => user;
export async function loadUser() {
  let u = null;
  try { u = await kvGet("user"); } catch (e) { /* IndexedDB unavailable */ }
  if (!u) {
    u = { schema: 1, symbols: {}, boards: {}, settings: {} };
    try {
      const old = JSON.parse(localStorage.getItem(LS_KEY));
      if (old) { delete old.preset; u.settings = old; }
      await kvSet("user", u);
      localStorage.removeItem(LS_KEY);
    } catch (e) { /* ignore */ }
  }
  user = u;
  return u;
}
export async function saveUser() {
  try { await kvSet("user", user); } catch (e) { /* ignore */ }
}
export async function saveSettings(patch) {
  Object.assign(user.settings, patch);
  await saveUser();
}

// ---- vocabulary ----
let urls = [];
async function resolveMedia(raw) {
  if (typeof raw === "string" && raw.startsWith("media:")) {
    try {
      const blob = await mediaGet(raw.slice(6));
      if (blob) { const u = URL.createObjectURL(blob); urls.push(u); return u; }
    } catch (e) { /* ignore */ }
    return null;
  }
  return raw || null;
}

export async function loadVocab() {
  const base = await (await fetch("data/standard.json")).json();
  if (!user) await loadUser();
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  const v = JSON.parse(JSON.stringify(base));
  for (const [id, ov] of Object.entries(user.symbols)) {
    if (ov === null) delete v.symbols[id];
    else v.symbols[id] = Object.assign({}, v.symbols[id] || {}, ov);
  }
  for (const [id, ov] of Object.entries(user.boards)) {
    v.boards[id] = Object.assign({}, v.boards[id] || {}, ov);
  }
  const tone = user.settings.hud || "lys";
  for (const s of Object.values(v.symbols)) {
    s.imgRaw = s.img;
    s.img = await hudPath(s.img, tone);
    s.audioRaw = s.audio || null;
    s.img = (await resolveMedia(s.img)) || "icons/icon-192.png";
    s.audio = await resolveMedia(s.audio);
  }
  for (const b of Object.values(v.boards)) {
    b.cells = b.cells.map((c) => (c && v.symbols[c] ? c : null));
  }
  const seen = new Set();
  v.bundled = [];
  for (const [id, s] of Object.entries(base.symbols)) {
    if (s.to || seen.has(s.img)) continue;
    seen.add(s.img);
    v.bundled.push({ id, label: s.label, img: await hudPath(s.img, tone), imgRaw: s.img });
  }
  return v;
}

export async function loadSettings() {
  if (!user) await loadUser();
  const s = Object.assign({}, DEFAULTS, user.settings);
  const fase = new URLSearchParams(location.search).get("fase");
  if (fase && PRESETS[fase]) s.fase = fase;
  if (!PRESETS[s.fase]) s.fase = "fase4";
  s.preset = PRESETS[s.fase];
  return s;
}

// ---- usage log (local only) ----
let logData = null;
export async function logTap(id) {
  if (!logData) { try { logData = (await kvGet("log")) || {}; } catch (e) { logData = {}; } }
  const day = new Date().toISOString().slice(0, 10);
  logData[day] = logData[day] || {};
  logData[day][id] = (logData[day][id] || 0) + 1;
  try { await kvSet("log", logData); } catch (e) { /* ignore */ }
}
// Taps made by an adult in modelling mode are kept apart from the child's.
let modData = null;
export async function logModel(id) {
  if (!modData) { try { modData = (await kvGet("modlog")) || {}; } catch (e) { modData = {}; } }
  const day = new Date().toISOString().slice(0, 10);
  modData[day] = modData[day] || {};
  modData[day][id] = (modData[day][id] || 0) + 1;
  try { await kvSet("modlog", modData); } catch (e) { /* ignore */ }
}
export async function getOkter() {
  try { return (await kvGet("okter")) || []; } catch (e) { return []; }
}
export async function addOkt(o) {
  const all = await getOkter();
  all.push(o);
  try { await kvSet("okter", all); } catch (e) { /* ignore */ }
}
export async function getLog() {
  try { return (await kvGet("log")) || {}; } catch (e) { return {}; }
}
export async function clearLog() {
  logData = {};
  modData = {};
  try { await kvSet("modlog", {}); } catch (e) { /* ignore */ }
  try { await kvSet("log", {}); } catch (e) { /* ignore */ }
}
