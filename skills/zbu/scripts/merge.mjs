// Merges several partial zbu files (one per chapter, for example) into one, with no dependencies.
// - Characters, groups, places and chapters with the same id become one: empty fields are filled, lists are joined without repeats,
//   and the longest text wins in bio, summary, description.
// - Relations with the same from, to, type and subtype become one: the weight comes from the latest part, 'since' from the first part
//   where it appears, and notes and evidence add up.
// - An aliases file ({"aliases": [{"from": "harry", "to": "harry_potter"}]}) replaces ids across the whole document before merging.
// Usage: node merge.mjs output.zbu part1.json part2.json ... [--aliases aliases.json]

const LONGEST = new Set(['bio', 'summary', 'description', 'outcome', 'appearance', 'logline', 'note']);
const uniq = (list, key = (x) => JSON.stringify(x)) => { const seen = new Set(); return list.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

const mergeValue = (a, b, field) => {
  if (a === undefined || a === null || a === '') return b;
  if (b === undefined || b === null || b === '') return a;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (field === 'stages') return uniq([...b, ...a], (x) => x.chapter); // the newest part decides the chapter's importance
    if (field === 'timeline') return uniq([...a, ...b], (x) => `${x.chapter}|${x.text}`);
    return uniq([...a, ...b]);
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = mergeValue(a[k], v, k);
    return out;
  }
  if (typeof a === 'string' && typeof b === 'string' && LONGEST.has(field)) return b.length > a.length ? b : a;
  return a;
};

const renameIds = (doc, map) => {
  if (!map.size) return doc;
  const ID_FIELDS = new Set(['id', 'from', 'to', 'character', 'speaker', 'player', 'partner', 'home', 'parent', 'group', 'place']);
  const LIST_FIELDS = new Set(['present', 'mentioned', 'focus', 'groups', 'places']);
  const walk = (v, key) => {
    if (Array.isArray(v)) return LIST_FIELDS.has(key) ? uniq(v.map((x) => map.get(x) ?? x)) : v.map((x) => walk(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'ext' ? x : walk(x, k)]));
    return ID_FIELDS.has(key) && typeof v === 'string' ? map.get(v) ?? v : v;
  };
  return walk(doc);
};

export const merge = (docs, { aliases = [] } = {}) => {
  const map = new Map(aliases.map((a) => [a.from, a.to]));
  const parts = docs.map((d) => renameIds(d, map));
  const out = { format: 'zbu', version: '1.0.0', meta: {}, world: {}, groups: [], places: [], characters: [], relations: [], chapters: [], scenes: [], dialogues: [] };
  const byId = {};
  for (const k of ['groups', 'places', 'characters', 'chapters', 'scenes', 'dialogues']) byId[k] = new Map();
  const rel = new Map();
  for (const d of parts) {
    out.meta = mergeValue(out.meta, d.meta ?? {});
    out.world = mergeValue(out.world, d.world ?? {});
    if (d.ext) out.ext = mergeValue(out.ext ?? {}, d.ext);
    for (const k of Object.keys(byId)) for (const x of d[k] ?? []) byId[k].set(x.id, byId[k].has(x.id) ? mergeValue(byId[k].get(x.id), x) : x);
    for (const r of d.relations ?? []) {
      const key = `${r.from}|${r.to}|${r.type}|${r.subtype ?? ''}`;
      const old = rel.get(key);
      if (!old) { rel.set(key, { ...r }); continue; }
      const m = mergeValue(old, r);
      if (r.weight !== undefined) m.weight = r.weight;
      if (old.axes || r.axes) m.axes = { ...old.axes, ...r.axes };
      if (old.note && r.note && old.note !== r.note && !old.note.includes(r.note)) m.note = `${old.note} ${r.note}`;
      if (old.since) m.since = old.since; else delete m.since; // the first time the relation appears; no 'since' means it already existed before
      if (r.until) m.until = r.until;
      rel.set(key, m);
    }
  }
  for (const k of Object.keys(byId)) out[k] = [...byId[k].values()];
  out.relations = [...rel.values()].filter((r) => r.from !== r.to);
  // Chapters in order; scenes in order within each chapter.
  out.chapters.sort((a, b) => a.n - b.n);
  const chN = new Map(out.chapters.map((c) => [c.id, c.n]));
  out.scenes.sort((a, b) => (chN.get(a.chapter) ?? 0) - (chN.get(b.chapter) ?? 0) || a.order - b.order);
  for (const k of Object.keys(out)) if (Array.isArray(out[k]) && !out[k].length) delete out[k];
  if (!Object.keys(out.world ?? {}).length) delete out.world;
  return out;
};

if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const args = process.argv.slice(2);
  const ai = args.indexOf('--aliases');
  const aliases = ai >= 0 ? JSON.parse(readFileSync(args.splice(ai, 2)[1], 'utf8')).aliases : [];
  const [outFile, ...inputs] = args;
  if (!outFile || !inputs.length) { console.error('usage: node merge.mjs output.zbu part1.json part2.json ... [--aliases aliases.json]'); process.exit(2); }
  const doc = merge(inputs.map((f) => JSON.parse(readFileSync(f, 'utf8'))), { aliases });
  writeFileSync(outFile, `${JSON.stringify(doc, null, 1)}\n`);
  console.log(`${outFile}: ${doc.characters?.length ?? 0} characters, ${doc.relations?.length ?? 0} relations, ${doc.scenes?.length ?? 0} scenes, from ${inputs.length} parts.`);
}
