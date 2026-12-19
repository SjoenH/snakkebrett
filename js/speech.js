// Text-to-speech with Norwegian voice selection. Recorded audio (sym.audio) wins when present.
let voices = [];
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
  if (!("speechSynthesis" in window)) return;
  rate = Math.min(1.3, Math.max(0.5, settings.rate || 0.9));
  preferredURI = settings.voiceURI || null;
  pick();
}

export function initSpeech(settings) {
  if (!("speechSynthesis" in window)) return;
  configureSpeech(settings);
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

export function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = chosen ? chosen.lang : "nb-NO";
  if (chosen) u.voice = chosen;
  u.rate = rate;
  speechSynthesis.speak(u);
}

export function speakSymbol(sym) {
  if (current) { current.pause(); current = null; }
  if (sym.audio) {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    current = new Audio(sym.audio);
    current.play().catch(() => {});
    return;
  }
  speak(sym.sound ? sym.label + ". " + sym.sound : sym.label);
}
