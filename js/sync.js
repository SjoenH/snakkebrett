// Export / import of the whole user setup as one JSON file.
import { getUser, kvGet, kvSet, getOkter, mediaAll, mediaClear, mediaPut, saveSettings } from "./store.js";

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
  if (withLog) {
    out.log = (await kvGet("log")) || {};
    out.modlog = (await kvGet("modlog")) || {};
    out.okter = await getOkter();
  }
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
  if (obj.modlog) await kvSet("modlog", obj.modlog);
  if (obj.okter) await kvSet("okter", obj.okter);
}

export async function exportFile(withLog) {
  await saveSettings({ lastExport: new Date().toISOString() });
  const data = await buildExport(withLog);
  const name = `snakkebrett-${data.exported.slice(0, 10)}.json`;
  await shareFile(new Blob([JSON.stringify(data)], { type: "application/json" }), name);
}

// Share sheet where available, otherwise a download. The adult chooses; nothing is sent automatically.
export async function shareFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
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
