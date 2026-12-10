// Dependency-free validator for the Zone of Base Universe format: works with Node 18+, Deno, Bun and browsers.
// 1) checks the file against the JSON Schema (the subset the schema uses);
// 2) checks the references: every cited id exists, ids are not repeated, relations don't point to themselves.
// Command line: node validate.mjs file.zbu [schema.json]

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const fits = (v, t) => t === typeOf(v) || (t === 'number' && typeof v === 'number');

export const checkSchema = (doc, schema) => {
  const errors = [];
  const resolve = (s) => (s.$ref ? resolve(s.$ref.split('/').slice(1).reduce((o, k) => o[k], schema)) : s);
  const walk = (v, raw, path) => {
    const s = resolve(raw);
    if (s.const !== undefined && v !== s.const) return errors.push(`${path}: should be ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.includes(v)) return errors.push(`${path}: "${v}" is not one of ${s.enum.join(', ')}`);
    if (s.type) {
      const types = [].concat(s.type);
      if (!types.some((t) => fits(v, t))) return errors.push(`${path}: esperava ${types.join(' or ')}, got ${typeOf(v)}`);
    }
    if (typeof v === 'string' && s.pattern && !new RegExp(s.pattern).test(v)) errors.push(`${path}: "${v}" does not match ${s.pattern}`);
    if (typeof v === 'number') {
      if (s.minimum !== undefined && v < s.minimum) errors.push(`${path}: ${v} < ${s.minimum}`);
      if (s.maximum !== undefined && v > s.maximum) errors.push(`${path}: ${v} > ${s.maximum}`);
    }
    if (Array.isArray(v) && s.items) v.forEach((x, i) => walk(x, s.items, `${path}[${i}]`));
    if (typeOf(v) === 'object' && (s.properties || s.required)) {
      for (const k of s.required ?? []) if (v[k] === undefined) errors.push(`${path}: missing "${k}"`);
      for (const [k, x] of Object.entries(v)) {
        if (s.properties?.[k]) walk(x, s.properties[k], `${path}.${k}`);
        else if (s.additionalProperties === false) errors.push(`${path}: unknown field "${k}" (use "ext" for custom data)`);
      }
    }
  };
  walk(doc, schema, '$');
  return errors;
};

export const checkReferences = (doc) => {
  const errors = [];
  const warnings = [];
  const index = (list = [], label) => {
    const ids = new Set();
    for (const x of list) {
      if (ids.has(x.id)) errors.push(`${label} "${x.id}" repeated`);
      ids.add(x.id);
    }
    return ids;
  };
  const chars = index(doc.characters, 'character');
  const groups = index(doc.groups, 'group');
  const places = index(doc.places, 'place');
  const chapters = index(doc.chapters, 'chapter');
  index(doc.scenes, 'scene');
  const need = (set, id, where, what) => id !== undefined && !set.has(id) && errors.push(`${where}: ${what} "${id}" does not exist`);
  const scenes = new Set((doc.scenes ?? []).map((s) => s.id));

  for (const g of doc.groups ?? []) need(groups, g.parent, `group ${g.id}`, 'parent group');
  for (const p of doc.places ?? []) { need(places, p.parent, `place ${p.id}`, 'parent place'); need(groups, p.group, `place ${p.id}`, 'group'); }
  for (const c of doc.characters ?? []) {
    for (const g of c.groups ?? []) need(groups, g, `character ${c.id}`, 'group');
    need(places, c.home, `character ${c.id}`, 'place');
    for (const s of c.stages ?? []) need(chapters, s.chapter, `character ${c.id}`, 'chapter');
    for (const e of c.timeline ?? []) need(chapters, e.chapter, `character ${c.id}`, 'chapter');
    if (c.died !== undefined && c.born !== undefined && c.died < c.born) errors.push(`character ${c.id}: dies before being born`);
  }
  const seen = new Set();
  for (const [i, r] of (doc.relations ?? []).entries()) {
    const where = `relation ${r.id ?? i} (${r.from} → ${r.to})`;
    need(chars, r.from, where, 'character');
    need(chars, r.to, where, 'character');
    if (r.from === r.to) errors.push(`${where}: points to itself`);
    need(chapters, r.since, where, 'chapter');
    need(chapters, r.until, where, 'chapter');
    const key = `${r.from}|${r.to}|${r.type}|${r.subtype ?? ''}`;
    if (seen.has(key)) warnings.push(`${where}: repeated`);
    seen.add(key);
  }
  for (const ch of doc.chapters ?? []) {
    for (const p of ch.places ?? []) need(places, p, `chapter ${ch.id}`, 'place');
    for (const c of ch.focus ?? []) need(chars, c, `chapter ${ch.id}`, 'character');
  }
  const orders = new Map();
  for (const s of doc.scenes ?? []) {
    const where = `scene ${s.id}`;
    need(chapters, s.chapter, where, 'chapter');
    need(places, s.place, where, 'place');
    for (const c of [...(s.present ?? []), ...(s.mentioned ?? [])]) need(chars, c, where, 'character');
    for (const b of s.beats ?? []) {
      need(chars, b.character, where, 'character');
      if (s.present && !s.present.includes(b.character)) warnings.push(`${where}: ${b.character} has a beat but is not in "present"`);
    }
    for (const e of s.effects ?? []) { need(chars, e.from, where, 'character'); need(chars, e.to, where, 'character'); }
    const k = `${s.chapter}|${s.order}`;
    if (orders.has(k)) warnings.push(`${where}: same order (${s.order}) as ${orders.get(k)}`);
    orders.set(k, s.id);
  }
  for (const d of doc.dialogues ?? []) {
    const where = `dialogue ${d.id}`;
    need(chapters, d.chapter, where, 'chapter');
    if (d.scene !== undefined && !scenes.has(d.scene)) errors.push(`${where}: scene "${d.scene}" does not exist`);
    need(chars, d.player, where, 'character');
    need(chars, d.partner, where, 'character');
    const nodes = new Set(d.nodes.map((n) => n.id));
    if (!nodes.has(d.start)) errors.push(`${where}: start node "${d.start}" does not exist`);
    for (const n of d.nodes) {
      need(chars, n.speaker, `${where}/${n.id}`, 'character');
      const jump = (to) => to !== undefined && !nodes.has(to) && errors.push(`${where}/${n.id}: jumps to "${to}", which does not exist`);
      jump(n.next);
      for (const c of n.choices ?? []) for (const o of c.outcomes ?? []) jump(o.next);
    }
  }
  const linked = new Set((doc.relations ?? []).flatMap((r) => [r.from, r.to]));
  for (const c of doc.characters ?? []) if (!linked.has(c.id) && (doc.relations ?? []).length) warnings.push(`personagem ${c.id}: has no relations`);
  return { errors, warnings };
};

export const validate = (doc, schema) => {
  const schemaErrors = schema ? checkSchema(doc, schema) : [];
  const { errors, warnings } = checkReferences(doc);
  return { ok: !schemaErrors.length && !errors.length, errors: [...schemaErrors, ...errors], warnings };
};

// Command line.
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { readFileSync } = await import('node:fs');
  const [file, schemaFile] = process.argv.slice(2);
  if (!file) { console.error('usage: node validate.mjs file.zbu [schema.json]'); process.exit(2); }
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
  // No schema on the command line: look next to the script or in ../reference/.
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const near = ['./zbu.schema.json', '../reference/zbu.schema.json'].map((p) => fileURLToPath(new URL(p, import.meta.url))).find((p) => existsSync(p));
  const schema = schemaFile || near ? read(schemaFile ?? near) : null;
  if (!schema) console.log('warning schema not found; checking references only');
  const doc = read(file);
  const { ok, errors, warnings } = validate(doc, schema);
  for (const e of errors.slice(0, 200)) console.log(`ERROR ${e}`);
  for (const w of warnings.slice(0, 50)) console.log(`warn  ${w}`);
  const n = (k) => doc[k]?.length ?? 0;
  console.log(`${ok ? 'OK' : 'FAILED'}: ${n('characters')} characters, ${n('groups')} groups, ${n('places')} places, ${n('relations')} relations, ${n('chapters')} chapters, ${n('scenes')} scenes, ${n('dialogues')} dialogues; ${errors.length} errors, ${warnings.length} warnings.`);
  process.exit(ok ? 0 : 1);
}
