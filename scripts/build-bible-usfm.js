// Genera public/data/biblia/spabes.json a partir de los archivos USFM de
// La Biblia en Español Sencillo (AudioBiblia.org, Irma Flores), de dominio
// público, publicados en https://ebible.org/find/details.php?id=spabes
//
//   node scripts/build-bible-usfm.js ruta/a/carpeta-con-los-usfm
//
// Solo se toma el texto de los versículos: se quitan los números de Strong,
// los rótulos de quién habla (Cantares) y las letras del Salmo 119. El título
// de los salmos va al inicio del versículo 1, igual que en rv1909.json.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIBLE_BOOKS } from '../src/services/bibleBooks.js';

const src = process.argv[2];
if (!src) {
  console.error('Uso: node scripts/build-bible-usfm.js ruta/a/carpeta-con-los-usfm');
  process.exit(1);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'public/data/biblia/spabes.json');
const files = readdirSync(src).filter((f) => f.endsWith('.usfm'));

// Marcas que no llevan texto bíblico: la línea completa se descarta
const SKIP = /^\\(?:id|h|toc\d|mt\d|sp|qa|s\d?|r|rem|ide|cl|b)\b/;

function clean(text) {
  return text
    // \w cielo|strong="H8064"\w*  y  \+w … \+w*  →  cielo
    .replace(/\\\+?w\s+([^|\\]*)(?:\|[^\\]*)?\\\+?w\*/g, '$1')
    .replace(/\\f\s.*?\\f\*/gs, '')
    .replace(/\\x\s.*?\\x\*/gs, '')
    .replace(/\\\+?[a-z]+\d?\*?/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:?!»)”])/g, '$1')
    .replace(/([«(“¿¡])\s+/g, '$1')
    .trim();
}

let total = 0;
const books = BIBLE_BOOKS.map((meta) => {
  const file = files.find((f) => f.replace(/^\d+-/, '').startsWith(meta.usfm));
  if (!file) throw new Error(`Falta ${meta.name} (${meta.usfm})`);

  const chapters = [];
  let title = '';
  let verse = null;
  for (const line of readFileSync(join(src, file), 'utf8').split(/\r?\n/)) {
    if (SKIP.test(line)) continue;
    if (/^\\c\s/.test(line)) {
      chapters.push([]);
      title = '';
      verse = null;
      const n = parseInt(line.slice(3), 10);
      if (n !== chapters.length) throw new Error(`${meta.name}: capítulo ${n} fuera de orden`);
      continue;
    }
    if (/^\\d\s/.test(line)) {
      title = clean(line);
      continue;
    }
    const m = line.match(/^\\v\s+(\S+)\s?(.*)$/);
    const list = chapters[chapters.length - 1];
    if (m) {
      if (m[1] !== String(list.length + 1)) throw new Error(`${meta.name} ${chapters.length}:${m[1]}: numeración salteada`);
      list.push(m[2]);
      verse = list.length - 1;
      if (verse === 0 && title) list[0] = `${title} ${list[0]}`;
    } else if (verse !== null) {
      list[verse] += ` ${line}`;
    } else if (clean(line)) {
      throw new Error(`${meta.name} ${chapters.length}: texto fuera de versículo: ${line}`);
    }
  }

  if (chapters.length !== meta.ch) {
    throw new Error(`${meta.name}: ${chapters.length} capítulos, se esperaban ${meta.ch}`);
  }
  return chapters.map((list, ci) => list.map((raw, vi) => {
    let t = clean(raw);
    // 1 Samuel 13:1 viene como «***»: el hebreo está incompleto y la
    // traducción no lo resuelve. Se avisa en vez de mostrar asteriscos.
    if (t === '***') t = '(Esta versión no trae el texto de este versículo.)';
    if (!t) throw new Error(`${meta.name} ${ci + 1}:${vi + 1}: versículo vacío`);
    if (/[\\|]|strong/.test(t)) throw new Error(`${meta.name} ${ci + 1}:${vi + 1}: quedó una marca: ${t}`);
    total++;
    return t;
  }));
});

const result = {
  id: 'spabes',
  name: 'La Biblia en Español Sencillo',
  license: 'Dominio público',
  books
};

writeFileSync(out, JSON.stringify(result));
console.log(`${out}: ${books.length} libros, ${total} versículos`);
