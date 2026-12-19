// Export / import of the whole user setup as one JSON file.
import { getUser, kvGet, kvSet, mediaAll, mediaClear, mediaPut, saveSettings } from "./store.js";

function toDataURL(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

export async function buildExport(withLog) {
  const media = {};
  for (const [id, blob] of await mediaAll()) media[id] = await toDataURL(blob);
  const out = { app: "snakkebrett", schema: 1, exported: new Date().toISOString(), user: getUser(), media };
  if (withLog) out.log = (await kvGet("log")) || {};
  return out;
}

export function validateImport(obj) {
  if (!obj || obj.app !== "snakkebrett") throw new Error("Dette er ikke en Snakkebrett-fil.");
  if (obj.schema !== 1) throw new Error("Filen er laget av en nyere eller ukjent versjon av Snakkebrett.");
  if (!obj.user || typeof obj.user !== "object" || !obj.user.symbols || !obj.user.boards) {
    throw new Error("Filen mangler brettdata.");
  }
}

// Replaces user data and media. Does not reload (the caller does).
export async function applyImport(obj) {
  validateImport(obj);
  await mediaClear();
  for (const [id, url] of Object.entries(obj.media || {})) {
    await mediaPut(id, await (await fetch(url)).blob());
  }
  await kvSet("user", obj.user);
  if (obj.log) await kvSet("log", obj.log);
}

export async function exportFile(withLog) {
  await saveSettings({ lastExport: new Date().toISOString() });
  const data = await buildExport(withLog);
  const name = `snakkebrett-${data.exported.slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Snakkebrett" }); return; } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
