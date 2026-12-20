// Recast: the app says the child's message with the small grammar words a speaking adult would add
// («jeg spise» → «Jeg vil spise.»). The strip keeps the child's own words. It only adds, never corrects.
const NO_VIL = new Set(["vil-ha", "hjelp", "gi-meg", "vente"]);

export function recast(ids, vocab) {
  const S = vocab.symbols;
  const folk = new Set(((vocab.boards.folk || {}).cells || []).filter(Boolean));
  folk.add("jeg");
  const feel = new Set(((vocab.boards.folelser || {}).cells || []).filter((c) => c && S[c] && S[c].cls === "desc"));
  const isVerb = (id) => !!S[id] && S[id].cls === "verb" && !NO_VIL.has(id);
  const out = [];
  ids.forEach((id, i) => {
    const afterPerson = folk.has(ids[i - 1]);
    if (afterPerson && isVerb(id)) out.push("vil");
    else if (afterPerson && id === "ikke" && isVerb(ids[i + 1])) out.push("vil");
    else if (afterPerson && feel.has(id)) out.push(id === "vondt" ? "har" : "er");
    out.push(afterPerson && id === "liker-ikke" ? "liker ikke" : S[id].label);
  });
  const t = out.join(" ");
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
}
