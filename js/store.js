// Vocabulary and settings. Plan 2 merges user overrides inside loadVocab().
const KEY = "snakkebrett.settings";

export const PRESETS = {
  "fase1-2": { strip: false, core: false, startWithIWant: false, limited: true },
  "fase3": { strip: false, core: true, startWithIWant: false, limited: false },
  "fase4": { strip: true, core: true, startWithIWant: true, limited: false },
  "fase5-6": { strip: true, core: true, startWithIWant: false, limited: false },
};

export async function loadVocab() {
  const res = await fetch("data/standard.json");
  return await res.json();
}

export function loadSettings() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* ignore */ }
  const out = Object.assign({ fase: "fase4", showLabels: true, rate: 0.9, voiceURI: null,
    debounceMs: 400, visible: {} }, s);
  const fase = new URLSearchParams(location.search).get("fase");
  if (fase && PRESETS[fase]) out.fase = fase;
  if (!PRESETS[out.fase]) out.fase = "fase4";
  out.preset = PRESETS[out.fase];
  return out;
}

export function saveSettings(s) {
  const { preset, ...rest } = s;
  try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch (e) { /* ignore */ }
}
