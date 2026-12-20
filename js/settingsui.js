// Settings sheet (adult mode): phase, voice, speed, labels, delay, usage log, export/import, about.
import { PRESETS, HUD, saveSettings, getLog, clearLog, kvSet, getUser } from "./store.js";
import { listVoices, testVoice, hasNorwegianVoice, speak, usesRecordedVoice } from "./speech.js";
import { exportFile, applyImport, validateImport } from "./sync.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function openSettings(app) {
  const s = app.settings;
  const dlg = $("settings");
  const voices = "speechSynthesis" in window ? listVoices() : [];
  const arasaacInUse = Object.values(getUser().symbols).some((x) => x && x.imgSource === "arasaac");
  dlg.innerHTML = `
  <form method="dialog" class="sheet">
    <h2>Innstillinger</h2>
    <fieldset><legend>Fase</legend>${Object.entries(PRESETS).map(([k, p]) =>
      `<label class="row phase"><input type="radio" name="fase" value="${k}" ${k === s.fase ? "checked" : ""}>
       <span><b>${k.replace("fase", "Fase ").replace("-", "–")}</b><br><small>${esc(p.info)}</small></span></label>`).join("")}</fieldset>
    <fieldset><legend>Brett</legend>
      <label class="row"><input type="radio" name="brett" value="rutenett" ${(s.brett || "rutenett") === "rutenett" ? "checked" : ""}>
        <span><b>Rutenett</b><br><small>Faste ruter med mapper.</small></span></label>
      <label class="row"><input type="radio" name="brett" value="ringer" ${s.brett === "ringer" ? "checked" : ""}>
        <span><b>Ringer (prøveversjon)</b><br><small>Tre ringer fra midten og ut: hvem → vil eller gjøre → hva. Ett drag utover gir en hel setning, og trykk virker også. Trykk på et valgt ord for å ta det bort, og start et drag i midten for en ny setning. Ordene ligger alltid på samme sted. Voksenmodus viser rutenettet.</small></span></label>
      <label class="row"><input type="checkbox" id="s-les" ${s.lesSetning ? "checked" : ""}>
        <span>Les setningen av seg selv når barnet velger et ord i den ytterste ringen. Slå av hvis barnet skal øve på å trykke 🔊 selv.</span></label>
      <label class="row"><input type="checkbox" id="s-utvid" ${s.utvidTale ? "checked" : ""}>
        <span>Si setningen med småordene («jeg spise» blir «Jeg vil spise»). Stripen viser fortsatt barnets egne ord.</span></label>
    </fieldset>
    <fieldset><legend>Stemme</legend>
      <label class="row"><input type="radio" name="stemme" value="innspilt" ${(s.stemme || "innspilt") === "innspilt" ? "checked" : ""}>
        <span><b>Innspilt norsk stemme</b><br><small>Følger med appen og høres lik ut på alle enheter. Ord dere legger til selv, bruker stemmen på enheten.</small></span></label>
      <label class="row"><input type="radio" name="stemme" value="enhet" ${s.stemme === "enhet" ? "checked" : ""}>
        <span><b>Stemmen på enheten</b><br><small>Velg stemme under.</small></span></label>
      <button type="button" id="s-test-innspilt">▶ Test innspilt stemme</button>
      <select id="s-voice"><option value="">Automatisk (norsk først)</option>${voices.map((v) =>
        `<option value="${esc(v.voiceURI)}" ${v.voiceURI === s.voiceURI ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("")}</select>
      <button type="button" id="s-test">▶ Test</button>
      ${hasNorwegianVoice() || usesRecordedVoice() ? "" : `<p class="warn">Fant ingen norsk stemme. Se tipsene under «For voksne» i README.</p>`}
      <label>Talehastighet <input type="range" id="s-rate" min="0.5" max="1.3" step="0.05" value="${s.rate}"> <span id="s-rate-v">${s.rate}</span></label>
    </fieldset>
    <fieldset><legend>Hudfarge på personer</legend>
      <p><small>Velg det som ligner barnet. Gjelder alle bilder med mennesker, også dagtavlen og utskrift.</small></p>
      <div class="hudvalg">${Object.entries(HUD).map(([k, navn]) =>
        `<label class="row hud"><input type="radio" name="hud" value="${k}" ${k === (s.hud || "lys") ? "checked" : ""}>
         <img alt="" src="${k === "lys" ? "symbols/egne/jeg.svg" : `symbols/hud-${k}/egne/jeg.svg`}"><span>${esc(navn)}</span></label>`).join("")}</div>
    </fieldset>
    <label class="row"><input type="checkbox" id="s-labels" ${s.showLabels ? "checked" : ""}> Vis tekst under bildene</label>
    <label>Trykkforsinkelse <input type="range" id="s-deb" min="200" max="1000" step="50" value="${s.debounceMs}"> <span id="s-deb-v">${s.debounceMs} ms</span></label>
    <fieldset><legend>Bruksstatistikk (bare på denne enheten)</legend>
      <label class="row"><input type="checkbox" id="s-log" ${s.log ? "checked" : ""}> Tell trykk per ord</label>
      <div id="s-top"></div>
      <button type="button" id="s-clearlog">Slett logg</button>
    </fieldset>
    <fieldset><legend>Flytt til annen enhet</legend>
      <p><small>Sist eksportert: ${s.lastExport ? new Date(s.lastExport).toLocaleString("nb-NO") : "aldri"}. Eksporter etter endringer: nettleseren kan slette lokale data.</small></p>
      <label class="row"><input type="checkbox" id="s-exlog"> Ta med bruksstatistikk og treningsøkter</label>
      <button type="button" id="s-export">Eksporter</button>
      <label class="filebtn">Importer <input type="file" id="s-import" accept="application/json,.json"></label>
      <p id="s-msg" class="warn" hidden></p>
    </fieldset>
    <fieldset><legend>Om</legend><div id="s-om"></div>
      ${arasaacInUse ? "<p>Bilder fra ARASAAC er i bruk (CC BY-NC-SA, © Government of Aragón, Sergio Palao).</p>" : ""}</fieldset>
    <div class="actions"><button type="button" id="s-close" class="primary">Lukk</button></div>
  </form>`;
  const q = (x) => dlg.querySelector(x);
  q("form").addEventListener("submit", (e) => e.preventDefault());
  q("#s-om").append($("om-block").content.cloneNode(true));

  const apply = async (patch) => { await saveSettings(patch); await app.reload(); };
  dlg.querySelectorAll('input[name="fase"]').forEach((r) => r.addEventListener("change", () => apply({ fase: r.value })));
  dlg.querySelectorAll('input[name="brett"]').forEach((r) => r.addEventListener("change", () => apply({ brett: r.value })));
  q("#s-utvid").addEventListener("change", (e) => apply({ utvidTale: e.target.checked }));
  q("#s-les").addEventListener("change", (e) => apply({ lesSetning: e.target.checked }));
  dlg.querySelectorAll('input[name="stemme"]').forEach((r) => r.addEventListener("change", () => apply({ stemme: r.value })));
  q("#s-test-innspilt").addEventListener("click", () => {
    if (usesRecordedVoice()) speak("Hei, dette er Snakkebrett.");
    else { apply({ stemme: "innspilt" }).then(() => speak("Hei, dette er Snakkebrett.")); }
  });
  q("#s-voice").addEventListener("change", (e) => apply({ voiceURI: e.target.value || null }));
  q("#s-test").addEventListener("click", () => testVoice(q("#s-voice").value || s.voiceURI, "Hei, dette er Snakkebrett."));
  q("#s-rate").addEventListener("input", (e) => { q("#s-rate-v").textContent = e.target.value; });
  q("#s-rate").addEventListener("change", (e) => apply({ rate: Number(e.target.value) }));
  dlg.querySelectorAll('input[name="hud"]').forEach((r) => r.addEventListener("change", () => apply({ hud: r.value })));
  q("#s-labels").addEventListener("change", (e) => apply({ showLabels: e.target.checked }));
  q("#s-deb").addEventListener("input", (e) => { q("#s-deb-v").textContent = e.target.value + " ms"; });
  q("#s-deb").addEventListener("change", (e) => apply({ debounceMs: Number(e.target.value) }));
  q("#s-log").addEventListener("change", (e) => apply({ log: e.target.checked }));

  async function showTop() {
    const log = await getLog();
    const cutoff = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const tot = {};
    for (const [day, m] of Object.entries(log)) if (day >= cutoff) for (const [id, n] of Object.entries(m)) tot[id] = (tot[id] || 0) + n;
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 20);
    q("#s-top").innerHTML = top.length
      ? "<b>Mest brukte ord (14 dager)</b><ol>" + top.map(([id, n]) => `<li>${esc(app.vocab.symbols[id] ? app.vocab.symbols[id].label : id)}: ${n}</li>`).join("") + "</ol>"
      : "<small>Ingen data ennå.</small>";
  }
  showTop();
  q("#s-clearlog").addEventListener("click", async () => { await clearLog(); showTop(); });

  const msg = (t) => { const m = q("#s-msg"); m.hidden = !t; m.textContent = t || ""; };
  q("#s-export").addEventListener("click", async () => { await exportFile(q("#s-exlog").checked); msg("Eksportert."); });
  q("#s-import").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      validateImport(obj);
      if (!confirm("Dette erstatter brettene på denne enheten. Fortsette?")) return;
      await applyImport(obj);
      location.reload();
    } catch (err) {
      msg(err && err.message && !(err instanceof SyntaxError) ? err.message : "Kunne ikke lese filen.");
    }
  });
  q("#s-close").addEventListener("click", () => dlg.close());
  dlg.showModal();
}
