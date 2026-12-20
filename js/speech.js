// Speech. Order: an adult's own recording (sym.audio), then the bundled recorded
// Norwegian voice (lyd/*.mp3 via data/lyd.json, made by tools/lydfiler.py), then the device voice.
let voices = [];
let mode = "innspilt"; // settings.stemme: "innspilt" (bundled clips) or "enhet" (device voice only)
let clips = null; // normalised phrase -> mp3 path
let longest = 1; // most words in one phrase
let player = null; // one reused <audio>: after the first tap it may play again on iOS
let queue = [];

// Must match norm() in tools/lydfiler.py.
const norm = (t) => String(t).toLowerCase().replace(/[.,:;!?«»"()]/g, " ").replace(/\s+/g, " ").trim();

async function loadClips() {
  try {
    clips = await (await fetch("data/lyd.json")).json();
    longest = Math.max(1, ...Object.keys(clips).map((k) => k.split(" ").length));
  } catch (e) { clips = {}; }
}

// Split text into known phrases, longest first. null if any word is not covered,
// so one sentence never mixes the recorded voice and the device voice.
function toClips(text) {
  if (!clips) return null;
  const w = norm(text).split(" ").filter(Boolean);
  const out = [];
  for (let i = 0; i < w.length;) {
    let hit = null;
    for (let n = Math.min(longest, w.length - i); n > 0 && !hit; n--) {
      const k = w.slice(i, i + n).join(" ");
      if (clips[k]) { hit = clips[k]; i += n; }
    }
    if (!hit) return null;
    out.push(hit);
  }
  return out.length ? out : null;
}

// For tools/test_lyd.html: the clip list a text would play, or null (device voice).
export async function clipsFor(text) {
  if (!clips) await loadClips();
  return toClips(text);
}

function stopAll() {
  queue = [];
  if (player) player.pause();
  if (current) { current.pause(); current = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

function playList(list) {
  if (!player) {
    player = new Audio();
    player.addEventListener("ended", () => { const nx = queue.shift(); if (nx) start(nx); });
  }
  queue = list.slice(1);
  start(list[0]);
}
function start(src) {
  player.src = src;
  player.playbackRate = rate / 0.9; // 0.9 is the default speech rate
  if ("preservesPitch" in player) player.preservesPitch = true;
  player.play().catch(() => {});
}
let chosen = null;
let usedFallback = false;
let rate = 0.9;
let preferredURI = null;
let current = null;

function pick() {
  voices = speechSynthesis.getVoices();
  const by = (f) => voices.find(f);
  const lc = (v) => v.lang.replace("_", "-").toLowerCase();
  chosen = (preferredURI && by((v) => v.voiceURI === preferredURI))
    || by((v) => lc(v) === "nb-no") || by((v) => lc(v) === "nb")
    || by((v) => lc(v) === "no-no") || by((v) => lc(v) === "no")
    || by((v) => /^(nb|no)/.test(lc(v)))
    || null;
  usedFallback = false;
  if (!chosen) {
    chosen = by((v) => /^(da|sv)/.test(lc(v))) || null;
    usedFallback = !!chosen;
  }
}

export function configureSpeech(settings) {
  rate = Math.min(1.3, Math.max(0.5, settings.rate || 0.9));
  mode = settings.stemme || "innspilt";
  if (!("speechSynthesis" in window)) return;
  preferredURI = settings.voiceURI || null;
  pick();
}

export function initSpeech(settings) {
  // iOS: play through the silent switch, like a talking device should
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* ignore */ }
  loadClips();
  configureSpeech(settings);
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.addEventListener("voiceschanged", pick);
}

// Voices for the settings list, Norwegian first.
export function listVoices() {
  const isNo = (v) => /^(nb|no)/i.test(v.lang.replace("_", "-"));
  return speechSynthesis.getVoices().slice().sort((a, b) => isNo(b) - isNo(a));
}

export function testVoice(uri, text) {
  const v = speechSynthesis.getVoices().find((x) => x.voiceURI === uri);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "nb-NO";
  u.rate = rate;
  speechSynthesis.speak(u);
}

export function hasNorwegianVoice() {
  return !!chosen && !usedFallback;
}

// True when the bundled recorded voice is in use, so a missing device voice does not matter.
export function usesRecordedVoice() {
  return mode === "innspilt";
}

export function speak(text) {
  stopAll();
  if (mode === "innspilt") {
    const list = toClips(text);
    if (list) { playList(list); return; }
  }
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = chosen ? chosen.lang : "nb-NO";
  if (chosen) u.voice = chosen;
  u.rate = rate;
  speechSynthesis.speak(u);
}

export function speakSymbol(sym) {
  if (sym.audio) {
    stopAll();
    current = new Audio(sym.audio);
    current.play().catch(() => {});
    return;
  }
  speak(sym.sound ? sym.label + ". " + sym.sound : sym.label);
}
