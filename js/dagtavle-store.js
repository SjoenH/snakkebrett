// Visual day schedule data. Pure helpers take the data object (dt) so they can be tested without storage.
// Setup lives in user.dagtavle (exported with the backup). Tick state is per device (kv "dagtavle.status").
import { getUser, saveUser, kvGet, kvSet, newId } from "./store.js";

// Kindergarten weekday colours, in one place so they are easy to change.
export const DAGER = [
  { k: "man", navn: "Mandag", farge: "#4caf50" },
  { k: "tir", navn: "Tirsdag", farge: "#5668af" },
  { k: "ons", navn: "Onsdag", farge: "#d9d9d9" },
  { k: "tor", navn: "Torsdag", farge: "#8d6e4c" },
  { k: "fre", navn: "Fredag", farge: "#f6cc4b" },
  { k: "lor", navn: "Lørdag", farge: "#f7b8d2" },
  { k: "son", navn: "Søndag", farge: "#e0403a" },
];
export const COOLDOWN_MS = 2000;

export function isoDate(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const weekKey = (d) => DAGER[(d.getDay() + 6) % 7].k;
export const parseIso = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };

export const emptyDt = () => ({
  maler: Object.fromEntries(DAGER.map((x) => [x.k, []])), dager: {},
  innst: { visTid: false, lydVedSlutt: false, visImorgen: true, autoFolgTid: false, kanKrysse: false },
});
const copy = (s) => Object.assign({}, s);

// ---- pure schedule logic ----
export function dagForDt(dt, date) {
  const iso = isoDate(date), key = weekKey(date), o = dt.dager[iso];
  if (o) return { iso, key, steps: o.steps.map(copy), fra: o.fra || key, endret: true };
  return { iso, key, steps: (dt.maler[key] || []).map(copy), fra: key, endret: false };
}
export function lagreMalDt(dt, key, steps) { dt.maler[key] = steps.map((s) => { const c = copy(s); delete c.endret; return c; }); }
export function lagreDagDt(dt, iso, steps) {
  const key = weekKey(parseIso(iso));
  const T = (dt.maler[key] || []).map((s) => s.id);
  const common = steps.map((s) => s.id).filter((id) => T.includes(id));
  const tcommon = T.filter((id) => common.includes(id));
  dt.dager[iso] = { fra: key, steps: steps.map((s) => {
    const c = copy(s), j = common.indexOf(s.id);
    if (j < 0 || common[j] !== tcommon[j]) c.endret = true; else delete c.endret;
    return c;
  }) };
}
export function tilbakestillDagDt(dt, iso) { delete dt.dager[iso]; }

const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
// Index of the current step, or -1 when the day is done. Default: first step not ticked off.
// With autoFolgTid (and times set): the last step whose start time has passed.
export function naaIndex(steps, st, now, autoFolgTid) {
  if (autoFolgTid && steps.some((s) => s.start)) {
    const hm = now.getHours() * 60 + now.getMinutes();
    let idx = -1;
    steps.forEach((s, i) => { if (s.start && toMin(s.start) <= hm) idx = i; });
    if (idx >= 0) return idx;
  }
  const done = new Set((st && st.done) || []);
  return steps.findIndex((s) => !done.has(s.id));
}
export const canTick = (st, nowMs) => nowMs - ((st && st.sist) || 0) >= COOLDOWN_MS;
export function timerFrac(step, startedMs, nowMs) {
  if (!step.min || !startedMs) return null;
  return Math.max(0, Math.min(1, 1 - (nowMs - startedMs) / (step.min * 60000)));
}
export function tick(map, iso, id, nowMs) {
  const st = (map[iso] = map[iso] || { done: [], startet: {} });
  if (!canTick(st, nowMs) || st.done.includes(id)) return false;
  st.done.push(id); st.sist = nowMs; st.log = (st.log || []).concat(id);
  return true;
}
export function untick(map, iso) {
  const st = map[iso];
  if (!st || !st.done.length) return false;
  st.done.pop(); st.sist = 0;
  return true;
}

// ---- storage wrappers ----
const EKSEMPEL = "data/eksempeluke.json";
export async function getDt() {
  const u = getUser();
  if (!u.dagtavle) {
    const ex = await (await fetch(EKSEMPEL)).json();
    const dt = emptyDt();
    for (const d of DAGER) dt.maler[d.k] = (d.k === "lor" || d.k === "son" ? ex.helg : ex.ukedag).map((s) => Object.assign({ id: newId("s") }, s));
    dt.eksempel = true;
    u.dagtavle = dt;
    await saveUser();
  }
  u.dagtavle.innst = Object.assign(emptyDt().innst, u.dagtavle.innst);
  return u.dagtavle;
}
export async function lagreMal(key, steps) { const dt = await getDt(); lagreMalDt(dt, key, steps); delete dt.eksempel; await saveUser(); }
export async function lagreDag(iso, steps) { const dt = await getDt(); lagreDagDt(dt, iso, steps); delete dt.eksempel; await saveUser(); }
export async function tilbakestillDag(iso) { const dt = await getDt(); tilbakestillDagDt(dt, iso); await saveUser(); }
export async function lagreInnst(p) { const dt = await getDt(); Object.assign(dt.innst, p); await saveUser(); }
export async function dagFor(date) { return dagForDt(await getDt(), date); }

const SK = "dagtavle.status";
let smap = null;
export async function loadStatus() {
  if (!smap) {
    try { smap = (await kvGet(SK)) || {}; } catch (e) { smap = {}; }
    const cutoff = isoDate(addDays(new Date(), -7));
    for (const k of Object.keys(smap)) if (k < cutoff) delete smap[k];
  }
  return smap;
}
export const saveStatus = async () => { try { await kvSet(SK, smap); } catch (e) { /* ignore */ } };
export const status = async (iso) => (await loadStatus())[iso] || { done: [], startet: {} };
export async function merkFerdig(iso, id, nowMs = Date.now()) { const ok = tick(await loadStatus(), iso, id, nowMs); if (ok) await saveStatus(); return ok; }
export async function angre(iso) { const ok = untick(await loadStatus(), iso); if (ok) await saveStatus(); return ok; }
