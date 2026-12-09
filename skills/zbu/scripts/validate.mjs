// Validador do Constela Story Format, sem dependências: funciona com Node 18+, Deno, Bun e navegador.
// 1) confere o arquivo contra o JSON Schema (o subconjunto que o schema usa);
// 2) confere as referências: todo id citado existe, ids não se repetem, relações não apontam para si mesmas.
// Uso na linha de comando: node validate.mjs arquivo.zbu [schema.json]

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const fits = (v, t) => t === typeOf(v) || (t === 'number' && typeof v === 'number');

export const checkSchema = (doc, schema) => {
  const errors = [];
  const resolve = (s) => (s.$ref ? resolve(s.$ref.split('/').slice(1).reduce((o, k) => o[k], schema)) : s);
  const walk = (v, raw, path) => {
    const s = resolve(raw);
    if (s.const !== undefined && v !== s.const) return errors.push(`${path}: deveria ser ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.includes(v)) return errors.push(`${path}: "${v}" não é um de ${s.enum.join(', ')}`);
    if (s.type) {
      const types = [].concat(s.type);
      if (!types.some((t) => fits(v, t))) return errors.push(`${path}: esperava ${types.join(' ou ')}, veio ${typeOf(v)}`);
    }
    if (typeof v === 'string' && s.pattern && !new RegExp(s.pattern).test(v)) errors.push(`${path}: "${v}" não segue ${s.pattern}`);
    if (typeof v === 'number') {
      if (s.minimum !== undefined && v < s.minimum) errors.push(`${path}: ${v} < ${s.minimum}`);
      if (s.maximum !== undefined && v > s.maximum) errors.push(`${path}: ${v} > ${s.maximum}`);
    }
    if (Array.isArray(v) && s.items) v.forEach((x, i) => walk(x, s.items, `${path}[${i}]`));
    if (typeOf(v) === 'object' && (s.properties || s.required)) {
      for (const k of s.required ?? []) if (v[k] === undefined) errors.push(`${path}: falta "${k}"`);
      for (const [k, x] of Object.entries(v)) {
        if (s.properties?.[k]) walk(x, s.properties[k], `${path}.${k}`);
        else if (s.additionalProperties === false) errors.push(`${path}: campo desconhecido "${k}" (use "ext" para dados próprios)`);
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
      if (ids.has(x.id)) errors.push(`${label} "${x.id}" repetido`);
      ids.add(x.id);
    }
    return ids;
  };
  const chars = index(doc.characters, 'personagem');
  const groups = index(doc.groups, 'grupo');
  const places = index(doc.places, 'lugar');
  const chapters = index(doc.chapters, 'capítulo');
  index(doc.scenes, 'cena');
  const need = (set, id, where, what) => id !== undefined && !set.has(id) && errors.push(`${where}: ${what} "${id}" não existe`);
  const scenes = new Set((doc.scenes ?? []).map((s) => s.id));

  for (const g of doc.groups ?? []) need(groups, g.parent, `grupo ${g.id}`, 'grupo-pai');
  for (const p of doc.places ?? []) { need(places, p.parent, `lugar ${p.id}`, 'lugar-pai'); need(groups, p.group, `lugar ${p.id}`, 'grupo'); }
  for (const c of doc.characters ?? []) {
    for (const g of c.groups ?? []) need(groups, g, `personagem ${c.id}`, 'grupo');
    need(places, c.home, `personagem ${c.id}`, 'lugar');
    for (const s of c.stages ?? []) need(chapters, s.chapter, `personagem ${c.id}`, 'capítulo');
    for (const e of c.timeline ?? []) need(chapters, e.chapter, `personagem ${c.id}`, 'capítulo');
    if (c.died !== undefined && c.born !== undefined && c.died < c.born) errors.push(`personagem ${c.id}: morre antes de nascer`);
  }
  const seen = new Set();
  for (const [i, r] of (doc.relations ?? []).entries()) {
    const where = `relação ${r.id ?? i} (${r.from} → ${r.to})`;
    need(chars, r.from, where, 'personagem');
    need(chars, r.to, where, 'personagem');
    if (r.from === r.to) errors.push(`${where}: aponta para si mesma`);
    need(chapters, r.since, where, 'capítulo');
    need(chapters, r.until, where, 'capítulo');
    const key = `${r.from}|${r.to}|${r.type}|${r.subtype ?? ''}`;
    if (seen.has(key)) warnings.push(`${where}: repetida`);
    seen.add(key);
  }
  for (const ch of doc.chapters ?? []) {
    for (const p of ch.places ?? []) need(places, p, `capítulo ${ch.id}`, 'lugar');
    for (const c of ch.focus ?? []) need(chars, c, `capítulo ${ch.id}`, 'personagem');
  }
  const orders = new Map();
  for (const s of doc.scenes ?? []) {
    const where = `cena ${s.id}`;
    need(chapters, s.chapter, where, 'capítulo');
    need(places, s.place, where, 'lugar');
    for (const c of [...(s.present ?? []), ...(s.mentioned ?? [])]) need(chars, c, where, 'personagem');
    for (const b of s.beats ?? []) {
      need(chars, b.character, where, 'personagem');
      if (s.present && !s.present.includes(b.character)) warnings.push(`${where}: ${b.character} tem ação mas não está em "present"`);
    }
    for (const e of s.effects ?? []) { need(chars, e.from, where, 'personagem'); need(chars, e.to, where, 'personagem'); }
    const k = `${s.chapter}|${s.order}`;
    if (orders.has(k)) warnings.push(`${where}: mesma ordem (${s.order}) que ${orders.get(k)}`);
    orders.set(k, s.id);
  }
  for (const d of doc.dialogues ?? []) {
    const where = `diálogo ${d.id}`;
    need(chapters, d.chapter, where, 'capítulo');
    if (d.scene !== undefined && !scenes.has(d.scene)) errors.push(`${where}: cena "${d.scene}" não existe`);
    need(chars, d.player, where, 'personagem');
    need(chars, d.partner, where, 'personagem');
    const nodes = new Set(d.nodes.map((n) => n.id));
    if (!nodes.has(d.start)) errors.push(`${where}: nó inicial "${d.start}" não existe`);
    for (const n of d.nodes) {
      need(chars, n.speaker, `${where}/${n.id}`, 'personagem');
      const jump = (to) => to !== undefined && !nodes.has(to) && errors.push(`${where}/${n.id}: vai para "${to}", que não existe`);
      jump(n.next);
      for (const c of n.choices ?? []) for (const o of c.outcomes ?? []) jump(o.next);
    }
  }
  const linked = new Set((doc.relations ?? []).flatMap((r) => [r.from, r.to]));
  for (const c of doc.characters ?? []) if (!linked.has(c.id) && (doc.relations ?? []).length) warnings.push(`personagem ${c.id}: sem nenhuma relação`);
  return { errors, warnings };
};

export const validate = (doc, schema) => {
  const schemaErrors = schema ? checkSchema(doc, schema) : [];
  const { errors, warnings } = checkReferences(doc);
  return { ok: !schemaErrors.length && !errors.length, errors: [...schemaErrors, ...errors], warnings };
};

// Linha de comando.
if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { readFileSync } = await import('node:fs');
  const [file, schemaFile] = process.argv.slice(2);
  if (!file) { console.error('uso: node validate.mjs arquivo.zbu [schema.json]'); process.exit(2); }
  const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
  // Sem schema na linha de comando: procura ao lado do script (format/) ou em ../reference/ (skill).
  const { existsSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const near = ['./constela.schema.json', '../reference/constela.schema.json'].map((p) => fileURLToPath(new URL(p, import.meta.url))).find((p) => existsSync(p));
  const schema = schemaFile || near ? read(schemaFile ?? near) : null;
  if (!schema) console.log('aviso schema não encontrado; conferindo só as referências');
  const doc = read(file);
  const { ok, errors, warnings } = validate(doc, schema);
  for (const e of errors.slice(0, 200)) console.log(`ERRO  ${e}`);
  for (const w of warnings.slice(0, 50)) console.log(`aviso ${w}`);
  const n = (k) => doc[k]?.length ?? 0;
  console.log(`${ok ? 'OK' : 'FALHOU'}: ${n('characters')} personagens, ${n('groups')} grupos, ${n('places')} lugares, ${n('relations')} relações, ${n('chapters')} capítulos, ${n('scenes')} cenas, ${n('dialogues')} diálogos; ${errors.length} erros, ${warnings.length} avisos.`);
  process.exit(ok ? 0 : 1);
}
