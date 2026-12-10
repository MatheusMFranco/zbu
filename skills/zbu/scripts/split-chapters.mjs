// Splits a book's text into chapters, one file per chapter, with no dependencies.
// Recognizes headings such as "Chapter 3", "CHAPTER THREE", "Capítulo 3", "Chapitre 2", "Kapitel 4", "Глава 5", "第六章", "VII" or "12" alone on a line.
// Without headings, it cuts blocks of ~5000 words at the end of a paragraph.
// Usage: node split-chapters.mjs book.txt output-folder [--words 5000]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];
const HEAD = new RegExp(String.raw`^\s*(?:(?:chapter|cap[ií]tulo|cap\.|chapitre|kapitel|capitolo|cap[ií]tulo|глава|part|parte)\s+(?:[0-9]+|[ivxlc]+|(?:${WORDS.join('|')})(?:[\s-]+(?:${WORDS.join('|')}))?)\b.*|第[0-9一二三四五六七八九十百]+[章回].*|[IVXLC]{1,7}\.?|[0-9]{1,3}\.?)\s*$`, 'i');

export const split = (text, { words = 5000 } = {}) => {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const starts = [];
  lines.forEach((l, i) => {
    if (!HEAD.test(l)) return;
    // A heading stands alone: a blank line before it (or the start of the file) and text right after.
    const before = i === 0 || !lines[i - 1].trim();
    if (before && l.trim().length <= 80) starts.push(i);
  });
  const count = (s) => s.split(/\s+/).filter(Boolean).length;
  let parts;
  if (starts.length >= 2) {
    // Skip the table of contents: headings packed together (fewer than 40 words apart) at the start of the book.
    const real = starts.filter((s, k) => count(lines.slice(s, starts[k + 1] ?? lines.length).join(' ')) >= 40);
    parts = real.map((s, k) => {
      const body = lines.slice(s, real[k + 1] ?? lines.length).join('\n').trim();
      const next = lines.slice(s + 1).find((l) => l.trim());
      const title = lines[s].trim() + (next && next.trim().length < 80 && !/[.!?…"”]$/.test(next.trim()) ? ` — ${next.trim()}` : '');
      return { title, body };
    });
    const front = lines.slice(0, real[0]).join('\n').trim();
    if (count(front) > 300) parts.unshift({ title: 'Opening', body: front });
  } else {
    parts = [];
    let cur = [];
    let n = 0;
    for (const para of text.split(/\n\s*\n/)) {
      cur.push(para); n += count(para);
      if (n >= words) { parts.push({ title: `Block ${parts.length + 1}`, body: cur.join('\n\n') }); cur = []; n = 0; }
    }
    if (cur.length) parts.push({ title: `Block ${parts.length + 1}`, body: cur.join('\n\n') });
  }
  return parts.map((p, i) => ({ n: i + 1, id: `c${String(i + 1).padStart(2, '0')}`, title: p.title, words: count(p.body), body: p.body }));
};

if (typeof process !== 'undefined' && process.argv?.[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const wi = args.indexOf('--words');
  const words = wi >= 0 ? Number(args.splice(wi, 2)[1]) : 5000;
  const [file, out] = args;
  if (!file || !out) { console.error('usage: node split-chapters.mjs book.txt output-folder [--words 5000]'); process.exit(2); }
  const parts = split(readFileSync(file, 'utf8'), { words });
  mkdirSync(out, { recursive: true });
  for (const p of parts) writeFileSync(join(out, `${p.id}.txt`), p.body);
  writeFileSync(join(out, 'index.json'), `${JSON.stringify(parts.map(({ body, ...rest }) => ({ ...rest, file: `${rest.id}.txt` })), null, 1)}\n`);
  for (const p of parts) console.log(`${p.id}  ${String(p.words).padStart(6)} words  ${p.title}`);
  console.log(`${parts.length} parts, ${parts.reduce((a, p) => a + p.words, 0)} words.`);
}
